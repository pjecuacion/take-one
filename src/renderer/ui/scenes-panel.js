// "Scenes": saved setups (R99-R102). Click one to switch to it; the chosen one can be updated,
// renamed, moved and deleted. It stays usable during a take.
import { isChanged, MAX_SCENE_NAME, MAX_SCENES } from '../../shared/settings-scenes.js';
import { canSideBySide } from '../../shared/settings-layout.js';
import { createKeyField } from './key-field.js';

const $ = (selector) => document.querySelector(selector);
const make = (tag, props, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};

/** actions: { choose, save, update, rename, move, remove, setKey } — see scenes-wiring.js. */
export function mountScenesPanel({ state, keys, actions }) {
  const list = $('#scenes-list');
  let renaming = null;
  let shown = null;
  let rows = [];

  function nameBox(scene) {
    const input = make('input', { type: 'text', value: scene.name, maxLength: MAX_SCENE_NAME, className: 'scene-rename' });
    const finish = (keep) => {
      if (renaming !== scene.id) return;
      renaming = null;
      if (keep) actions.rename(scene.id, input.value);
      render(state.get());
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') finish(e.key === 'Enter');
    });
    input.addEventListener('blur', () => finish(true));
    return input;
  }

  function tools(scene, index, count) {
    const tool = (textContent, title, onClick, disabled = false) => {
      const button = make('button', { textContent, title, disabled });
      button.addEventListener('click', onClick);
      return button;
    };
    const update = tool('Update', 'Save how things are now in this scene', () => actions.update(scene.id));
    update.className = 'scene-update';
    const rename = tool('Rename', 'Change the name', () => {
      renaming = scene.id;
      render(state.get());
    });
    const up = tool('↑', 'Move up', () => actions.move(scene.id, -1), index === 0);
    const down = tool('↓', 'Move down', () => actions.move(scene.id, 1), index === count - 1);
    const remove = tool('Delete', 'Delete this scene', () => actions.remove(scene.id));
    return make('div', { className: 'scene-tools' }, update, rename, up, down, remove);
  }

  function row(scene, index, { scenes, activeScene }) {
    const pick = make('button', { className: 'scene-pick', title: `Switch to ${scene.name}` });
    pick.append(make('span', { className: 'scene-name', textContent: scene.name }), make('span', { className: 'scene-dot', title: 'Changed since you saved it' }));
    pick.addEventListener('click', () => actions.choose(scene.id));
    const field = createKeyField({ state, keys, action: `scene:${scene.id}`, onKey: (key) => actions.setKey(scene.id, key) });
    const line = make('div', { className: 'scene-line' }, renaming === scene.id ? nameBox(scene) : pick, field.button);
    const el = make('li', { className: 'scene' }, line);
    el.dataset.scene = scene.id;
    if (scene.id === activeScene) el.append(tools(scene, index, scenes.length));
    return { el, scene };
  }

  function render(s) {
    const key = JSON.stringify([renaming, s.activeScene, s.scenes.map(({ id, name, key: k }) => [id, name, k])]);
    if (key !== shown) { // rebuilt only when needed, so a click or a half-typed name isn't lost
      shown = key;
      rows = s.scenes.map((scene, i) => row(scene, i, s));
      list.replaceChildren(...rows.map(({ el }) => el));
      list.querySelector('.scene-rename')?.select();
    }
    for (const { el, scene: { id } } of rows) {
      const active = id === s.activeScene;
      const changed = active && isChanged(s, s.scenes.find((scene) => scene.id === id));
      el.classList.toggle('active', active);
      el.classList.toggle('changed', changed);
      const update = el.querySelector('.scene-update');
      if (update) update.disabled = !changed;
    }
    $('#scenes-empty').hidden = s.scenes.length > 0;
    $('#scenes-look-only').hidden = !s.scenes.length || canSideBySide(s);
    $('#scene-save').disabled = s.scenes.length >= MAX_SCENES;
    $('#scene-save').title = s.scenes.length >= MAX_SCENES ? `${MAX_SCENES} scenes is the most. Delete one first.` : 'Save how things are now';
  }

  $('#scene-save').addEventListener('click', () => {
    renaming = actions.save();
    render(state.get());
  });
  state.subscribe(render);
  render(state.get());
}
