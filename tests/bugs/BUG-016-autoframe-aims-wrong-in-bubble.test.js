/*
 * Purpose: BUG-016. Auto-frame must centre your face inside a camera bubble, not for the full frame.
 * Expected: with a circle bubble in 16:9 and the face at 60% across the camera, after the aim
 *   settles the face is in the middle of the bubble's square crop.
 * Related bug/lesson: BUG-016 (the aim was worked out for the 16:9 frame, then used for a square).
 * Preconditions: a fake face tracker; no camera, no MediaPipe.
 */
import { expect, it } from 'vitest';
import { createAutoFramer } from '../../src/renderer/media/auto-framer.js';
import { cameraSourceRect } from '../../src/renderer/scene/camera-fit.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

it('the face ends up in the middle of the bubble', () => {
  const base = defaultSettings('x');
  const settings = { ...base, autoFrame: true, bubble: { ...base.bubble, shape: 'circle' } };
  const framer = createAutoFramer({ offer() {}, face: () => ({ cx: 0.6, cy: 0.5, size: 0.3 }) });
  for (let ms = 0; ms <= 6000; ms += 33) {
    framer.onFrame({ timestamp: ms * 1000, displayWidth: 1920, displayHeight: 1080 }, settings);
  }
  const crop = cameraSourceRect({ w: 1920, h: 1080 }, { w: 1, h: 1 }, framer.framing(settings));
  const faceAcross = (0.6 * 1920 - crop.sx) / crop.sw;
  expect(faceAcross).toBeCloseTo(0.5, 1);
});
