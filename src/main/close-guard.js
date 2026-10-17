// Holds the window open on close until the page has saved its settings and any running take.
import { ipcMain } from 'electron';

const NO_ANSWER_MS = 5_000; // the page didn't acknowledge: close anyway
const SAVE_LIMIT_MS = 10 * 60_000; // the page acknowledged but never finished: close anyway

export function guardClose(win) {
  let allowed = false;
  let timer = null;

  const closeNow = () => {
    allowed = true;
    clearTimeout(timer);
    if (!win.isDestroyed()) win.close();
  };
  const fromThisWindow = (event) => !win.isDestroyed() && event.sender === win.webContents;

  ipcMain.on('app:close-ack', (event) => {
    if (!fromThisWindow(event)) return;
    clearTimeout(timer);
    timer = setTimeout(closeNow, SAVE_LIMIT_MS);
  });
  ipcMain.on('app:ready-to-quit', (event) => {
    if (fromThisWindow(event)) closeNow();
  });
  win.webContents.on('render-process-gone', () => { allowed = true; });

  win.on('close', (event) => {
    if (allowed) return;
    event.preventDefault();
    if (timer) return; // already asked; waiting for the page
    win.webContents.send('app:closing');
    timer = setTimeout(closeNow, NO_ANSWER_MS);
  });
}
