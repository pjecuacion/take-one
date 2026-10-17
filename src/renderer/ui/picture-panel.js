// Picture controls: 16:9 or 9:16, mirror, auto-frame, zoom and position.
import { OUTPUT_SIZES } from '../scene/camera-fit.js';

const $ = (selector) => document.querySelector(selector);

export function mountPicturePanel(state) {
  const el = {
    landscape: $('#format-landscape'),
    portrait: $('#format-portrait'),
    mirror: $('#mirror-toggle'),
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

  el.landscape.addEventListener('click', () => set({ format: 'landscape' }));
  el.portrait.addEventListener('click', () => set({ format: 'portrait' }));
  el.mirror.addEventListener('change', () => set({ mirror: el.mirror.checked }));
  el.auto.addEventListener('change', () => set({ autoFrame: el.auto.checked }));
  el.zoom.addEventListener('input', () => setFraming({ zoom: Number(el.zoom.value) }));
  el.panX.addEventListener('input', () => setFraming({ panX: Number(el.panX.value) }));
  el.panY.addEventListener('input', () => setFraming({ panY: Number(el.panY.value) }));
  el.reset.addEventListener('click', () => setFraming({ zoom: 1, panX: 0, panY: 0 }));

  function render(s) {
    el.landscape.classList.toggle('active', s.format === 'landscape');
    el.portrait.classList.toggle('active', s.format === 'portrait');
    el.landscape.disabled = locked;
    el.portrait.disabled = locked;
    el.mirror.checked = s.mirror;
    el.auto.checked = s.autoFrame && autoAvailable;
    el.auto.disabled = !autoAvailable;
    el.zoom.value = String(s.framing.zoom);
    el.panX.value = String(s.framing.panX);
    el.panY.value = String(s.framing.panY);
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
