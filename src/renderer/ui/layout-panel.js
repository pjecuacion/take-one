// "Layout" in Screen + camera: Bubble or Side by side, and what's behind the two boxes (R82-R86).
// It stays usable during a take, so you can switch while recording.
import { BACKGROUND_COLOURS, canSideBySide, isSideBySide } from '../../shared/settings-layout.js';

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
  const el = { behind: $('#layout-behind'), motion: $('#layout-motion'), colour: $('#layout-colour'), speed: $('#layout-speed') };
  const colours = swatches($('#layout-swatches'), (colour) => set({ colour }));

  async function choosePicture() {
    const picture = await pickPicture();
    if (picture) set({ picture, behind: 'picture' });
  }

  $('#layout-bubble').addEventListener('click', () => set({ mode: 'bubble' }));
  $('#layout-side').addEventListener('click', () => set({ mode: 'side' }));
  $('#layout-swap').addEventListener('click', () => {
    set({ cameraSide: state.get().layout.cameraSide === 'right' ? 'left' : 'right' });
  });
  el.behind.addEventListener('change', () => {
    set({ behind: el.behind.value });
    if (el.behind.value === 'picture' && !state.get().layout.picture) choosePicture();
  });
  el.motion.addEventListener('change', () => set({ motion: el.motion.value }));
  el.colour.addEventListener('input', () => set({ colour: el.colour.value }));
  el.speed.addEventListener('input', () => set({ speed: Number(el.speed.value) }));
  $('#layout-picture').addEventListener('click', choosePicture);

  function render(s) {
    const { layout } = s;
    const side = isSideBySide(s);
    $('#layout-panel').hidden = s.source !== 'screen+camera';
    $('#layout-side').disabled = !canSideBySide(s);
    $('#layout-needs-wide').hidden = canSideBySide(s);
    $('#layout-key-tip').hidden = !canSideBySide(s);
    $('#layout-side').classList.toggle('active', side);
    $('#layout-bubble').classList.toggle('active', !side);
    $('#layout-options').hidden = !side;
    for (const row of document.querySelectorAll('[data-behind]')) {
      row.hidden = !row.dataset.behind.split(' ').includes(layout.behind);
    }
    for (const [key, input] of Object.entries(el)) {
      if (document.activeElement !== input) input.value = String(layout[key]);
    }
    for (const button of colours) button.classList.toggle('active', button.dataset.colour === layout.colour.toLowerCase());
    $('#layout-picture').textContent = layout.picture ? 'Change picture…' : 'Choose picture…';
    $('#screen-fill-row').hidden = side; // the gap colour belongs to the bubble layout
  }

  state.subscribe(render);
  render(state.get());
}
