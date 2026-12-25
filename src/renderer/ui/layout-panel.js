// "Layout" in Screen + camera: Just you, Side by side or Bubble, how a switch moves, and what's
// behind the two boxes (R82-R89).
// It stays usable during a take, so you can switch while recording.
import { BACKGROUND_COLOURS, canSideBySide, isJustYou, isSideBySide, LAYOUT_MODES } from '../../shared/settings-layout.js';

const $ = (selector) => document.querySelector(selector);

function swatches(root, onPick) {
  return Object.entries(BACKGROUND_COLOURS).map(([name, colour]) => {
    const button = document.createElement('button');
    button.className = 'swatch';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.dataset.colour = colour;
    button.style.background = colour;
    button.addEventListener('click', () => onPick(colour));
    root.append(button);
    return button;
  });
}

export function mountLayoutPanel(state, { pickPicture }) {
  const set = (changes) => state.update((s) => ({ ...s, layout: { ...s.layout, ...changes } }));
  const el = Object.fromEntries(['transition', 'behind', 'motion', 'colour', 'speed', 'strength'].map((key) => [key, $(`#layout-${key}`)]));
  const colours = swatches($('#layout-swatches'), (colour) => set({ colour }));

  async function choosePicture() {
    const picture = await pickPicture();
    if (picture) set({ picture, behind: 'picture' });
  }

  for (const mode of LAYOUT_MODES) $(`#layout-${mode}`).addEventListener('click', () => set({ mode }));
  $('#layout-swap').addEventListener('click', () => {
    set({ cameraSide: state.get().layout.cameraSide === 'right' ? 'left' : 'right' });
  });
  el.transition.addEventListener('change', () => set({ transition: el.transition.value }));
  el.behind.addEventListener('change', () => {
    set({ behind: el.behind.value });
    if (el.behind.value === 'picture' && !state.get().layout.picture) choosePicture();
  });
  el.motion.addEventListener('change', () => set({ motion: el.motion.value }));
  el.colour.addEventListener('input', () => set({ colour: el.colour.value }));
  for (const key of ['speed', 'strength']) el[key].addEventListener('input', () => set({ [key]: Number(el[key].value) }));
  $('#layout-picture').addEventListener('click', choosePicture);

  function render(s) {
    const { layout } = s;
    const possible = canSideBySide(s);
    const side = isSideBySide(s);
    const mode = possible ? layout.mode : 'bubble';
    $('#layout-panel').hidden = s.source !== 'screen+camera';
    for (const m of LAYOUT_MODES) {
      $(`#layout-${m}`).classList.toggle('active', m === mode);
      $(`#layout-${m}`).disabled = !possible && m !== 'bubble';
    }
    $('#layout-needs-wide').hidden = possible;
    $('#layout-switching').hidden = !possible;
    $('#layout-options').hidden = !side;
    for (const row of document.querySelectorAll('[data-behind]')) {
      row.hidden = !row.dataset.behind.split(' ').includes(layout.behind);
    }
    for (const [key, input] of Object.entries(el)) {
      if (document.activeElement !== input) input.value = String(layout[key]);
    }
    for (const button of colours) button.classList.toggle('active', button.dataset.colour === layout.colour.toLowerCase());
    $('#layout-picture').textContent = layout.picture ? 'Change picture…' : 'Choose picture…';
    $('#screen-fill-row').hidden = side || isJustYou(s); // the gap colour belongs to the bubble layout
  }

  state.subscribe(render);
  render(state.get());
}
