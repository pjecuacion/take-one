// Notices a layout change and runs the switch. Each switch starts from what is on the picture right
// then, so pressing the key again halfway never makes anything jump.
import { makeCanvas, sizedCanvas } from './backdrop.js';
import { layoutOf, layoutView } from './layout-view.js';
import { moveView, SWITCH_MS } from './transition.js';

export const FADE_MS = 240;
const keyOf = (scene) => {
  const mode = layoutOf(scene);
  return mode && (mode === 'side' ? `side-${scene.layout.cameraSide}` : mode);
};

export function createTransitionClock({ canvas = makeCanvas } = {}) {
  let key = null;
  let shown = null; // the view last drawn
  let move = null; // { style, from, startMs, id }
  let count = 0;
  const old = canvas(); // the last picture, for the fade

  function begin(ctx, scene, timeMs) {
    const style = scene.layout.transition;
    move = style === 'cut' ? null : { style, from: shown, startMs: timeMs, id: ++count };
    if (style !== 'fade') return;
    const { width, height } = ctx.canvas;
    sizedCanvas(old, width, height).getContext('2d').drawImage(ctx.canvas, 0, 0);
  }

  /**
   * Call before drawing a frame. null: draw the layout as it is. { view }: draw this moving view.
   * { picture, alpha }: draw the layout, then the old picture over it.
   */
  return function step(ctx, scene, screenSize, timeMs) {
    const next = keyOf(scene);
    if (!next) {
      key = shown = move = null;
      return null;
    }
    const to = layoutView(scene, screenSize);
    if (key && next !== key) begin(ctx, scene, timeMs);
    key = next;
    const p = move ? (timeMs - move.startMs) / (move.style === 'fade' ? FADE_MS : SWITCH_MS) : 1;
    if (p >= 1 || p < 0) {
      move = null;
      shown = to;
      return null;
    }
    if (move.style === 'fade') {
      shown = to;
      return { picture: old, alpha: 1 - p };
    }
    shown = moveView(move.style, move.from, to, p, { cameraOnLeft: scene.layout.cameraSide === 'left', out: scene.out });
    return { view: { ...shown, id: move.id } };
  };
}
