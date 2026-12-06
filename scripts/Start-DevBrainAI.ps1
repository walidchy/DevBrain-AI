[CmdletBinding()]
param([switch]$Stop, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$project = Split-Path -Parent $PSScriptRoot
$hash = [Security.Cryptography.SHA256]::Create()
try {
    $pathBytes = [Text.Encoding]::UTF8.GetBytes($project.ToLowerInvariant())
    $key = [BitConverter]::ToString($hash.ComputeHash($pathBytes)).Replace('-', '').Substring(0, 16)
} finally { $hash.Dispose() }
$state = Join-Path $env:LOCALAPPDATA "DevBrainAI\$key"
$cluster = Join-Path $state 'postgres'
$signal = Join-Path $state 'stop.request'
$mutex = [Threading.Mutex]::new($false, "Local\DevBrainAI-$key")
if ($Stop) {
    if (Test-Path -LiteralPath $state) { [IO.File]::WriteAllText($signal, '') }
    $mutex.Dispose()
    return
}
try { $ownsLock = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $ownsLock = $true }
if (!$ownsLock) { $mutex.Dispose(); throw 'This checkout already has an active launcher.' }

function Read-LocalPassword([string]$name) {
    $file = Join-Path $state "$name.dpapi"
    if (!(Test-Path -LiteralPath $file)) {
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $secret = ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        $encrypted = ConvertFrom-SecureString $secret
        [IO.File]::WriteAllText($file, $encrypted)
    }
    $secure = ConvertTo-SecureString ([IO.File]::ReadAllText($file))
    return [Net.NetworkCredential]::new('', $secure).Password
}

function Wait-Endpoint([string]$url, [Diagnostics.Process]$process) {
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        if ($process.HasExited) { throw "Service exited. Check the logs in $state" }
        try {
            $result = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3
            if ($result.StatusCode -eq 200) { return }
        } catch [Net.WebException] {}
        Start-Sleep -Milliseconds 500
    }
    throw "Startup timed out at $url. Check the logs in $state"
}

function Get-JavaRuntime {
    # Oracle's Windows PATH shim spawns a second process. Supervise the actual JVM.
    $command = (Get-Command java.exe -CommandType Application).Source
    $ErrorActionPreference = 'Continue' # Java prints settings on stderr.
    $settings = & $command -XshowSettings:properties -version 2>&1
    foreach ($line in $settings) {
        if ($line.ToString() -match '^\s*java\.home\s*=\s*(.+)$') {
            $runtime = Join-Path $Matches[1].Trim() 'bin\java.exe'
            if (Test-Path -LiteralPath $runtime -PathType Leaf) { return $runtime }
        }
    }
    throw 'Cannot locate the Java runtime. Check the JDK installation and PATH.'
}

$api = $null
$web = $null
$startedDatabase = $false
try {
    $pgCtl = (Get-Command pg_ctl.exe -CommandType Application).Source
    $pgBin = Split-Path -Parent $pgCtl
    $node = (Get-Command node.exe -CommandType Application).Source
    $env:DEVBRAIN_PYTHON = (Get-Command python.exe -CommandType Application | Select-Object -First 1).Source
    $env:DEVBRAIN_NODE = $node
    $env:DEVBRAIN_ANALYZER_DIR = Join-Path $project 'analyzer'
    $java = Get-JavaRuntime
    $jar = Join-Path $project 'backend\target\devbrain-api-0.1.0.jar'
    $frontend = Join-Path $project 'frontend'
    if (!(Test-Path -LiteralPath $jar) -or !(Test-Path -LiteralPath "$frontend\.next\BUILD_ID") -or !(Test-Path -LiteralPath "$frontend\node_modules\next\dist\bin\next")) {
        throw 'Build the frontend and backend first. Follow the Build section of README.md.'
    }

    $listeners = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
    foreach ($port in 3100, 8180, 55432) {
        if ($listeners.Port -contains $port) { throw "Port $port is already in use. Close its owner before launching." }
    }
    [void][IO.Directory]::CreateDirectory($state)
    $acl = New-Object Security.AccessControl.DirectorySecurity
    $acl.SetAccessRuleProtection($true, $false)
    $user = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $access = [Security.AccessControl.FileSystemAccessRule]::new($user, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.SetAccessRule($access)
    [IO.Directory]::SetAccessControl($state, $acl)
    if (Test-Path -LiteralPath $signal) { Remove-Item -LiteralPath $signal }

    $adminPassword = Read-LocalPassword 'cluster-admin'
    $appPassword = Read-LocalPassword 'application'
    if (!(Test-Path -LiteralPath "$cluster\PG_VERSION")) {
        $passwordFile = Join-Path $state 'initdb-password.tmp'
        try {
            [IO.File]::WriteAllText($passwordFile, $adminPassword, [Text.Encoding]::ASCII)
            & "$pgBin\initdb.exe" -D $cluster -U devbrain_admin "--pwfile=$passwordFile" --auth=scram-sha-256 --encoding=UTF8 --locale=C
            if ($LASTEXITCODE) { throw 'Database initialization failed.' }
        } finally {
            if (Test-Path -LiteralPath $passwordFile) { Remove-Item -LiteralPath $passwordFile }
        }
        [IO.File]::AppendAllText("$cluster\postgresql.conf", [Environment]::NewLine + "listen_addresses = '127.0.0.1'" + [Environment]::NewLine + 'port = 55432' + [Environment]::NewLine)
    }
    # Supply binding and port on every start, even after an interrupted first setup.
    & $pgCtl -D $cluster -l "$state\postgres.log" -o '-h 127.0.0.1 -p 55432' -w start
    if ($LASTEXITCODE) { throw 'PostgreSQL startup failed.' }
    $startedDatabase = $true
    try {
        $env:PGPASSWORD = $adminPassword
        $env:DEVBRAIN_BOOTSTRAP_APP = $appPassword
        & "$pgBin\psql.exe" -X -w -h 127.0.0.1 -p 55432 -U devbrain_admin -d postgres -f "$PSScriptRoot\database\bootstrap.sql"
        if ($LASTEXITCODE) { throw 'Database provisioning failed.' }
    } finally {
        Remove-Item Env:PGPASSWORD,Env:DEVBRAIN_BOOTSTRAP_APP -ErrorAction SilentlyContinue
        $adminPassword = $null
    }
    try {
        $env:DEVBRAIN_DB_PASSWORD = $appPassword
        $env:DEVBRAIN_ACCESS_TOKEN = -join (([guid]::NewGuid().ToString('N')),([guid]::NewGuid().ToString('N')))
        $workspaceLink = 'http://127.0.0.1:3100/dashboard#access=' + $env:DEVBRAIN_ACCESS_TOKEN
        $api = Start-Process -FilePath $java -ArgumentList '-Xmx256m -jar "backend\target\devbrain-api-0.1.0.jar"' -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput "$state\api.log" -RedirectStandardError "$state\api-error.log"
    } finally {
        Remove-Item Env:DEVBRAIN_DB_PASSWORD,Env:DEVBRAIN_ACCESS_TOKEN -ErrorAction SilentlyContinue
        $appPassword = $null
    }
    Wait-Endpoint 'http://127.0.0.1:8180/actuator/health/readiness' $api
    $env:NEXT_TELEMETRY_DISABLED = '1'
    $web = Start-Process -FilePath $node -ArgumentList 'node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100' -WorkingDirectory $frontend -WindowStyle Hidden -PassThru -RedirectStandardOutput "$state\web.log" -RedirectStandardError "$state\web-error.log"
    Wait-Endpoint 'http://127.0.0.1:3100/api/health' $web
    Write-Host "Open http://127.0.0.1:3100  |  Logs: $state"
    [IO.File]::WriteAllText("$state\workspace-link.txt", $workspaceLink)
    Write-Host "If the browser needs sign-in again, open the private link in $state\workspace-link.txt."
    if (!$NoBrowser) {
        try { Start-Process $workspaceLink -ErrorAction Stop }
        catch { Write-Host 'Open the private link file to sign in from your browser.' }
    }
    Write-Host 'Keep this window open. Press Ctrl+C here to stop.'
    while (!(Test-Path -LiteralPath $signal)) {
        if ($web.HasExited -or $api.HasExited) { throw 'A service exited. Check the runtime logs.' }
        Start-Sleep -Seconds 1
    }
} finally {
    if ($null -ne $web -and (Test-Path -LiteralPath "$state\workspace-link.txt")) { Remove-Item -LiteralPath "$state\workspace-link.txt" }
    foreach ($process in $web, $api) {
        if ($null -ne $process -and !$process.HasExited) { $process.Kill(); $process.WaitForExit() }
    }
    if ($startedDatabase) { & $pgCtl -D $cluster -m fast -w stop }
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
