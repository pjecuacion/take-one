/*
 * Purpose: take file names.
 * Expected: "YYYY-MM-DD HH-mm-ss" from local time; clashes become " (2)", " (3)"; raw names
 *   round-trip back to their base (R19).
 * Related bug/lesson: none.
 * Preconditions: none (pure functions, fixed dates).
 */
import { expect, it } from 'vitest';
import { baseFromRaw, rawName, takeName, uniqueName } from '../../src/shared/file-names.js';

it('take name', () => expect(takeName(new Date(2026, 9, 17, 14, 32, 5))).toBe('2026-10-17 14-32-05'));
it('pads single digits', () => expect(takeName(new Date(2026, 0, 2, 3, 4, 5))).toBe('2026-01-02 03-04-05'));
it('no clash', () => expect(uniqueName('a', 'mp4', () => false)).toBe('a.mp4'));
it('clash → (2), (3)', () => {
  const have = new Set(['a.mp4', 'a (2).mp4']);
  expect(uniqueName('a', 'mp4', (n) => have.has(n))).toBe('a (3).mp4');
});
it('raw names round-trip', () => {
  expect(rawName('2026-10-17 14-32-05', 'webm')).toBe('2026-10-17 14-32-05.raw.webm');
  expect(baseFromRaw(rawName('2026-10-17 14-32-05', 'webm'))).toBe('2026-10-17 14-32-05');
});
