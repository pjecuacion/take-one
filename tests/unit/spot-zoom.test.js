/*
 * Purpose: Ctrl + the mouse wheel over your own picture zooms it (0.19.0, R115).
 * Expected: up zooms in, down zooms out, between 1x and 3x, only in the layout you're in; not in Just you,
 *   without a camera or in the middle of a drag; it also works with Auto-frame on.
 * Related bug/lesson: none.
 * Preconditions: none.
 */
import { expect, it } from 'vitest';
import { createSpotDrag } from '../../src/renderer/overlays/spot-drag.js';
import { framingFor } from '../../src/renderer/scene/camera-spot.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const IN_SIDE = { x: 1664, y: 540 };
const NOTCH = -100; // one step of the wheel, up
function make(mode, more = {}, size = { w: 1920, h: 1080 }) {
  let s = { ...defaultSettings('x'), source: 'screen+camera', autoFrame: false, ...more };
  s = { ...s, layout: { ...s.layout, mode }, screenBubblePlace: { ...s.screenBubblePlace, landscape: { cx: 0.5, cy: 0.5, size: 0.5 } } };
  const state = { get: () => s, update: (fn) => { s = fn(s); } };
  return { spot: createSpotDrag({ state, cameraSize: () => size, onRefused() {} }), now: () => s };
}

it.each([['side', IN_SIDE, 'layout', 'bubble'], ['bubble', { x: 960, y: 540 }, 'bubble', 'layout']])('zooms in %s only', (mode, at, home, other) => {
  const { spot, now } = make(mode);
  spot.zoom(at, NOTCH);
  expect(now()[home].spot.zoom).toBeCloseTo(1.1, 6);
  expect(now()[other].spot).toBeNull();
  expect(now().framing.zoom).toBe(1);
  spot.zoom(at, -NOTCH);
  expect(framingFor(now()).zoom).toBeCloseTo(1, 6);
});

it('stops at 1x and 3x', () => {
  const { spot, now } = make('side');
  spot.zoom(IN_SIDE, 5000);
  expect(framingFor(now()).zoom).toBe(1);
  spot.zoom(IN_SIDE, -9000);
  expect(framingFor(now()).zoom).toBe(3);
});

it('does nothing off your picture, in Just you, without a camera or mid-drag', () => {
  const off = make('side');
  off.spot.zoom({ x: 100, y: 500 }, NOTCH);
  const justYou = make('camera');
  justYou.spot.zoom(IN_SIDE, NOTCH);
  const noCamera = make('side', {}, null);
  noCamera.spot.zoom(IN_SIDE, NOTCH);
  const dragging = make('side');
  dragging.spot.start(IN_SIDE);
  dragging.spot.zoom(IN_SIDE, NOTCH);
  for (const { now } of [off, justYou, noCamera, dragging]) expect(framingFor(now()).zoom).toBe(1);
});

it('works with Auto-frame on, which only chooses the position', () => {
  const { spot, now } = make('side', { autoFrame: true });
  spot.zoom(IN_SIDE, NOTCH);
  expect(now().layout.spot.zoom).toBeCloseTo(1.1, 6);
});
