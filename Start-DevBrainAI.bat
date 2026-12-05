@echo off
setlocal DisableDelayedExpansion
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -File "%~dp0scripts\Start-DevBrainAI.ps1"
if errorlevel 1 (
  echo DevBrain AI could not start. Review the message above.
  pause
  exit /b 1
)
exit /b 0
