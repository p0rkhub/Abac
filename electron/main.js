/**
 * electron/main.js — Electron main process
 *
 * This is the Node.js entry point that Electron runs directly (not in the
 * browser sandbox). It is responsible for:
 *   1. Creating the native BrowserWindow (the OS window chrome)
 *   2. Loading the correct URL — the Vite dev server in development,
 *      or the built index.html file in production
 *   3. Handling the application lifecycle (quit when all windows close)
 *
 * This file must be listed as "main" in package.json so Electron knows
 * where to start.
 */

const { app, BrowserWindow } = require('electron');
const path = require('path');

/**
 * isDev — true when running via `npm run dev` (NODE_ENV=development).
 *
 * In dev mode the renderer loads from the Vite dev server (hot-reload).
 * In production it loads from the pre-built dist/index.html file.
 */
const isDev = process.env.NODE_ENV === 'development';

/**
 * createWindow — creates and configures the main application window.
 *
 * Window dimensions are chosen to comfortably fit the calculator card
 * (max-width 540px) plus padding, with a minimum size to prevent the
 * layout from collapsing.
 *
 * Security settings:
 *   contextIsolation: true  — renderer JS cannot access Node.js APIs directly;
 *                             all Node access must go through the preload script
 *   nodeIntegration: false  — Node.js is not available in the renderer process;
 *                             this is the secure default since Electron 12
 *   preload                 — path to preload.js, which runs in the renderer
 *                             context before the page loads (currently empty)
 */
function createWindow() {
  const win = new BrowserWindow({
    width: 600,       // initial window width in pixels
    height: 820,      // initial window height in pixels
    minWidth: 540,    // prevents the calculator layout from becoming too narrow
    minHeight: 700,   // prevents tabs and buttons from being clipped
    title: 'Abac — Scientific Calculator',
    icon: path.join(__dirname, '../public/icon.ico'), // taskbar + title bar icon
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    // Development: load from Vite dev server for hot-module replacement.
    // The port must match server.port in vite.config.js (5173).
    win.loadURL('http://localhost:5173');
  } else {
    // Production: load the statically built index.html from the dist/ folder.
    // path.join(__dirname, '../dist/index.html') resolves correctly whether
    // the app is run directly or packaged into a portable exe by electron-builder.
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// ---------------------------------------------------------------------------
// Application lifecycle
// ---------------------------------------------------------------------------

// whenReady fires after Electron has finished initializing and is ready to
// create browser windows. On macOS this can fire before or after `open-file`.
app.whenReady().then(createWindow);

// On Windows and Linux, closing all windows should quit the app.
// (On macOS the convention is to keep the app running without any windows,
// but this app doesn't follow that convention for simplicity.)
app.on('window-all-closed', () => app.quit());
