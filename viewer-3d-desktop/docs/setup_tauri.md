# Setup Tauri For A React + TypeScript Desktop App

This document is written for an AI agent. It explains how to create a Tauri desktop project like this one, but starting from a plain React + TypeScript frontend instead of the current viewer-specific app.

The target outcome is:

- a React + TypeScript web app
- a Tauri v2 desktop wrapper
- a Windows installer built with NSIS
- a structure where the built frontend is copied or emitted into `app/`

## Target Project Shape

Use this layout:

```text
project-root/
  app/                  # built frontend files consumed by Tauri
  app-template/         # optional source/frontend workspace
  docs/
  scripts/
  src-tauri/
  build_exe.bat
  package.json
  README.md
```

For a simpler project, the frontend source can live directly in `app-template/` and build into `../app`.

## Required Tooling

Install these first:

- Node.js LTS
- npm
- Rust via `rustup`
- Microsoft Visual Studio C++ build tools on Windows
- WebView2 runtime on Windows if it is not already present

Recommended verification commands:

```powershell
node -v
npm -v
rustc -V
cargo -V
```

## Create The React Frontend

Use Vite with React and TypeScript.

From the project root:

```powershell
npm create vite@latest app-template -- --template react-ts
cd app-template
npm install
```

Update the frontend build so it emits static files into the repository-level `app/` folder.

Example `app-template/vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "../app",
    emptyOutDir: true,
  },
});
```

Build test:

```powershell
cd app-template
npm run build
```

After this, `app/index.html` should exist.

## Create The Tauri Wrapper

From the project root, create a small package for Tauri CLI usage:

```json
{
  "name": "my-desktop-app",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "frontend:build": "npm --prefix app-template run build",
    "tauri:dev": "tauri dev",
    "tauri:build": "tauri build"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.0.0"
  }
}
```

Then install:

```powershell
npm install
```

Initialize Tauri:

```powershell
npx tauri init
```

If the initializer asks for the frontend build path, use `../app`.

## Configure `src-tauri/tauri.conf.json`

Use a config shaped like this:

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "My Desktop App",
  "version": "0.1.0",
  "identifier": "com.example.mydesktopapp",
  "build": {
    "beforeDevCommand": "npm run frontend:build",
    "beforeBuildCommand": "npm run frontend:build",
    "frontendDist": "../app"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "My Desktop App",
        "width": 1440,
        "height": 900,
        "minWidth": 960,
        "minHeight": 640,
        "resizable": true
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": ["nsis"],
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/256x256.png",
      "icons/icon.png",
      "icons/icon.ico"
    ],
    "windows": {
      "nsis": {
        "installMode": "perMachine"
      }
    }
  }
}
```

Notes:

- `frontendDist` must point at the built static files, not the React source.
- `beforeBuildCommand` should build the frontend every time before packaging.
- `targets: ["nsis"]` is what produces a Windows installer.
- If per-machine install is not wanted, remove `installMode` or change it.

## Configure `src-tauri/Cargo.toml`

Minimal example:

```toml
[package]
name = "my_desktop_app"
version = "0.1.0"
description = "My Desktop App"
authors = ["Your Team"]
edition = "2021"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }

[profile.release]
panic = "abort"
codegen-units = 1
lto = true
opt-level = "s"
strip = true
```

Those release settings are optional, but they match the general pattern used in this repository and reduce binary size.

## Minimal Frontend Expectations

The React app only needs to produce a static build. A default Vite React + TypeScript app is enough.

Example `app-template/src/main.tsx` can remain standard:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

Tauri will load the built `app/index.html` into the native desktop window.

## Dev Workflow

Use this when iterating:

```powershell
npm run tauri:dev
```

Because `beforeDevCommand` runs first, the frontend is rebuilt before the Tauri shell starts.

If you want a true hot-reload frontend dev server instead, that is a different setup. This document intentionally mirrors this repository's simpler static-build approach.

## Build The Desktop App

From the project root:

```powershell
npm run tauri:build
```

Important output locations:

- EXE: `src-tauri\target\release\my_desktop_app.exe`
- NSIS installer: `src-tauri\target\release\bundle\nsis\`

The installer filename usually includes the app name, version, architecture, and `setup`.

## Add A Convenience Build Script

For Windows, create `build_exe.bat`:

```bat
@echo off
setlocal

cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo [desktop] npm is not available in PATH.
  exit /b 1
)

if not exist node_modules (
  echo [desktop] Installing root dependencies...
  call npm install
  if errorlevel 1 (
    echo [desktop] npm install failed.
    exit /b 1
  )
)

if not exist app-template\node_modules (
  echo [desktop] Installing frontend dependencies...
  call npm --prefix app-template install
  if errorlevel 1 (
    echo [desktop] Frontend npm install failed.
    exit /b 1
  )
)

echo [desktop] Building installer with Tauri...
call npm run tauri:build
if errorlevel 1 (
  echo [desktop] Tauri build failed.
  exit /b 1
)

echo [desktop] Done.
echo [desktop] Check: %CD%\src-tauri\target\release\bundle\nsis

endlocal
exit /b 0
```

This is a good default for an AI agent because it gives one stable command to run for packaging.

## Icons

Place generated icons in `src-tauri/icons/`.

At minimum, keep these paths valid if they are referenced by `tauri.conf.json`:

- `src-tauri/icons/32x32.png`
- `src-tauri/icons/128x128.png`
- `src-tauri/icons/256x256.png`
- `src-tauri/icons/icon.png`
- `src-tauri/icons/icon.ico`

If needed, generate them with Tauri:

```powershell
npx tauri icon path\to\source-image.png
```

## What An AI Agent Should Actually Do

When asked to set up a new desktop app like this, follow this order:

1. Create a React + TypeScript frontend with Vite in `app-template/`.
2. Configure Vite to build into `../app`.
3. Create the root `package.json` with `tauri:dev`, `tauri:build`, and `frontend:build`.
4. Install `@tauri-apps/cli`.
5. Initialize Tauri into `src-tauri/`.
6. Edit `src-tauri/tauri.conf.json` so `frontendDist` is `../app` and bundle target is `nsis`.
7. Add or generate icons in `src-tauri/icons/`.
8. Run `npm run tauri:build`.
9. Verify the installer exists under `src-tauri\target\release\bundle\nsis\`.

## Common Failure Points

- `app/` is missing because the React build was never run.
- `frontendDist` points to source files instead of built files.
- Rust is not installed, so Tauri cannot compile.
- Windows build tools are missing.
- icon paths listed in `tauri.conf.json` do not exist.
- the frontend build works alone, but `beforeBuildCommand` uses the wrong path or wrong npm prefix.

## Expected Deliverable

For a successful setup, the repository should support:

```powershell
npm run tauri:dev
npm run tauri:build
build_exe.bat
```

And the final installer should be located in:

```text
src-tauri\target\release\bundle\nsis\
```
