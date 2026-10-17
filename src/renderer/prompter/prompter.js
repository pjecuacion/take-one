// The teleprompter window: shows the script big, scrolls it, and starts/stops with the take.
import { createPlayer } from './player.js';

const $ = (selector) => document.querySelector(selector);
const api = window.prompter;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

let settings = await api.load();
let editing = false;
let saveTimer = null;

const reader = $('#reader');
const text = $('#text');
const script = $('#script');
const player = createPlayer(reader, () => settings, (playing) => {
  $('#play').textContent = playing ? '❚❚' : '▶';
  $('#play').classList.toggle('on', playing);
});

function render() {
  text.textContent = settings.script || 'No script yet. Press Edit to paste one, or Open… to load a file.';
  text.classList.toggle('empty', !settings.script);
  text.classList.toggle('mirrored', settings.mirror);
  document.documentElement.style.setProperty('--font-size', `${settings.fontSize}px`);
  $('#speed').textContent = String(settings.speed);
  $('#size').textContent = String(settings.fontSize);
  $('#mirror').classList.toggle('on', settings.mirror);
  $('#opacity').value = String(settings.opacity);
}

function set(changes) {
  settings = { ...settings, ...changes };
  render();
  if ('fontSize' in changes) fitPadding();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => api.save(settings), 400);
}

function setEditing(on) {
  if (!on && editing) set({ script: script.value });
  editing = on;
  script.hidden = !on;
  $('#edit').textContent = on ? 'Done' : 'Edit';
  $('#edit').classList.toggle('on', on);
  if (on) {
    player.pause();
    script.value = settings.script;
    script.focus();
  } else {
    reader.focus();
  }
}

/** The first line sits on the reading line, and the text can scroll well past the end. */
function fitPadding() {
  const h = $('.stage').clientHeight;
  const halfLine = (settings.fontSize * 1.4) / 2;
  text.style.paddingTop = `${Math.max(0, Math.round(h * 0.35 - halfLine))}px`;
  text.style.paddingBottom = `${Math.round(h * 0.7)}px`;
}

const speed = (d) => set({ speed: clamp(settings.speed + d, 1, 10) });
const size = (d) => set({ fontSize: clamp(settings.fontSize + d, 24, 120) });

$('#play').addEventListener('click', () => player.toggle());
$('#slower').addEventListener('click', () => speed(-1));
$('#faster').addEventListener('click', () => speed(1));
$('#smaller').addEventListener('click', () => size(-4));
$('#bigger').addEventListener('click', () => size(4));
$('#mirror').addEventListener('click', () => set({ mirror: !settings.mirror }));
$('#opacity').addEventListener('input', (e) => {
  api.setOpacity(Number(e.target.value));
  set({ opacity: Number(e.target.value) });
});
$('#edit').addEventListener('click', () => setEditing(!editing));

/** Save right away (not on the timer), e.g. when the window is closing (BUG-021). */
function saveNow() {
  if (editing) settings = { ...settings, script: script.value };
  clearTimeout(saveTimer);
  api.save(settings);
}
$('#close').addEventListener('click', () => {
  saveNow();
  api.close();
});
window.addEventListener('pagehide', saveNow);

let noticeTimer = null;
function notice(message) {
  const el = $('#notice');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { el.hidden = true; }, 6000);
}

$('#open').addEventListener('click', async () => {
  let loaded = null;
  try {
    loaded = await api.openFile();
  } catch (err) {
    notice(String(err.message).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''));
  }
  if (loaded !== null) {
    script.value = loaded; // the edit box too, so closing it doesn't bring the old text back
    set({ script: loaded });
    setEditing(false);
    player.toStart();
  }
});
script.addEventListener('input', () => set({ script: script.value }));

const KEYS = {
  ' ': () => player.toggle(),
  ArrowUp: () => speed(1),
  ArrowDown: () => speed(-1),
  Home: () => player.toStart(),
  PageDown: () => player.jump(reader.clientHeight * 0.8),
  PageUp: () => player.jump(-reader.clientHeight * 0.8),
  e: () => setEditing(true),
  Escape: () => player.pause(),
};
window.addEventListener('keydown', (event) => {
  // F8 and F9 work here too, even while typing (BUG-015).
  if (event.key === 'F8' || event.key === 'F9') {
    event.preventDefault();
    if (event.repeat) return;
    if (event.key === 'F8') saveNow();
    (event.key === 'F8' ? api.close : api.record)();
    return;
  }
  if (editing) {
    if (event.key === 'Escape') setEditing(false);
    return;
  }
  const action = KEYS[event.key];
  if (!action) return;
  event.preventDefault();
  action();
});

api.onCommand((command) => {
  if (command === 'start') {
    if (editing) setEditing(false);
    player.play();
  } else if (command === 'stop') {
    player.pause();
  }
});

new ResizeObserver(fitPadding).observe($('.stage'));
render();
fitPadding();
setEditing(!settings.script);
window.__prompterReady = true;
