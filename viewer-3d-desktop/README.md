# viewer-3d-desktop

Separate Tauri desktop wrapper for `viewer-3d`.

This folder is isolated from the web build pipeline in `viewer-3d/`.

## Build EXE

From this folder:

```bat
build_exe.bat
```

What it does:

1. Builds web viewer bundle from `..\viewer-3d\build.bat`
2. Syncs bundle + `assets/` + `world/` into `viewer-3d-desktop/app/`
3. Runs Tauri build

Expected output binary location:

- `src-tauri\target\release\viewer_3d_desktop.exe`

## File Associations

Windows `.glb` association is configured in Tauri bundle settings.

After installing the built app (NSIS installer), double-clicking a `.glb` should:

1. Launch `Viewer3D Desktop`
2. Load that file directly in the embedded `<viewer-3d>`

## Notes

- Rust toolchain is required for Tauri builds.
- Desktop app uses embedded static frontend files from `app/`.
- Web project remains unchanged and can still be built independently.
- Windows app/taskbar/association icon is taken from `src-tauri/icons/icon.ico`.
