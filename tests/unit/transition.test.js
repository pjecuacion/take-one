/*
 * Purpose: the motion of a switch between layouts (R87, R89).
 * Expected: every style starts and ends exactly on the two layouts; your picture never stretches or
 *   leaves the camera picture; your face glides one way; a press halfway doesn't jump; Cut is
 *   instant; other sources and shapes never animate.
 * Related bug/lesson: none.
 * Preconditions: none (plain maths; a stand-in canvas for the fade).
 */
import { describe, expect, it } from 'vitest';
import { cameraSourceRect } from '../../src/renderer/scene/camera-fit.js';
import { createCropGlide } from '../../src/renderer/scene/crop-glide.js';
import { sceneFromSettings } from '../../src/renderer/scene/draw-scene.js';
import { layoutView } from '../../src/renderer/scene/layout-view.js';
import { moveView, SWITCH_MS } from '../../src/renderer/scene/transition.js';
import { createTransitionClock, FADE_MS } from '../../src/renderer/scene/transition-clock.js';
import { defaultLayout } from '../../src/shared/settings-layout.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const OUT = { w: 1920, h: 1080 };
const SRC = { w: 1920, h: 1080 };
const scene = (mode, layout = {}, more = {}) => sceneFromSettings({
  ...defaultSettings('x'), source: 'screen+camera', layout: { ...defaultLayout(), mode, ...layout }, ...more,
});
const view = (mode, layout) => layoutView(scene(mode, layout), OUT);
const PAIRS = [['camera', 'side'], ['side', 'camera'], ['camera', 'bubble'], ['bubble', 'camera'], ['side', 'bubble'], ['bubble', 'side']];
const times = Array.from({ length: 31 }, (_v, i) => i / 30);
const closeBox = (a, b) => ['x', 'y', 'w', 'h', 'r'].forEach((k) => expect(a[k], k).toBeCloseTo(b[k], 3));

describe.each(['pop', 'push'])('%s', (style) => {
  it.each(PAIRS)('%s to %s starts and ends on the layouts', (a, b) => {
    const [from, to] = [view(a), view(b)];
    const at = (p) => moveView(style, from, to, p, { cameraOnLeft: false, out: OUT });
    closeBox(at(0).camera, from.camera);
    closeBox(at(1).camera, to.camera);
    if (from.screen) closeBox(at(0).screen, from.screen);
    if (to.screen) closeBox(at(1).screen, to.screen);
    else expect(at(1).screen.alpha === 0 || at(1).screen.x + at(1).screen.w <= 0).toBe(true);
  });
});

it('the popping screen never runs into the settled camera or off the picture', () => {
  for (const cameraSide of ['right', 'left']) {
    const [from, to] = [view('camera', { cameraSide }), view('side', { cameraSide })];
    for (const p of times) {
      const { screen } = moveView('pop', from, to, p, { cameraOnLeft: cameraSide === 'left', out: OUT });
      const overlap = Math.min(screen.x + screen.w, to.camera.x + to.camera.w) - Math.max(screen.x, to.camera.x);
      expect(overlap).toBeLessThanOrEqual(0);
      expect(screen.x).toBeGreaterThan(0);
      expect(screen.x + screen.w).toBeLessThan(OUT.w);
    }
  }
});

it('Pop never covers your face: the screen stays clear of the middle of your box', () => {
  for (const cameraSide of ['right', 'left']) {
    for (const [a, b] of [['camera', 'side'], ['side', 'camera']]) {
      const [from, to] = [view(a, { cameraSide }), view(b, { cameraSide })];
      for (const p of times) {
        const { screen, camera } = moveView('pop', from, to, p, { cameraOnLeft: cameraSide === 'left', out: OUT });
        const [left, right] = [camera.x + camera.w * 0.3, camera.x + camera.w * 0.7];
        const covers = Math.min(screen.x + screen.w, right) - Math.max(screen.x, left);
        if (screen.alpha > 0) expect(covers, `${a} to ${b}, ${cameraSide}, at ${p.toFixed(2)}`).toBeLessThanOrEqual(0);
      }
    }
  }
});

describe('your picture inside the moving box', () => {
  const FACE = 0.62;
  const cropFor = (box, zoom) => {
    const free = cameraSourceRect(SRC, box, { zoom, panX: 0, panY: 0 });
    const sx = Math.min(SRC.w - free.sw, Math.max(0, FACE * SRC.w - free.sw / 2));
    return { ...free, sx };
  };
  it.each(PAIRS)('%s to %s: no stretching, inside the picture, the face glides one way', (a, b) => {
    const [from, to] = [view(a), view(b)];
    const zoom = (mode) => (mode === 'camera' ? 1.3 : 1);
    const glide = createCropGlide();
    glide(cropFor(from.camera, zoom(a)), from.camera, from.camera, SRC, null);
    const faces = times.map((p) => {
      const v = { ...moveView('pop', from, to, p, { cameraOnLeft: false, out: OUT }), id: 1 };
      const c = glide(cropFor(to.camera, zoom(b)), to.camera, v.camera, SRC, v);
      expect(c.sw / c.sh).toBeCloseTo(v.camera.w / v.camera.h, 3);
      expect(Math.min(c.sx, c.sy)).toBeGreaterThanOrEqual(0);
      expect(c.sx + c.sw).toBeLessThanOrEqual(SRC.w + 0.01);
      expect(c.sy + c.sh).toBeLessThanOrEqual(SRC.h + 0.01);
      return v.camera.x + ((FACE * SRC.w - c.sx) / c.sw) * v.camera.w;
    });
    const way = Math.sign(faces.at(-1) - faces[0]);
    faces.slice(1).forEach((x, i) => expect((x - faces[i]) * way).toBeGreaterThan(-2));
  });
});

describe('the clock', () => {
  const canvas = () => ({ getContext: () => ({ drawImage() {}, clearRect() {} }) });
  const ctx = { canvas: { width: 1920, height: 1080 } };
  const start = () => createTransitionClock({ canvas });
  it('moves only after a layout change, then settles', () => {
    const step = start();
    expect(step(ctx, scene('camera'), OUT, 0)).toBeNull();
    expect(step(ctx, scene('side'), OUT, 100).view).toBeTruthy();
    expect(step(ctx, scene('side'), OUT, 100 + SWITCH_MS / 2).view.camera.w).toBeLessThan(1900);
    expect(step(ctx, scene('side'), OUT, 101 + SWITCH_MS)).toBeNull();
  });
  it('a press halfway carries on from where things are', () => {
    const step = start();
    step(ctx, scene('camera'), OUT, 0);
    step(ctx, scene('side'), OUT, 100);
    const before = step(ctx, scene('side'), OUT, 300).view;
    const after = step(ctx, scene('camera'), OUT, 333).view;
    closeBox(after.camera, before.camera);
    closeBox(after.screen, before.screen);
  });
  it('swapping sides moves too', () => {
    const step = start();
    step(ctx, scene('side'), OUT, 0);
    expect(step(ctx, scene('side', { cameraSide: 'left' }), OUT, 33).view).toBeTruthy();
  });
  it('a scene with the same layout fades, also where there are no layouts; with Cut it just changes', () => {
    const at = (switches, layout, more) => ({ ...scene('side', layout, more), switches });
    for (const more of [{}, { source: 'camera' }]) {
      const step = start();
      expect(step(ctx, at(0, {}, more), OUT, 0)).toBeNull();
      expect(step(ctx, at(1, {}, more), OUT, 100).alpha).toBe(1);
      expect(step(ctx, at(1, {}, more), OUT, 100 + FADE_MS)).toBeNull();
      expect(step(ctx, at(2, { transition: 'cut' }, more), OUT, 900)).toBeNull();
    }
  });
  it('a scene with another layout moves the way it says', () => {
    const step = start();
    step(ctx, { ...scene('camera'), switches: 0 }, OUT, 0);
    expect(step(ctx, { ...scene('side', { transition: 'push' }), switches: 1 }, OUT, 100).view).toBeTruthy();
  });
  it('Fade keeps the old picture and lets it go; Cut does nothing', () => {
    const fade = start();
    fade(ctx, scene('camera'), OUT, 0);
    expect(fade(ctx, scene('side', { transition: 'fade' }), OUT, 100).alpha).toBe(1);
    expect(fade(ctx, scene('side', { transition: 'fade' }), OUT, 100 + FADE_MS / 2).alpha).toBeCloseTo(0.5, 1);
    const cut = start();
    cut(ctx, scene('camera'), OUT, 0);
    expect(cut(ctx, scene('side', { transition: 'cut' }), OUT, 100)).toBeNull();
  });
  it('a new source or shape never animates', () => {
    const step = start();
    step(ctx, scene('side'), OUT, 0);
    expect(step(ctx, scene('side', {}, { format: 'portrait' }), OUT, 33)).toBeNull();
    expect(step(ctx, scene('side'), OUT, 66)).toBeNull();
    expect(step(ctx, scene('side', {}, { source: 'camera' }), OUT, 99)).toBeNull();
  });
});
