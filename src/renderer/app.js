// Entry point: wires the UI, media and recording modules together.
import { createState } from './state.js';

const $ = (selector) => document.querySelector(selector);
const api = window.takeOne;

async function boot() {
  const info = await api.getInfo();
  $('#app-version').textContent = info.version;
  const state = createState(await api.settings.load(), (s) => api.settings.save(s));

  api.app.onClosing(async () => {
    await state.flush();
    api.app.readyToQuit();
  });

  if (info.test) window.__takeOneTest = { getState: state.get };
  window.__takeOneReady = true;
}

boot();
