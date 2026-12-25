/*
 * Purpose: settings defaults and repair of old, broken or hand-edited settings.
 * Expected: defaults match spec §3.5; missing fields are filled; out-of-range values are clamped;
 *   unknown formats, overlay types and Follow styles are dropped; a non-true/false grid setting
 *   goes back to on, and so does a non-true/false voice clean-up setting; junk input gives the
 *   defaults.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { defaultSettings, FORMATS, normalizeSettings } from '../../src/shared/settings-schema.js';

it('defaults match the spec', () => {
  expect(defaultSettings('C:/v')).toMatchObject({
    version: 1, format: 'landscape', mirror: false, countdown: true, camera4k: false, noiseReduction: false,
    framing: { zoom: 1, panX: 0, panY: 0 }, outputFolder: 'C:/v', overlays: { landscape: [], portrait: [] },
  });
});
it('fills missing fields', () => expect(normalizeSettings({}, 'C:/v')).toEqual(defaultSettings('C:/v')));
it('clamps framing', () => {
  expect(normalizeSettings({ framing: { zoom: 7, panX: -5, panY: 0.5 } }, 'x').framing).toEqual({ zoom: 3, panX: -1, panY: 0.5 });
});
it('rejects an unknown format', () => expect(normalizeSettings({ format: 'hexagon' }, 'x').format).toBe('landscape'));
it('drops unknown overlay types', () => {
  const raw = { overlays: { landscape: [{ id: 'ov_1', type: 'video' }, { id: 'ov_2', type: 'box' }] } };
  expect(normalizeSettings(raw, 'x').overlays.landscape.map((o) => o.id)).toEqual(['ov_2']);
});
it('keeps a saved output folder and devices', () => {
  const s = normalizeSettings({ outputFolder: 'D:/takes', camera: { id: 'a', label: 'Cam' } }, 'x');
  expect(s.outputFolder).toBe('D:/takes');
  expect(s.camera).toEqual({ id: 'a', label: 'Cam' });
});
it('has four shapes, each with its own overlays and bubble place (R34)', () => {
  const d = defaultSettings('x');
  expect(FORMATS).toEqual(['landscape', 'portrait', 'square', 'feed']);
  expect(Object.keys(d.overlays)).toEqual(FORMATS);
  expect(d.bubblePlace.square).toEqual({ cx: 0.5, cy: 0.5, size: 0.7 });
});
it('0.1 settings (only landscape/portrait) gain the new lists and look settings', () => {
  const old = { format: 'portrait', overlays: { landscape: [{ id: 'ov_1', type: 'box' }], portrait: [] } };
  const s = normalizeSettings(old, 'x');
  expect(s.overlays.landscape).toHaveLength(1);
  expect(s.overlays.square).toEqual([]);
  expect(s.overlays.feed).toEqual([]);
  expect(s.background).toEqual({ mode: 'none', blur: 0.6, picture: null, colour: '#1f2937' });
  expect(s.bubble.shape).toBe('full');
});
it('repairs bad look settings', () => {
  const s = normalizeSettings({
    background: { mode: 'disco', blur: 5, colour: 'red' },
    bubble: { shape: 'hexagon', borderWidth: 999, border: 'laser' },
    bubblePlace: { square: { cx: 2, cy: -1, size: 0.01 } },
  }, 'x');
  expect(s.background).toMatchObject({ mode: 'none', blur: 1, colour: '#1f2937' });
  expect(s.bubble).toMatchObject({ shape: 'full', borderWidth: 60, border: 'laser' });
  expect(s.bubblePlace.square).toEqual({ cx: 1, cy: 0, size: 0.15 });
});
it('survives junk input', () => {
  [null, 'x', 42, []].forEach((v) => expect(normalizeSettings(v, 'x')).toEqual(defaultSettings('x')));
});
it('auto-frame Follow defaults to Calm and repairs unknown values (R51)', () => {
  expect(defaultSettings('x').autoFrameFollow).toBe('calm');
  expect(normalizeSettings({ autoFrameFollow: 'quick' }, 'x').autoFrameFollow).toBe('quick');
  expect(normalizeSettings({ autoFrameFollow: 'jumpy' }, 'x').autoFrameFollow).toBe('calm');
  expect(normalizeSettings({ autoFrame: true }, 'x').autoFrameFollow).toBe('calm'); // 0.3 settings
});
it('grid lines are on by default, stay off once turned off, and junk is repaired (R53)', () => {
  expect(defaultSettings('x').grid).toBe(true);
  expect(normalizeSettings({ format: 'portrait' }, 'x').grid).toBe(true); // 0.4 settings: switched on
  expect(normalizeSettings({ grid: false }, 'x').grid).toBe(false);
  expect(normalizeSettings({ grid: 'no' }, 'x').grid).toBe(true);
});
it('voice clean-up is on by default, also for 0.5 settings, and stays off once turned off (R54)', () => {
  expect(defaultSettings('x').voiceCleanUp).toBe(true);
  expect(normalizeSettings({ grid: false }, 'x').voiceCleanUp).toBe(true); // 0.5 settings: switched on
  expect(normalizeSettings({ voiceCleanUp: false }, 'x').voiceCleanUp).toBe(false);
  expect(normalizeSettings({ voiceCleanUp: 1 }, 'x').voiceCleanUp).toBe(true);
});
