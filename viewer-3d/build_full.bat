@echo off
setlocal

cd /d "%~dp0"

if not exist package.json (
  echo [build] package.json not found. Run this from viewer-3d/build_full.bat.
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [build] npm is not available in PATH.
  exit /b 1
)

if not exist node_modules (
  echo [build] Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo [build] npm install failed.
    exit /b 1
  )
)

echo [build] Building full bundle dist/viewer-3d-full.v0.1.0.js ...
call npm run build:full
if errorlevel 1 (
  echo [build] Full build failed.
  exit /b 1
)

echo [build] Done.
echo [build] Output: %CD%\dist\viewer-3d-full.v0.1.0.js

endlocal
exit /b 0
