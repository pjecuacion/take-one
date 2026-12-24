// "Black dots": a near-black background with a field of small dots that rolls like hills. The dots
// take the main colour and the black gets a hint of it. Drawn only from `phase`, like the others.
import { css, mix } from './motion-palette.js';

const TAU = Math.PI * 2;
const STEP = 1 / 77; // space between dots, as a share of the height (14 px at 1080p)
const DOT = 0.0031; // dot size, same scale (about 3 px)
const LEVELS = 8; // dots are drawn in groups of equal brightness, which is much quicker

/** Where the top of the hills is at x (0…1), as a share of the height. */
export function hillTop(x, t) {
  return 0.52 + 0.07 * Math.sin((x * 1.3 + t * 0.045) * TAU) + 0.04 * Math.sin((x * 2.9 - t * 0.06) * TAU + 1.3);
}

/** 0…1: nothing above the hills, a soft edge, then brighter bands rolling through. */
function brightness(x, y, t) {
  const depth = y - hillTop(x, t);
  if (depth <= 0) return 0;
  const edge = Math.min(1, depth / 0.1);
  return edge * (0.62 + 0.38 * Math.sin((x * 0.9 + y * 1.6 - t * 0.07) * TAU));
}

function paintBlack(ctx, w, h, main) {
  const light = ctx.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, w * 0.62);
  light.addColorStop(0, css(mix(main, [18, 18, 18], 0.9)));
  light.addColorStop(1, css(mix(main, [10, 10, 10], 0.97)));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
}

export function drawDotField(ctx, w, h, t, { main }) {
  paintBlack(ctx, w, h, main);
  const dot = mix(main, [255, 255, 255], 0.35);
  const step = STEP * h;
  const size = DOT * h;
  const groups = Array.from({ length: LEVELS }, () => []);
  for (let x = step / 2; x < w; x += step) {
    for (let y = step / 2; y < h; y += step) {
      const level = Math.ceil(brightness(x / w, y / h, t) * LEVELS);
      if (level > 0) groups[level - 1].push(x, y);
    }
  }
  groups.forEach((spots, i) => {
    ctx.fillStyle = css(dot, (0.5 * (i + 1)) / LEVELS);
    for (let k = 0; k < spots.length; k += 2) ctx.fillRect(spots[k] - size / 2, spots[k + 1] - size / 2, size, size);
  });
}
