[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

foreach ($tool in 'git.exe', 'node.exe') {
  if (!(Get-Command $tool -CommandType Application -ErrorAction SilentlyContinue)) {
    throw "Install $tool and add it to PATH before creating the sample."
  }
}

# new-sample.mjs copies samples/orbit-ledger into a new Git working tree.
& node.exe (Join-Path $PSScriptRoot 'new-sample.mjs')
if ($LASTEXITCODE) { throw 'The sample repository could not be created.' }
