/*
 * Purpose: Side by side and Bubble each keep their own zoom with their spot (0.19.0, R112-R114).
 * Expected: zooming or resetting one layout leaves the others as they were; scenes remember it; spots
 *   saved before 0.19 keep the zoom they were seen with; auto-frame uses the layout's own zoom.
 * Related bug/lesson: none.
 * Preconditions: none.
 */
import { expect, it } from 'vitest';
import { createAutoFramer } from '../../src/renderer/media/auto-framer.js';
import { framingFor, withPosition } from '../../src/renderer/scene/camera-spot.js';
import { applySetup, isChanged, setupOf } from '../../src/shared/settings-scenes.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';

const start = (more = {}) => ({ ...defaultSettings('x'), source: 'screen+camera', autoFrame: false, ...more });
const go = (s, mode) => ({ ...s, layout: { ...s.layout, mode } });
const RESET = { zoom: 1, panX: 0, panY: 0 };

/** Side by side at 1.5, Bubble at 2, Just you untouched. */
const different = () => {
  const side = withPosition(go(start(), 'side'), { zoom: 1.5, panX: -0.5 });
  return withPosition(go(side, 'bubble'), { zoom: 2, panX: 0.6, panY: 0.3 });
};

it('each layout keeps its own zoom and position', () => {
  const s = different();
  expect(framingFor(go(s, 'side'))).toEqual({ zoom: 1.5, panX: -0.5, panY: 0 });
  expect(framingFor(go(s, 'bubble'))).toEqual({ zoom: 2, panX: 0.6, panY: 0.3 });
  expect(framingFor(go(s, 'camera'))).toEqual(RESET);
});

it('zooming in Just you leaves a layout you have set up alone', () => {
  const s = withPosition(go(different(), 'camera'), { zoom: 3 });
  expect(framingFor(s).zoom).toBe(3);
  expect(framingFor(go(s, 'side')).zoom).toBe(1.5);
  expect(framingFor(go(s, 'bubble')).zoom).toBe(2);
});

it('Reset picture resets only the layout you are in', () => {
  const s = withPosition(go(different(), 'bubble'), RESET);
  expect(framingFor(s)).toEqual(RESET);
  expect(framingFor(go(s, 'side'))).toEqual({ zoom: 1.5, panX: -0.5, panY: 0 });
});

it('is still there after saving and opening again, and is repaired when damaged', () => {
  const s = different();
  const again = normalizeSettings(JSON.parse(JSON.stringify(s)), 'x');
  expect(again.layout.spot).toEqual(s.layout.spot);
  expect(again.bubble.spot).toEqual(s.bubble.spot);
  const bad = normalizeSettings({ ...s, bubble: { ...s.bubble, spot: { x: 0, y: 0, zoom: 9 } } }, 'x');
  expect(bad.bubble.spot.zoom).toBe(3);
});

it('spots saved before 0.19 keep the zoom they were seen with, in scenes too', () => {
  const old = start({ framing: { zoom: 1.4, panX: 0, panY: 0 } });
  old.layout = { ...old.layout, mode: 'side', spot: { x: 0.3, y: 0 } };
  old.bubble = { ...old.bubble, spot: { x: -0.8, y: 0 } };
  old.scenes = [{ id: 'a', name: 'A', key: null, setup: { layout: old.layout, bubble: old.bubble } }];
  const s = normalizeSettings(JSON.parse(JSON.stringify(old)), 'x');
  expect(s.layout.spot).toEqual({ x: 0.3, y: 0, zoom: 1.4 });
  expect(s.bubble.spot).toEqual({ x: -0.8, y: 0, zoom: 1.4 });
  expect(isChanged(s, s.scenes[0])).toBe(false);
});

it('a scene remembers the zoom', () => {
  const s = go(different(), 'side');
  const scene = { setup: setupOf(s) };
  const later = withPosition(s, { zoom: 2.5 });
  expect(isChanged(later, scene)).toBe(true);
  expect(framingFor(applySetup(later, scene.setup)).zoom).toBe(1.5);
});

it("auto-frame uses the layout's own zoom", () => {
  const framer = createAutoFramer({ face: () => null, offer() {} });
  const s = { ...different(), autoFrame: true };
  expect(framer.framing(go(s, 'bubble')).zoom).toBeGreaterThanOrEqual(2);
  expect(framer.framing(go(s, 'side')).zoom).toBeLessThan(2);
});
