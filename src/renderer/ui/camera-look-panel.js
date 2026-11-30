// Camera look controls: Soft skin, Face light, Colour filter (+ strength, add/remove a LUT file).
import { lutIdOf, SOFT_SKIN_LEVELS } from '../../shared/settings-camera-look.js';
import { fillFilterSelect } from './filter-options.js';

const $ = (selector) => document.querySelector(selector);

export function mountCameraLookPanel(state, { addLut, removeLut }) {
  const set = (changes) => state.update((s) => ({ ...s, cameraLook: { ...s.cameraLook, ...changes } }));
  const soft = Object.fromEntries(SOFT_SKIN_LEVELS.map((level) => [level, $(`#soft-${level}`)]));
  const faceLight = $('#face-light');
  const filter = $('#colour-filter');
  const strength = $('#filter-strength');
  const status = $('#camera-look-status');
  let lutKey = null;

  for (const [level, button] of Object.entries(soft)) button.addEventListener('click', () => set({ softSkin: level }));
  faceLight.addEventListener('input', () => set({ faceLight: Number(faceLight.value) }));
  filter.addEventListener('change', () => set({ filter: filter.value }));
  strength.addEventListener('input', () => set({ filterStrength: Number(strength.value) }));
  $('#lut-add').addEventListener('click', () => addLut());
  $('#lut-remove').addEventListener('click', () => removeLut(lutIdOf(state.get().cameraLook.filter)));

  function render(s) {
    const look = s.cameraLook;
    for (const [level, button] of Object.entries(soft)) button.classList.toggle('active', look.softSkin === level);
    const key = JSON.stringify(look.luts);
    if (key !== lutKey) {
      fillFilterSelect(filter, look.luts);
      lutKey = key;
    }
    if (document.activeElement !== faceLight) faceLight.value = String(look.faceLight);
    if (document.activeElement !== strength) strength.value = String(look.filterStrength);
    filter.value = look.filter;
    $('#filter-strength-row').hidden = look.filter === 'none';
    $('#lut-remove').hidden = !lutIdOf(look.filter);
  }

  state.subscribe(render);
  render(state.get());
  return {
    setStatus(text) {
      status.hidden = !text;
      status.textContent = text ?? '';
    },
    setUnavailable(reason) {
      for (const el of [...Object.values(soft), faceLight, filter, strength, $('#lut-add')]) {
        el.disabled = true;
        el.title = reason;
      }
    },
  };
}
