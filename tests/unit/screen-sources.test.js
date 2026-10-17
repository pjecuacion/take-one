/*
 * Purpose: what the screen picker lists (R42).
 * Expected: screens come first, then windows; Take One's own windows are left out; kinds come
 *   from the source id; thumbnails pass through (or become data URLs).
 * Related bug/lesson: none.
 * Preconditions: none (pure function with fake sources).
 */
import { expect, it } from 'vitest';
import { toSourceList } from '../../src/main/source-list.js';

const sources = [
  { id: 'window:11:0', name: 'ComfyUI - Chrome', thumbnail: 'a' },
  { id: 'window:12:0', name: 'Take One', thumbnail: 'b' },
  { id: 'screen:0:0', name: 'Screen 1', thumbnail: { toDataURL: () => 'data:image/png;base64,x' } },
  { id: 'window:13:0', name: 'Teleprompter', thumbnail: 'c' },
];

it('screens first, own windows dropped, kinds and thumbnails filled in', () => {
  expect(toSourceList(sources)).toEqual([
    { id: 'screen:0:0', name: 'Screen 1', kind: 'screen', thumbnail: 'data:image/png;base64,x' },
    { id: 'window:11:0', name: 'ComfyUI - Chrome', kind: 'window', thumbnail: 'a' },
  ]);
});
