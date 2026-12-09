@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0publish-to-github.ps1"
if errorlevel 1 (
  echo.
  echo [Error] Script exited with an error. Press any key to close...
  pause >nul
)
