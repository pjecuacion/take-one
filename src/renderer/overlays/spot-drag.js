// Dragging your own picture inside the tall Side by side box, to choose which part of the camera shows.
import { isSideBySide } from '../../shared/settings-layout.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
import { sideBoxes } from '../scene/side-by-side.js';
import { dragPosition, framingFor, withPosition } from '../scene/side-spot.js';

/** cameraSize(): { w, h } or null without a camera. onRefused(): auto-frame is moving the picture. */
export function createSpotDrag({ state, cameraSize, onRefused }) {
  let drag = null;
  const box = () => {
    const s = state.get();
    return isSideBySide(s) ? sideBoxes(OUTPUT_SIZES[s.format], s.layout.cameraSide).camera : null;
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
      drag = { p, from: framingFor(s), src: cameraSize(), box: box() };
      return true;
    },
    move(p) {
      if (!drag || !isSideBySide(state.get())) return; // a key can change the layout mid-drag
      const by = { dx: p.x - drag.p.x, dy: p.y - drag.p.y };
      state.update((s) => withPosition(s, dragPosition(drag.from, by, drag)));
    },
    end() { drag = null; },
    dragging: () => Boolean(drag),
  };
}
