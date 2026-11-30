/*
 * Purpose: your own colour filters are read from .cube LUT files correctly (R80).
 * Expected: size, title, domain and data are read in .cube order (red fastest); comments and
 *   unknown keywords are skipped; broken files are refused with a plain reason; formatCube and
 *   parseCube round-trip; sampleLut blends between points like the graphics card.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { formatCube, parseCube, sampleLut } from '../../src/shared/cube-lut.js';

const identity2 = `# made by hand
TITLE "Identity"
LUT_3D_SIZE 2
LUT_IN_VIDEO_RANGE
0 0 0
1 0 0
0 1 0
1 1 0
0 0 1
1 0 1
0 1 1
1 1 1
`;

describe('parseCube', () => {
  it('reads title, size, domain and data in .cube order', () => {
    const lut = parseCube(identity2);
    expect(lut.title).toBe('Identity');
    expect(lut.size).toBe(2);
    expect(lut.domainMin).toEqual([0, 0, 0]);
    expect(lut.domainMax).toEqual([1, 1, 1]);
    expect(Array.from(lut.data.slice(3, 6))).toEqual([1, 0, 0]); // second line: red moved first
  });

  it('reads DOMAIN_MIN / DOMAIN_MAX and Windows line endings', () => {
    const text = identity2.replace('LUT_3D_SIZE 2', 'LUT_3D_SIZE 2\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 2 2 2').replace(/\n/g, '\r\n');
    expect(parseCube(text).domainMax).toEqual([2, 2, 2]);
  });

  it.each([
    ['', 'empty'],
    ['LUT_1D_SIZE 4\n0 0 0', '1D LUT'],
    ['0 0 0\n1 1 1', 'no LUT_3D_SIZE'],
    ['LUT_3D_SIZE 1\n0 0 0', 'size must be'],
    ['LUT_3D_SIZE 2\n0 0 0\n1 1 1', 'should have 8 colour lines but has 2'],
    [identity2.replace('1 1 1\n', '1 x 1\n'), "isn't 3 numbers"],
    [`${identity2}0 0 0\n`, 'more colour lines'],
    [identity2.replace('LUT_3D_SIZE 2', 'LUT_3D_SIZE 2\nDOMAIN_MIN 1 1 1\nDOMAIN_MAX 1 1 1'), 'DOMAIN_MIN must be below'],
  ])('refuses a broken file (%#: %s)', (text, why) => {
    expect(() => parseCube(text)).toThrow(new RegExp(why.replace(/[()]/g, '\\$&'), 'i'));
  });

  it('formatCube → parseCube gives the same LUT', () => {
    const lut = parseCube(identity2);
    const again = parseCube(formatCube(lut));
    expect(again.size).toBe(2);
    expect(Array.from(again.data)).toEqual(Array.from(lut.data));
  });
});

describe('sampleLut', () => {
  it('an identity LUT returns the colour it is given, between points too', () => {
    const lut = parseCube(identity2);
    expect(sampleLut(lut, [0.25, 0.5, 0.75]).map((v) => +v.toFixed(5))).toEqual([0.25, 0.5, 0.75]);
  });

  it('uses the domain: a 0…2 LUT reads 1.0 as the middle', () => {
    const lut = parseCube(identity2.replace('LUT_3D_SIZE 2', 'LUT_3D_SIZE 2\nDOMAIN_MAX 2 2 2'));
    expect(sampleLut(lut, [1, 1, 1]).map((v) => +v.toFixed(5))).toEqual([0.5, 0.5, 0.5]);
  });
});
