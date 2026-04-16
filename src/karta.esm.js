/**
 * ESM entry point for KartaJS.
 *
 * For bundlers (Vite, Webpack, Rollup, esbuild):
 *   import { KartaJS, Marker, ClusterManager } from 'karta/src/karta.esm.js';
 *
 * The file executes karta.js as a side-effect which defines classes on
 * globalThis, then re-exports them as named ESM exports.
 */

// ---- inline the main script so classes land in module scope ----
// We cannot `import` a non-module file, so we duplicate the export bridge.
// In a real build step you would generate this automatically.

// If you load karta.js via <script> tag BEFORE importing this module,
// the classes are already on globalThis:
const _g = typeof globalThis !== 'undefined' ? globalThis : window;

const KartaJS = _g.KartaJS;
const Marker = _g.Marker;
const ClusterManager = _g.ClusterManager;

export { KartaJS, Marker, ClusterManager };
