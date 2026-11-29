// One file in the clean-up list: its name, what's happening, a progress bar while it's cleaned,
// and Show in folder / Play once it's saved.
import { statusText } from './queue.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text; // file names are text, never HTML
  return node;
}

function button(label, onClick) {
  const node = el('button', '', label);
  node.addEventListener('click', onClick);
  return node;
}

function actionsFor(item, { show, play }) {
  const box = el('span', 'actions');
  if (item.state === 'done') box.append(button('Show in folder', () => show(item.output)), button('Play', () => play(item.output)));
  return box;
}

/** Draws `item` into `row` (a new <li> the first time). actions: { show(file), play(file) }. */
export function renderRow(item, actions, row = document.createElement('li')) {
  row.className = 'row';
  row.dataset.state = item.state;
  row.dataset.file = item.file;
  if (item.output) row.dataset.output = item.output;
  const name = el('span', 'name', item.name);
  name.title = item.file;
  const parts = [name, el('span', 'status', statusText(item)), actionsFor(item, actions)];
  if (item.state === 'working') {
    const bar = el('progress', '');
    bar.max = 1;
    if (item.fraction > 0) bar.value = item.fraction; // no value: a moving "busy" bar
    parts.push(bar);
  }
  row.replaceChildren(...parts);
  return row;
}
