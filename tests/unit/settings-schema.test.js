/*
 * Purpose: settings defaults and repair of old, broken or hand-edited settings.
 * Expected: defaults match spec §3.5; missing fields are filled; out-of-range values are clamped;
 *   unknown formats and overlay types are dropped; junk input gives the defaults.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';

it('defaults match the spec', () => {
  expect(defaultSettings('C:/v')).toMatchObject({
    version: 1, format: 'landscape', mirror: false, countdown: true, noiseReduction: false,
    framing: { zoom: 1, panX: 0, panY: 0 }, outputFolder: 'C:/v', overlays: { landscape: [], portrait: [] },
  });
});
it('fills missing fields', () => expect(normalizeSettings({}, 'C:/v')).toEqual(defaultSettings('C:/v')));
it('clamps framing', () => {
  expect(normalizeSettings({ framing: { zoom: 7, panX: -5, panY: 0.5 } }, 'x').framing).toEqual({ zoom: 3, panX: -1, panY: 0.5 });
});
it('rejects an unknown format', () => expect(normalizeSettings({ format: 'square' }, 'x').format).toBe('landscape'));
it('drops unknown overlay types', () => {
  const raw = { overlays: { landscape: [{ id: 'ov_1', type: 'video' }, { id: 'ov_2', type: 'box' }] } };
  expect(normalizeSettings(raw, 'x').overlays.landscape.map((o) => o.id)).toEqual(['ov_2']);
});
it('keeps a saved output folder and devices', () => {
  const s = normalizeSettings({ outputFolder: 'D:/takes', camera: { id: 'a', label: 'Cam' } }, 'x');
  expect(s.outputFolder).toBe('D:/takes');
  expect(s.camera).toEqual({ id: 'a', label: 'Cam' });
});
it('survives junk input', () => {
  [null, 'x', 42, []].forEach((v) => expect(normalizeSettings(v, 'x')).toEqual(defaultSettings('x')));
});
