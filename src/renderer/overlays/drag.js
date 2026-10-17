// What a mouse drag changes on an overlay: moving it, resizing it, or moving an arrow's end.
import { moveBy, resizeBox } from './geometry.js';

const ALWAYS_KEEP_SHAPE = new Set(['text', 'image', 'bubble']);

function pick(o, keys) {
  return Object.fromEntries(keys.map((k) => [k, o[k]]));
}

/**
 * drag = { mode: 'move' | 'resize', handle, start: {x,y}, orig: overlay }.
 * limits = { min, max } side lengths (the camera bubble has them). Returns the patch for actions.update().
 */
export function dragPatch(drag, p, { shift = false, limits = {} } = {}) {
  const { orig } = drag;
  if (drag.mode === 'move') {
    const moved = moveBy(orig, p.x - drag.start.x, p.y - drag.start.y);
    return orig.type === 'arrow' ? pick(moved, ['x1', 'y1', 'x2', 'y2']) : pick(moved, ['x', 'y']);
  }
  if (orig.type === 'arrow') return drag.handle === 'p1' ? { x1: p.x, y1: p.y } : { x2: p.x, y2: p.y };
  const keepRatio = shift || ALWAYS_KEEP_SHAPE.has(orig.type);
  const box = resizeBox(orig, drag.handle, p, { keepRatio, ...limits });
  if (orig.type === 'text') {
    // Text scales its font size; its box is re-measured from the new size.
    return { x: box.x, y: box.y, size: Math.max(8, Math.round(orig.size * (box.h / orig.h))) };
  }
  return box;
}
