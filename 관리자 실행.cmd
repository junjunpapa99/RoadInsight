@echo off
cd /d "%~dp0"
set "ROADINSIGHT_MODE=--open"
if /i "%~1"=="--check" set "ROADINSIGHT_MODE=--check"
where node >nul 2>&1
if errorlevel 1 goto bundled
node scripts/review/server.cjs %ROADINSIGHT_MODE%
goto done
:bundled
set "ROADINSIGHT_NODE="
for /f "usebackq delims=" %%N in (`powershell.exe -NoProfile -Command "Get-AppxPackage -Name OpenAI.CodexPrimaryRuntime* | ForEach-Object { Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1"`) do set "ROADINSIGHT_NODE=%%N"
if not defined ROADINSIGHT_NODE goto missing
"%ROADINSIGHT_NODE%" scripts/review/server.cjs %ROADINSIGHT_MODE%
goto done
:missing
echo Node.js 22 or later is required. Install it from https://nodejs.org/
:done
if /i "%~1"=="--check" exit /b
pause
