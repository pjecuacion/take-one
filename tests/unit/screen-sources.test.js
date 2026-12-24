/*
 * Purpose: what the screen picker lists (R42).
 * Expected: screens come first, then windows; Take One's own windows (by id) are left out; kinds
 *   come from the source id; thumbnails pass through, become data URLs, or are empty when skipped; a screen says which
 *   monitor it is (for zoom, R94).
 * Related bug/lesson: none.
 * Preconditions: none (pure function with fake sources).
 */
import { expect, it } from 'vitest';
import { toSourceList } from '../../src/main/source-list.js';

const sources = [
  { id: 'window:11:0', name: 'ComfyUI - Chrome', thumbnail: 'a' },
  { id: 'window:12:0', name: 'Take One', thumbnail: 'b' },
  { id: 'screen:0:0', name: 'Screen 1', display_id: '77', thumbnail: { isEmpty: () => false, toDataURL: () => 'data:image/png;base64,x' } },
  { id: 'window:13:0', name: 'Teleprompter', thumbnail: 'c' },
];

it('screens first, own windows dropped, kinds and thumbnails filled in', () => {
  expect(toSourceList(sources, ['window:12:0', 'window:13:0'])).toEqual([
    { id: 'screen:0:0', name: 'Screen 1', kind: 'screen', thumbnail: 'data:image/png;base64,x', displayId: '77' },
    { id: 'window:11:0', name: 'ComfyUI - Chrome', kind: 'window', thumbnail: 'a', displayId: null },
  ]);
});

it('gives an empty thumbnail when thumbnails were skipped', () => {
  const skipped = [{ id: 'screen:0:0', name: 'Screen 1', thumbnail: { isEmpty: () => true, toDataURL: () => 'data:,' } }];
  expect(toSourceList(skipped, [])[0].thumbnail).toBe('');
});
