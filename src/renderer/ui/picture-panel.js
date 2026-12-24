// Picture controls: shape (16:9, 9:16, 1:1, 4:5), mirror, grid lines, auto-frame (and how it
// follows), zoom and position.
import { AUTO_FRAME_FOLLOWS } from '../../shared/settings-schema.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
import { framingFor, withPosition } from '../scene/camera-spot.js';

const $ = (selector) => document.querySelector(selector);
const FORMAT_IDS = ['landscape', 'portrait', 'square', 'feed'];

export function mountPicturePanel(state) {
  const formats = Object.fromEntries(FORMAT_IDS.map((f) => [f, $(`#format-${f}`)]));
  const follows = Object.fromEntries(AUTO_FRAME_FOLLOWS.map((f) => [f, $(`#follow-${f}`)]));
  const el = {
    mirror: $('#mirror-toggle'),
    grid: $('#grid-toggle'),
    auto: $('#autoframe-toggle'),
    zoom: $('#zoom'),
    panX: $('#pan-x'),
    panY: $('#pan-y'),
    reset: $('#framing-reset'),
  };
  let locked = false;
  let autoAvailable = true;
  const set = (changes) => state.update((s) => ({ ...s, ...changes }));
  const setFraming = (changes) => state.update((s) => ({ ...s, framing: { ...s.framing, ...changes } }));

  for (const [format, button] of Object.entries(formats)) button.addEventListener('click', () => set({ format }));
  el.mirror.addEventListener('change', () => set({ mirror: el.mirror.checked }));
  el.grid.addEventListener('change', () => set({ grid: el.grid.checked })); // works while recording too
  el.auto.addEventListener('change', () => set({ autoFrame: el.auto.checked }));
  for (const [follow, button] of Object.entries(follows)) {
    button.addEventListener('click', () => set({ autoFrameFollow: follow }));
  }
  el.zoom.addEventListener('input', () => setFraming({ zoom: Number(el.zoom.value) }));
  // In Side by side and Bubble these move its own spot; zoom is the same in every layout (R107).
  el.panX.addEventListener('input', () => state.update((s) => withPosition(s, { panX: Number(el.panX.value) })));
  el.panY.addEventListener('input', () => state.update((s) => withPosition(s, { panY: Number(el.panY.value) })));
  el.reset.addEventListener('click', () => {
    setFraming({ zoom: 1 });
    state.update((s) => withPosition(s, { panX: 0, panY: 0 }));
  });

  function render(s) {
    for (const [format, button] of Object.entries(formats)) {
      button.classList.toggle('active', s.format === format);
      button.disabled = locked;
    }
    el.mirror.checked = s.mirror;
    el.grid.checked = s.grid;
    el.auto.checked = s.autoFrame && autoAvailable;
    el.auto.disabled = !autoAvailable;
    $('#autoframe-follow').hidden = !el.auto.checked;
    for (const [follow, button] of Object.entries(follows)) button.classList.toggle('active', s.autoFrameFollow === follow);
    el.zoom.value = String(s.framing.zoom);
    const { panX, panY } = framingFor(s);
    el.panX.value = String(panX);
    el.panY.value = String(panY);
    el.panX.disabled = el.auto.checked;
    el.panY.disabled = el.auto.checked;
    const out = OUTPUT_SIZES[s.format];
    document.documentElement.style.setProperty('--ar', String(out.w / out.h));
  }

  state.subscribe(render);
  render(state.get());
  return {
    setLocked(on) {
      locked = on;
      render(state.get());
    },
    setAutoFrameAvailable(available, reason = '') {
      autoAvailable = available;
      el.auto.parentElement.title = available ? '' : reason;
      render(state.get());
    },
  };
}
