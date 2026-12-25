/*
 * Purpose: scenes in the settings (R99-R103).
 * Expected: saving and choosing a scene gives the same setup back; cameras, screens, sound, shape,
 *   layers, LUT files and favourites never change; damaged scenes are repaired; no two things share a key.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { applySetup, freeSceneKey, isChanged, keysInUse, setupOf } from '../../src/shared/settings-scenes.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';

const LUT = { id: 'abcdefabcdef', name: 'Mine' };
const base = defaultSettings('C:/x');
const demo = {
  ...base,
  layout: { ...base.layout, mode: 'side', motion: 'waves', transition: 'push' },
  bubble: { ...base.bubble, shape: 'circle', border: 'laser' },
  screenBubblePlace: { ...base.screenBubblePlace, landscape: { cx: 0.2, cy: 0.3, size: 0.4 } },
  background: { ...base.background, mode: 'blur' },
  cameraLook: { ...base.cameraLook, filter: `lut:${LUT.id}`, faceLight: 0.5, luts: [LUT] },
  screen: { ...base.screen, zoom: 2, fill: '#ff0000' },
};
const scene = (more = {}) => ({ id: 'a', name: 'Demo', key: 'Control+Alt+1', setup: setupOf(demo), ...more });

it('gives the saved setup back and touches nothing else', () => {
  const now = {
    ...base, source: 'screen+camera', format: 'landscape', mic: { id: 'm', label: 'Mic' }, mirror: true,
    screen: { ...base.screen, id: 'screen:1', name: 'Screen 1', sound: false },
    overlays: { ...base.overlays, landscape: [{ id: 'o', type: 'text' }] },
    cameraLook: { ...base.cameraLook, luts: [LUT], favourites: ['noir'] },
  };
  const next = applySetup(now, scene().setup);
  expect(setupOf(next)).toEqual(setupOf(demo));
  for (const key of ['source', 'camera', 'mic', 'format', 'mirror', 'overlays', 'framing', 'outputFolder', 'scenes', 'keys']) expect(next[key], key).toBe(now[key]);
  expect(next.screen).toMatchObject({ id: 'screen:1', name: 'Screen 1', sound: false, zoom: 2, fill: '#ff0000' });
  expect(next.cameraLook).toMatchObject({ luts: [LUT], favourites: ['noir'], faceLight: 0.5 });
});

it('notices a change, but not one to something a scene leaves alone', () => {
  expect(isChanged(demo, scene())).toBe(false);
  expect(isChanged({ ...demo, mirror: !demo.mirror, screen: { ...demo.screen, sound: false } }, scene())).toBe(false);
  expect(isChanged({ ...demo, layout: { ...demo.layout, mode: 'bubble' } }, scene())).toBe(true);
});

it('uses no filter when the LUT file was removed, without calling it a change', () => {
  const without = { ...demo, cameraLook: { ...demo.cameraLook, luts: [] } };
  const next = applySetup(without, scene().setup);
  expect(next.cameraLook.filter).toBe('none');
  expect(isChanged(next, scene())).toBe(false);
});

it('old settings get no scenes and the usual keys', () => {
  const s = normalizeSettings({ source: 'camera' }, 'C:/x');
  expect(s.scenes).toEqual([]);
  expect(s.activeScene).toBeNull();
  expect(s.keys).toEqual({ 'layout-camera': 'Control+1', 'layout-side': 'Control+2', 'layout-bubble': 'Control+3', 'layout-next': 'Control+Alt+K', zoom: 'Control+Alt+Z', ticker: 'Control+Alt+T' });
});

it('repairs damaged scenes and keys', () => {
  const raw = {
    keys: { 'layout-camera': null, zoom: 'A' },
    activeScene: 'gone',
    scenes: [scene(), scene(), 5, { id: 'b', name: '  ', key: 'Control+Alt+1', setup: null }, { id: 'c', name: 'x'.repeat(99), key: 'Control+Alt+Z' }],
  };
  const s = normalizeSettings(raw, 'C:/x');
  expect(s.keys).toEqual({ 'layout-camera': null, 'layout-side': 'Control+2', 'layout-bubble': 'Control+3', 'layout-next': 'Control+Alt+K', zoom: 'Control+Alt+Z', ticker: 'Control+Alt+T' });
  expect(s.scenes.map(({ id, key }) => [id, key])).toEqual([['a', 'Control+Alt+1'], ['b', null], ['c', null]]);
  expect(s.scenes[1]).toMatchObject({ name: 'Scene 2', setup: setupOf(base) });
  expect(s.scenes[2].name).toHaveLength(40);
  expect(s.activeScene).toBeNull();
  const many = Array.from({ length: 12 }, (_v, i) => scene({ id: `s${i}`, key: null }));
  expect(normalizeSettings({ scenes: many }, 'C:/x').scenes).toHaveLength(9);
});

it('settings come back the same after saving twice', () => {
  const once = normalizeSettings({ ...demo, scenes: [scene()], activeScene: 'a' }, 'C:/x');
  expect(normalizeSettings(JSON.parse(JSON.stringify(once)), 'C:/x')).toEqual(once);
  expect(isChanged(once, once.scenes[0])).toBe(false);
});

it('finds a free key and knows who has which', () => {
  const s = { keys: { ...base.keys, zoom: 'Control+Alt+2' }, scenes: [scene()] };
  expect(freeSceneKey(s)).toBe('Control+Alt+3');
  expect(keysInUse(s)).toContainEqual({ action: 'scene:a', name: 'Demo', key: 'Control+Alt+1' });
  expect(keysInUse(s)).toContainEqual({ action: 'zoom', name: 'Zoom to mouse', key: 'Control+Alt+2' });
});

it('the new ticker key never takes a key you already use', () => {
  const keysOf = (raw) => normalizeSettings(raw, 'C:/x');
  const mine = keysOf({ scenes: [scene({ key: 'Control+Alt+T' })] });
  expect([mine.keys.ticker, mine.scenes[0].key]).toEqual([null, 'Control+Alt+T']);
  expect(keysOf({ keys: { zoom: 'Control+Alt+T' } }).keys).toMatchObject({ zoom: 'Control+Alt+T', ticker: null });
});
