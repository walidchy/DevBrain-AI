[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$project = Split-Path -Parent $PSScriptRoot

function Read-ToolVersion([string]$name, [string]$pattern, [string]$requirement) {
    $tool = Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (!$tool) { throw "Install $requirement, add it to PATH and reopen PowerShell." }
    # Some supported CLIs report their version on stderr.
    $ErrorActionPreference = 'Continue'
    $output = (& $tool.Source --version 2>&1 | Out-String)
    if ($LASTEXITCODE -ne 0 -or $output -notmatch $pattern) {
        throw "Could not verify $requirement. Check the installation and PATH."
    }
    $versionText = $Matches[1]
    if (!$versionText.Contains('.')) { $versionText += '.0' }
    return [version]$versionText
}

$pathDigest = [Security.Cryptography.SHA256]::Create()
try {
    $rawPath = [Text.Encoding]::UTF8.GetBytes($project.ToLowerInvariant())
    $checkoutKey = [BitConverter]::ToString($pathDigest.ComputeHash($rawPath)).Replace('-', '').Substring(0, 16)
} finally { $pathDigest.Dispose() }
# Share the launcher lock so setup and startup cannot overlap in one checkout.
$mutex = [Threading.Mutex]::new($false, "Local\DevBrainAI-$checkoutKey")
$ownsLock = $false
try {
    try { $ownsLock = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $ownsLock = $true }
    if (!$ownsLock) { throw 'Stop DevBrain AI for this checkout before running setup.' }

    [void](Read-ToolVersion 'git.exe' '(\d+\.\d+\.\d+)' 'Git')
    if ((Read-ToolVersion 'node.exe' 'v(\d+\.\d+\.\d+)' 'Node.js 22.12 or later') -lt [version]'22.12') {
        throw 'Upgrade Node.js to 22.12 or later.'
    }
    $npm = (Get-Command npm.cmd -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1)
    if (!$npm) { throw 'Install npm with Node.js and add both to PATH.' }
    if ((Read-ToolVersion 'javac.exe' 'javac\s+(\d+(?:\.\d+)*)' 'JDK 21 or later').Major -lt 21) {
        throw 'Upgrade the JDK to version 21 or later.'
    }
    if ((Read-ToolVersion 'java.exe' '(?:java|openjdk)\s+(\d+(?:\.\d+)*)' 'JDK 21 or later').Major -lt 21) {
        throw 'Use Java 21 or later for the launcher.'
    }
    $python = Read-ToolVersion 'python.exe' 'Python\s+(\d+\.\d+\.\d+)' 'Python 3.13'
    if ($python.Major -ne 3 -or $python.Minor -ne 13) { throw 'Put Python 3.13 first on PATH for the syntax analyzer.' }
    $postgres = Read-ToolVersion 'pg_ctl.exe' '(\d+\.\d+)' 'PostgreSQL 18 server tools'
    if ($postgres.Major -ne 18) { throw 'Put the PostgreSQL 18 bin directory on PATH.' }
    $postgresBin = Split-Path -Parent (Get-Command pg_ctl.exe -CommandType Application).Source
    foreach ($tool in 'initdb.exe', 'psql.exe') {
        if (!(Test-Path -LiteralPath (Join-Path $postgresBin $tool) -PathType Leaf)) {
            throw "Install the PostgreSQL 18 server tools. $tool is missing from the PostgreSQL bin directory."
        }
    }

    Write-Host 'Building and testing the Spring backend.'
    Push-Location (Join-Path $project 'backend')
    try {
        & .\mvnw.cmd -B -ntp verify
        if ($LASTEXITCODE) { throw 'Backend verification failed. Check the Maven output above.' }
    } finally { Pop-Location }

    Write-Host 'Installing pinned web dependencies and building the production app.'
    Push-Location (Join-Path $project 'frontend')
    $previousTelemetry = $env:NEXT_TELEMETRY_DISABLED
    try {
        $env:NEXT_TELEMETRY_DISABLED = '1'
        & $npm.Source ci
        if ($LASTEXITCODE) { throw 'Frontend dependency installation failed. Check the npm output above.' }
        & $npm.Source run build
        if ($LASTEXITCODE) { throw 'Frontend build failed. Check the npm output above.' }
    } finally {
        $env:NEXT_TELEMETRY_DISABLED = $previousTelemetry
        Pop-Location
    }
    Write-Host 'Setup complete. Run Start-DevBrainAI.bat from this checkout.'
} finally {
    if ($ownsLock) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
