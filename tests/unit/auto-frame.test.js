/*
 * Purpose: auto-frame maths and the face tracker's behaviour (the "follow my face" switch).
 * Expected: landscape zooms to at least 1.3 so there's room to follow; a centred face needs no
 *   sideways pan and sits 40% down; far-off faces clamp to the edge; motion glides (half-life)
 *   and ignores tiny wobbles; the tracker checks every 5th frame, picks the biggest face, holds
 *   its aim when the face is lost, and gives up cleanly if the detector can't start.
 * Related bug/lesson: none (manual check with a real face in docs/manual-test-checklist.md).
 * Preconditions: fake detector and fake frames; no camera, no MediaPipe.
 */
import { describe, expect, it, vi } from 'vitest';
import { autoZoom, panForFace, smoothToward } from '../../src/renderer/scene/auto-frame.js';
import { createFaceTracker, pickFace } from '../../src/renderer/media/face-tracker.js';

const SRC = { w: 1920, h: 1080 };
const L = { w: 1920, h: 1080 };

describe('auto-frame maths', () => {
  it('landscape zooms in a little; portrait does not need to', () => {
    expect(autoZoom(1, 'landscape')).toBe(1.3);
    expect(autoZoom(2, 'landscape')).toBe(2);
    expect(autoZoom(1, 'portrait')).toBe(1);
  });
  it('a centred face needs no sideways pan and sits 40% down', () => {
    const pan = panForFace({ cx: 0.5, cy: 0.5 }, SRC, L, 1.3);
    expect(pan.panX).toBeCloseTo(0);
    expect(pan.panY).toBeCloseTo(0.667, 2);
  });
  it('faces near the edge clamp the pan', () => {
    expect(panForFace({ cx: 0.05, cy: 0.5 }, SRC, L, 1.3).panX).toBe(-1);
    expect(panForFace({ cx: 0.95, cy: 0.5 }, SRC, L, 1.3).panX).toBe(1);
  });
  it('no zoom in landscape → nothing to pan', () => expect(panForFace({ cx: 0.1, cy: 0.1 }, SRC, L, 1)).toEqual({ panX: 0, panY: 0 }));
  it('glides halfway every half-life and ignores tiny wobbles', () => {
    expect(smoothToward(0, 1, 450)).toBeCloseTo(0.5);
    expect(smoothToward(0, 1, 0)).toBe(0);
    expect(smoothToward(0, 0.02, 1000)).toBe(0);
  });
});

describe('face tracker', () => {
  const frame = (id) => ({ id, displayWidth: 320, displayHeight: 180 });
  const image = { width: 320, height: 180 };
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('picks the biggest face', () => {
    const boxes = [{ originX: 0, originY: 0, width: 10, height: 10 }, { originX: 100, originY: 40, width: 80, height: 100 }];
    expect(pickFace(boxes, 320, 180)).toEqual({ cx: 140 / 320, cy: 90 / 180, size: 100 / 180 });
  });
  it('checks every 5th frame, and holds its aim when the face is lost', async () => {
    const results = [[{ originX: 140, originY: 40, width: 40, height: 40 }], []];
    const detect = vi.fn(() => results.shift() ?? []);
    const tracker = createFaceTracker({ createDetector: async () => ({ detect }), toImage: async () => image });
    for (let i = 1; i <= 10; i += 1) {
      tracker.offer(frame(i));
      await flush();
    }
    expect(detect).toHaveBeenCalledTimes(2);
    expect(tracker.face()).toMatchObject({ cx: 0.5 });
  });
  it('gives up cleanly when the detector cannot start', async () => {
    const onUnavailable = vi.fn();
    const tracker = createFaceTracker({
      createDetector: async () => { throw new Error('no wasm'); },
      toImage: async () => image,
      every: 1,
      onUnavailable,
    });
    tracker.offer(frame(1));
    await flush();
    tracker.offer(frame(2));
    await flush();
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(tracker.available()).toBe(false);
    expect(tracker.face()).toBeNull();
  });
});
