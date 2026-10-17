/*
 * Purpose: BUG-032. Auto-frame keeps the picture still while you sit still or move a little.
 * Expected: with Follow = Calm in 16:9, a face that only wobbles (the face-finder's own noise) or
 *   moves by 5% of the picture doesn't move the picture at all; a clear move (14%) still does, and
 *   then the picture settles.
 * Related bug/lesson: BUG-032 (it reacted to ~7-pixel changes, so it never settled).
 * Preconditions: a fake face tracker and fake 1920×1080 frames at 30 fps; no camera, no MediaPipe.
 */
import { expect, it } from 'vitest';
import { createAutoFramer } from '../../src/renderer/media/auto-framer.js';

const SETTINGS = {
  autoFrame: true,
  autoFrameFollow: 'calm',
  format: 'landscape',
  source: 'camera',
  mirror: false,
  framing: { zoom: 1, panX: 0, panY: 0 },
  bubble: { shape: 'full' },
  bubblePlace: { landscape: { cx: 0.5, cy: 0.5, size: 0.3 } },
};
const PICTURE = 1477 / 1920; // 16:9 auto-frame shows 1/1.3 of the camera's width

function setup() {
  let face = { cx: 0.5, cy: 0.45 };
  let n = 0;
  const framer = createAutoFramer({ offer() {}, face: () => face, reset() {} });
  /** Run `seconds` of frames; faceAt(n) gives the face for frame n (a new guess every 5 frames). */
  const run = (seconds, faceAt) => {
    for (let i = 0; i < seconds * 30; i += 1, n += 1) {
      face = faceAt(n);
      framer.onFrame({ timestamp: n * 33_333, displayWidth: 1920, displayHeight: 1080 }, SETTINGS);
    }
    return framer.framing(SETTINGS);
  };
  return run;
}

const still = () => ({ cx: 0.5, cy: 0.45 });
const wobble = (n) => ({ cx: 0.5 + (Math.floor(n / 5) % 2 ? 0.006 : -0.006), cy: 0.45 + (Math.floor(n / 5) % 3 - 1) * 0.004 });

it("sitting still: the face-finder's wobble doesn't move the picture", () => {
  const run = setup();
  const settled = run(3, still);
  expect(run(5, wobble)).toEqual(settled);
});

it('a small head move (5% of the picture) does not move the picture in Calm', () => {
  const run = setup();
  const settled = run(3, still);
  expect(run(4, () => ({ cx: 0.5 + 0.05 * PICTURE, cy: 0.45 }))).toEqual(settled);
});

it('a clear move (14% of the picture) is still followed, and then the picture settles', () => {
  const run = setup();
  const settled = run(3, still);
  const moved = () => ({ cx: 0.5 + 0.14 * PICTURE, cy: 0.45 });
  const after = run(4, moved);
  expect(after.panX).toBeGreaterThan(settled.panX + 0.5);
  expect(run(1, moved)).toEqual(after); // it has stopped
});
