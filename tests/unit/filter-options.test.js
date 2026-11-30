/*
 * Purpose: the Colour filter list is laid out right (R79, R80).
 * Expected: "None" first, then Everyday and Cinema looks, then "My LUT files" only when there are
 *   some, using lut:<id> values.
 * Related bug/lesson: none.
 * Preconditions: none (pure function; no DOM needed).
 */
import { expect, it } from 'vitest';
import { filterOptions } from '../../src/renderer/ui/filter-options.js';

it('None, then the two built-in groups; your own LUTs only when there are some', () => {
  const groups = filterOptions([]);
  expect(groups.map((g) => g.label)).toEqual([null, 'Everyday looks', 'Cinema looks']);
  expect(groups[0].options).toEqual([{ value: 'none', label: 'None' }]);
  expect(groups[1].options.length + groups[2].options.length).toBe(14);

  const mine = filterOptions([{ id: 'abcdef012345', name: 'Teal Punch' }]);
  expect(mine.at(-1)).toEqual({ label: 'My LUT files', options: [{ value: 'lut:abcdef012345', label: 'Teal Punch' }] });
});
