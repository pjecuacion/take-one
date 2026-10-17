/*
 * Purpose: teleprompter maths and settings (R38).
 * Expected: scroll speed from speed and text size; scrolling stops at the end and never goes below
 *   zero; settings are filled in and clamped; window size is clamped and x/y kept only when known.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { advance, pxPerSecond } from '../../src/renderer/prompter/scroller.js';
import { normalizeBounds, normalizePrompter } from '../../src/shared/prompter-schema.js';

it('scroll speed', () => expect(pxPerSecond(3, 48)).toBeCloseTo(30.24));
it('advance moves on and stops at the end', () => {
  expect(advance(100, 1000, 30, 500)).toBe(130);
  expect(advance(490, 1000, 30, 500)).toBe(500);
  expect(advance(5, 1000, -30, 500)).toBe(0);
});
it('settings are filled in and clamped', () => {
  expect(normalizePrompter(undefined)).toEqual({ script: '', speed: 3, fontSize: 48, mirror: false, opacity: 0.92 });
  expect(normalizePrompter({ speed: 99, fontSize: 4, opacity: 0, script: 'Hi', mirror: true }))
    .toEqual({ script: 'Hi', speed: 10, fontSize: 24, mirror: true, opacity: 0.4 });
});
it('window size is clamped; x/y only when known', () => {
  expect(normalizeBounds(undefined)).toEqual({ width: 680, height: 240 });
  expect(normalizeBounds({ width: 50, height: 9999, x: 10.4, y: 20 })).toEqual({ width: 320, height: 1400, x: 10, y: 20 });
});
