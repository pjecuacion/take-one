// The overlay add buttons and the layers list (the front-most overlay is at the top).
const $ = (selector) => document.querySelector(selector);

const PRESETS = {
  'add-text': ['text', {}],
  'add-box': ['box', {}],
  'add-square': ['box', { label: 'Square', w: 320, h: 320, radius: 0, fill: null, stroke: '#ffffff', strokeWidth: 10 }],
  'add-rounded': ['box', { label: 'Rounded square', w: 320, h: 320, radius: 56, fill: null, stroke: '#ffffff', strokeWidth: 10 }],
  'add-ellipse': ['ellipse', {}],
  'add-triangle': ['triangle', {}],
  'add-star': ['star', {}],
  'add-arrow': ['arrow', {}],
  'add-laser': ['laser', {}],
};

function button(action, text, title, className) {
  const b = document.createElement('button');
  b.dataset.action = action;
  b.className = className;
  b.textContent = text;
  b.title = title;
  return b;
}

const displayName = (o) => (o.type === 'text' ? o.text.split('\n')[0].trim() || o.name : o.name);

function row(o, selected) {
  const li = document.createElement('li');
  li.className = `layer-row${selected ? ' selected' : ''}${o.visible ? '' : ' hidden-layer'}`;
  li.dataset.id = o.id;
  const name = document.createElement('span');
  name.className = 'layer-name';
  name.textContent = displayName(o);
  li.append(
    button('eye', o.visible ? '◉' : '○', o.visible ? 'Hide (works while recording)' : 'Show', 'layer-eye'),
    name,
    button('up', '▲', 'Bring forward', 'layer-up'),
    button('down', '▼', 'Send back', 'layer-down'),
    button('delete', '✕', 'Delete', 'layer-delete'),
  );
  return li;
}

export function mountLayersPanel({ actions, onAddImage }) {
  for (const [id, [type, extra]] of Object.entries(PRESETS)) {
    $(`#${id}`).addEventListener('click', () => actions.add(type, extra));
  }
  $('#add-image').addEventListener('click', () => onAddImage());

  const listEl = $('#layers-list');
  const empty = $('#layers-empty');
  listEl.addEventListener('click', (event) => {
    const rowEl = event.target.closest('.layer-row');
    if (!rowEl) return;
    const { id } = rowEl.dataset;
    const handlers = {
      eye: () => actions.toggle(id),
      up: () => actions.move(id, 'up'),
      down: () => actions.move(id, 'down'),
      delete: () => actions.remove(id),
    };
    (handlers[event.target.closest('button')?.dataset.action] ?? (() => actions.select(id)))();
  });

  return {
    render(list, selectedId) {
      empty.hidden = list.length > 0;
      listEl.replaceChildren(...[...list].reverse().map((o) => row(o, o.id === selectedId)));
    },
  };
}
