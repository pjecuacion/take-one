// Connects background effects (the live person cut-out) and the camera shape to the UI.
import { createSegmenter } from '../media/segmenter.js';
import { warmDraw } from '../scene/warm-draw.js';
import { mountLookPanel } from '../ui/look-panel.js';
import { showMessage } from '../ui/messages.js';
import { pickPicture } from './pick-picture.js';

const NO_CAMERA_MS = 1000; // no camera picture for this long: nothing to cut out

export function wireLook({ state, compositor, draw = warmDraw }) {
  let panel = null;
  const segmenter = createSegmenter({
    onUnavailable: (err) => {
      state.update((s) => ({ ...s, background: { ...s.background, mode: 'none' } }));
      panel.setUnavailable("Background effects aren't available on this PC.");
      showMessage({
        title: "Background effects couldn't start",
        detail: err?.message || String(err),
        tone: 'warn', timeoutMs: 12_000,
      });
    },
  });
  panel = mountLookPanel(state, { pickPicture });

  const isOn = () => state.get().background.mode !== 'none';
  let waiting = []; // called when the cut-out a scene needs is ready (0.16.0)
  let holds = 0; // how many are about to need the cut-out, so keep making it
  let warm = 'no'; // 'no' → 'soon' (waiting for a camera picture) → 'yes'
  let lastFrameMs = -Infinity;
  function settle() {
    if (!waiting.length || (!segmenter.ready() && !segmenter.failed() && performance.now() - lastFrameMs < NO_CAMERA_MS)) return;
    waiting.forEach((done) => done());
    waiting = [];
  }

  compositor.onCameraFrame((frame) => {
    lastFrameMs = performance.now();
    if (isOn() || holds || warm === 'soon') segmenter.process(frame);
    settle();
    if (warm !== 'soon' || !(segmenter.ready() || segmenter.failed())) return;
    warm = 'yes';
    if (isOn() || holds) return; // it's being drawn already
    if (segmenter.ready()) draw(frame, segmenter.mask());
    segmenter.reset();
  });

  let wasOn = isOn();
  state.subscribe((s) => {
    const on = s.background.mode !== 'none';
    if (wasOn && !on) segmenter.reset(); // start fresh next time
    wasOn = on;
  });

  setInterval(() => {
    const on = state.get().background.mode !== 'none';
    panel.setStatus(on && !segmenter.ready() ? 'Getting the cut-out ready…' : null);
    settle();
  }, 300);

  /** Resolves once this background can be shown without a glimpse of your room. Then call release(). */
  function prepare({ mode }) {
    holds += 1;
    if (mode === 'none' || (isOn() && segmenter.ready())) return Promise.resolve();
    return new Promise((done) => { waiting.push(done); });
  }
  function release() {
    holds -= 1;
    if (!holds && !isOn()) segmenter.reset();
  }

  return {
    segmenter,
    prepare,
    release,
    /** Make and draw one cut-out nobody sees: the first one is slow, and would pause a take. */
    warmUp() {
      if (warm !== 'no') return;
      warm = 'soon';
      segmenter.preload();
    },
  };
}
