/*
 * Purpose: screen-recording settings and layout (R41, R43, R48, R49).
 * Expected: new settings default to Camera with computer sound on and a bottom-right bubble per
 *   shape, and repair bad values; in the screen modes the camera is always a bubble with its own
 *   spot, and Screen only has no camera; the screen fits the frame, centred or up top in tall shapes.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { bubbleLayout } from '../../src/renderer/scene/bubble-layout.js';
import { bubbleItem } from '../../src/renderer/scene/bubble.js';
import { OUTPUT_SIZES } from '../../src/renderer/scene/camera-fit.js';
import { screenRect } from '../../src/renderer/scene/screen-painter.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';

const base = defaultSettings('x');
const withSource = (source, shape = 'full') => ({ ...base, source, bubble: { ...base.bubble, shape } });

describe('settings', () => {
  it('defaults', () => {
    expect(base.source).toBe('camera');
    expect(base.screen).toEqual({ id: null, name: null, sound: true, fill: '#0f1115', zoom: 1.5 });
    expect(base.screenBubblePlace.landscape).toEqual({ cx: 0.86, cy: 0.78, size: 0.3 });
    expect(base.screenBubblePlace.portrait).toEqual({ cx: 0.5, cy: 0.8, size: 0.45 });
  });
  it('repairs bad values', () => {
    const s = normalizeSettings({ source: 'tv', screen: { sound: 'yes', fill: 'red', id: 5 } }, 'x');
    expect(s.source).toBe('camera');
    expect(s.screen).toEqual({ id: null, name: null, sound: true, fill: '#0f1115', zoom: 1.5 });
  });
});

describe('bubbleLayout', () => {
  it('camera mode keeps the chosen shape and the camera spot', () => {
    expect(bubbleLayout(withSource('camera'))).toMatchObject({ shape: 'full', key: 'bubblePlace' });
  });
  it('screen + camera makes Full a circle with the screen-mode spot', () => {
    expect(bubbleLayout(withSource('screen+camera'))).toMatchObject({ shape: 'circle', key: 'screenBubblePlace' });
    expect(bubbleLayout(withSource('screen+camera', 'rounded')).shape).toBe('rounded');
  });
  it('screen only has no camera, so no bubble to drag', () => {
    expect(bubbleLayout(withSource('screen')).shape).toBe('none');
    expect(bubbleItem(withSource('screen'), OUTPUT_SIZES.landscape)).toBeNull();
    expect(bubbleItem(withSource('screen+camera'), OUTPUT_SIZES.landscape)).toMatchObject({ id: 'camera', w: 324 });
  });
});

describe('screenRect', () => {
  it('a 16:9 screen fills a 16:9 frame', () => {
    expect(screenRect({ w: 1920, h: 1080 }, OUTPUT_SIZES.landscape, 'landscape')).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
  });
  it('in 9:16 the screen sits in the upper part', () => {
    expect(screenRect({ w: 1920, h: 1080 }, OUTPUT_SIZES.portrait, 'portrait')).toEqual({ x: 0, y: 328.125, w: 1080, h: 607.5 });
  });
  it('an ultrawide screen gets bars top and bottom, centred', () => {
    expect(screenRect({ w: 2560, h: 1080 }, OUTPUT_SIZES.landscape, 'landscape')).toEqual({ x: 0, y: 135, w: 1920, h: 810 });
  });
  it('a 1440p screen is scaled down to 1080p', () => {
    expect(screenRect({ w: 2560, h: 1440 }, OUTPUT_SIZES.landscape, 'landscape')).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
  });
});
