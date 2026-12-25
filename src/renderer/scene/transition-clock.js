// Notices a layout change or a scene switch and runs the animation. Each switch starts from what is on the picture right
// then, so pressing the key again halfway never makes anything jump.
import { makeCanvas, sizedCanvas } from './backdrop.js';
import { layoutOf, layoutView } from './layout-view.js';
import { moveView, SWITCH_MS } from './transition.js';

export const FADE_MS = 240;
const keyOf = (scene) => {
  const mode = layoutOf(scene);
  return mode && (mode === 'side' ? `side-${scene.layout.cameraSide}` : mode);
};

/** onMove(): the layout starts to change (not for Cut, or a scene that only looks different). */
export function createTransitionClock({ canvas = makeCanvas, onMove = () => {} } = {}) {
  let key = null;
  let shown = null; // the view last drawn
  let move = null; // { style, from, startMs, id }
  let count = 0;
  let switches = 0; // scene switches seen so far
  const old = canvas(); // the last picture, for the fade

  function begin(ctx, style, timeMs) {
    move = style === 'cut' ? null : { style, from: shown, startMs: timeMs, id: ++count };
    if (style !== 'fade') return;
    const { width, height } = ctx.canvas;
    sizedCanvas(old, width, height).getContext('2d').drawImage(ctx.canvas, 0, 0);
  }

  /** A new layout moves its own way; a scene that only looks different fades. */
  function notice(ctx, scene, next, timeMs) {
    const style = scene.layout.transition;
    const switched = (scene.switches ?? 0) !== switches;
    switches = scene.switches ?? 0;
    if (key && next && next !== key) {
      begin(ctx, style, timeMs);
      if (move) onMove();
    } else if (switched) begin(ctx, style === 'cut' ? 'cut' : 'fade', timeMs);
    else if (next !== key) move = null;
    key = next;
  }

  /**
   * Call before drawing a frame. null: draw the layout as it is. { view }: draw this moving view.
   * { picture, alpha }: draw the layout, then the old picture over it.
   */
  return function step(ctx, scene, screenSize, timeMs) {
    const next = keyOf(scene);
    const to = next ? layoutView(scene, screenSize) : null;
    notice(ctx, scene, next, timeMs);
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
