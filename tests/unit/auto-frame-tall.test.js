/*
 * Purpose: auto-frame in the tall side-by-side camera box (R84).
 * Expected: a face off to one side ends up in the middle of the 9:16 crop, and right after switching
 *   layouts the aim starts fresh instead of drifting over from the old shape's pan.
 * Related bug/lesson: BUG-016 (the aim was worked out for the wrong shape).
 * Preconditions: a fake face tracker; no camera, no MediaPipe.
 */
import { expect, it } from 'vitest';
import { createAutoFramer } from '../../src/renderer/media/auto-framer.js';
import { cameraSourceRect } from '../../src/renderer/scene/camera-fit.js';
import { defaultLayout } from '../../src/shared/settings-layout.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const SRC = { w: 1920, h: 1080 };
const TALL = { w: 9, h: 16 };
const FACE = 0.65;
const settings = (mode) => ({
  ...defaultSettings('x'), source: 'screen+camera', autoFrame: true, layout: { ...defaultLayout(), mode },
});
const framer = () => createAutoFramer({ offer() {}, face: () => ({ cx: FACE, cy: 0.5, size: 0.3 }) });
const run = (f, s, from, to) => {
  for (let ms = from; ms <= to; ms += 33) f.onFrame({ timestamp: ms * 1000, displayWidth: SRC.w, displayHeight: SRC.h }, s);
};
const faceAcross = (f, s) => {
  const crop = cameraSourceRect(SRC, TALL, f.framing(s));
  return (FACE * SRC.w - crop.sx) / crop.sw;
};

it('the face ends up in the middle of the tall box', () => {
  const f = framer();
  run(f, settings('side'), 0, 6000);
  expect(faceAcross(f, settings('side'))).toBeCloseTo(0.5, 1);
});
it('a layout switch aims at once, with no slow drift on camera', () => {
  const f = framer();
  run(f, settings('bubble'), 0, 6000);
  run(f, settings('side'), 6033, 6066);
  expect(faceAcross(f, settings('side'))).toBeCloseTo(0.5, 1);
});
