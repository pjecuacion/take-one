// The simple backgrounds: one small shape repeated over near-black, in the main colour. Each is drawn
// only from `t` (seconds of movement), in units of a picture 540 high, so every size looks the same. ink(alpha) is the colour to draw with.
import { css, mix } from './motion-palette.js';

const TAU = Math.PI * 2;
const HEIGHT = 540;

/** 0…1: slow, bent waves crossing the whole picture. */
export const swell = (x, y, t) => 0.5 + 0.5 * Math.sin((x * 1.1 + y * 0.8 - t * 0.09) * TAU + Math.sin((y * 1.3 + t * 0.05) * TAU));

/** Adds a line of half length q through (x, y) at angle a. */
function stroke(ctx, x, y, q, a) {
  ctx.moveTo(x - q * Math.cos(a), y - q * Math.sin(a));
  ctx.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
}

/** Round dots in shifted rows that grow and shrink. */
function dots(ctx, w, h, t, ink) {
  const step = 24;
  ctx.fillStyle = ink(0.42);
  for (let y = step / 2, row = 0; y < h; y += step * 0.866, row += 1) {
    for (let x = 4 + ((row % 2) * step) / 2; x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 0.7 + 4.4 * swell(x / w, y / h, t) ** 2, 0, TAU);
      ctx.fill();
    }
  }
}

/** Small plus signs that turn a little and brighten. */
function plus(ctx, w, h, t, ink) {
  const step = 30;
  ctx.lineWidth = 1.6;
  for (let y = step / 2; y < h; y += step) {
    for (let x = 20; x < w; x += step) {
      const k = swell(x / w, y / h, t);
      ctx.strokeStyle = ink(0.12 + 0.45 * k);
      ctx.beginPath();
      stroke(ctx, x, y, 5.5, (k * TAU) / 4);
      stroke(ctx, x, y, 5.5, ((k + 1) * TAU) / 4);
      ctx.stroke();
    }
  }
}

/** Short dashes that turn like grass in the wind. */
function dashes(ctx, w, h, t, ink) {
  const step = 22;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink(0.4);
  ctx.beginPath();
  for (let y = step / 2; y < h; y += step) {
    for (let x = 12; x < w; x += step) {
      const angle = 1.5 * Math.sin(((x / w) * 0.8 + t * 0.04) * TAU) + 1.2 * Math.cos(((y / h) * 0.7 - t * 0.05) * TAU);
      stroke(ctx, x, y, 6, angle);
    }
  }
  ctx.stroke();
}

/** Thin lines from side to side that bend slowly. */
function lines(ctx, w, h, t, ink) {
  const count = 36;
  ctx.lineWidth = 1.3;
  for (let i = 0; i < count; i += 1) {
    ctx.strokeStyle = ink(0.16 + 0.3 * (0.5 + 0.5 * Math.sin(i * 0.5 - t * 0.5)));
    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const bend = Math.sin(((x / w) * 1.4 + t * 0.05 + i * 0.03) * TAU) * Math.sin(((x / w) * 0.5 + i * 0.02) * TAU);
      ctx.lineTo(x, ((i + 0.5) * h) / count + 9 * bend);
    }
    ctx.stroke();
  }
}

/** A wall of squares that light up one by one. */
function squares(ctx, w, h, t, ink) {
  const step = 32;
  for (let row = 0; row * step < h; row += 1) {
    for (let i = 0; i * step < w; i += 1) {
      const turn = (i * 0.754877 + row * 0.56984) % 1; // evenly scattered, never random
      const lit = Math.max(0, Math.sin((turn + t * 0.06) * TAU)) ** 3;
      ctx.fillStyle = ink(0.05 + 0.32 * lit);
      ctx.fillRect(i * step + 2, row * step - 2, step - 4, step - 4);
    }
  }
}

/** Rings that spread slowly from the bottom left corner. */
function rings(ctx, w, h, t, ink) {
  const count = 26;
  const gap = 46;
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i += 1) {
    const r = (i + ((t * 0.22) % 1)) * gap;
    ctx.strokeStyle = ink(0.42 * Math.min(1, r / 60) * (1 - r / (count * gap)));
    ctx.beginPath();
    ctx.arc(w * 0.1, h * 1.02, r, 0, TAU);
    ctx.stroke();
  }
}

const SHAPES = { dots, plus, dashes, lines, squares, rings };

/** Draws one of them over the whole picture. */
export const simplePattern = (name) => (ctx, w, h, t, { main, ink }) => {
  const scale = h / HEIGHT;
  ctx.fillStyle = css(mix(main, [11, 11, 13], 0.93));
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.scale(scale, scale);
  const light = mix(main, [255, 255, 255], 0.3);
  SHAPES[name](ctx, w / scale, HEIGHT, t, (alpha) => ink(light, alpha));
  ctx.restore();
};
