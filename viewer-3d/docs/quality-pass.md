# Code Quality Pass (2026-03-02)

Scope: `viewer-3d` component project only.

## What Was Cleaned

- Removed duplicate CSS rules for number input spinner reset in `Viewer3DElement.ts`.
- Fixed UI glyph encoding issues in template (`close` and `dropdown` symbols now HTML entities).
- Wired `--viewer-radius` into the component root style so external CSS can control rounding.
- Hardened status rendering:
  - replaced `innerHTML` status writes with safe `textContent` + explicit `<small>` details node.
- Tightened environment option parsing:
  - rejects empty `id`/`hdr` values after trimming.
- Improved accessibility state sync:
  - `env-select-btn` now keeps `aria-expanded` in sync with open/close state.
- Improved HDRI cache reliability:
  - failed environment map loads now clear cache entry so retries can succeed.

## Current Structure Notes

- `Viewer3DElement.ts` remains the largest file and still combines:
  - shadow template/CSS
  - UI event wiring
  - attribute reflection
  - render mode switching
  - model lifecycle
- This is functional, but future cleanup should split this file by concern.

## Suggested Next Refactor (No Behavior Change)

1. Move template + CSS string to `ui-template.ts`.
2. Move env panel logic to `env-ui.ts`.
3. Move render mode material switching to `render-modes.ts`.
4. Keep `Viewer3DElement.ts` as orchestration + public API only.

## Verification

- Rebuild and run `test.bat` after each cleanup.
- Keep performance constraints from `docs/performace.md` as non-negotiable.
