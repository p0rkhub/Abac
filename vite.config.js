/**
 * vite.config.js — Vite build and dev server configuration
 *
 * Vite is the bundler and dev server for the React renderer process.
 * This config is consumed both by `npm run dev` (dev server) and
 * `npm run build` (production bundle).
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // ---------------------------------------------------------------------------
  // Plugins
  // ---------------------------------------------------------------------------

  plugins: [
    /**
     * @vitejs/plugin-react
     *
     * Enables JSX transformation and React Fast Refresh (hot-module replacement
     * for React components during development). Without this plugin, .jsx files
     * would not compile and React state would be lost on every file save.
     */
    react(),
  ],

  // ---------------------------------------------------------------------------
  // Base URL
  // ---------------------------------------------------------------------------

  /**
   * base: './'
   *
   * CRITICAL for Electron production builds.
   *
   * By default Vite sets base to '/', which produces absolute asset paths like:
   *   <script src="/assets/index-abc123.js">
   *
   * In a browser served over HTTP, '/' resolves to the server root — that works.
   * In Electron, the production build loads via file:// protocol, where '/' resolves
   * to the filesystem root (C:\), not the dist/ folder. This causes a blank white
   * window because none of the assets can be found.
   *
   * Setting base to './' produces relative paths:
   *   <script src="./assets/index-abc123.js">
   *
   * Relative paths work correctly under file:// because they resolve relative to
   * the location of index.html, which is in dist/.
   */
  base: './',

  // ---------------------------------------------------------------------------
  // Project root
  // ---------------------------------------------------------------------------

  /**
   * root: 'src'
   *
   * Tells Vite that the project root (where index.html lives) is the src/
   * directory rather than the repo root. This means:
   *   - Vite looks for src/index.html as the entry HTML
   *   - Import paths in src/ files don't need a leading 'src/' segment
   *   - The dev server serves files relative to src/
   */
  root: 'src',

  // ---------------------------------------------------------------------------
  // Build output
  // ---------------------------------------------------------------------------

  build: {
    /**
     * outDir: '../dist'
     *
     * Output directory for the production bundle, relative to `root` (src/).
     * '../dist' resolves to the repo root's dist/ folder.
     * electron/main.js references this as '../dist/index.html'.
     */
    outDir: '../dist',

    /**
     * emptyOutDir: true
     *
     * Clears the dist/ folder before each build so stale files from previous
     * builds don't accumulate. Without this, old hashed JS/CSS chunks would
     * remain in dist/ and potentially be loaded incorrectly.
     */
    emptyOutDir: true,
  },

  // ---------------------------------------------------------------------------
  // Dev server
  // ---------------------------------------------------------------------------

  server: {
    /**
     * port: 5173
     *
     * Fixed port for the development server. electron/main.js hardcodes
     * 'http://localhost:5173' as the dev URL, so changing this here requires
     * a matching change there.
     */
    port: 5173,
  },
});
