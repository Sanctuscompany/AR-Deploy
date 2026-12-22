// Stands in for `ndarray-pixels` in the app's bundles (alias in vite.config.ts, ADR-0082). @gltf-transform/functions
// imports it for its own texture tools, and it runs `new Function` as soon as it loads, which the live CSP blocks: every
// 3D tool then failed to load. The app resizes textures with a canvas (modelOptimize.ts) and never calls these.
const unavailable = (): never => {
  throw new Error('ndarray-pixels is left out of this app (ADR-0082): resize textures with a canvas instead.')
}

export const getPixels = unavailable
export const savePixels = unavailable
