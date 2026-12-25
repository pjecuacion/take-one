/*
 * Purpose: the whoosh sounds, their settings, and noting when the layout changes in a take (R118-R121, R124).
 * Expected: each sound is the same every time, starts and ends silent and isn't like the others; settings
 *   are repaired and off at first; only moving switches in a take with the whoosh on are noted; anything odd
 *   from the page is dropped.
 * Related bug/lesson: none.
 * Preconditions: a stand-in clock and canvas.
 */
import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createSwitchSounds } from '../../src/renderer/recording/switch-sounds.js';
import { sceneFromSettings } from '../../src/renderer/scene/draw-scene.js';
import { createTransitionClock } from '../../src/renderer/scene/transition-clock.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';
import { makeWhoosh, normalizeSounds, WHOOSH_SOUNDS, WHOOSHES } from '../../src/shared/whoosh.js';

const NAMES = Object.keys(WHOOSHES);
const max = (list) => list.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
/** How often it crosses zero per second: higher sounds cross more. */
const pitch = (s) => s.reduce((n, v, i) => n + (i && v * s[i - 1] < 0 ? 1 : 0), 0) / (s.length / 48000);

describe.each(NAMES)('%s', (name) => {
  const sound = makeWhoosh(name);
  it('is the same every time, with no broken samples', () => {
    expect(makeWhoosh(name)).toEqual(sound);
    expect(sound.every(Number.isFinite)).toBe(true);
    expect(max(sound)).toBeCloseTo(1, 5);
  });
  it('fades in and out, so it never clicks', () => {
    expect(max(sound.slice(0, 480))).toBeLessThan(0.05);
    expect(max(sound.slice(-480))).toBeLessThan(0.05);
  });
});
it('deep swoosh is the lowest and airy the highest', () => {
  const [soft, quick, deep, swoosh, airy] = NAMES.map((n) => pitch(makeWhoosh(n)));
  expect(swoosh).toBeLessThan(deep / 2);
  expect(deep).toBeLessThan(soft);
  expect(soft).toBeLessThan(quick);
  expect(quick).toBeLessThan(airy);
});

it('the list in the app has every sound', () => {
  const html = fs.readFileSync('src/renderer/index.html', 'utf8');
  const list = html.match(/<select id="whoosh-sound">([\s\S]*?)<\/select>/)[1];
  expect([...list.matchAll(/value="(\w+)"/g)].map((m) => m[1])).toEqual(WHOOSH_SOUNDS);
});

it('settings: off at first, kept when good, repaired when damaged', () => {
  expect(defaultSettings('x').whoosh).toEqual({ sound: 'off', volume: 0.5 });
  const whooshOf = (whoosh) => normalizeSettings({ whoosh }, 'x').whoosh;
  expect(whooshOf({ sound: 'deep', volume: 0.2 })).toEqual({ sound: 'deep', volume: 0.2 });
  expect(whooshOf({ sound: 'swoosh', volume: 0.2 })).toEqual({ sound: 'swoosh', volume: 0.2 });
  expect(whooshOf({ sound: 'bang', volume: 7 })).toEqual({ sound: 'off', volume: 1 });
  expect(whooshOf(null)).toEqual({ sound: 'off', volume: 0.5 });
});

it('drops odd things from the page and puts the rest in order', () => {
  const good = [{ atSec: 5, sound: 'soft', volume: 0.5 }, { atSec: 1, sound: 'airy', volume: 1 }];
  const odd = [null, 'x', { atSec: -1, sound: 'soft', volume: 1 }, { atSec: NaN, sound: 'soft', volume: 1 },
    { atSec: 1, sound: 'toString', volume: 1 }, { atSec: 2, sound: 'soft', volume: 0 }];
  expect(normalizeSounds([...good, ...odd])).toEqual([good[1], good[0]]);
  expect(normalizeSounds('x')).toEqual([]);
});

describe('noting switches', () => {
  const make = (whoosh = { sound: 'soft', volume: 0.5 }) => {
    let ms = 0;
    const s = { whoosh };
    return { log: createSwitchSounds({ get: () => s }, () => ms), at: (t) => { ms = t; }, s };
  };
  it('only during a take, with the sound chosen at that moment', () => {
    const { log, at, s } = make();
    log.note();
    at(1000);
    log.begin();
    at(3500);
    log.note();
    s.whoosh = { sound: 'deep', volume: 1 };
    at(6000);
    log.note();
    expect(log.end()).toEqual([{ atSec: 2.5, sound: 'soft', volume: 0.5 }, { atSec: 5, sound: 'deep', volume: 1 }]);
    log.note();
    log.begin();
    expect(log.end()).toEqual([]);
  });
  it('nothing when off, and one for two presses at once', () => {
    const off = make({ sound: 'off', volume: 1 });
    off.log.begin();
    off.log.note();
    expect(off.log.end()).toEqual([]);
    const { log, at } = make();
    log.begin();
    for (const t of [1000, 1100, 1400]) { at(t); log.note(); }
    expect(log.end().map((x) => x.atSec)).toEqual([1, 1.4]);
  });
});

it('the clock tells of every moving change of layout, but not Cut or a scene that only looks different', () => {
  const canvas = () => ({ getContext: () => ({ drawImage() {} }) });
  const ctx = { canvas: { width: 1920, height: 1080 } };
  const play = (transition, steps) => {
    const onMove = vi.fn();
    const clock = createTransitionClock({ canvas, onMove });
    const base = defaultSettings('x');
    steps.forEach(([mode, switches], i) => {
      const scene = sceneFromSettings({ ...base, source: 'screen+camera', layout: { ...base.layout, mode, transition } });
      clock(ctx, { ...scene, switches }, { w: 16, h: 9 }, i * 1000);
    });
    return onMove.mock.calls.length;
  };
  const steps = [['camera', 0], ['side', 0], ['side', 1], ['bubble', 2]];
  for (const style of ['pop', 'push', 'fade']) expect(play(style, steps), style).toBe(2);
  expect(play('cut', steps)).toBe(0);
});
