/*
 * Purpose: person mask maths for background effects (R35).
 * Expected: confidence 0 → transparent, 1 → solid, 0.5 → half; each frame is blended 50/50 with
 *   the previous one (and returned for next time); the person mask is the second of two masks.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { maskToAlpha, personMaskIndex, smoothstep } from '../../src/renderer/scene/person-mask.js';

const alphaOf = (out) => [...out].filter((_, i) => i % 4 === 3);

it('smoothstep edges', () => {
  expect(smoothstep(0.3, 0.7, 0.1)).toBe(0);
  expect(smoothstep(0.3, 0.7, 0.9)).toBe(1);
  expect(smoothstep(0.3, 0.7, 0.5)).toBeCloseTo(0.5);
});
it('confidence → alpha', () => {
  const out = new Uint8ClampedArray(12);
  maskToAlpha(Float32Array.of(0, 1, 0.5), null, out);
  expect(alphaOf(out)).toEqual([0, 255, 128]);
});
it('blends with the previous frame and returns the blend', () => {
  const out = new Uint8ClampedArray(8);
  const blended = maskToAlpha(Float32Array.of(1, 0), Float32Array.of(0, 1), out);
  expect([...blended]).toEqual([0.5, 0.5]);
  expect(alphaOf(out)).toEqual([128, 128]);
});
it('writes into the storage it is given', () => {
  const into = new Float32Array(1);
  expect(maskToAlpha(Float32Array.of(0.2), null, new Uint8ClampedArray(4), into)).toBe(into);
});
it('picks the person mask', () => {
  expect(personMaskIndex(1)).toBe(0);
  expect(personMaskIndex(2)).toBe(1);
});
