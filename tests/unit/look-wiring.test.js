/*
 * Purpose: a scene with a camera background never gives a glimpse of the real room (0.16.0, R101).
 * Expected: prepare() waits for a cut-out, but not when there's no camera, the cut-out can't run or no
 *   background is wanted; it's kept until every release(); the first, slow one is made and drawn beforehand.
 * Related bug/lesson: none.
 * Preconditions: none (stand-ins for the segmenter, the panel and the compositor; fake timers).
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const seg = vi.hoisted(() => ({ isReady: false, hasFailed: false, works: true }));
vi.mock('../../src/renderer/media/segmenter.js', () => ({
  createSegmenter: () => ({
    ready: () => seg.isReady, failed: () => seg.hasFailed, preload: vi.fn(),
    process: () => { if (seg.works) seg.isReady = true; }, mask: () => 'mask', reset: () => { seg.isReady = false; },
  }),
}));
vi.mock('../../src/renderer/ui/look-panel.js', () => ({ mountLookPanel: () => ({ setStatus() {} }) }));
const { wireLook } = await import('../../src/renderer/wiring/look-wiring.js');

let mode;
let frame;
let look;
let draw;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('performance', { now: () => Date.now() });
  Object.assign(seg, { isReady: false, hasFailed: false, works: true });
  mode = 'none';
  draw = vi.fn();
  look = wireLook({
    state: { get: () => ({ background: { mode } }), subscribe() {} }, compositor: { onCameraFrame: (fn) => { frame = fn; } }, draw,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const isDone = async (promise) => {
  let done = false;
  promise.then(() => { done = true; });
  await vi.advanceTimersByTimeAsync(0);
  return done;
};

it('waits for the cut-out and keeps it until released', async () => {
  seg.works = false;
  frame({});
  const ready = look.prepare({ mode: 'blur' });
  expect(await isDone(ready)).toBe(false);
  frame({});
  expect(await isDone(ready)).toBe(false);
  seg.works = true;
  frame({});
  expect(await isDone(ready)).toBe(true);
  expect(seg.isReady).toBe(true);
  look.prepare({ mode: 'none' });
  look.release();
  expect(seg.isReady).toBe(true); // the other one still needs it
  look.release();
  expect(seg.isReady).toBe(false);
});

it("doesn't wait without a background, without a camera, or when the cut-out can't run", async () => {
  expect(await isDone(look.prepare({ mode: 'none' }))).toBe(true);
  const noCamera = look.prepare({ mode: 'blur' });
  await vi.advanceTimersByTimeAsync(400);
  expect(await isDone(noCamera)).toBe(true);
  seg.works = false;
  seg.hasFailed = true;
  const broken = look.prepare({ mode: 'blur' });
  frame({});
  expect(await isDone(broken)).toBe(true);
});

it('makes the first cut-out beforehand, also when the camera opens later', () => {
  look.warmUp();
  vi.advanceTimersByTime(5000);
  expect(seg.isReady).toBe(false);
  expect(draw).not.toHaveBeenCalled();
  for (let i = 0; i < 3; i += 1) frame({});
  expect(draw).toHaveBeenCalledOnce(); // drawing it the first time is the slow part
  expect(seg.isReady).toBe(false); // let go again
  mode = 'blur';
  frame({});
  expect(seg.isReady).toBe(true);
});
