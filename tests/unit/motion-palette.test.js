/*
 * Purpose: the moving backgrounds stay in the colour you pick (R85).
 * Expected: the two neighbour colours are within 30 degrees of the picked one, so orange never brings
 *   in purple or blue; grey stays pure grey; the base is dark; every design uses the picked colour.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { drawMotion } from '../../src/renderer/scene/motion-background.js';
import { hexToRgb, hueOf, palette, turnHue } from '../../src/renderer/scene/motion-palette.js';
import { BACKGROUND_COLOURS, MOTIONS } from '../../src/shared/settings-layout.js';

const apart = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const { Grey, ...COLOURS } = BACKGROUND_COLOURS;

it.each(Object.entries(COLOURS))('%s keeps to its own part of the colour wheel, on a dark base', (_name, hex) => {
  const p = palette(hex);
  for (const near of [p.warm, p.cool]) expect(apart(hueOf(near), hueOf(p.main))).toBeLessThan(30);
  expect(Math.max(...p.base)).toBeLessThan(50);
});
it('grey stays pure grey', () => {
  for (const rgb of [palette(Grey).main, palette(Grey).warm, palette(Grey).cool]) expect(new Set(rgb).size).toBe(1);
});
it('turning the wheel: red to green to blue, and all the way round', () => {
  expect(turnHue([255, 0, 0], 120)).toEqual([0, 255, 0]);
  expect(turnHue([255, 0, 0], 240)).toEqual([0, 0, 255]);
  expect(turnHue(hexToRgb('#f97316'), 360)).toEqual(hexToRgb('#f97316'));
});

describe.each(MOTIONS)('%s', (motion) => {
  it('changes with the colour', () => {
    const colours = (colour) => {
      const seen = [];
      const ctx = new Proxy({}, {
        get: () => () => ({ addColorStop: (_at, c) => seen.push(c) }),
        set: (_t, _k, v) => seen.push(v) > 0,
      });
      drawMotion(ctx, { w: 960, h: 540 }, { motion, colour }, 5);
      return seen.join();
    };
    expect(colours(COLOURS.Orange)).not.toBe(colours(COLOURS.Teal));
  });
});
