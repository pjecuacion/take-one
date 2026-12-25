/*
 * Purpose: the shapes of the moving backgrounds stay small (R123).
 * Expected: the biggest dots and floating lights are at most the agreed share of the picture's height; the
 *   squares are 30 across a full-width picture; the smaller ribbons and rings still fill the whole picture,
 *   and the ribbons repeat without a jump.
 * Related bug/lesson: none.
 * Preconditions: a fake 2D context that records calls.
 */
import { expect, it } from 'vitest';
import { drawMotion } from '../../src/renderer/scene/motion-background.js';

const [W, H] = [960, 540];
function calls(motion, phase, w = W, h = H) {
  const list = [];
  const ctx = new Proxy({}, {
    get: (_t, key) => (...args) => { list.push([key, ...args]); return { addColorStop() {} }; },
    set: () => true,
  });
  drawMotion(ctx, { w, h }, { motion, colour: '#4f46e5' }, phase);
  return list;
}
const PHASES = Array.from({ length: 80 }, (_, i) => i * 0.5);
const radii = (motion, phase) => calls(motion, phase).filter(([k]) => k === 'arc').map((a) => a[3]);
const biggest = (motion) => Math.max(...PHASES.flatMap((t) => radii(motion, t))) / H;

it('dots and floating lights are small', () => {
  expect(biggest('black')).toBeLessThan(0.0096); // 0.0142 before 0.22.0
  expect(biggest('dots')).toBeLessThan(0.0285); // 0.042 before
});

it('30 squares fit across the picture', () => {
  const tops = calls('squares', 5).filter(([k]) => k === 'fillRect').slice(2).map((r) => r[2]);
  expect(tops.filter((y) => y === tops[0])).toHaveLength(30);
});

it('rings reach the far corner at every moment', () => {
  const far = Math.hypot(W * 0.9, H * 1.02);
  for (const t of PHASES) expect(Math.max(...radii('rings', t)), `at ${t}`).toBeGreaterThan(far);
});

/** The ribbons that can be seen: [top left, bottom left] of each. */
const ribbons = (t, w, h) => {
  const list = calls('ribbons', t, w, h);
  const top = list.filter(([k]) => k === 'moveTo').map((c) => c[1]);
  const wide = (w / 8) * 0.62;
  return top.map((x) => [x, x - h * 0.55]).filter(([a, b]) => a + wide > 1 && b < w - 1);
};

it.each([['wide', W, H], ['tall', H, W]])('ribbons fill a %s picture and repeat without a jump', (_name, w, h) => {
  const step = w / 8;
  for (const t of PHASES) {
    const seen = ribbons(t, w, h);
    expect(seen[0][0], `left at ${t}`).toBeLessThanOrEqual(step);
    expect(seen.at(-1)[1], `right at ${t}`).toBeGreaterThanOrEqual(w - step - 1);
  }
  const loop = 3 / 8 / 0.02;
  const [before, after] = [ribbons(loop - 1e-6, w, h), ribbons(loop + 1e-6, w, h)];
  expect(after.length).toBe(before.length);
  after.forEach(([x], i) => expect(x).toBeCloseTo(before[i][0], 1));
});
