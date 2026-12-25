// The moving backgrounds behind side by side. Each is drawn only from `phase` (seconds of movement)
// and one main colour: the same phase always gives the same picture. All are dark, slow and low
// contrast, so eyes stay on the screen and the face. p.ink(colour, alpha) is the colour at the strength you set.
import { css, palette } from './motion-palette.js';
import { simplePattern } from './simple-patterns.js';

const TAU = Math.PI * 2;

/** Big soft lights drifting around. */
function glow(ctx, w, h, t, p) {
  const lights = [
    [p.main, 0.2, 0.25, 0.62, 0.11], [p.warm, 0.8, 0.2, 0.5, -0.09],
    [p.cool, 0.7, 0.85, 0.6, 0.07], [p.main, 0.15, 0.9, 0.45, -0.13],
  ];
  lights.forEach(([rgb, cx, cy, size, speed], i) => {
    const x = (cx + 0.14 * Math.sin(t * speed * TAU + i)) * w;
    const y = (cy + 0.16 * Math.cos(t * speed * TAU * 0.8 + i * 2)) * h;
    const r = size * h;
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, p.ink(rgb, 0.5));
    light.addColorStop(1, p.ink(rgb, 0));
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Layered hills of colour rolling along the bottom. */
function waves(ctx, w, h, t, p) {
  [[p.cool, 0.42, 0.09, 1.1, 0.05], [p.main, 0.58, 0.08, 1.5, -0.07], [p.warm, 0.72, 0.06, 1.9, 0.09]]
    .forEach(([rgb, top, height, bumps, speed], i) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let k = 0; k <= 48; k += 1) {
        const x = k / 48;
        const angle = (x * bumps + t * speed) * TAU + i * 1.7;
        ctx.lineTo(x * w, (top + height * Math.sin(angle) + height * 0.4 * Math.sin(angle * 1.7 + i)) * h);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = p.ink(rgb, 0.26);
      ctx.fill();
    });
}

const DOTS = 46;
const spread = (i, k) => (i * k) % 1; // evenly scattered, never random

/** Soft round lights floating up, near ones bigger and quicker. */
function dots(ctx, w, h, t, p) {
  for (let i = 1; i <= DOTS; i += 1) {
    const near = spread(i, 0.7548777);
    const r = (0.008 + 0.034 * near * near) * h;
    const rise = (spread(i, 0.5698403) + t * (0.012 + 0.025 * near)) % 1;
    const x = (spread(i, 0.6180340) + 0.012 * Math.sin(t * 0.5 + i)) * w;
    ctx.beginPath();
    ctx.arc(x, (1.06 - 1.12 * rise) * h, r, 0, TAU);
    ctx.fillStyle = p.ink([p.main, p.warm, p.cool][i % 3], 0.2 + 0.25 * (1 - near));
    ctx.fill();
  }
}

/** Wide slanted bands of light sliding sideways. */
function ribbons(ctx, w, h, t, p) {
  const step = w / 5;
  const slant = h * 0.55;
  const slide = (t * 0.02 * w) % (step * 3); // 3 colours, so it repeats without a jump
  for (let i = -5; i < 7; i += 1) {
    const x = i * step + slide;
    ctx.beginPath();
    ctx.moveTo(x + slant, 0);
    ctx.lineTo(x + slant + step * 0.62, 0);
    ctx.lineTo(x + step * 0.62, h);
    ctx.lineTo(x, h);
    ctx.closePath();
    ctx.fillStyle = p.ink([p.main, p.warm, p.cool][(i + 6) % 3], 0.2);
    ctx.fill();
  }
}

// 'black' is Dots: the name it was saved under when it was "Black dots", so old settings still work.
const SIMPLE = {
  black: simplePattern('dots'), plus: simplePattern('plus'), dashes: simplePattern('dashes'),
  lines: simplePattern('lines'), squares: simplePattern('squares'), rings: simplePattern('rings'),
};
const DRAW = { ...SIMPLE, glow, waves, dots, ribbons };

/** Fine detail needs the full size; the soft ones are drawn smaller and scaled up. */
export const motionScale = (motion) => (motion in SIMPLE ? 1 : 0.5);

/** strength 0…1: how clearly the shapes show over the dark base. 0 hides them, 0.5 is as designed, 1 is double. */
export function drawMotion(ctx, { w, h }, { motion, colour, strength = 0.5 }, phase) {
  const ink = (rgb, alpha) => css(rgb, Math.min(1, alpha * strength * 2));
  const p = { ...palette(colour), ink };
  ctx.fillStyle = css(p.base);
  ctx.fillRect(0, 0, w, h);
  DRAW[motion](ctx, w, h, phase, p);
}

/**
 * Adds up movement frame by frame, so changing the speed never makes the picture jump.
 * speed 0…1: 0 stands still, 0.5 is real time, 1 is twice as fast.
 */
export function createPhase() {
  let phase = 0;
  let last = null;
  return function step(timeMs, speed) {
    const dt = last === null ? 0 : (timeMs - last) / 1000;
    last = timeMs;
    if (dt > 0) phase += Math.min(dt, 0.1) * speed * 2; // after a pause it carries on where it was
    return phase;
  };
}
