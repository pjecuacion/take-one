// Dragging your own picture inside the tall Side by side box or the bubble, to choose which part of
// the camera shows.
import { bubbleLayout } from '../scene/bubble-layout.js';
import { bubbleBox } from '../scene/bubble.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
import { dragPosition, framingFor, spotHome, withPosition } from '../scene/camera-spot.js';
import { sideBoxes } from '../scene/side-by-side.js';

/** cameraSize(): { w, h } or null without a camera. onRefused(): auto-frame is moving the picture. */
export function createSpotDrag({ state, cameraSize, onRefused }) {
  let drag = null;
  const box = () => {
    const s = state.get();
    const out = OUTPUT_SIZES[s.format];
    const home = spotHome(s);
    if (home === 'layout') return sideBoxes(out, s.layout.cameraSide).camera;
    return home ? bubbleBox(bubbleLayout(s).place, out) : null;
  };

  function hits(p) {
    const b = box();
    return Boolean(b && cameraSize()) && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  return {
    hits,
    /** True when the drag has started. */
    start(p) {
      if (!hits(p)) return false;
      const s = state.get();
      if (s.autoFrame) {
        onRefused();
        return false;
      }
      drag = { p, home: spotHome(s), from: framingFor(s), src: cameraSize(), box: box() };
      return true;
    },
    move(p) {
      if (!drag || spotHome(state.get()) !== drag.home) return; // a key can change the layout mid-drag
      const by = { dx: p.x - drag.p.x, dy: p.y - drag.p.y };
      state.update((s) => withPosition(s, dragPosition(drag.from, by, drag)));
    },
    end() { drag = null; },
    dragging: () => Boolean(drag),
  };
}
