# Splat Integration Plan

This repository now has two web build paths:

- `viewer-3d` mesh bundle: `dist/viewer-3d.v0.1.0.js`
- `viewer-3d` full bundle: `dist/viewer-3d-full.v0.1.0.js`

The mesh bundle remains the default for online embedding where bundle size matters.
The full bundle is the integration target for optional Spark-based Gaussian splat support and is the bundle consumed by `viewer-3d-desktop`.

## Goals

- Keep the default web viewer small and focused on mesh assets (`.glb`, `.gltf`, `.fbx`).
- Add splat support without forcing Spark and related overhead into the default web bundle.
- Let the desktop wrapper always ship the richer bundle and register mesh + splat file types.

## Recommended Runtime Shape

Split asset handling into backends behind a shared viewer shell.

Suggested model:

```ts
type AssetBackend = "mesh" | "splat";

type LoadedAsset = {
  backend: AssetBackend;
  root: Object3D;
  fitTarget?: Object3D;
  dispose?: () => void;
  capabilities: {
    renderModes: boolean;
    animations: boolean;
    outliner: boolean;
    textureInfo: boolean;
  };
};
```

The viewer shell should continue to own:

- custom element lifecycle
- renderer/camera/controls
- environment/background UI
- status/loading/error state
- desktop thumbnail capture flow

Backends should own:

- file loading
- object creation and disposal
- capability reporting
- backend-specific metadata extraction

## Phase 1

- Done: create separate mesh and full build targets.
- Done: route desktop packaging to the full build.
- Done: register mesh and splat desktop file associations.

## Phase 2

Add Spark into the full build only.

- Add Spark dependency to `viewer-3d`.
- Create `src/loaders/loadSplatAsset.ts`.
- Restrict Spark imports to `src/index-full.ts` and modules that are only reachable from that entrypoint.
- Detect splat extensions: `.ply`, `.spz`, `.splat`, `.ksplat`, `.sog`.

## Phase 3

Refactor the viewer runtime around asset capabilities.

- Convert `loader.ts` into mesh-specific loading.
- Introduce a backend-neutral loaded asset type.
- Hide unsupported UI for splat assets:
  - render modes
  - mesh animation list
  - mesh texture stats
- Keep shared navigation and framing behavior.

## Phase 4

Desktop polish for splats.

- Verify file-open path for local splat assets in Tauri.
- Add fallback messaging when a full-build feature is unavailable.
- Add sample splat assets for desktop/manual QA if licensing permits.

## Risks

- Spark introduces build/runtime overhead and may require bundler adjustments.
- Some current mesh-specific UI will need capability gating to avoid invalid states.
- Camera fitting and info panels may need splat-specific implementations.

## Success Criteria

- Default web embeds continue using the smaller mesh bundle.
- Full bundle loads both mesh and splat assets.
- Desktop uses the full bundle and opens registered mesh/splat file types directly.
