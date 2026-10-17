// Connects the overlay actions to the layers list, the properties panel and the image picker.
import { createHistory } from '../overlays/history.js';
import { createOverlayActions } from '../overlays/actions.js';
import { canvasMeasure } from '../scene/draw-text.js';
import { mountLayersPanel } from '../ui/layers-panel.js';
import { mountPropertiesPanel } from '../ui/properties-panel.js';
import { showMessage } from '../ui/messages.js';

function naturalSize(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ naturalW: img.naturalWidth, naturalH: img.naturalHeight });
    img.onerror = () => reject(new Error('The picture could not be opened.'));
    img.src = src;
  });
}

export function wireOverlays({ state }) {
  let render = () => {};
  const measure = canvasMeasure(document.createElement('canvas').getContext('2d'));
  const actions = createOverlayActions({ state, history: createHistory(), measure, onSelect: () => render() });

  async function addImage() {
    try {
      const picked = await window.takeOne.images.pick();
      if (picked) actions.add('image', { src: picked.src, ...(await naturalSize(picked.src)) });
    } catch (err) {
      const unsupported = /unsupported/.test(err.message);
      showMessage({
        title: "That picture can't be used",
        detail: unsupported ? 'Use a PNG, JPG or WebP file.' : err.message,
        tone: 'error', timeoutMs: 10_000,
      });
    }
  }

  const layers = mountLayersPanel({ actions, onAddImage: addImage });
  const props = mountPropertiesPanel({ actions });
  render = () => {
    layers.render(actions.list(), actions.selectedId());
    props.render(actions.selected());
  };
  state.subscribe(() => render());
  render();
  return { actions, render };
}
