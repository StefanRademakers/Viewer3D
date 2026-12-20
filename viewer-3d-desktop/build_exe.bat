@echo off
setlocal

cd /d "%~dp0"

echo [desktop] Building full web viewer bundle...
call ..\viewer-3d\build_full.bat
if errorlevel 1 (
  echo [desktop] Web viewer build failed.
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [desktop] npm is not available in PATH.
  exit /b 1
)

if not exist node_modules (
  echo [desktop] Installing desktop dependencies...
  call npm install
  if errorlevel 1 (
    echo [desktop] npm install failed.
    exit /b 1
  )
)

echo [desktop] Syncing viewer assets into desktop app...
call npm run sync:viewer
if errorlevel 1 (
  echo [desktop] Asset sync failed.
  exit /b 1
)

echo [desktop] Building desktop executable with Tauri...
call npm run tauri:build
if errorlevel 1 (
  echo [desktop] Tauri build failed.
  exit /b 1
)

echo [desktop] Done.
echo [desktop] Check: %CD%\src-tauri\target\release

endlocal
exit /b 0
