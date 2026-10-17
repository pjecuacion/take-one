/*
 * Purpose: background picture fitting and blur strength (R35).
 * Expected: a too-wide picture is cropped at its sides, a too-tall one at top and bottom, both
 *   centred; blur strength 0…1 maps to 1…12 px and is clamped.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { blurPx, coverRect } from '../../src/renderer/scene/backdrop.js';

it('a too-wide picture is cropped at the sides', () => {
  const r = coverRect(4000, 1000, 1920, 1080);
  expect(r.sh).toBeCloseTo(1000);
  expect(r.sy).toBeCloseTo(0);
  expect(r.sw).toBeCloseTo(1777.78, 1);
  expect(r.sx).toBeCloseTo((4000 - 1777.78) / 2, 1);
});
it('a too-tall picture is cropped at top and bottom', () => {
  const r = coverRect(1000, 4000, 1920, 1080);
  expect(r.sw).toBe(1000);
  expect(r.sh).toBeCloseTo(562.5);
  expect(r.sy).toBeCloseTo((4000 - 562.5) / 2);
});
it('blur strength', () => {
  expect(blurPx(0)).toBe(1);
  expect(blurPx(1)).toBe(12);
  expect(blurPx(5)).toBe(12);
  expect(blurPx(-1)).toBe(1);
});
