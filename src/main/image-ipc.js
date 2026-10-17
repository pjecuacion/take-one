// IPC for picking an overlay image. Tests can skip the dialog with TAKEONE_TEST_IMAGE.
import { BrowserWindow, dialog, ipcMain } from 'electron';
import { isTestMode } from './paths.js';
import { importImage } from './images.js';

async function askForImage(event) {
  if (isTestMode() && process.env.TAKEONE_TEST_IMAGE) return process.env.TAKEONE_TEST_IMAGE;
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: 'Pick a picture for the overlay',
    properties: ['openFile'],
    filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
  });
  return result.canceled ? null : result.filePaths[0];
}

export function registerImageIpc(imagesDir) {
  ipcMain.handle('images:pick', async (event) => {
    const file = await askForImage(event);
    return file ? importImage(file, imagesDir) : null;
  });
}
