// Camera look controls: Soft skin, Face light, Colour filter (+ strength, add/remove a LUT file).
import { lutIdOf, SOFT_SKIN_LEVELS } from '../../shared/settings-camera-look.js';
import { mountLookTiles } from './look-tiles.js';

const $ = (selector) => document.querySelector(selector);

export function mountCameraLookPanel(state, { addLut, removeLut, thumbs }) {
  const set = (changes) => state.update((s) => ({ ...s, cameraLook: { ...s.cameraLook, ...changes } }));
  const soft = Object.fromEntries(SOFT_SKIN_LEVELS.map((level) => [level, $(`#soft-${level}`)]));
  const faceLight = $('#face-light');
  const strength = $('#filter-strength');
  const status = $('#camera-look-status');
  const tiles = mountLookTiles({ toggle: $('#colour-filter'), chips: $('#look-groups'), grid: $('#look-tiles') }, {
    thumbs,
    onPick: (filter) => set({ filter }),
    onStar: (filter) => {
      const { favourites } = state.get().cameraLook;
      set({ favourites: favourites.includes(filter) ? favourites.filter((f) => f !== filter) : [...favourites, filter] });
    },
  });

  for (const [level, button] of Object.entries(soft)) button.addEventListener('click', () => set({ softSkin: level }));
  faceLight.addEventListener('input', () => set({ faceLight: Number(faceLight.value) }));
  strength.addEventListener('input', () => set({ filterStrength: Number(strength.value) }));
  $('#lut-add').addEventListener('click', () => addLut());
  $('#lut-remove').addEventListener('click', () => removeLut(lutIdOf(state.get().cameraLook.filter)));

  function render(s) {
    const look = s.cameraLook;
    for (const [level, button] of Object.entries(soft)) button.classList.toggle('active', look.softSkin === level);
    if (document.activeElement !== faceLight) faceLight.value = String(look.faceLight);
    if (document.activeElement !== strength) strength.value = String(look.filterStrength);
    tiles.render(look);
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
      for (const el of [...Object.values(soft), faceLight, $('#colour-filter'), strength, $('#lut-add')]) {
        el.disabled = true;
        el.title = reason;
      }
    },
  };
}
