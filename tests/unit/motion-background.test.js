/*
 * Purpose: the moving backgrounds behind side by side (R85) and their strength (R122).
 * Expected: the same moment always draws the same picture, a later one differs; speed 0 stands
 *   still; strength 0 hides the shapes, 0.5 is the normal look, more shows them better; changing the speed or a long pause never makes it jump; a clock going back is harmless.
 * Related bug/lesson: none.
 * Preconditions: a fake 2D context that records calls and fill colours.
 */
import { describe, expect, it } from 'vitest';
import { createPhase, drawMotion } from '../../src/renderer/scene/motion-background.js';
import { MOTIONS } from '../../src/shared/settings-layout.js';

function drawn(motion, phase, look = {}) {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_t, key) => (...args) => {
      calls.push([key, ...args]);
      return { addColorStop: (...stop) => calls.push(['stop', ...stop]) };
    },
    set: (_t, key, value) => {
      if (typeof value === 'string') calls.push([key, value]);
      return true;
    },
  });
  drawMotion(ctx, { w: 960, h: 540 }, { motion, colour: '#4f46e5', ...look }, phase);
  return JSON.stringify(calls);
}

describe.each(MOTIONS)('%s', (motion) => {
  it('is the same for the same moment', () => expect(drawn(motion, 12.5)).toBe(drawn(motion, 12.5)));
  it('moves', () => expect(drawn(motion, 13)).not.toBe(drawn(motion, 12.5)));
  it('never draws a broken number, even after hours', () => expect(drawn(motion, 40_000)).not.toMatch(/null|NaN/));
});

/** How solid each see-through colour is, in drawing order. The dark base (always 1) is left out. */
const solid = (motion, strength) => [...drawn(motion, 12.5, { strength }).matchAll(/rgba\([\d,]+,([\d.e-]+)\)/g)]
  .map((m) => Number(m[1])).slice(motion in { glow: 1, waves: 1, dots: 1, ribbons: 1 } ? 1 : 2);

describe.each(MOTIONS)('strength of %s', (motion) => {
  it('0.5 is the normal look', () => expect(drawn(motion, 12.5, { strength: 0.5 })).toBe(drawn(motion, 12.5)));
  it('0 hides the shapes', () => expect(Math.max(...solid(motion, 0))).toBe(0));
  it('goes up evenly to double, never past solid', () => {
    const [low, normal, high] = [0.25, 0.5, 1].map((s) => solid(motion, s));
    normal.forEach((a, i) => {
      expect(low[i]).toBeCloseTo(a / 2);
      expect(high[i]).toBeCloseTo(Math.min(1, a * 2));
    });
  });
});

describe('phase', () => {
  it('speed 0 stands still, 0.5 is real time', () => {
    const still = createPhase();
    still(0, 0);
    expect(still(50, 0)).toBe(0);
    const real = createPhase();
    real(0, 0.5);
    expect(real(50, 0.5)).toBeCloseTo(0.05);
  });
  it('changing the speed or pausing never jumps', () => {
    const step = createPhase();
    step(1_000_000, 0.1);
    const before = step(1_000_033, 0.1);
    expect(step(1_000_066, 1) - before).toBeLessThan(0.07);
    expect(step(9_000_000, 1) - before).toBeLessThan(0.3);
  });
  it('a clock that goes back does not run it backwards', () => {
    const step = createPhase();
    step(5000, 1);
    const at = step(5033, 1);
    expect(step(10, 1)).toBe(at);
  });
});
