/*
 * Purpose: auto-frame at a switch between layouts (R87, R89).
 * Expected: the very first picture after a switch is already aimed for the new shape, before the next
 *   camera frame arrives, and stays there; an old aim is never used in a new shape.
 * Related bug/lesson: BUG-016 (the aim was worked out for the wrong shape).
 * Preconditions: a fake face tracker; no camera, no MediaPipe.
 */
import { expect, it } from 'vitest';
import { createAutoFramer } from '../../src/renderer/media/auto-framer.js';
import { cameraSourceRect } from '../../src/renderer/scene/camera-fit.js';
import { defaultLayout } from '../../src/shared/settings-layout.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const SRC = { w: 1920, h: 1080 };
const FACE = 0.6;
const SHAPES = { camera: { w: 16, h: 9 }, side: { w: 9, h: 16 }, bubble: { w: 1, h: 1 } };
const settings = (mode) => ({
  ...defaultSettings('x'), source: 'screen+camera', autoFrame: true, layout: { ...defaultLayout(), mode },
});
const run = (f, mode, from, to) => {
  for (let ms = from; ms <= to; ms += 33) {
    f.onFrame({ timestamp: ms * 1000, displayWidth: SRC.w, displayHeight: SRC.h }, settings(mode));
  }
};
const faceAcross = (f, mode) => {
  const crop = cameraSourceRect(SRC, SHAPES[mode], f.framing(settings(mode)));
  return (FACE * SRC.w - crop.sx) / crop.sw;
};

it.each([['camera', 'side'], ['side', 'camera'], ['camera', 'bubble'], ['bubble', 'side']])('%s to %s', (a, b) => {
  const f = createAutoFramer({ offer() {}, face: () => ({ cx: FACE, cy: 0.5, size: 0.3 }) });
  run(f, a, 0, 6000);
  const first = faceAcross(f, b); // no camera frame yet
  expect(first).toBeCloseTo(0.5, 1);
  run(f, b, 6033, 7000);
  expect(faceAcross(f, b)).toBeCloseTo(first, 2);
});
