/*
 * Purpose: how the auto-frame aim follows a face (R50, R51).
 * Expected: the aim stays still inside the comfort zone and glides over when the face is clearly
 *   off, then stops with the face back inside the zone; the glide starts gently and never
 *   overshoots; Calm waits for bigger moves than Quick and Quick finishes sooner; the zone is the
 *   same share of the picture in every shape; the face-finder's wobble is averaged out; turning
 *   auto-frame on centres the face precisely.
 * Related bug/lesson: BUG-032.
 * Preconditions: none (pure functions, fixed 30 fps steps).
 */
import { describe, expect, it } from 'vitest';
import { FOLLOW_STYLES, followStep, startFollow } from '../../src/renderer/scene/follow.js';

const DT = 1 / 30;
const LANDSCAPE = { x: 0.15, y: 0.15 }; // 16:9 at zoom 1.3: one pan unit is 15% of the picture
const PORTRAIT = { x: 1.08, y: 0 }; // 9:16: one pan unit is 108% of the picture's width
const { calm, normal, quick } = FOLLOW_STYLES;

/** Sitting still at `pan` (the steadied face agrees). */
const resting = (panX = 0) => ({ ...startFollow(), pan: { panX, panY: 0 }, steady: { panX, panY: 0 }, moving: false });

function run(state, targetAt, scale, seconds, style) {
  let s = state;
  const path = [];
  const moving = [];
  for (let i = 0; i < Math.round(seconds / DT); i += 1) {
    s = followStep(s, targetAt(i), scale, DT, style);
    path.push(s.pan.panX);
    moving.push(s.moving);
  }
  return { state: s, path, moving };
}

/** How far the face is from its spot at the end, as a share of the picture. */
const offAtEnd = ({ state }, target, scale) => Math.abs(target.panX - state.pan.panX) * scale.x;

/** A target `share` of the picture away from pan 0, sideways. */
const away = (share, scale) => () => ({ panX: share / scale.x, panY: 0 });

describe('comfort zone', () => {
  it('stays still while the face is inside the zone', () => {
    for (const style of [calm, normal, quick]) {
      const { path } = run(resting(), away(style.startAt * 0.9, LANDSCAPE), LANDSCAPE, 3, style);
      expect(path.every((x) => x === 0)).toBe(true);
    }
  });

  it('Calm waits for bigger moves than Quick', () => {
    expect(calm.startAt).toBeGreaterThan(normal.startAt);
    expect(normal.startAt).toBeGreaterThan(quick.startAt);
    const fivePercent = away(0.05, LANDSCAPE);
    expect(run(resting(), fivePercent, LANDSCAPE, 2, calm).state.pan.panX).toBe(0);
    const quickRun = run(resting(), fivePercent, LANDSCAPE, 2, quick);
    expect(quickRun.state.pan.panX).toBeGreaterThan(0.1);
    expect(offAtEnd(quickRun, fivePercent(), LANDSCAPE)).toBeLessThan(quick.startAt); // back in the zone
  });

  it('is the same share of the picture in every shape', () => {
    for (const scale of [LANDSCAPE, PORTRAIT]) {
      expect(run(resting(), away(0.1, scale), scale, 2, calm).state.pan.panX).toBe(0);
      expect(run(resting(), away(0.14, scale), scale, 3, calm).state.pan.panX).toBeGreaterThan(0);
    }
  });

  it("averages out the face-finder's wobble", () => {
    // ±5% of the picture, changing every 5 frames, around where the aim already is
    const wobble = (i) => ({ panX: (Math.floor(i / 5) % 2 ? 0.05 : -0.05) / LANDSCAPE.x, panY: 0 });
    expect(run(resting(), wobble, LANDSCAPE, 3, quick).path.every((x) => x === 0)).toBe(true);
  });
});

describe('glide', () => {
  const target = away(0.15, LANDSCAPE)().panX;

  it('glides over, never overshoots, and stops close to the face', () => {
    const { state, path } = run(resting(), away(0.15, LANDSCAPE), LANDSCAPE, 5, calm);
    expect(path.every((x, i) => i === 0 || x >= path[i - 1])).toBe(true); // only forward
    expect(Math.max(...path)).toBeLessThanOrEqual(target);
    expect((target - state.pan.panX) * LANDSCAPE.x).toBeLessThan(0.015);
    expect(state.moving).toBe(false);
  });

  it('starts gently (no jolt)', () => {
    const { path } = run(resting(), away(0.15, LANDSCAPE), LANDSCAPE, 2, calm);
    const k = path.findIndex((x) => x > 0); // the first step that moves
    expect(k).toBeGreaterThan(0);
    expect(path[k] - path[k - 1]).toBeLessThan(path[k + 5] - path[k + 4]);
  });

  it('Quick finishes sooner than Calm, and every style ends with the face in its zone', () => {
    const finish = (style) => {
      const result = run(resting(), away(0.15, LANDSCAPE), LANDSCAPE, 5, style);
      expect(offAtEnd(result, away(0.15, LANDSCAPE)(), LANDSCAPE)).toBeLessThan(style.startAt);
      return result.moving.lastIndexOf(true) + 1; // the step where the glide ended
    };
    expect(finish(quick)).toBeGreaterThan(1);
    expect(finish(quick)).toBeLessThan(finish(normal));
    expect(finish(normal)).toBeLessThan(finish(calm));
    expect(finish(calm) * DT).toBeLessThan(3); // calm, not sluggish
  });

  it('turning auto-frame on centres the face precisely, even a small way off', () => {
    const { state } = run(startFollow(), away(0.05, LANDSCAPE), LANDSCAPE, 3, calm);
    expect((away(0.05, LANDSCAPE)().panX - state.pan.panX) * LANDSCAPE.x).toBeLessThan(0.015);
    expect(state.moving).toBe(false);
  });
});
