// Teleprompter scrolling maths.

/** Speed 1–10 → pixels per second: speed × 0.15 lines a second, a line being 1.4 × the text size. */
export const pxPerSecond = (speed, fontSize) => speed * 0.15 * fontSize * 1.4;

/** Where the text is after `dtMs` more milliseconds, never past the end. */
export function advance(pos, dtMs, pxps, max) {
  return Math.min(max, Math.max(0, pos + (pxps * dtMs) / 1000));
}
