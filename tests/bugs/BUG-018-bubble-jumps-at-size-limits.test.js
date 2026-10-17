/*
 * Purpose: BUG-018. Resizing the camera bubble past its biggest or smallest size must not make it
 *   jump: the opposite corner stays where it is.
 * Expected: dragging the top-left handle far out stops at the frame's shorter side with the
 *   bottom-right corner fixed; dragging it far in stops at 15% with the same corner fixed.
 * Related bug/lesson: BUG-018 (the resize had no limits; the place was clamped afterwards).
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { dragPatch } from '../../src/renderer/overlays/drag.js';

const bubble = { id: 'camera', type: 'bubble', x: 690, y: 270, w: 540, h: 540 };
const limits = { min: 0.15 * 1080, max: 1080 };
const drag = { mode: 'resize', handle: 'nw', start: { x: 690, y: 270 }, orig: bubble };

it('growing stops at the biggest size, the far corner stays put', () => {
  const box = dragPatch(drag, { x: -5000, y: -5000 }, { limits });
  expect(box.w).toBe(1080);
  expect(box.x + box.w).toBe(1230);
  expect(box.y + box.h).toBe(810);
});
it('shrinking stops at 15%, the far corner stays put', () => {
  const box = dragPatch(drag, { x: 5000, y: 5000 }, { limits });
  expect(box.w).toBeCloseTo(162);
  expect(box.x + box.w).toBeCloseTo(1230);
});
