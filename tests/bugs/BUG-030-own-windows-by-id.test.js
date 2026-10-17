/*
 * Purpose: BUG-030. Take One leaves its own windows out of the picker by window id, not by title.
 * Expected: Take One's windows (matched by their media source id) are dropped; another app's
 *   window that happens to be called "Teleprompter" or "Take One" is still listed.
 * Related bug/lesson: BUG-030 (own windows were dropped by title).
 * Preconditions: none (pure function with fake sources).
 */
import { expect, it } from 'vitest';
import { toSourceList } from '../../src/main/source-list.js';

const sources = [
  { id: 'window:101:0', name: 'Take One', thumbnail: '' }, // ours
  { id: 'window:102:0', name: 'Teleprompter', thumbnail: '' }, // ours
  { id: 'window:201:0', name: 'Teleprompter', thumbnail: '' }, // another app with the same title
  { id: 'window:202:0', name: 'Take One', thumbnail: '' }, // e.g. a document called "Take One"
];

it("drops only Take One's own windows, matched by id", () => {
  const ids = toSourceList(sources, ['window:101:0', 'window:102:0']).map((s) => s.id);
  expect(ids).toEqual(['window:201:0', 'window:202:0']);
});

it('matches on the window part of the id only', () => {
  // getMediaSourceId() and the capture list may differ after the second colon
  const ids = toSourceList(sources, ['window:101:1', 'window:102']).map((s) => s.id);
  expect(ids).toEqual(['window:201:0', 'window:202:0']);
});
