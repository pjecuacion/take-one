/*
 * Purpose: the built-in colour looks are sound (R79).
 * Expected: 14 looks with unique ids and names in two groups; every baked LUT is 33³ with values
 *   in 0…1; each look really changes the picture; the black-and-white looks give grey; warm looks
 *   are warmer than cool ones; the colour steps behave (contrast keeps black and white, fade lifts
 *   blacks). A baked identity recipe samples back to the input.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { bakeLook, bakeRecipe, BUILTIN_LOOK_IDS, BUILTIN_LOOKS, builtinLook } from '../../src/shared/builtin-looks.js';
import { contrast, fade, lum, saturation, warmth } from '../../src/shared/colour-ops.js';
import { sampleLut } from '../../src/shared/cube-lut.js';

const skin = [0.85, 0.62, 0.5];
const grey = [0.5, 0.5, 0.5];

describe('the built-in looks', () => {
  it('has 14 looks with unique ids and names, everyday and cinema', () => {
    expect(BUILTIN_LOOKS).toHaveLength(14);
    expect(new Set(BUILTIN_LOOK_IDS).size).toBe(14);
    expect(new Set(BUILTIN_LOOKS.map((l) => l.name)).size).toBe(14);
    expect(new Set(BUILTIN_LOOKS.map((l) => l.group))).toEqual(new Set(['everyday', 'cinema']));
    expect(builtinLook('nope')).toBeNull();
    expect(bakeLook('nope')).toBeNull();
  });

  it.each(BUILTIN_LOOK_IDS)('%s bakes to a 33³ LUT in 0…1 that changes the picture', (id) => {
    const lut = bakeLook(id);
    expect(lut.size).toBe(33);
    expect(lut.data.length).toBe(33 ** 3 * 3);
    expect(lut.data.every((v) => v >= 0 && v <= 1)).toBe(true);
    const changed = [skin, [0.2, 0.4, 0.8], [0.1, 0.1, 0.1]].some((c) =>
      sampleLut(lut, c).some((v, k) => Math.abs(v - c[k]) > 0.01));
    expect(changed).toBe(true);
  });

  it('the black-and-white looks give grey', () => {
    for (const id of ['mono-soft', 'mono-film']) {
      const [r, g, b] = builtinLook(id).recipe(skin);
      expect(Math.abs(r - g)).toBeLessThan(1e-6);
      expect(Math.abs(g - b)).toBeLessThan(1e-6);
    }
  });

  it('warm looks are warmer than cool ones', () => {
    const redMinusBlue = (id) => {
      const [r, , b] = builtinLook(id).recipe(grey);
      return r - b;
    };
    expect(redMinusBlue('warm-film')).toBeGreaterThan(redMinusBlue('cool'));
    expect(redMinusBlue('cosy')).toBeGreaterThan(0);
    expect(redMinusBlue('cool')).toBeLessThan(0);
  });

  it('a baked "no change" recipe samples back to the input', () => {
    const lut = bakeRecipe((c) => c, 17);
    expect(sampleLut(lut, [0.3, 0.6, 0.9]).map((v) => +v.toFixed(4))).toEqual([0.3, 0.6, 0.9]);
  });
});

describe('colour steps', () => {
  it('more contrast keeps black and white; less contrast pulls everything towards grey', () => {
    expect(contrast([0, 0.5, 1], 0.5).map((v) => +v.toFixed(6))).toEqual([0, 0.5, 1]);
    expect(contrast([0, 0.5, 1], -0.5)).toEqual([0.25, 0.5, 0.75]);
    expect(contrast([0.25], 0.5)[0]).toBeLessThan(0.25); // more contrast: darks get darker
    expect(contrast([0.25], -0.5)[0]).toBeGreaterThan(0.25);
  });

  it('fade lifts blacks and lowers whites', () => {
    expect(fade([0, 1], 0.1, 0.05)).toEqual([0.1, 0.95]);
  });

  it('saturation 0 is grey of the same brightness; warmth moves red and blue apart', () => {
    const s = saturation(skin, 0);
    expect(s[0]).toBeCloseTo(lum(skin), 6);
    const w = warmth(grey, 1);
    expect(w[0]).toBeGreaterThan(w[2]);
  });
});
