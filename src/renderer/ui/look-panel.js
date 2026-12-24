// Background (your room, blur, picture, colour, green screen) and camera shape controls.
import { isJustYou } from '../../shared/settings-layout.js';
import { isScreenSource } from '../../shared/settings-source.js';
import { bubbleLayout } from '../scene/bubble-layout.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];

function bind(id, event, read, write) {
  const el = $(id);
  el.addEventListener(event, () => write(read(el)));
  return el;
}

/** Show only the rows whose data attribute lists the current value. */
function showRows(attr, value) {
  for (const row of all(`[data-${attr}]`)) row.hidden = !row.dataset[attr].split(' ').includes(value);
}

export function mountLookPanel(state, { pickPicture }) {
  const setBg = (changes) => state.update((s) => ({ ...s, background: { ...s.background, ...changes } }));
  const setBubble = (changes) => state.update((s) => ({ ...s, bubble: { ...s.bubble, ...changes } }));
  const value = (el) => el.value;
  const number = (el) => Number(el.value);

  async function choosePicture(apply) {
    const src = await pickPicture();
    if (src) apply(src);
  }

  const el = {
    mode: bind('#bg-mode', 'change', value, (mode) => {
      setBg({ mode });
      // Picking "Picture" with no picture yet opens the file picker straight away.
      if (mode === 'picture' && !state.get().background.picture) choosePicture((picture) => setBg({ picture }));
    }),
    blur: bind('#bg-blur', 'input', number, (blur) => setBg({ blur })),
    colour: bind('#bg-colour', 'input', value, (colour) => setBg({ colour })),
    shape: bind('#bubble-shape', 'change', value, (shape) => setBubble({ shape })),
    around: bind('#bubble-around', 'change', value, (around) => {
      setBubble({ around });
      if (around === 'picture' && !state.get().bubble.aroundPicture) {
        choosePicture((aroundPicture) => setBubble({ aroundPicture }));
      }
    }),
    aroundColour: bind('#bubble-around-colour', 'input', value, (aroundColour) => setBubble({ aroundColour })),
    border: bind('#bubble-border', 'change', value, (border) => setBubble({ border })),
    borderColour: bind('#bubble-border-colour', 'input', value, (borderColour) => setBubble({ borderColour })),
    borderWidth: bind('#bubble-border-width', 'input', number, (borderWidth) => setBubble({ borderWidth })),
    laserStyle: bind('#bubble-laser-style', 'change', value, (laserStyle) => setBubble({ laserStyle })),
  };
  $('#bg-picture').addEventListener('click', () => choosePicture((picture) => setBg({ picture, mode: 'picture' })));
  $('#bubble-around-picture').addEventListener('click', () => {
    choosePicture((aroundPicture) => setBubble({ aroundPicture, around: 'picture' }));
  });
  const status = $('#bg-status');

  function render(s) {
    const { background: bg, bubble } = s;
    for (const [key, v] of Object.entries({ mode: bg.mode, blur: bg.blur, colour: bg.colour })) {
      if (document.activeElement !== el[key]) el[key].value = String(v);
    }
    for (const key of ['shape', 'around', 'aroundColour', 'border', 'borderColour', 'borderWidth', 'laserStyle']) {
      if (document.activeElement !== el[key]) el[key].value = String(bubble[key]);
    }
    $('#bg-picture').textContent = bg.picture ? 'Change picture…' : 'Choose picture…';
    $('#bubble-around-picture').textContent = bubble.aroundPicture ? 'Change picture…' : 'Choose picture…';
    showRows('bg', bg.mode);
    showRows('around', bubble.around);
    showRows('border', bubble.border);
    // Show what the shape in effect can use: with a screen, Full is a circle and the screen is
    // what's around the bubble; Screen only has no bubble at all (BUG-028).
    const { shape } = bubbleLayout(s);
    const overScreen = isScreenSource(s.source);
    $('#bubble-options').hidden = shape === 'full' || shape === 'none';
    $('#bubble-around-rows').hidden = overScreen;
    const ownShape = shape === 'tall' || isJustYou(s); // these layouts set the shape themselves
    $('#bubble-shape-hint').hidden = !(overScreen && shape !== 'none' && !ownShape && bubble.shape === 'full');
    $('#bubble-shape-row').hidden = ownShape;
    $('#bubble-drag-hint').hidden = ownShape;
  }

  state.subscribe(render);
  render(state.get());
  return {
    setStatus(text) {
      status.hidden = !text;
      status.textContent = text ?? '';
    },
    setUnavailable(reason) {
      el.mode.disabled = true;
      el.mode.title = reason;
    },
  };
}
