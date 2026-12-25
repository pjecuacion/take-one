/*
 * Purpose: the video size setting and what depends on it (R135-R139).
 * Expected: 1080p at first and for a bad value; every shape gets even sides at every size; bigger sizes get more
 *   data, the line in the panel says how much, and the low-space question comes sooner; the laser's glow grows too.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions; the drawing goes to a stand-in canvas).
 */
import { describe, expect, it } from 'vitest';
import { recorderOptions } from '../../src/renderer/media/recorder.js';
import { OUTPUT_SIZES } from '../../src/renderer/scene/camera-fit.js';
import { drawLaser } from '../../src/renderer/scene/draw-laser.js';
import { sceneFromSettings } from '../../src/renderer/scene/draw-scene.js';
import { pixelScale } from '../../src/renderer/scene/pixel-scale.js';
import { videoSizeNote } from '../../src/renderer/ui/video-size-panel.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';
import { lowSpaceGb, VIDEO_SIZES } from '../../src/shared/video-size.js';

const sizeOf = (format, videoSize) => {
  const { out, scale } = sceneFromSettings({ ...defaultSettings('x'), format, videoSize });
  return [out.w * scale, out.h * scale].map((v) => Math.round(v * 1000) / 1000);
};

describe('the setting', () => {
  it('is 1080p at first, and keeps a good value', () => {
    expect(defaultSettings('x').videoSize).toBe('1080p');
    for (const videoSize of VIDEO_SIZES) expect(normalizeSettings({ videoSize }, 'x').videoSize).toBe(videoSize);
  });
  it('goes back to 1080p for a bad value', () => {
    for (const videoSize of ['8k', '', 4, null, 'toString']) expect(normalizeSettings({ videoSize }, 'x').videoSize).toBe('1080p');
  });
});

describe('the picture', () => {
  it('has the right size in every shape', () => {
    expect(sizeOf('landscape', '1080p')).toEqual([1920, 1080]);
    expect(sizeOf('landscape', '1440p')).toEqual([2560, 1440]);
    expect(sizeOf('landscape', '4k')).toEqual([3840, 2160]);
    expect(sizeOf('portrait', '4k')).toEqual([2160, 3840]);
    expect(sizeOf('square', '1440p')).toEqual([1440, 1440]);
    expect(sizeOf('feed', '1440p')).toEqual([1440, 1800]);
  });
  it('always has even sides, which the video needs', () => {
    for (const format of Object.keys(OUTPUT_SIZES)) {
      for (const size of VIDEO_SIZES) sizeOf(format, size).forEach((side) => expect(side % 2).toBe(0));
    }
  });
});

describe('the file', () => {
  it('gets more data a second when it is bigger', () => {
    const rate = (size) => recorderOptions({ mimeType: 'video/webm' }, size).videoBitsPerSecond;
    expect(VIDEO_SIZES.map(rate)).toEqual([12_000_000, 20_000_000, 40_000_000]);
  });
  it('says how big a minute gets', () => {
    expect(VIDEO_SIZES.map(videoSizeNote)).toEqual([90, 150, 300].map((mb) => `A minute of video takes up to about ${mb} MB.`));
  });
  it('asks about free space sooner', () => expect(VIDEO_SIZES.map(lowSpaceGb)).toEqual([2, 4, 7]));
});

describe('shadows and helper pictures', () => {
  const at = (scale, angle = 0) => ({ a: scale * Math.cos(angle), b: scale * Math.sin(angle) });
  it('know the scale, turned or not', () => {
    expect(pixelScale({ getTransform: () => at(2) })).toBe(2);
    expect(pixelScale({ getTransform: () => at(2, 1) })).toBeCloseTo(2);
  });
  it('the laser glows twice as wide in 4K', () => {
    const glow = (scale) => {
      const blurs = [];
      const ctx = new Proxy({ getTransform: () => at(scale) }, {
        get: (t, k) => t[k] ?? (() => {}),
        set: (t, k, v) => { if (k === 'shadowBlur') blurs.push(v); return true; },
      });
      drawLaser(ctx, { x: 0, y: 0, w: 100, h: 100, shape: 'circle', style: 'sweep', color: '#f00', thickness: 5, glow: 1, speed: 1 }, 0);
      return Math.max(...blurs);
    };
    expect(glow(2)).toBe(2 * glow(1));
  });
});
