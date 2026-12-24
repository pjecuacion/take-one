// Draws you over a blurred background once, on a canvas nobody sees. The graphics card is slow the first
// time it does this (about 0.1 s), which would pause a take at the first switch to such a scene (R101).
import { OUTPUT_SIZES } from './camera-fit.js';
import { createCameraPainter } from './camera-painter.js';

export function warmDraw(frame, mask) {
  const out = OUTPUT_SIZES.landscape;
  const canvas = Object.assign(document.createElement('canvas'), { width: out.w, height: out.h });
  const ctx = canvas.getContext('2d');
  const paint = createCameraPainter({ images: { get: () => null }, getMask: () => mask });
  paint(ctx, frame, {
    out, source: 'camera', mirror: false, bubble: { shape: 'full' }, framing: { zoom: 1, panX: 0, panY: 0 },
    background: { mode: 'blur', blur: 0.5 },
  }, 0);
  ctx.getImageData(0, 0, 1, 1); // waits until it's really drawn
}
