/*
 * Purpose: where the camera bubble sits (R36).
 * Expected: the box is a square sized from the frame's shorter side, centred on (cx, cy); turning
 *   a box back into a place round-trips, keeps it square and between 15% and 100%; the bubble is
 *   an editor item only when the camera isn't full-frame.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { bubbleBox, bubbleItem, placeFromBox } from '../../src/renderer/scene/bubble.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const L = { w: 1920, h: 1080 };

it('box from place', () => expect(bubbleBox({ cx: 0.5, cy: 0.5, size: 0.5 }, L)).toEqual({ x: 690, y: 270, w: 540, h: 540 }));
it('place from box round-trips', () => {
  const place = { cx: 0.25, cy: 0.6, size: 0.4 };
  const back = placeFromBox(bubbleBox(place, L), L);
  expect(back.cx).toBeCloseTo(0.25);
  expect(back.cy).toBeCloseTo(0.6);
  expect(back.size).toBeCloseTo(0.4);
});
it('size is clamped to 15%–100%', () => {
  expect(placeFromBox({ x: 0, y: 0, w: 10, h: 10 }, L).size).toBe(0.15);
  expect(placeFromBox({ x: 0, y: 0, w: 5000, h: 5000 }, L).size).toBe(1);
});
it('a full-frame camera is not an editor item; a circle is', () => {
  const s = defaultSettings('x');
  expect(bubbleItem(s, L)).toBeNull();
  const circle = { ...s, bubble: { ...s.bubble, shape: 'circle' } };
  expect(bubbleItem(circle, L)).toMatchObject({ id: 'camera', type: 'bubble', w: 756, h: 756 });
});
