/*
 * Purpose: where the screen and the tall camera go in the side-by-side layout (R82, R83).
 * Expected: both boxes stay inside the frame and never overlap; Swap sides mirrors them; any screen
 *   shape fits uncropped; the tall camera can't be dragged like a bubble.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { bubbleLayout } from '../../src/renderer/scene/bubble-layout.js';
import { bubbleItem, cameraBox } from '../../src/renderer/scene/bubble.js';
import { OUTPUT_SIZES } from '../../src/renderer/scene/camera-fit.js';
import { sceneFromSettings } from '../../src/renderer/scene/draw-scene.js';
import { fitInside, sideBoxes } from '../../src/renderer/scene/side-by-side.js';
import { defaultLayout } from '../../src/shared/settings-layout.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const OUT = OUTPUT_SIZES.landscape;
const settings = (cameraSide = 'right') => ({
  ...defaultSettings('x'), source: 'screen+camera', layout: { ...defaultLayout(), mode: 'side', cameraSide },
});

describe('the two boxes', () => {
  it('camera on the right: 9:16, 40 px margins, 42 px gap, the screen over 70% wide', () => {
    const { screen, camera } = sideBoxes(OUT, 'right');
    expect(camera).toEqual({ x: 1448, y: 156, w: 432, h: 768 });
    expect(screen).toEqual({ x: 40, y: 156, w: 1366, h: 768 });
    expect(camera.x - (screen.x + screen.w)).toBe(42);
    expect(screen.w / OUT.w).toBeGreaterThan(0.7);
  });
  it('a 16:9 screen lines up with the camera, top and bottom', () => {
    const { screen, camera } = sideBoxes(OUT, 'right');
    const r = fitInside({ w: 1920, h: 1080 }, screen);
    expect(Math.abs(r.y - camera.y)).toBeLessThan(1);
    expect(Math.abs(r.h - camera.h)).toBeLessThan(1);
  });
  it('swapped: the mirror image', () => {
    const right = sideBoxes(OUT, 'right');
    const left = sideBoxes(OUT, 'left');
    for (const key of ['screen', 'camera']) {
      expect(left[key]).toEqual({ ...right[key], x: OUT.w - right[key].x - right[key].w });
    }
  });
  it.each([[1920, 1080], [3440, 1440], [1080, 1920], [800, 800]])('a %i×%i screen fits uncropped and centred', (w, h) => {
    const area = sideBoxes(OUT, 'right').screen;
    const r = fitInside({ w, h }, area);
    expect(r.w / r.h).toBeCloseTo(w / h, 5);
    expect(r.w).toBeLessThanOrEqual(area.w + 1e-6);
    expect(r.h).toBeLessThanOrEqual(area.h + 1e-6);
    expect(r.x + r.w / 2).toBeCloseTo(area.x + area.w / 2, 5);
    expect(r.y + r.h / 2).toBeCloseTo(area.y + area.h / 2, 5);
  });
});

describe('the camera in side by side', () => {
  it('is the tall shape, in the tall box, and is not draggable', () => {
    expect(bubbleLayout(settings()).shape).toBe('tall');
    expect(cameraBox(sceneFromSettings(settings('left')))).toEqual(sideBoxes(OUT, 'left').camera);
    expect(bubbleItem(settings(), OUT)).toBeNull();
  });
  it('other shapes fall back to the bubble', () => {
    expect(bubbleLayout({ ...settings(), format: 'portrait' }).shape).toBe('circle');
  });
});
