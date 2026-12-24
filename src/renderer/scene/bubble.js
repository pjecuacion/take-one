// Where the camera bubble sits: its square box from { cx, cy, size }, and back again.
import { bubbleLayout } from './bubble-layout.js';
import { SIDE_RADIUS, sideBoxes } from './side-by-side.js';

export const ROUNDED_RADIUS = 0.2; // corner radius of a rounded bubble, as a share of its side
const MIN_SIZE = 0.15;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A square, `size` × the frame's shorter side, centred on (cx, cy) given as fractions. */
export function bubbleBox(place, out) {
  const side = place.size * Math.min(out.w, out.h);
  return { x: place.cx * out.w - side / 2, y: place.cy * out.h - side / 2, w: side, h: side };
}

/** The camera's box in a scene: the whole frame, the tall side-by-side box, or the bubble. */
export function cameraBox({ out, bubble, place, layout }) {
  if (bubble.shape === 'full') return { x: 0, y: 0, w: out.w, h: out.h };
  if (bubble.shape === 'tall') return sideBoxes(out, layout.cameraSide).camera;
  return bubbleBox(place, out);
}

/** A box on the move between layouts brings its own radius (r). */
export const cornerRadius = (box, shape) => box.r ?? (shape === 'tall' ? SIDE_RADIUS : box.w * ROUNDED_RADIUS);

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

/** The bubble as an editor item (behind every overlay), or null when there's nothing to drag. */
export function bubbleItem(settings, out) {
  const { shape, place } = bubbleLayout(settings);
  if (shape === 'full' || shape === 'none' || shape === 'tall') return null;
  const box = bubbleBox(place, out);
  return { id: 'camera', type: 'bubble', name: 'Camera', visible: true, opacity: 1, ...box };
}
