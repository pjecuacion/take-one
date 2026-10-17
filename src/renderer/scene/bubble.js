// Where the camera bubble sits: its square box from { cx, cy, size }, and back again.
export const ROUNDED_RADIUS = 0.2; // corner radius of a rounded bubble, as a share of its side
const MIN_SIZE = 0.15;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A square, `size` × the frame's shorter side, centred on (cx, cy) given as fractions. */
export function bubbleBox(place, out) {
  const side = place.size * Math.min(out.w, out.h);
  return { x: place.cx * out.w - side / 2, y: place.cy * out.h - side / 2, w: side, h: side };
}

/** The reverse of bubbleBox, kept square, at least 15% big, with its centre on the frame. */
export function placeFromBox(box, out) {
  const short = Math.min(out.w, out.h);
  const size = clamp(Math.max(box.w, box.h) / short, MIN_SIZE, 1);
  const half = (size * short) / 2;
  return {
    cx: clamp((box.x + half) / out.w, 0, 1),
    cy: clamp((box.y + half) / out.h, 0, 1),
    size,
  };
}

/** The bubble as an editor item (behind every overlay), or null when the camera fills the frame. */
export function bubbleItem(settings, out) {
  if (settings.bubble.shape === 'full') return null;
  const box = bubbleBox(settings.bubblePlace[settings.format], out);
  return { id: 'camera', type: 'bubble', name: 'Camera', visible: true, opacity: 1, ...box };
}
