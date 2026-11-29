// The Take One Enhance window's small, fixed API on window.cleanUp (R59–R64, R67).
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('cleanUp', {
  load: () => invoke('cleanup:load'),
  save: (settings) => invoke('cleanup:save', settings),
  takeWaiting: () => invoke('cleanup:take-waiting'), // files from Send to or a shortcut
  choose: () => invoke('cleanup:choose'),
  run: (file, mode) => invoke('cleanup:run', file, mode),
  show: (file) => invoke('cleanup:show', file),
  play: (file) => invoke('cleanup:play', file),
  pathOf: (file) => webUtils.getPathForFile(file), // a dropped File → its full path
  onFiles: (callback) => ipcRenderer.on('cleanup:files', (_event, files) => callback(files)),
  onProgress: (callback) => ipcRenderer.on('cleanup:progress', (_event, file, fraction, stage) => callback(file, fraction, stage)),
});
