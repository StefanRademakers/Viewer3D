# viewer-3d-desktop

Separate Tauri desktop wrapper for `viewer-3d`.

This folder is isolated from the web build pipeline in `viewer-3d/`.

## Build EXE

From this folder:

```bat
build_exe.bat
```

What it does:

1. Builds the full web viewer bundle from `..\viewer-3d\build_full.bat`
2. Syncs the full bundle + `assets/` + `world/` into `viewer-3d-desktop/app/`
3. Runs Tauri build

Expected output binary location:

- `src-tauri\target\release\viewer_3d_desktop.exe`

## File Associations

Windows mesh and splat file associations are configured in Tauri bundle settings.

After installing the built app (NSIS installer), double-clicking a supported asset such as `.glb`, `.fbx`, `.ply`, or `.spz` should:

1. Launch `Viewer3D Desktop`
2. Load that file directly in the embedded `<viewer-3d>`

## Notes

- Rust toolchain is required for Tauri builds.
- Desktop app uses embedded static frontend files from `app/`.
- Web project remains unchanged and can still be built independently.
- Windows app/taskbar/association icon is taken from `src-tauri/icons/icon.ico`.
