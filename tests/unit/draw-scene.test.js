/*
 * Purpose: drawing order and mirroring of one output frame.
 * Expected: mirror flips only the camera (restored before overlays); no flip without mirror;
 *   hidden overlays are skipped; overlays draw in list order (index 0 at the back).
 * Related bug/lesson: none.
 * Preconditions: a fake 2D context that records calls.
 */
import { expect, it } from 'vitest';
import { drawScene, sceneFromSettings } from '../../src/renderer/scene/draw-scene.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

function fakeCtx() {
  const calls = [];
  const record = (name) => (...args) => calls.push([name, ...args]);
  const ctx = new Proxy({ calls }, {
    get: (target, key) => (key in target ? target[key] : record(key)),
    set: () => true,
  });
  return ctx;
}

const frame = { displayWidth: 1920, displayHeight: 1080 };
const scene = (changes = {}, overlays = []) => ({
  ...sceneFromSettings(defaultSettings('x')), mirror: false, overlays, ...changes,
});

it('mirror flips the camera only', () => {
  const ctx = fakeCtx();
  const drawn = [];
  drawScene(ctx, { camera: frame }, scene({ mirror: true }, [{ id: 'a', visible: true }]), { overlay: (_c, o) => {
    drawn.push(o.id);
    ctx.calls.push(['overlay']);
  } });
  const names = ctx.calls.map((c) => c[0]);
  expect(ctx.calls).toContainEqual(['translate', 1920, 0]);
  expect(ctx.calls).toContainEqual(['scale', -1, 1]);
  expect(names.indexOf('scale')).toBeLessThan(names.indexOf('drawImage'));
  expect(names.indexOf('restore')).toBeLessThan(names.indexOf('overlay'));
  expect(drawn).toEqual(['a']);
});
it('no mirror → no flip', () => {
  const ctx = fakeCtx();
  drawScene(ctx, { camera: frame }, scene());
  expect(ctx.calls.find((c) => c[0] === 'scale')).toBeUndefined();
});
it('hidden overlays are skipped and order is kept', () => {
  const drawn = [];
  const overlays = [{ id: 'a', visible: true }, { id: 'b', visible: false }, { id: 'c', visible: true }];
  drawScene(fakeCtx(), { camera: frame }, scene({}, overlays), { overlay: (_c, o) => drawn.push(o.id) });
  expect(drawn).toEqual(['a', 'c']);
});
it('no camera still draws overlays', () => {
  const drawn = [];
  drawScene(fakeCtx(), { camera: null }, scene({}, [{ id: 'a', visible: true }]), { overlay: (_c, o) => drawn.push(o.id) });
  expect(drawn).toEqual(['a']);
});

it('Just you never shows the screen, even when the camera is gone (R87)', () => {
  const settings = { ...defaultSettings('x'), source: 'screen+camera' };
  const scene = sceneFromSettings({ ...settings, layout: { ...settings.layout, mode: 'camera' } });
  const drawn = [];
  const ctx = new Proxy({}, { get: (_t, k) => (...args) => { drawn.push([k, ...args]); return {}; }, set: () => true });
  const screen = { displayWidth: 1920, displayHeight: 1080 };
  drawScene(ctx, { camera: null, screen }, scene);
  expect(drawn.some(([name, first]) => name === 'drawImage' && first === screen)).toBe(false);
  expect(drawn.find(([name]) => name === 'fillText')[1]).toBe('No camera picture');
});
