// The "What do you want to record?" picker: screens first, then windows, with thumbnails.
const $ = (selector) => document.querySelector(selector);

function card(source, onPick) {
  const button = document.createElement('button');
  button.className = 'source-card';
  button.dataset.id = source.id;
  button.title = source.name;
  const picture = source.thumbnail ? document.createElement('img') : document.createElement('div');
  if (source.thumbnail) {
    picture.src = source.thumbnail;
    picture.alt = '';
  } else {
    picture.className = 'no-thumb';
  }
  const name = document.createElement('span');
  name.textContent = source.name;
  button.append(picture, name);
  button.addEventListener('click', () => onPick(source));
  return button;
}

function group(title, sources, onPick) {
  if (!sources.length) return [];
  const heading = document.createElement('h3');
  heading.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'picker-grid';
  grid.append(...sources.map((s) => card(s, onPick)));
  return [heading, grid];
}

const hint = (text) => Object.assign(document.createElement('p'), { className: 'empty-hint', textContent: text });

/** onPick(source) is called with { id, name, kind } when a screen or window is chosen. */
export function createScreenPicker({ onPick }) {
  const root = $('#screen-picker');
  const list = $('#picker-list');
  const close = () => { root.hidden = true; };
  $('#picker-cancel').addEventListener('click', close);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const pick = (source) => {
    close();
    onPick(source);
  };

  return {
    async open() {
      list.replaceChildren(hint('Looking for screens and windows…'));
      root.hidden = false;
      const sources = await window.takeOne.screen.list().catch(() => []);
      list.replaceChildren(
        ...group('Screens', sources.filter((s) => s.kind === 'screen'), pick),
        ...group('Windows', sources.filter((s) => s.kind === 'window'), pick),
      );
      if (!sources.length) list.replaceChildren(hint('No screens or windows were found. Close this and try again.'));
      list.querySelector('.source-card')?.focus();
    },
    close,
  };
}
