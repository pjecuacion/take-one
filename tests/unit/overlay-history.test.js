/*
 * Purpose: undo/redo for overlay changes (R12).
 * Expected: undo walks back through pushed snapshots, redo walks forward, a new change clears
 *   redo, and only the last `limit` steps are kept.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { createHistory } from '../../src/renderer/overlays/history.js';

it('undo, undo, redo', () => {
  const h = createHistory();
  h.push('A');
  h.push('B');
  expect(h.undo('C')).toBe('B');
  expect(h.undo('B')).toBe('A');
  expect(h.undo('A')).toBeNull();
  expect(h.redo('A')).toBe('B');
  expect(h.redo('B')).toBe('C');
});
it('a new push clears redo', () => {
  const h = createHistory();
  h.push('A');
  h.undo('B');
  h.push('X');
  expect(h.redo('Y')).toBeNull();
});
it('keeps at most `limit` steps', () => {
  const h = createHistory(2);
  ['A', 'B', 'C'].forEach((s) => h.push(s));
  expect(h.undo('D')).toBe('C');
  expect(h.undo('C')).toBe('B');
  expect(h.undo('B')).toBeNull();
});
