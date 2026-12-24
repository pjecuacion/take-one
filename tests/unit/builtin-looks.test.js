/*
 * Purpose: the built-in colour looks are sound (R79, R90).
 * Expected: 62 looks with unique ids and names in eight groups, the first 14 ids unchanged; no new
 *   look is nearly the same as another; Portrait looks keep skin a natural colour; smooth colours
 *   stay smooth (no banding); every baked LUT is 33³ with values
 *   in 0…1; each look really changes the picture; the black-and-white looks give grey; warm looks
 *   are warmer than cool ones; the colour steps behave (contrast keeps black and white, fade lifts
 *   blacks). A baked identity recipe samples back to the input.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { bakeLook, bakeRecipe, BUILTIN_LOOK_IDS, BUILTIN_LOOKS, builtinLook, LOOK_GROUPS } from '../../src/shared/builtin-looks.js';
import { band, cast, contrast, fade, lum, saturation, turnHue, warmth } from '../../src/shared/colour-ops.js';
import { sampleLut } from '../../src/shared/cube-lut.js';

const skin = [0.85, 0.62, 0.5];
const grey = [0.5, 0.5, 0.5];

const FIRST_14 = ['soft-film', 'muted', 'clear', 'vivid', 'cool', 'natural', 'warm-film', 'glow', 'mono-soft', 'mono-film',
  'teal-orange', 'pastel', 'cosy', 'gritty'];
const SAMPLES = [skin, [0.6, 0.4, 0.3], [0.35, 0.22, 0.16], [0.2, 0.4, 0.8], [0.3, 0.6, 0.3], [0.8, 0.2, 0.2], [0.1, 0.1, 0.1], grey, [0.9, 0.9, 0.9]];
const hue = ([r, g, b]) => (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;

describe('the built-in looks', () => {
  it('has 62 looks with unique ids and names in eight groups, cinematic first', () => {
    expect(BUILTIN_LOOKS).toHaveLength(62);
    expect(new Set(BUILTIN_LOOK_IDS).size).toBe(62);
    expect(new Set(BUILTIN_LOOKS.map((l) => l.name)).size).toBe(62);
    expect(LOOK_GROUPS.map((g) => [g.key, g.looks.length])).toEqual([
      ['cinema', 16], ['film', 10], ['retro', 6], ['night', 6], ['portrait', 6], ['nature', 6], ['everyday', 6], ['mono', 6]]);
    expect(BUILTIN_LOOK_IDS).toEqual(expect.arrayContaining(FIRST_14)); // saved settings use these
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

  it('no new look is nearly the same as another', () => {
    const colours = BUILTIN_LOOKS.map((l) => SAMPLES.map(l.recipe).flat());
    const twins = [];
    BUILTIN_LOOKS.forEach((a, i) => BUILTIN_LOOKS.slice(0, i).forEach((b, j) => {
      const apart = Math.sqrt(colours[i].reduce((sum, v, k) => sum + (v - colours[j][k]) ** 2, 0) / colours[i].length);
      if (apart < 0.024 && !(FIRST_14.includes(a.id) && FIRST_14.includes(b.id))) twins.push(`${b.id} / ${a.id}`);
    }));
    expect(twins).toEqual([]);
  });

  it('Portrait looks keep light, medium and dark skin a natural colour', () => {
    for (const look of BUILTIN_LOOKS.filter((l) => l.group === 'portrait')) {
      for (const tone of SAMPLES.slice(0, 3)) {
        expect(Math.abs(hue(look.recipe(tone)) - hue(tone)), look.id).toBeLessThan(16);
      }
    }
  });

  it.each(BUILTIN_LOOK_IDS)('%s: smooth colours stay smooth', (id) => {
    const { recipe } = builtinLook(id);
    const ramps = [(t) => [t, t, t], (t) => [t, 0.6, 1 - t], (t) => [0.3 + t / 2, 0.2 + t / 2, 0.4]];
    for (const ramp of ramps) {
      let last = recipe(ramp(0));
      for (let i = 1; i <= 255; i += 1) {
        const next = recipe(ramp(i / 255));
        next.forEach((v, k) => expect(Math.abs(v - last[k])).toBeLessThan(0.03)); // 1 step in is at most ~7 out
        last = next;
      }
    }
  });

  it('the black-and-white looks give grey', () => {
    for (const id of ['mono-soft', 'mono-film', 'silver', 'noir', 'charcoal']) {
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

  it('band changes only the colours near its hue, and leaves greys alone', () => {
    const blues = { hue: 220, width: 60, turn: -20, sat: 1.3 };
    expect(band(grey, blues)).toEqual(grey);
    expect(band(skin, blues)).toEqual(skin);
    expect(band([0.2, 0.4, 0.8], blues)).not.toEqual([0.2, 0.4, 0.8]);
  });

  it('turning the hue keeps the brightness; red turned 120 degrees goes green; cast tints', () => {
    const c = [0.5, 0.35, 0.3];
    expect(lum(turnHue(c, 40))).toBeCloseTo(lum(c), 6);
    const [r, g, b] = turnHue([0.6, 0.3, 0.3], 120);
    expect(g).toBeGreaterThan(Math.max(r, b));
    expect(cast(grey, [1, 0.5, 3])).toEqual([0.5, 0.25, 1]);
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
