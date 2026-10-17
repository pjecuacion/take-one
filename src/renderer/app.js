// Entry point: wires the UI, media and recording modules together.
const $ = (selector) => document.querySelector(selector);

async function boot() {
  window.takeOne.app.onClosing(() => window.takeOne.app.readyToQuit());
  const info = await window.takeOne.getInfo();
  $('#app-version').textContent = info.version;
  window.__takeOneReady = true;
}

boot();
