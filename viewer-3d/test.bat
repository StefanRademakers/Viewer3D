@echo off
setlocal

cd /d "%~dp0"

call build.bat
if errorlevel 1 (
  echo [test] Build step failed. Aborting.
  exit /b 1
)

set PORT=4173
set URL=http://localhost:%PORT%/test.html

echo [test] Starting local server in %CD%
echo [test] Open: %URL%

where python >nul 2>nul
if not errorlevel 1 (
  start "" "%URL%"
  python -m http.server %PORT% --bind 127.0.0.1
  exit /b %errorlevel%
)

where py >nul 2>nul
if not errorlevel 1 (
  start "" "%URL%"
  py -m http.server %PORT% --bind 127.0.0.1
  exit /b %errorlevel%
)

echo [test] Python runtime not found.
echo [test] Install Python, or run a server manually from this folder.
exit /b 1
