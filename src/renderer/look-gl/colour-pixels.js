/** Run a colour function ([r, g, b] 0…1 → the same) over RGBA pixels, into a new array. */
export function colourPixels(pixels, colour) {
  const out = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    const c = colour([pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255]);
    for (let k = 0; k < 3; k += 1) out[i + k] = c[k] * 255;
    out[i + 3] = 255;
  }
  return out;
}
