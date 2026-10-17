/*
 * Purpose: mic level maths for the level bar.
 * Expected: silence is -100 dB; half scale is about -6 dB; full scale counts as clipping;
 *   the bar maps -60..0 dB to 0..100%.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { levelFromSamples, levelPercent } from '../../src/renderer/media/mic-meter.js';

it('silence', () => expect(levelFromSamples(new Float32Array(512))).toMatchObject({ peakDb: -100, clipping: false }));
it('half scale ≈ -6 dB', () => {
  const half = Float32Array.from({ length: 512 }, (_, i) => (i % 2 ? 0.5 : -0.5));
  expect(levelFromSamples(half).peakDb).toBeCloseTo(-6.02, 1);
});
it('full scale clips', () => expect(levelFromSamples(Float32Array.of(1, -1)).clipping).toBe(true));
it('bar width', () => {
  expect(levelPercent(-100)).toBe(0);
  expect(levelPercent(-30)).toBe(50);
  expect(levelPercent(3)).toBe(100);
});
