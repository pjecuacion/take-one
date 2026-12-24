/*
 * Purpose: the filter pictures must not stay blank without a word when the PC is short of memory.
 * Expected: an empty camera picture counts as a failure in the worker; a failed one is tried again
 *   with a later frame; after 2 s of failing the picker says so, and stops saying so once it works.
 * Related bug/lesson: BUG-036.
 * Preconditions: none (stand-ins for the camera frame, the worker and the canvas; fake timers).
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createLookThumbs } from '../../src/renderer/look-gl/look-thumbs.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const frame = { displayWidth: 1920, displayHeight: 1080, clone: () => ({ close() {} }) };

/** Offers a camera frame every 33 ms for `ms`. */
async function cameraFor(thumbs, ms) {
  for (let t = 0; t < ms; t += 33) {
    thumbs.offer(frame, false);
    await vi.advanceTimersByTimeAsync(33);
  }
}

it('tries again, says so while it fails, and draws once it works', async () => {
  vi.stubGlobal('ImageData', class {});
  let failing = true;
  const ask = vi.fn(async (job) => { if (job === 'still' && failing) throw new Error('empty'); });
  const onTrouble = vi.fn();
  const putImageData = vi.fn();
  const canvas = { getContext: () => ({ putImageData }) };
  const thumbs = createLookThumbs({ ask, loadLut: vi.fn(), onTrouble, now: () => Date.now() });
  thumbs.draw([{ filter: 'none', canvas }], { fresh: true });

  await cameraFor(thumbs, 1500);
  expect(ask.mock.calls.length).toBeGreaterThan(2);
  expect(ask.mock.calls.length).toBeLessThan(8); // not on every frame
  expect(onTrouble).not.toHaveBeenCalled();
  await cameraFor(thumbs, 1500);
  expect(onTrouble.mock.calls).toEqual([[true]]);
  failing = false;
  await cameraFor(thumbs, 700);
  expect(onTrouble.mock.calls).toEqual([[true], [false]]);
  expect(putImageData).toHaveBeenCalledTimes(1);
});

it('the worker refuses an empty camera picture', async () => {
  const answers = [];
  let alpha = 0;
  vi.stubGlobal('self', { postMessage: (m) => answers.push(m) });
  vi.stubGlobal('OffscreenCanvas', class {
    getContext() { return { drawImage() {}, setTransform() {}, getImageData: () => ({ data: new Uint8ClampedArray([0, 0, 0, alpha]) }) }; }
  });
  await import('../../src/renderer/look-gl/look-worker.js');
  const still = { job: 'still', frame: { close() {} }, bitmap: { close() {} }, crop: {}, w: 1, h: 1 };
  self.onmessage({ data: { id: 1, ...still } });
  alpha = 255;
  self.onmessage({ data: { id: 2, ...still } });
  expect(answers[0].error).toMatch(/empty/);
  expect(answers[1].error).toBeUndefined();
});
