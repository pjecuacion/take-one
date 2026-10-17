// Person mask maths: MediaPipe's confidence (0…1 per pixel) → a soft alpha mask, steadied
// against the previous frame so the edge doesn't flicker.
const LOW = 0.3;
const HIGH = 0.7;

export function smoothstep(lo, hi, x) {
  const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

/**
 * Writes alpha into `out` (RGBA bytes, alpha at every 4th byte) and returns the blended
 * confidence, which the caller passes back as `previous` next frame. `into` is reused storage.
 */
export function maskToAlpha(confidence, previous, out, into = new Float32Array(confidence.length)) {
  for (let i = 0; i < confidence.length; i += 1) {
    const c = previous ? 0.5 * confidence[i] + 0.5 * previous[i] : confidence[i];
    into[i] = c;
    out[i * 4 + 3] = Math.round(255 * smoothstep(LOW, HIGH, c));
  }
  return into;
}

/** Which confidence mask is "person": the second of two (background, person), else the only one. */
export const personMaskIndex = (count) => (count > 1 ? 1 : 0);
