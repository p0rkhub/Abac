/**
 * electron/preload.js — Electron preload script
 *
 * Preload scripts run in the renderer process before the page loads, but
 * they have access to Node.js APIs (unlike the normal renderer JS which is
 * sandboxed by contextIsolation: true in main.js).
 *
 * The typical use of a preload script is to selectively expose Node.js or
 * Electron APIs to the renderer via contextBridge.exposeInMainWorld(),
 * keeping the renderer sandboxed while still allowing controlled IPC.
 *
 * This app (ScientificCalculator) performs all computation in the renderer
 * with pure JavaScript math — it does not need file system access, shell
 * commands, or any other native capabilities. Therefore this preload script
 * is intentionally empty.
 *
 * If native features are added in the future (e.g. saving history to a file,
 * reading from the clipboard, or sending system notifications), wire them up
 * here using the contextBridge pattern rather than enabling nodeIntegration.
 */
