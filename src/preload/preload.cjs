// The only bridge between the page and Node: a small, fixed API on window.takeOne.
const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('takeOne', {
  getInfo: () => invoke('app:info'),
  settings: {
    load: () => invoke('settings:load'),
    save: (settings) => invoke('settings:save', settings),
  },
  recording: {
    begin: (folder, ext) => invoke('rec:begin', folder, ext),
    append: (id, bytes) => invoke('rec:append', id, bytes),
    finish: (id, expectedSec, voice, sounds) => invoke('rec:finish', id, expectedSec, voice, sounds),
    abort: (id) => invoke('rec:abort', id),
    checkFolder: (folder) => invoke('rec:check-folder', folder),
    listUnfinished: (folder) => invoke('rec:list-unfinished', folder),
    recover: (rawPath, voice) => invoke('rec:recover', rawPath, voice),
    setAside: (rawPath) => invoke('rec:set-aside', rawPath),
  },
  files: {
    chooseFolder: () => invoke('files:choose-folder'),
    show: (file) => invoke('files:show', file),
    play: (file) => invoke('files:play', file),
    openPrivacy: (kind) => invoke('files:open-privacy', kind),
  },
  images: {
    pick: () => invoke('images:pick'),
  },
  luts: {
    pick: () => invoke('luts:pick'), // → { id, name } or null
    read: (id) => invoke('luts:read', id), // → the .cube text
  },
  screen: {
    list: (options) => invoke('screen:list-sources', options), // { thumbnails: false } skips them
    choose: (id, sound) => invoke('screen:choose', id, sound),
  },
  keys: {
    hold: (wanted) => invoke('keys:hold', wanted), // [{ key, action }] in every app → the keys already taken
    onPress: (callback) => ipcRenderer.on('keys:press', (_event, action) => callback(action)),
  },
  zoom: {
    watch: (displayId) => invoke('zoom:watch', displayId), // null stops → where the mouse is, or null
    onMouse: (callback) => ipcRenderer.on('zoom:mouse', (_event, at) => callback(at)), // { x, y }, 0…1
  },
  cleanUp: {
    open: () => invoke('cleanup:open'), // the Take One Enhance window (R66)
  },
  prompter: {
    toggle: () => invoke('prompter:toggle'),
    recording: (state) => ipcRenderer.send('prompter:recording', state),
  },
  app: {
    onClosing: (callback) => ipcRenderer.on('app:closing', () => {
      ipcRenderer.send('app:close-ack');
      callback();
    }),
    readyToQuit: () => ipcRenderer.send('app:ready-to-quit'),
    onPressRecord: (callback) => ipcRenderer.on('app:press-record', () => callback()),
    hideFromCapture: (on) => invoke('app:hide-from-capture', on),
  },
});
