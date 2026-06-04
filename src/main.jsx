/**
 * src/main.jsx — React application entry point
 *
 * This file is the module that Vite uses as its build entry point
 * (referenced by <script type="module" src="/main.jsx"> in index.html).
 *
 * Responsibilities:
 *   1. Import the bundled font CSS so Vite includes the font files in dist/
 *      (Space Mono and Syne are served locally — no Google Fonts network request)
 *   2. Mount the <ScientificCalculator /> component into the #root DOM element
 *
 * Font loading strategy:
 *   @fontsource packages ship pre-downloaded font files as npm modules.
 *   Importing a CSS file from these packages causes Vite to:
 *     a) Emit the woff2/woff font files into dist/assets/
 *     b) Emit a CSS file with @font-face declarations pointing to those assets
 *     c) Inject the CSS into the page at runtime
 *   This means the fonts work completely offline, with no external requests.
 *
 *   Space Mono weights used by the calculator:
 *     400 (regular) — display value, history, input fields, graph labels
 *     700 (bold)    — not explicitly used but included for completeness
 *
 *   Syne weights used by the calculator:
 *     400 (regular) — body text
 *     600 (semibold) — various labels
 *     700 (bold)    — tab labels, button text
 *     800 (extrabold) — "∑ Abac" title heading
 */

import React from 'react';
import ReactDOM from 'react-dom/client';

// Space Mono — monospaced font used for the display, inputs, and graph axis labels
import '@fontsource/space-mono';        // weight 400
import '@fontsource/space-mono/700.css'; // weight 700

// Syne — geometric sans-serif used for UI chrome, buttons, and labels
import '@fontsource/syne';              // weight 400
import '@fontsource/syne/600.css';      // weight 600
import '@fontsource/syne/700.css';      // weight 700
import '@fontsource/syne/800.css';      // weight 800

import ScientificCalculator from './scientific_calculator.jsx';

/**
 * Mount the app into the #root div defined in index.html.
 *
 * React.StrictMode wraps the tree to enable additional development warnings:
 *   - Detects components with unsafe lifecycle methods
 *   - Warns about deprecated API usage
 *   - Double-invokes functions in development to surface side-effect bugs
 * It has no effect in production builds.
 */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ScientificCalculator />
  </React.StrictMode>
);
