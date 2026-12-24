// The colours a moving background uses, all worked out from the one colour you pick: the colour,
// two close neighbours on the colour wheel, and a dark base. Grey stays grey.
const NEIGHBOUR = 24; // degrees either way: close enough that orange never turns purple

export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const css = (rgb, alpha = 1) => `rgba(${rgb.join(',')},${alpha})`;

/** Hue in degrees (0 for greys). */
export function hueOf([r, g, b]) {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (!range) return 0;
  let sector = (r - g) / range + 4;
  if (max === r) sector = (g - b) / range;
  else if (max === g) sector = (b - r) / range + 2;
  return (sector * 60 + 360) % 360;
}

/** The same strength and brightness, turned round the colour wheel. */
export function turnHue(rgb, degrees) {
  const max = Math.max(...rgb);
  const range = max - Math.min(...rgb);
  const hue = (hueOf(rgb) + degrees + 360) % 360;
  return [5, 3, 1].map((n) => {
    const k = (n + hue / 60) % 6;
    return Math.round(max - range * Math.max(0, Math.min(k, 4 - k, 1)));
  });
}

export function palette(hex) {
  const main = hexToRgb(hex);
  return {
    main,
    warm: turnHue(main, -NEIGHBOUR),
    cool: turnHue(main, NEIGHBOUR),
    base: mix(main, [10, 10, 12], 0.88),
  };
}
