/*
 * Purpose: Side by side and the bubble each have their own spot in the camera picture, chosen by dragging
 *   (0.17.0, R106-R108; 0.18.0, R109-R111).
 * Expected: the picture follows the mouse exactly and stops at its edge; the other layouts don't move;
 *   without a spot the Picture sliders count; auto-frame refuses the drag; a damaged spot is dropped.
 * Related bug/lesson: none.
 * Preconditions: none.
 */
import { describe, expect, it, vi } from 'vitest';
import { createSpotDrag } from '../../src/renderer/overlays/spot-drag.js';
import { cameraSourceRect } from '../../src/renderer/scene/camera-fit.js';
import { sideBoxes } from '../../src/renderer/scene/side-by-side.js';
import { dragPosition, framingFor, withPosition } from '../../src/renderer/scene/camera-spot.js';
import { normalizeLayout } from '../../src/shared/settings-layout.js';
import { normalizeBubble } from '../../src/shared/settings-look.js';
import { applySetup, isChanged, setupOf } from '../../src/shared/settings-scenes.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const SRC = { w: 1920, h: 1080 };
const box = sideBoxes({ w: 1920, h: 1080 }, 'right').camera;
const settings = (layout = {}, more = {}) => {
  const s = defaultSettings('x');
  return { ...s, source: 'screen+camera', autoFrame: false, layout: { ...s.layout, mode: 'side', ...layout }, ...more };
};
const cropAt = (pan) => cameraSourceRect(SRC, box, { zoom: 1, ...pan });

it.each([1, 1.5])('the picture follows the mouse exactly at zoom %s', (zoom) => {
  const from = { zoom, panX: 0.1, panY: 0 };
  const before = cameraSourceRect(SRC, box, from);
  const after = cameraSourceRect(SRC, box, { zoom, ...dragPosition(from, { dx: -50, dy: 0 }, { src: SRC, box }) });
  expect((after.sx - before.sx) * (box.w / before.sw)).toBeCloseTo(50, 3); // dragged left: shows more of the right
});

it('stops at the edge of the camera picture, with no black bars', () => {
  const far = dragPosition({ zoom: 1, panX: 0, panY: 0 }, { dx: -5000, dy: 300 }, { src: SRC, box });
  expect(far).toEqual({ panX: 1, panY: 0 }); // nothing to move up or down at zoom 1
  const crop = cropAt(far);
  expect(crop.sx + crop.sw).toBeCloseTo(SRC.w, 3);
});

describe('its own spot', () => {
  it('moves only Side by side; until then it follows the Picture sliders', () => {
    const s = settings({}, { framing: { zoom: 1.2, panX: 0.2, panY: 0.1 } });
    expect(framingFor(s)).toEqual(s.framing);
    const moved = withPosition(s, { panX: 0.6 });
    expect(framingFor(moved)).toEqual({ zoom: 1.2, panX: 0.6, panY: 0.1 });
    for (const mode of ['camera', 'bubble']) {
      expect(framingFor({ ...moved, layout: { ...moved.layout, mode } })).toEqual(s.framing);
    }
    expect(withPosition(settings({ mode: 'bubble' }), { panX: 0.6 }).layout.spot).toBeNull();
  });
  it('the bubble has its own, in every shape of picture, and Side by side keeps its spot', () => {
    const side = withPosition(settings(), { panX: -0.5 });
    const both = withPosition({ ...side, layout: { ...side.layout, mode: 'bubble' } }, { panX: 0.6 });
    expect(both.bubble.spot).toEqual({ x: 0.6, y: 0, zoom: 1 });
    expect(both.layout.spot).toEqual({ x: -0.5, y: 0, zoom: 1 });
    expect(framingFor({ ...both, format: 'portrait' }).panX).toBe(0.6);
    expect(framingFor({ ...both, layout: { ...both.layout, mode: 'side' } }).panX).toBe(-0.5);
    expect(framingFor({ ...both, layout: { ...both.layout, mode: 'camera' } }).panX).toBe(0);
    const cameraOnly = { ...both, source: 'camera' };
    expect(framingFor({ ...cameraOnly, bubble: { ...both.bubble, shape: 'full' } }).panX).toBe(0);
    expect(framingFor({ ...cameraOnly, bubble: { ...both.bubble, shape: 'circle' } }).panX).toBe(0.6);
    const scene = { setup: setupOf(both) };
    expect(applySetup(settings(), scene.setup).bubble.spot).toEqual({ x: 0.6, y: 0, zoom: 1 });
  });
  it('is remembered by a scene', () => {
    const left = withPosition(settings(), { panX: -0.5 });
    const scene = { setup: setupOf(left) };
    const right = withPosition(left, { panX: 0.5 });
    expect(isChanged(left, scene)).toBe(false);
    expect(isChanged(right, scene)).toBe(true);
    expect(framingFor(applySetup(right, scene.setup)).panX).toBe(-0.5);
  });
  it('is repaired: out of range is pulled in, damaged is dropped', () => {
    expect(normalizeLayout({ spot: { x: 4, y: -0.2 } }).spot).toEqual({ x: 1, y: -0.2, zoom: 1 });
    expect(normalizeBubble({ spot: { x: -3, y: 0 } }).spot).toEqual({ x: -1, y: 0, zoom: 1 });
    expect(normalizeBubble({ spot: 'x' }).spot).toBeNull();
    for (const spot of [undefined, null, 'x', {}, { x: 1 }, { x: NaN, y: 0 }]) expect(normalizeLayout({ spot }).spot).toBeNull();
  });
});

describe('dragging', () => {
  const make = (s, size = SRC) => {
    const state = { get: () => s, update: (fn) => { s = fn(s); } };
    const onRefused = vi.fn();
    return { drag: createSpotDrag({ state, cameraSize: () => size, onRefused }), onRefused, now: () => s };
  };
  const inside = { x: box.x + 50, y: box.y + 50 };
  it('starts only on your picture, and moves it', () => {
    const { drag, now } = make(settings());
    expect(drag.start({ x: 100, y: 500 })).toBe(false);
    expect(drag.start(inside)).toBe(true);
    drag.move({ x: inside.x - 100, y: inside.y });
    expect(now().layout.spot.x).toBeGreaterThan(0);
    drag.move(inside); // back where it began
    expect(now().layout.spot.x).toBeCloseTo(0, 6);
    drag.end();
    drag.move({ x: 0, y: 0 });
    expect(now().layout.spot.x).toBeCloseTo(0, 6);
  });
  it('auto-frame refuses, and says why', () => {
    const { drag, onRefused, now } = make(settings({}, { autoFrame: true }));
    expect(drag.start(inside)).toBe(false);
    expect(onRefused).toHaveBeenCalledOnce();
    expect(now().layout.spot).toBeNull();
  });
  it('follows the mouse inside the bubble, and leaves the bubble where it is', () => {
    const place = { cx: 0.5, cy: 0.5, size: 0.5 };
    const s = settings({ mode: 'bubble' }, { screenBubblePlace: { ...defaultSettings('x').screenBubblePlace, landscape: place } });
    const { drag, now } = make(s);
    expect(drag.start({ x: 200, y: 540 })).toBe(false);
    expect(drag.start({ x: 960, y: 540 })).toBe(true);
    drag.move({ x: 860, y: 540 });
    const shift = (now().bubble.spot.x * (1920 - 1080)) / 2; // camera pixels
    expect(shift * (540 / 1080)).toBeCloseTo(100, 3); // the bubble is 540 wide and shows 1080
    expect(now().screenBubblePlace.landscape).toEqual(place);
  });
  it('does nothing without a camera, or in Just you', () => {
    expect(make(settings(), null).drag.hits(inside)).toBe(false);
    expect(make(settings({ mode: 'camera' })).drag.hits(inside)).toBe(false);
    const { drag, now } = make(settings());
    drag.start(inside);
    now().layout.mode = 'camera'; // a key was pressed mid-drag
    drag.move({ x: 0, y: 0 });
    expect(now().framing.panX).toBe(0);
  });
});
