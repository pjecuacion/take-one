// Small colour steps the built-in looks are made from. Colours are [r, g, b], each 0…1.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const clampRgb = (c) => c.map(clamp01);

/** Brightness as the eye sees it (Rec. 709 weights). */
export const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** s < 1 → less colour, s > 1 → more colour. */
export function saturation(c, s) {
  const l = lum(c);
  return clampRgb(c.map((v) => l + (v - l) * s));
}

/** a > 0 → more contrast (a soft S-curve, never clips); a < 0 → flatter. a is −1…1. */
export function contrast(c, a) {
  if (a >= 0) return c.map((v) => v + (v * v * (3 - 2 * v) - v) * a);
  return c.map((v) => 0.5 + (v - 0.5) * (1 + a));
}

/** Faded film: blacks lifted to `lift`, whites lowered by `roll`. */
export const fade = (c, lift, roll = 0) => c.map((v) => lift + v * (1 - lift - roll));

/** t > 0 → warmer (more red, less blue); t < 0 → cooler. t is −1…1. */
export const warmth = (c, t) => clampRgb([c[0] * (1 + 0.1 * t), c[1] * (1 + 0.015 * t), c[2] * (1 - 0.1 * t)]);

/** m > 0 → a little magenta, m < 0 → a little green. */
export const tint = (c, m) => clampRgb([c[0], c[1] * (1 - 0.05 * m), c[2]]);

/** g > 1 → brighter mid-tones, g < 1 → darker; black and white stay put. */
export const gamma = (c, g) => c.map((v) => v ** (1 / g));

/** Colour the shadows with `shadow` and the highlights with `high` ([r, g, b] shifts). */
export function splitTone(c, shadow, high, amount = 1) {
  const l = lum(c);
  return clampRgb(c.map((v, k) => v + amount * ((1 - l) * shadow[k] + l * high[k])));
}

/** Black and white (with an optional slight colour cast). */
export function mono(c, cast = [0, 0, 0]) {
  const l = lum(c);
  return clampRgb(cast.map((d) => l + d));
}

/** Multiply red, green and blue, like coloured glass in front of the lens. */
export const cast = (c, gains) => clampRgb(c.map((v, k) => v * gains[k]));

function hueOf([r, g, b], max, chroma) {
  if (max === r) return 60 * (((g - b) / chroma + 6) % 6);
  return max === g ? 60 * ((b - r) / chroma + 2) : 60 * ((r - g) / chroma + 4);
}

/** Turn a colour round the colour wheel by `deg`, keeping its brightness. */
export function turnHue(c, deg) {
  const l = lum(c);
  const [r, g, b] = c.map((v) => v - l);
  const cos = Math.cos((deg * Math.PI) / 180);
  const side = Math.sin((deg * Math.PI) / 180) / Math.sqrt(3);
  const third = ((1 - cos) * (r + g + b)) / 3;
  const turned = [r * cos + (b - g) * side + third, g * cos + (r - b) * side + third, b * cos + (g - r) * side + third];
  const off = lum(turned);
  return clampRgb(turned.map((v) => l + v - off));
}

/**
 * Change only the colours near `hue` (0 red, 120 green, 240 blue), fading out over `width` degrees.
 * Greys are left alone. turn: degrees round the wheel; sat, light: 1 = no change.
 */
export function band(c, { hue, width, turn = 0, sat = 1, light = 1 }) {
  const max = Math.max(...c);
  const chroma = max - Math.min(...c);
  if (chroma < 1e-6) return c;
  const away = Math.abs(((hueOf(c, max, chroma) - hue + 540) % 360) - 180);
  const near = clamp01(1 - away / width);
  const w = near * near * (3 - 2 * near) * clamp01(chroma * 4);
  const changed = saturation(turnHue(c, turn), sat).map((v) => v * light);
  return clampRgb(c.map((v, k) => v + (changed[k] - v) * w));
}

/** Run a colour through steps in order: pipe(c, [fn, ...args], …). */
export function pipe(c, ...steps) {
  return clampRgb(steps.reduce((acc, [fn, ...args]) => fn(acc, ...args), c));
}
