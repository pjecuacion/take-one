// The Take One Enhance window (R59–R64, R67): files come from dropping, Choose files…, Send to or a
// shortcut, and are enhanced or cleaned one at a time with the chosen mode.
import { createQueue } from './queue.js';
import { renderRow } from './row-view.js';

const $ = (selector) => document.querySelector(selector);
const api = window.cleanUp;
const queue = createQueue();
const rows = new Map(); // item id → its <li>
let settings = await api.load();
let running = false;

function draw(item) {
  const row = renderRow(item, { show: api.show, play: api.play }, rows.get(item.id));
  if (!rows.has(item.id)) {
    rows.set(item.id, row);
    $('#list').append(row);
    row.scrollIntoView({ block: 'nearest' });
  }
  $('#empty').hidden = true;
  $('#list').hidden = false;
  $('#more').hidden = false;
}

/** Cleans the next waiting file, then the one after, until none is left. */
async function cleanNext() {
  const item = running ? null : queue.next();
  if (!item) return;
  running = true;
  const { mode } = settings; // a change of mode counts from the next file
  draw(queue.update(item.id, { state: 'working', fraction: 0, mode }));
  const result = await api.run(item.file, mode)
    .catch((err) => ({ ok: false, reason: String(err?.message ?? err) }));
  draw(queue.update(item.id, result.ok
    ? { state: 'done', output: result.file, fraction: 1 }
    : { state: 'failed', reason: result.reason }));
  running = false;
  cleanNext();
}

function addFiles(files) {
  queue.add(files).forEach(draw);
  cleanNext();
}

async function choose() {
  addFiles(await api.choose());
}

function wireMode() {
  $(`#mode-${settings.mode}`).checked = true;
  for (const radio of document.querySelectorAll('input[name="mode"]')) {
    radio.addEventListener('change', () => {
      settings = { ...settings, mode: radio.value }; // used from the next file that starts
      api.save(settings);
    });
  }
}

function wireDrop() {
  const zone = $('#drop');
  document.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('over');
  });
  document.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) zone.classList.remove('over');
  });
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('over');
    addFiles([...e.dataTransfer.files].map((file) => api.pathOf(file)).filter(Boolean));
  });
}

wireMode();
wireDrop();
$('#choose').addEventListener('click', choose);
$('#choose-more').addEventListener('click', choose);
api.onProgress((file, fraction, stage) => {
  const item = queue.working();
  if (item && item.file === file) draw(queue.update(item.id, { fraction, stage }));
});
api.onFiles(addFiles); // listen first, so files sent right after the hand-over aren't missed
addFiles(await api.takeWaiting());
window.__cleanUpReady = true;
