// Settings for the selected overlay: rebuilt when the selection changes, refreshed otherwise.
import { buildField, FIELDS } from './prop-fields.js';

function link(text, onClick) {
  const b = document.createElement('button');
  b.className = 'link';
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

export function mountPropertiesPanel({ actions }) {
  const root = document.querySelector('#props');
  let shownId = null;
  let fields = [];

  function buildBubble() {
    const title = document.createElement('h2');
    title.textContent = 'Camera bubble';
    const hint = document.createElement('p');
    hint.className = 'empty-hint';
    hint.textContent = 'Drag it to move, pull a corner to resize. Its shape, fill and border are under Camera shape.';
    fields = [];
    root.replaceChildren(title, hint, link('Done', () => actions.select(null)));
  }

  function build(o) {
    if (o.type === 'bubble') return buildBubble();
    const title = document.createElement('h2');
    title.textContent = `${o.name} settings`;
    const current = () => actions.selected() ?? o;
    const change = (patch, opts) => actions.update(o.id, patch, opts);
    fields = FIELDS[o.type].map((def) => buildField(def, current, { change, checkpoint: actions.checkpoint }));
    const hint = document.createElement('p');
    hint.className = 'empty-hint';
    hint.textContent = 'Drag it on the picture. Pull a corner to resize (Shift keeps the shape).';
    const buttons = document.createElement('div');
    buttons.className = 'actions';
    buttons.append(
      link('Duplicate', () => actions.duplicate(o.id)),
      link('Delete', () => actions.remove(o.id)),
      link('Done', () => actions.select(null)),
    );
    root.replaceChildren(title, ...fields.map((f) => f.el), hint, buttons);
  }

  return {
    render(o) {
      root.hidden = !o;
      if (!o) {
        shownId = null;
        root.replaceChildren();
        return;
      }
      if (o.id !== shownId) {
        shownId = o.id;
        build(o);
        root.scrollIntoView({ block: 'nearest' });
      } else {
        fields.forEach((f) => f.sync(o));
      }
    },
  };
}
