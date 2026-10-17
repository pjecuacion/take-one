/*
 * Purpose: which part of the camera picture fills the output (cover-fit, zoom, pan).
 * Expected: exact crop rectangles from the plan for landscape, portrait, zoom, pan, 4:3 cameras,
 *   and clamping of out-of-range values (R5, R6).
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { cameraSourceRect, OUTPUT_SIZES } from '../../src/renderer/scene/camera-fit.js';

const cam = { w: 1920, h: 1080 };
const L = OUTPUT_SIZES.landscape;
const P = OUTPUT_SIZES.portrait;
const f = (o = {}) => ({ zoom: 1, panX: 0, panY: 0, ...o });

it('same shape, no zoom → whole frame', () => expect(cameraSourceRect(cam, L, f())).toEqual({ sx: 0, sy: 0, sw: 1920, sh: 1080 }));
it('portrait crops the middle', () => expect(cameraSourceRect(cam, P, f())).toEqual({ sx: 656.25, sy: 0, sw: 607.5, sh: 1080 }));
it('zoom 2 halves the crop', () => expect(cameraSourceRect(cam, L, f({ zoom: 2 }))).toEqual({ sx: 480, sy: 270, sw: 960, sh: 540 }));
it('pan reaches the edges', () => {
  const r = cameraSourceRect(cam, L, f({ zoom: 2, panX: 1, panY: -1 }));
  expect(r.sx + r.sw).toBe(1920);
  expect(r.sy).toBe(0);
});
it('4:3 camera crops top and bottom', () => {
  expect(cameraSourceRect({ w: 1280, h: 960 }, L, f())).toEqual({ sx: 0, sy: 120, sw: 1280, sh: 720 });
});
it('clamps zoom and pan', () => {
  expect(cameraSourceRect(cam, L, f({ zoom: 9, panX: 4 }))).toEqual(cameraSourceRect(cam, L, f({ zoom: 3, panX: 1 })));
});
it('missing values use the defaults', () => expect(cameraSourceRect(cam, L, {})).toEqual(cameraSourceRect(cam, L, f())));
it('1:1 and 4:5 output sizes (R34)', () => {
  expect(OUTPUT_SIZES.square).toEqual({ w: 1080, h: 1080 });
  expect(OUTPUT_SIZES.feed).toEqual({ w: 1080, h: 1350 });
  expect(cameraSourceRect(cam, OUTPUT_SIZES.square, f())).toEqual({ sx: 420, sy: 0, sw: 1080, sh: 1080 });
});
