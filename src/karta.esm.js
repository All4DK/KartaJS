/**
 * ESM entry point for KartaJS.
 *
 * For bundlers (Vite, Webpack, Rollup, esbuild):
 *   import { KartaJS, Marker, ClusterManager } from 'karta/src/karta.esm.js';
 *
 * The file executes karta.js as a side-effect which defines classes on
 * globalThis, then re-exports them as named ESM exports.
 */

// Execute karta.js for its side effect (it exposes classes on globalThis,
// and also works as CommonJS when bundled/required).
// Исполняем karta.js ради побочного эффекта (он публикует классы в globalThis
// и также работает как CommonJS при сборке/require).
import './karta.js';

const _g = typeof globalThis !== 'undefined' ? globalThis : window;

const KartaJS = _g.KartaJS;
const Marker = _g.Marker;
const ClusterManager = _g.ClusterManager;

export { KartaJS, Marker, ClusterManager };
