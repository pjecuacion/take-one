// IPC for recording to disk, recovery, and the save-folder / file buttons.
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import { baseFromRaw } from '../shared/file-names.js';
import { ensureFolder, freeBytes, isLowSpace } from './disk.js';
import { finalizeRecording } from './finalize.js';
import { trackFinalize } from './finalize-jobs.js';
import { createRecordingSink } from './recording-sink.js';
import { findUnfinished, setAside } from './recovery.js';
import { isUnfinishedRaw, isVideoFile } from './safe-path.js';
import { createTakePriority } from './take-priority.js';

async function checkFolder(folder) {
  const result = await ensureFolder(folder);
  if (!result.ok) return result;
  const bytes = await freeBytes(folder);
  return { ok: true, freeBytes: bytes, lowSpace: isLowSpace(bytes) };
}

/** voice: the clean-up for a recovered take ('loudness' or 'off'; R56). */
function recover(rawPath, voice) {
  if (!isUnfinishedRaw(rawPath)) return { ok: false, rawPath, reason: 'That is not an unfinished recording.' };
  const folder = path.dirname(path.dirname(rawPath));
  const base = baseFromRaw(path.basename(rawPath));
  return trackFinalize(finalizeRecording({ rawPath, folder, base, expectedSec: null, voice }));
}

async function chooseFolder(event) {
  const win = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showOpenDialog(win, {
    title: 'Where should Take One save your videos?',
    properties: ['openDirectory', 'createDirectory'],
  });
  return result.canceled ? null : result.filePaths[0];
}

export function registerRecordingIpc() {
  const sink = createRecordingSink();
  const priority = createTakePriority({ pids: () => app.getAppMetrics().map((p) => p.pid) });
  ipcMain.handle('rec:begin', async (_e, folder, ext) => {
    const take = await sink.begin(folder, ext === 'webm' ? 'webm' : 'mp4');
    priority.raise();
    return take;
  });
  ipcMain.handle('rec:append', (_e, id, bytes) => sink.append(id, Buffer.from(bytes)));
  ipcMain.handle('rec:finish', async (_e, id, expectedSec, voice, sounds) => {
    priority.lower(); // the tidy-up isn't in a hurry
    const raw = await sink.end(id);
    return trackFinalize(finalizeRecording({ ...raw, expectedSec, voice, sounds })); // finalize checks the last two
  });
  ipcMain.handle('rec:check-folder', (_e, folder) => checkFolder(folder));
  ipcMain.handle('rec:abort', (_e, id) => {
    priority.lower();
    return sink.abort(id);
  });
  ipcMain.handle('rec:list-unfinished', (_e, folder) => findUnfinished(folder));
  ipcMain.handle('rec:recover', (_e, rawPath, voice) => recover(rawPath, voice));
  ipcMain.handle('rec:set-aside', (_e, rawPath) => (isUnfinishedRaw(rawPath) ? setAside(rawPath) : null));
  ipcMain.handle('files:choose-folder', (event) => chooseFolder(event));
  ipcMain.handle('files:show', (_e, file) => {
    if (isVideoFile(file)) shell.showItemInFolder(file);
  });
  ipcMain.handle('files:play', (_e, file) => (isVideoFile(file) ? shell.openPath(file) : 'not a video'));
}
