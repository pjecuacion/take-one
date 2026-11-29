// The teleprompter: a small always-on-top window. The main window opens it and tells it when a
// take starts and stops; the "Take One Teleprompter" shortcut opens it on its own (R52). Its
// settings and window position are kept in two separate files.
import { BrowserWindow, dialog, ipcMain, screen } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { normalizeBounds, normalizePrompter } from '../shared/prompter-schema.js';
import { createJsonStore } from './json-store.js';
import { isTestMode, SRC_DIR } from './paths.js';

const MAX_SCRIPT_BYTES = 2 * 1024 * 1024;

/** Saved spot if it's still on a screen; otherwise top-centre of the main screen (under most webcams). */
function placeOnScreen(bounds) {
  const fits = (d) => bounds.x >= d.workArea.x && bounds.y >= d.workArea.y
    && bounds.x + 40 <= d.workArea.x + d.workArea.width && bounds.y + 40 <= d.workArea.y + d.workArea.height;
  if ('x' in bounds && screen.getAllDisplays().some(fits)) return bounds;
  const area = screen.getPrimaryDisplay().workArea;
  return { ...bounds, x: Math.round(area.x + (area.width - bounds.width) / 2), y: area.y + 8 };
}

async function askForScript(event) {
  if (isTestMode() && process.env.TAKEONE_TEST_SCRIPT) return process.env.TAKEONE_TEST_SCRIPT;
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: 'Open a script',
    properties: ['openFile'],
    filters: [{ name: 'Scripts', extensions: ['txt', 'md'] }],
  });
  return result.canceled ? null : result.filePaths[0] ?? null;
}

async function readScript(event) {
  const file = await askForScript(event);
  if (!file) return null;
  if ((await fs.stat(file)).size > MAX_SCRIPT_BYTES) throw new Error('That file is too big for a script.');
  return fs.readFile(file, 'utf8');
}

/**
 * getMainWindow() lets F9 pressed in the teleprompter start or stop the take in the main window.
 * hiddenFromCapture() says whether Take One's windows are being kept out of screen recordings.
 */
export function createPrompter(app, getMainWindow, hiddenFromCapture = () => false) {
  const dir = app.getPath('userData');
  const settings = createJsonStore(path.join(dir, 'prompter.json'), normalizePrompter);
  const place = createJsonStore(path.join(dir, 'prompter-window.json'), normalizeBounds);
  let win = null;
  let opening = null; // F8 pressed twice quickly must not open two windows

  /** focus: take the keyboard (on its own, R52). From Take One it stays with the main window (BUG-015). */
  function open({ focus = false } = {}) {
    if (win) return win.focus();
    opening ??= createWindow(focus).finally(() => { opening = null; });
    return opening;
  }

  async function createWindow(focus) {
    win = new BrowserWindow({
      ...placeOnScreen(await place.load()),
      minWidth: 320, minHeight: 140, frame: false, alwaysOnTop: true, show: false,
      title: 'Teleprompter', backgroundColor: '#000000', minimizable: false, maximizable: false,
      webPreferences: {
        preload: path.join(SRC_DIR, 'preload', 'prompter-preload.cjs'),
        contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false,
      },
    });
    win.setAlwaysOnTop(true, 'floating');
    win.setContentProtection(hiddenFromCapture()); // never in a screen recording
    win.setOpacity((await settings.load()).opacity);
    win.webContents.on('will-navigate', (e) => e.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.once('ready-to-show', () => (focus ? win.show() : win.showInactive()));
    win.on('close', () => place.saveSync(win.getBounds()));
    win.on('closed', () => { win = null; });
    return win.loadURL('app://take-one/renderer/prompter/index.html');
  }

  const close = () => win?.close();
  ipcMain.handle('prompter:toggle', () => (win ? close() : open()));
  ipcMain.on('prompter:recording', (_e, state) => win?.webContents.send('prompter:command', state));
  ipcMain.handle('prompter:load', () => settings.load());
  ipcMain.handle('prompter:save', (_e, value) => settings.save(value));
  ipcMain.handle('prompter:open-file', (event) => readScript(event));
  ipcMain.on('prompter:opacity', (_e, value) => win?.setOpacity(normalizePrompter({ opacity: value }).opacity));
  ipcMain.on('prompter:close', () => close());
  ipcMain.on('prompter:record', () => getMainWindow()?.webContents.send('app:press-record'));
  return { open, close, isOpen: () => Boolean(win) };
}
