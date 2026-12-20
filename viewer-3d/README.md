# viewer-3d

Standalone `<viewer-3d>` custom element project. This folder is isolated and does not change live `index.php` or `view.php`.

## Build And Test

From `viewer-3d/`:

```bash
build.bat
```

Produces:

- `dist/viewer-3d.v0.1.0.js` (mesh-focused web bundle, minified, Three.js included, no runtime CDN imports)

For the future desktop/full build path:

```bash
build_full.bat
```

Produces:

- `dist/viewer-3d-full.v0.1.0.js` (full bundle with mesh + Spark-based splat support)

For an unminified debug bundle:

```bash
npm run build:mesh:debug
```

For local testing:

```bash
test.bat
```

This rebuilds and starts a local HTTP server at `http://localhost:4173/test.html`.

## Architecture

Source modules in `src/`:

- `index.ts`: element registration.
- `index-full.ts`: full-build registration and Spark splat support bootstrap.
- `Viewer3DElement.ts`: web component, attributes, UI, loading/error state, render mode switching.
- `scene.ts`: renderer/camera/controls setup, main render loop, view-helper overlay.
- `CustomViewHelper.ts`: clickable axis widget.
- `loader.ts`: mesh loading plus backend dispatch.
- `splatSupport.ts`: Spark-backed splat loader for the full build.
- `environment.ts`: HDR/EXR loading + PMREM generation + cache.
- `fit.ts`: camera fit-to-object logic.
- `types.ts`: shared types and `SceneBundle` interface.

## Public Element API

- `src`: URL to a mesh or supported splat asset.
- `src-file-type`: optional extension hint for blob/object URLs such as `glb`, `fbx`, `spz`, `splat`, or `ksplat`.
- `ui="minimal|full"`: minimal/headless vs built-in toolbar UI.
- `toolbar-side="left|right"`: toolbar position in full UI (right places it under the view-helper).
- `toolbar-vertical="top|center"`: toolbar vertical alignment in full UI.
- `render-mode="original|unlit|normals|wireframe"`: active render mode.
- `auto-rotate="true|false"`: idle orbit auto-rotation.
- `view-helper="true|false"`: top-right axis helper visibility (full UI only).
- `env-options`: JSON array of HDRI options.
- `env`: selected HDRI `id` from `env-options`.
- `env-src`: direct HDRI URL override (`.hdr`/`.exr`).
- `env-strength`: environment intensity (`0..4`).
- `env-ambient`: additional ambient light intensity (`0..4`, default `0`).
- `env-rotation`: environment Y rotation in degrees (`-180..180`).

## Embed In A Site

Include the bundle on your page:

```html
<script src="/path/to/dist/viewer-3d.v0.1.0.js"></script>
```

If you need the heavier feature-complete build path, include:

```html
<script src="/path/to/dist/viewer-3d-full.v0.1.0.js"></script>
```

The full bundle adds splat loading for `.ply`, `.spz`, `.splat`, `.ksplat`, and `.sog`.

Minimal viewer:

```html
<viewer-3d
  src="/assets/model.glb"
  ui="minimal"
  style="width:640px;height:420px">
</viewer-3d>
```

Full viewer with environment options:

```html
<viewer-3d
  src="./assets/suzanne.glb"
  ui="full"
  render-mode="original"
  background-blur="0.9"
  env="studio"
  env-strength="1"
  env-rotation="0"
  env-options='[
    {"id":"studio","label":"Studio","hdr":"./world/studio.exr","preview":"./world/studio.webp"},
    {"id":"night","label":"Night","hdr":"./world/night.exr","preview":"./world/night.webp"},
    {"id":"city","label":"City","hdr":"./world/city.exr","preview":"./world/city.webp"},
    {"id":"courtyard","label":"Courtyard","hdr":"./world/courtyard.exr","preview":"./world/courtyard.webp"},
    {"id":"forest","label":"Forest","hdr":"./world/forest.exr","preview":"./world/forest.webp"},
    {"id":"interior","label":"Interior","hdr":"./world/interior.exr","preview":"./world/interior.webp"},
    {"id":"sunrise","label":"Sunrise","hdr":"./world/sunrise.exr","preview":"./world/sunrise.webp"},
    {"id":"sunset","label":"Sunset","hdr":"./world/sunset.exr","preview":"./world/sunset.webp"}
  ]'
  style="width:100%;height:600px">
</viewer-3d>
```

Notes:

- `src` is required to render an asset.
- `src-file-type` is useful when `src` is a `blob:` URL and the extension would otherwise be lost.
- `env-options` can use `.exr` or `.hdr` for `hdr`.
- `preview` is optional, but recommended for the env thumbnail grid.
- In `background-mode="hdri"`, the selected environment is also used as blurred background.

Capture a thumbnail from the current view:

```html
<script>
  const viewer = document.querySelector("viewer-3d");

  // Blob export (recommended)
  const blob = await viewer.captureThumbnail({
    width: 512,
    height: 512,
    type: "image/jpeg",
    quality: 0.9
  });

  // Data URL export
  const dataUrl = viewer.captureThumbnailDataUrl({
    width: 512,
    height: 512,
    type: "image/webp",
    quality: 0.9
  });
</script>
```

## Styling

Style via `viewer-3d.css` (or your own stylesheet):

- CSS variables on `viewer-3d`:
  - `--viewer-bg`
  - `--viewer-border`
  - `--viewer-text`
  - `--viewer-muted`
  - `--viewer-radius`
- Shadow parts:
  - `::part(root)`
  - `::part(canvas)`
  - `::part(toolbar)`
  - `::part(button)`
  - `::part(button-home)`
  - `::part(button-env)`
  - `::part(button-mode-trigger)`
  - `::part(mode-menu)`
  - `::part(env-panel)`
  - `::part(status)`

## Integration Notes (Later)

1. Include `dist/viewer-3d.v0.1.0.js` on the target page.
2. Replace existing viewer container with `<viewer-3d src="..."></viewer-3d>`.
3. Keep the future asset-grid project separate and drive `src` from that grid.
