/*
 * Purpose: text overlay sizing (used for the selection box and drawing).
 * Expected: the plan's exact sizes for one line, a background bar, two lines and empty text (R8).
 * Related bug/lesson: none.
 * Preconditions: a fake measure function (10 px per character).
 */
import { expect, it } from 'vitest';
import { fontString, layoutText } from '../../src/renderer/scene/draw-text.js';

const measure = (text) => text.length * 10;
const T = { text: 'Hi', size: 72, bold: true, font: 'Segoe UI', bg: false };

it('font string', () => expect(fontString(T)).toBe('bold 72px "Segoe UI"'));
it('one line, no background (narrow text gets the 40 px minimum)', () => {
  const layout = layoutText(T, measure);
  expect(layout).toMatchObject({ w: 40, padding: 0 });
  expect(layout.h).toBeCloseTo(86.4);
});
it('background adds padding', () => {
  const layout = layoutText({ ...T, text: 'Hello world', bg: true }, measure);
  expect(layout.w).toBeCloseTo(153.2);
  expect(layout.h).toBeCloseTo(129.6);
});
it('two lines', () => expect(layoutText({ ...T, text: 'a\nb' }, measure).h).toBeCloseTo(172.8));
it('empty text still has a box', () => expect(layoutText({ ...T, text: '' }, measure).w).toBe(40));
