# About Viewer3D

This repository contains a 3D model viewer system built around a reusable web component and a desktop app wrapper.

## Projects

- `viewer-3d/`: standalone `<viewer-3d>` custom element (TypeScript + Three.js), bundled as a single IIFE file.
- `viewer-3d-desktop/`: Tauri desktop app that embeds the web viewer and adds native file handling for `.glb`.

## What It Does

The viewer loads GLB models and provides:

- Orbit navigation with Blender-style middle-mouse behavior (`MMB` rotate, `Shift+MMB` pan, `Ctrl+MMB` zoom).
- Camera framing and reset/home view.
- Render modes: `original`, `unlit`, `normals`, `wireframe`.
- Environment lighting from HDR/EXR with PMREM conversion and cache.
- Background modes (`gradient` or `hdri`) with blur control.
- Outliner panel (tree, select, frame object, show/hide object).
- Animation panel (play clips, stop active clip).
- Info panel with model stats and texture list.
- Thumbnail capture APIs:
  - `captureThumbnail(...)` returns a `Blob`
  - `captureThumbnailDataUrl(...)` returns a data URL string

## Web Component API

Observed attributes include:

- `src`
- `ui`
- `toolbar-side`
- `toolbar-vertical`
- `render-mode`
- `auto-rotate`
- `view-helper`
- `background-mode`
- `background-blur`
- `env`
- `env-src`
- `env-options`
- `env-strength`
- `env-ambient`
- `env-rotation`

The component is registered in `viewer-3d/src/index.ts` as `viewer-3d`.

## Architecture Summary

`viewer-3d/src/` is split by responsibility:

- `Viewer3DElement.ts`: custom element lifecycle, UI, attributes, state, model/environment application, panels, thumbnail export.
- `scene.ts`: renderer, camera, controls, animation loop, optional axis view-helper overlay.
- `controls.ts`: OrbitControls tuning and pointer mappings.
- `loader.ts`: GLTF/GLB loading.
- `environment.ts`: EXR/HDR loading + PMREM map generation + environment cache.
- `fit.ts`: camera fit-to-object math.
- `types.ts`: shared interfaces and type definitions.

## Desktop Wrapper (Tauri)

The desktop app copies built web assets into `viewer-3d-desktop/app/` via `scripts/sync-viewer-assets.mjs`, then serves them with Tauri.

Native commands in `src-tauri/src/main.rs`:

- `read_file_base64(path)`: read model bytes for opening external `.glb` files.
- `save_thumbnail_next_to_model(model_path, image_base64, extension)`: save snapshot near the source model (png/jpg/jpeg/webp).

Desktop behavior:

- Supports `.glb` file association (configured in `tauri.conf.json`).
- If launched with a `.glb` path, dispatches `viewer3d-open-file` and loads that file directly.
- In the frontend template, `Ctrl+P` captures and saves a PNG thumbnail next to the opened model.

## Build Flow

- Web bundle:
  - Run `viewer-3d/build.bat`
  - Output: `viewer-3d/dist/viewer-3d.v0.1.0.js`
- Desktop build:
  - Run `viewer-3d-desktop/build_exe.bat`
  - Rebuilds web viewer, syncs assets, then runs Tauri build.

## Intended Use

This codebase is structured to keep the web viewer reusable and embeddable while enabling a native desktop experience for local model inspection and quick thumbnail generation.
