// The teleprompter window's small, fixed API on window.prompter.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('prompter', {
  load: () => ipcRenderer.invoke('prompter:load'),
  save: (settings) => ipcRenderer.invoke('prompter:save', settings),
  openFile: () => ipcRenderer.invoke('prompter:open-file'),
  setOpacity: (value) => ipcRenderer.send('prompter:opacity', value),
  close: () => ipcRenderer.send('prompter:close'),
  record: () => ipcRenderer.send('prompter:record'), // F9 pressed in the teleprompter
  onCommand: (callback) => ipcRenderer.on('prompter:command', (_event, command) => callback(command)),
});
