/*
 * Purpose: what a mouse drag does to an overlay (R10, R12).
 * Expected: moving shifts x/y (or both arrow ends); corner drags resize boxes freely, but keep
 *   the shape with Shift or for images; text scales its font size; arrow handles move one end.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { dragPatch } from '../../src/renderer/overlays/drag.js';

const box = { id: 'b', type: 'box', x: 100, y: 100, w: 200, h: 100 };
const start = { x: 150, y: 150 };

it('move shifts x and y', () => {
  expect(dragPatch({ mode: 'move', start, orig: box }, { x: 170, y: 140 })).toEqual({ x: 120, y: 90 });
});
it('move shifts both arrow ends', () => {
  const arrow = { type: 'arrow', x1: 0, y1: 0, x2: 100, y2: 0 };
  expect(dragPatch({ mode: 'move', start, orig: arrow }, { x: 160, y: 155 })).toEqual({ x1: 10, y1: 5, x2: 110, y2: 5 });
});
it('free corner resize', () => {
  expect(dragPatch({ mode: 'resize', handle: 'se', start, orig: box }, { x: 400, y: 400 })).toEqual({ x: 100, y: 100, w: 300, h: 300 });
});
it('Shift keeps the shape', () => {
  const r = dragPatch({ mode: 'resize', handle: 'se', start, orig: box }, { x: 500, y: 150 }, { shift: true });
  expect(r.w / r.h).toBeCloseTo(2);
});
it('images always keep their shape', () => {
  const r = dragPatch({ mode: 'resize', handle: 'se', start, orig: { ...box, type: 'image' } }, { x: 500, y: 150 });
  expect(r.w / r.h).toBeCloseTo(2);
});
it('text scales its font size', () => {
  const text = { ...box, type: 'text', size: 72 };
  expect(dragPatch({ mode: 'resize', handle: 'se', start, orig: text }, { x: 500, y: 300 }).size).toBe(144);
});
it('arrow handles move one end', () => {
  const arrow = { type: 'arrow', x1: 0, y1: 0, x2: 100, y2: 0 };
  expect(dragPatch({ mode: 'resize', handle: 'p2', start, orig: arrow }, { x: 50, y: 80 })).toEqual({ x2: 50, y2: 80 });
});
