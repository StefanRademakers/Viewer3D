# AI Agent Guide: Online Viewer Using `viewer-3d-full.v0.1.0.js`

This document is written for an AI coding agent that needs to build or maintain an online viewer using the full Viewer3D bundle.

## Goal

Use the existing `viewer-3d-full.v0.1.0.js` bundle to build a browser-based viewer that supports every asset format currently handled by the full build.

## Supported Asset Formats

The full bundle supports two asset families:

- Mesh assets
  - `.glb`
  - `.gltf`
  - `.fbx`
- Gaussian splat assets
  - `.ply`
  - `.spz`
  - `.splat`
  - `.ksplat`
  - `.sog`

Important:

- The smaller `viewer-3d.v0.1.0.js` bundle supports mesh assets only.
- The full bundle adds Spark-based splat support.
- Use the full bundle when the product requirement says "all supported formats".

## Runtime Behavior Differences

The same `<viewer-3d>` custom element is used for both bundles, but splat assets have reduced capabilities compared with mesh assets.

For splat assets:

- render modes are disabled
- animations are disabled
- outliner is disabled
- texture info is disabled
- the viewer switches to splat-oriented navigation behavior internally

Do not design product logic that assumes those mesh-only panels/features will exist for every loaded asset.

## AI Agent Requirements

If you are building an online viewer around the full bundle, follow these rules:

1. Always load `viewer-3d-full.v0.1.0.js`, not the mesh-only bundle.
2. Treat the viewer as the source of rendering truth. Do not add a second renderer unless there is a hard requirement.
3. Pass the asset URL through the `src` attribute.
4. If the asset URL is a `blob:` URL or another extension-less URL, also set `src-file-type`.
5. Handle both mesh and splat assets through the same component instance.
6. Do not assume animation controls, render-mode controls, outliner data, or texture metadata are available for splats.
7. Use the viewer's thumbnail APIs for snapshots:
   - `captureThumbnail(...)`
   - `captureThumbnailDataUrl(...)`

## Minimum Embed

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Viewer3D Online</title>
    <script src="/viewer-3d-full.v0.1.0.js"></script>
    <style>
      html, body {
        margin: 0;
        height: 100%;
        background: #111;
      }

      main {
        width: 100%;
        height: 100%;
        display: grid;
      }

      viewer-3d {
        width: 100%;
        height: 100%;
      }
    </style>
  </head>
  <body>
    <main>
      <viewer-3d
        id="viewer"
        ui="full"
        src="/assets/example.spz"
        src-file-type="spz"
        background-mode="gradient"
        background-blur="0.8"
        env-strength="1"
        env-ambient="0"
        env-rotation="0">
      </viewer-3d>
    </main>
  </body>
</html>
```

## Startup Snapshot

The component currently does not expose a public "loaded" event or `load()` promise.

The reliable approach with the current implementation is:

1. wait until the component exists
2. wait until the internal status element reports `data-state="ready"`
3. call `captureThumbnail(...)` or `captureThumbnailDataUrl(...)`

Example:

```html
<script>
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function waitForViewerReady(viewer, timeoutMs = 15000) {
    const start = performance.now();

    while (performance.now() - start < timeoutMs) {
      const status = viewer.shadowRoot?.querySelector(".status");
      const state = status?.getAttribute("data-state");

      if (state === "ready") {
        await new Promise((resolve) => requestAnimationFrame(() => resolve()));
        return;
      }

      if (state === "error") {
        const message = status?.textContent?.trim() || "Viewer failed to load.";
        throw new Error(message);
      }

      await sleep(50);
    }

    throw new Error("Timed out waiting for viewer readiness.");
  }

  async function captureStartSnapshot() {
    const viewer = document.getElementById("viewer");
    await waitForViewerReady(viewer);

    const blob = await viewer.captureThumbnail({
      width: 1280,
      height: 720,
      type: "image/png",
      quality: 0.92
    });

    const url = URL.createObjectURL(blob);
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Initial viewer snapshot";
    img.style.cssText = "position:fixed;right:16px;bottom:16px;width:240px;border:1px solid #444;background:#000";
    document.body.appendChild(img);

    return blob;
  }

  captureStartSnapshot().catch((error) => {
    console.error("Snapshot failed:", error);
  });
</script>
```

## Blob URL Example

If the asset is uploaded by the user and converted into a `blob:` URL, pass the file type explicitly.

```html
<script>
  async function loadUploadedFile(file) {
    const viewer = document.getElementById("viewer");
    const objectUrl = URL.createObjectURL(file);
    const extension = file.name.split(".").pop()?.toLowerCase() || "";

    viewer.setAttribute("src-file-type", extension);
    viewer.setAttribute("src", objectUrl);

    await waitForViewerReady(viewer);
  }
</script>
```

## Recommended Product Rules

- Show one upload/open flow for all supported formats.
- Detect the file extension client-side and map it into `src-file-type` when needed.
- Keep the UI resilient when splat-specific capability reductions hide mesh-only features.
- If the product needs a preview card or share image, generate it using the startup snapshot flow above.
- If you need deterministic thumbnails, set the desired viewer attributes before waiting for ready.

## Suggested Future API Improvement

If an agent is allowed to improve the viewer API, the cleanest enhancement would be to add a public `viewer-ready` event or a public `load(src)` method that resolves when the asset is fully loaded. That would remove the need to inspect `shadowRoot` status state from application code.
