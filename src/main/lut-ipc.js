// IPC for your own colour filters (.cube LUTs). Tests can skip the dialog with TAKEONE_TEST_LUT.
import { BrowserWindow, dialog, ipcMain } from 'electron';
import { isTestMode } from './paths.js';
import { importLut, readLut } from './luts.js';

async function askForLut(event) {
  if (isTestMode() && process.env.TAKEONE_TEST_LUT) return process.env.TAKEONE_TEST_LUT;
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: 'Add a LUT file (colour filter)',
    properties: ['openFile'],
    filters: [{ name: '3D LUT', extensions: ['cube'] }],
  });
  return result.canceled ? null : result.filePaths[0];
}

export function registerLutIpc(lutsDir) {
  ipcMain.handle('luts:pick', async (event) => {
    const file = await askForLut(event);
    return file ? importLut(file, lutsDir) : null;
  });
  ipcMain.handle('luts:read', (_event, id) => readLut(id, lutsDir));
}
