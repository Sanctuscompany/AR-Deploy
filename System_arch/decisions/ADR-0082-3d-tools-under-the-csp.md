# ADR-0082: The 3D tools run under the enforced CSP; no reload over unsaved work
- **Status:** Accepted (owner 2026-12-22)
- **Date:** 2026-12-22
- **Affects:** design/20-deployment.md, vite.config.ts, ADR-0076 (its check did not cover the model optimiser), ADR-0038, ADR-0039, ADR-0058

## Context
The CSP enforced on 2026-11-14 (ADR-0076) has no `'unsafe-eval'`. `@gltf-transform/functions` imports `ndarray-pixels`, whose dependency `cwise-compiler` runs `new Function` while loading. So on the live site the USDZ builder, the GLB optimizer, the measurement and "Fix the scale" all failed to load. For the USDZ builder, Vite's `vite:preloadError` was taken for an outdated build and the page reloaded, losing the unsaved product (client report 2026-12-22). The browser tests use the dev server, which sends no CSP, so they passed.

## Decision
1. `ndarray-pixels` is replaced by a stub in every bundle (`resolve.alias` in `vite.config.ts`). The app never used it: textures are resized with a canvas.
2. `src/app/newBuildReload.ts`: the reload after a failed import is skipped when any screen guards unsaved work (it asks the existing `beforeunload` listeners). "Build from GLB" then says that the converter could not load.
3. `vite preview` sends the enforced CSP from `vercel.json`, and `npm run test:csp` runs the 3D tools on a production build under it, also in CI.

## Consequences
- Good: the CSP stays as strict as before; nothing typed is lost when code cannot load.
- Trade-off: glTF-Transform's own texture functions (`textureCompress` without an encoder, `textureResize`) throw in this app. Use the canvas resizer.
- Trade-off: GLBs uploaded between 2026-11-14 and the release of this fix were stored as uploaded: not made lighter and without the scale step. They need a new upload.

## Alternatives rejected
- Allow `'unsafe-eval'`: weakens the protection against injected scripts on every page for code the app does not use.
- Replace glTF-Transform: a large change for one unused import.
