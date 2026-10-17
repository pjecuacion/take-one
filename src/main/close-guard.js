// Holds the window open on close until the page has saved its settings and any running take.
import { app, ipcMain } from 'electron';
import { waitForFinalizes } from './finalize-jobs.js';

const NO_ANSWER_MS = 5_000; // the page didn't acknowledge: close anyway

export function guardClose(win) {
  let allowed = false;
  let noAnswerTimer = null;

  const closeNow = () => {
    allowed = true;
    clearTimeout(noAnswerTimer);
    if (!win.isDestroyed()) win.close();
  };

  ipcMain.on('app:close-ack', (event) => {
    if (event.sender === win.webContents) clearTimeout(noAnswerTimer);
  });
  ipcMain.on('app:ready-to-quit', (event) => {
    if (event.sender === win.webContents) closeNow();
  });
  win.webContents.on('render-process-gone', () => { allowed = true; });

  win.on('close', (event) => {
    if (allowed) return;
    event.preventDefault();
    if (noAnswerTimer) return; // already asked
    win.webContents.send('app:closing');
    noAnswerTimer = setTimeout(closeNow, NO_ANSWER_MS);
  });

  win.on('closed', async () => {
    await waitForFinalizes();
    app.quit();
  });
}
