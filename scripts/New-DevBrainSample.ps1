[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$git = Get-Command git.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if (!$git) { throw 'Install Git and add it to PATH before creating the sample.' }

$sample = Join-Path ([IO.Path]::GetTempPath()) ('devbrain-orbit-ledger-' + [guid]::NewGuid().ToString('N').Substring(0, 12))
New-Item -ItemType Directory -Path $sample | Out-Null
& $git.Source init --quiet --template= --initial-branch=main $sample
if ($LASTEXITCODE) { throw 'Git could not initialize the sample directory.' }

$encoding = [Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText((Join-Path $sample 'README.md'), @'
# Orbit Ledger

A fictional lab records temperature readings. Calibration adds a fixed offset
of seven units. The report applies that offset to every reading.
'@, $encoding)
[IO.File]::WriteAllText((Join-Path $sample 'calibration.ts'), @'
export function calibrate(sample: number): number {
  return sample + 7;
}
'@, $encoding)
[IO.File]::WriteAllText((Join-Path $sample 'report.ts'), @'
import { calibrate } from "./calibration.ts";

export function summarize(readings: number[]): number[] {
  return readings.map(calibrate);
}
'@, $encoding)
[IO.File]::WriteAllText((Join-Path $sample 'calibration.py'), @'
def calibrate(sample: int) -> int:
    """Add the fixed calibration offset."""
    return sample + 7
'@, $encoding)

Write-Output $sample
