/*
 * Purpose: the colour filter groups, names and tile pictures (R79, R80, R90-R92).
 * Expected: the eight built-in groups; Favourites first and My LUTs last, only when there are some;
 *   the picker opens at the group your filter is in; a tile is the still with the look on it.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions; no DOM needed).
 */
import { expect, it } from 'vitest';
import { colourPixels } from '../../src/renderer/look-gl/colour-pixels.js';
import { filterGroups, filterName, groupOf } from '../../src/renderer/ui/filter-options.js';

const MINE = { id: 'abcdef012345', name: 'Teal Punch' };
const none = { luts: [], favourites: [] };

it('the built-in groups, then your own LUTs when there are some', () => {
  const groups = filterGroups(none);
  expect(groups.map((g) => g.label)).toEqual(
    ['Cinematic', 'Film', 'Retro', 'Night & city', 'Portrait', 'Nature & travel', 'Everyday', 'Black & white']);
  expect(filterGroups({ ...none, luts: [MINE] }).at(-1)).toEqual(
    { key: 'mine', label: 'My LUTs', options: [{ value: 'lut:abcdef012345', label: 'Teal Punch' }] });
});

it('Favourites come first, in the order they were starred', () => {
  const [first] = filterGroups({ luts: [MINE], favourites: ['noir', 'lut:abcdef012345', 'gone'] });
  expect(first).toEqual({ key: 'favourites', label: '★ Favourites',
    options: [{ value: 'noir', label: 'Noir' }, { value: 'lut:abcdef012345', label: 'Teal Punch' }] });
});

it('opens at the group your filter is in, else the first one', () => {
  const groups = filterGroups({ luts: [MINE], favourites: ['noir'] });
  expect(groupOf('noir', groups)).toBe('mono');
  expect(groupOf('lut:abcdef012345', groups)).toBe('mine');
  expect(groupOf('none', groups)).toBe('favourites');
  expect(groupOf('none', filterGroups(none))).toBe('cinema');
});

it('names', () => {
  expect(filterName('none', [])).toBe('No filter');
  expect(filterName('golden-hour', [])).toBe('Golden hour');
  expect(filterName('lut:abcdef012345', [MINE])).toBe('Teal Punch');
});

it('a tile is the still with the colours changed', () => {
  const still = new Uint8ClampedArray([255, 0, 51, 255, 0, 255, 0, 255]);
  expect([...colourPixels(still, ([r, g, b]) => [b, g, r])]).toEqual([51, 0, 255, 255, 0, 255, 0, 255]);
  expect(still[0]).toBe(255);
});
