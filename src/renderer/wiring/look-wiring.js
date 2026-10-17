// Connects background effects (the live person cut-out) and the camera shape to the UI.
import { createSegmenter } from '../media/segmenter.js';
import { mountLookPanel } from '../ui/look-panel.js';
import { showMessage } from '../ui/messages.js';

async function pickPicture() {
  try {
    const picked = await window.takeOne.images.pick();
    return picked?.src ?? null;
  } catch (err) {
    showMessage({
      title: "That picture can't be used",
      detail: /unsupported/.test(err.message) ? 'Use a PNG, JPG or WebP file.' : err.message,
      tone: 'error', timeoutMs: 10_000,
    });
    return null;
  }
}

export function wireLook({ state, compositor }) {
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

  compositor.onCameraFrame((frame) => {
    if (state.get().background.mode !== 'none') segmenter.process(frame);
  });

  let wasOn = state.get().background.mode !== 'none';
  state.subscribe((s) => {
    const on = s.background.mode !== 'none';
    if (wasOn && !on) segmenter.reset(); // start fresh next time
    wasOn = on;
  });

  setInterval(() => {
    const on = state.get().background.mode !== 'none';
    panel.setStatus(on && !segmenter.ready() ? 'Getting the cut-out ready…' : null);
  }, 300);

  return { segmenter };
}
