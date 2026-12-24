// Connects the overlay actions to the layers list, the properties panel, the image picker and
// the mouse/keyboard editor on the preview.
import { createHistory } from '../overlays/history.js';
import { createOverlayActions } from '../overlays/actions.js';
import { attachEditor } from '../overlays/editor.js';
import { createSelectionLayer } from '../overlays/selection-layer.js';
import { createSpotDrag } from '../overlays/spot-drag.js';
import { bubbleItem } from '../scene/bubble.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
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

function imageAdder(actions) {
  return async () => {
    try {
      const picked = await window.takeOne.images.pick();
      if (picked) actions.add('image', { src: picked.src, ...(await naturalSize(picked.src)) });
    } catch (err) {
      showMessage({
        title: "That picture can't be used",
        detail: /unsupported/.test(err.message) ? 'Use a PNG, JPG or WebP file.' : err.message,
        tone: 'error',
        timeoutMs: 10_000,
      });
    }
  };
}

/** Drag your own picture in Side by side or the bubble. cameraTrack(): the live camera, or nothing. */
function spotDrag(state, cameraTrack) {
  return createSpotDrag({
    state,
    cameraSize() {
      const { width, height } = cameraTrack()?.getSettings() ?? {};
      return width && height ? { w: width, h: height } : null;
    },
    onRefused: () => showMessage({
      title: 'Auto-frame is placing your picture', key: 'spot-auto', timeoutMs: 10_000,
      detail: 'To drag it yourself, switch off Auto-frame under Picture.',
    }),
  });
}

export function wireOverlays({ state, images, getScene, cameraTrack }) {
  let render = () => {};
  const measure = canvasMeasure(document.createElement('canvas').getContext('2d'));
  const actions = createOverlayActions({ state, history: createHistory(), measure, onSelect: () => render() });
  const layers = mountLayersPanel({ actions, onAddImage: imageAdder(actions) });
  const props = mountPropertiesPanel({ actions });
  const editLayer = document.querySelector('#edit-layer');
  const selection = createSelectionLayer(editLayer);
  const getItems = () => {
    const s = state.get();
    const bubble = bubbleItem(s, OUTPUT_SIZES[s.format]);
    return bubble ? [bubble, ...s.overlays[s.format]] : s.overlays[s.format];
  };
  attachEditor(editLayer, { actions, getScene, getItems, inside: spotDrag(state, cameraTrack) });

  render = () => {
    layers.render(actions.list(), actions.selectedId());
    props.render(actions.selected());
    selection.render({
      scene: getScene(), selected: actions.selected(), isBroken: images.isBroken, grid: state.get().grid,
    });
  };
  state.subscribe(() => render());
  new ResizeObserver(() => render()).observe(editLayer);
  render();
  return { actions, render };
}
