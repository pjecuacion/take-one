/*
 * Purpose: the scrolling ticker: its settings and its drawing (R125-R130).
 * Expected: off and empty at first; damaged settings are repaired; messages follow each other without a gap
 *   or a jump; the speed can change without a jump; the text stays right of the label; the bar is at the top
 *   or bottom, and clear of the app buttons in 9:16; it draws last, and starts over when switched on again.
 * Related bug/lesson: none.
 * Preconditions: a fake 2D context where every letter is 10 wide.
 */
import { describe, expect, it } from 'vitest';
import { drawScene, sceneFromSettings } from '../../src/renderer/scene/draw-scene.js';
import { createTicker, SAMPLE, tickerBar, tickerRow } from '../../src/renderer/scene/ticker.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';
import { defaultTicker, normalizeTicker, tickerMessages } from '../../src/shared/settings-ticker.js';

const out = { w: 1920, h: 1080 };
const LONG = 'x'.repeat(60);
const on = (more = {}) => ({ ...defaultTicker(), on: true, text: `${LONG}\nBBB`, ...more });

function fakeCtx() {
  const calls = [];
  const own = { calls, measureText: (text) => ({ width: text.length * 10 }) };
  return new Proxy(own, {
    get: (t, key) => (key in t ? t[key] : (...args) => calls.push([key, ...args])),
    set: (t, key, value) => { calls.push(['set', key, value]); return true; },
  });
}
/** Draws at each of these times (ms) and answers the last frame's calls. */
function draw(paint, ticker, times, size = out) {
  let ctx;
  for (const ms of times) paint(ctx = fakeCtx(), { out: size, ticker }, ms);
  return ctx.calls;
}
const texts = (calls) => calls.filter(([k]) => k === 'fillText').map(([, text, x]) => ({ text, x }));
const every = (ms, count, start = 0) => Array.from({ length: count }, (_v, i) => start + i * ms);

describe('settings', () => {
  it('off and empty at first, also after an update', () => {
    expect(defaultTicker()).toMatchObject({ on: false, text: '', label: '', place: 'top' });
    expect(normalizeSettings({ format: 'portrait' }, 'x').ticker).toEqual(defaultTicker());
  });
  it('keeps good values and repairs the rest', () => {
    const good = { on: true, text: 'a\nb', label: 'New', place: 'bottom', colour: '#112233', textColour: '#ffeedd', strength: 0, size: 60, speed: 1 };
    expect(normalizeSettings({ ticker: good }, 'x').ticker).toEqual(good);
    const odd = { on: 'yes', text: 5, label: 'y'.repeat(99), place: 'left', colour: 'red', textColour: null, strength: 7, size: 1, speed: NaN };
    expect(normalizeTicker(odd)).toEqual({ ...defaultTicker(), label: 'y'.repeat(24), strength: 1, size: 30 });
    expect(normalizeTicker(null)).toEqual(defaultTicker());
  });
  it('one message per line, without the empty ones', () => {
    expect(tickerMessages(' one \n\n  \r\ntwo')).toEqual(['one', 'two']);
  });
});

describe('the row of messages', () => {
  const messages = [{ text: 'a', width: 300 }, { text: 'b', width: 100 }];
  const at = (moved) => tickerRow(messages, { from: 50, to: 1920, moved, gap: 20 });
  it('starts at the first message and fills the bar', () => {
    const row = at(0);
    expect(row.slice(0, 3).map(({ text, x }) => [text, x])).toEqual([['a', 50], ['b', 370], ['a', 490]]);
    expect(row.at(-1).x + row.at(-1).width + 20).toBeGreaterThanOrEqual(1920);
  });
  it('looks the same after a full round, even after hours', () => {
    expect(at(440)).toEqual(at(0));
    expect(at(440 * 100_000 + 7)[0].x).toBeCloseTo(43);
  });
});

describe('the bar', () => {
  it('sits against the edge, but clear of the app buttons in 9:16', () => {
    expect(tickerBar(out, { size: 40, place: 'top' })).toEqual({ y: 0, h: 76 });
    expect(tickerBar(out, { size: 40, place: 'bottom' })).toEqual({ y: 1004, h: 76 });
    const tall = { w: 1080, h: 1920 };
    expect(tickerBar(tall, { size: 40, place: 'top' }).y).toBe(192);
    expect(tickerBar(tall, { size: 40, place: 'bottom' }).y).toBe(1536 - 76);
  });
  it('fits above the boxes of side by side, at any size', () => {
    expect(tickerBar(out, { size: 76, place: 'top' }).h).toBeLessThan(156);
  });
});

describe('drawing', () => {
  it('nothing when off or without a message', () => {
    expect(draw(createTicker(), on({ on: false }), [0])).toEqual([]);
    expect(draw(createTicker(), on({ text: ' \n ' }), [0])).toEqual([]);
    expect(() => createTicker()(fakeCtx(), { out }, 0)).not.toThrow();
  });
  it('a sample in the preview while the box is empty, never in a take (BUG-038)', () => {
    const paint = createTicker();
    const at = (ticker, preview, ms) => {
      const ctx = fakeCtx();
      paint(ctx, { out, ticker, preview }, ms);
      return texts(ctx.calls);
    };
    const [first, second] = at(on({ text: ' ' }), true, 0);
    expect([first.text, second.text]).toEqual(SAMPLE);
    expect(at(on({ text: '' }), true, 100)[0].x).toBeLessThan(first.x);
    expect(at(on({ text: '' }), false, 200)).toEqual([]);
    expect(at(on({ on: false, text: '' }), true, 300)).toEqual([]);
    at(on({ text: '' }), true, 400);
    at(on({ text: '' }), true, 500);
    const yours = at(on({ text: 'Mine' }), true, 600);
    expect(new Set(yours.map((t) => t.text))).toEqual(new Set(['Mine'])); // no sample once you type
    expect(yours[0].x).toBe(first.x); // from its start
  });
  it('moves left at the chosen speed, and a new speed or a pause never makes it jump', () => {
    const paint = createTicker();
    const x = (ticker, times) => texts(draw(paint, ticker, times))[0].x;
    const start = x(on({ speed: 0 }), [0]);
    const later = x(on({ speed: 0 }), every(50, 20, 50));
    expect(start - later).toBeCloseTo(90);
    expect(later - x(on({ speed: 1 }), [1033])).toBeLessThan(16);
    const before = x(on({ speed: 0 }), [1066]);
    expect(before - x(on({ speed: 0 }), [900_000])).toBeLessThan(10);
    expect(x(on({ speed: 0 }), [5])).toBeLessThanOrEqual(before); // a clock that goes back
  });
  it('keeps the text right of the label', () => {
    const calls = draw(createTicker(), on({ label: 'New' }), [0]);
    const [label, first] = texts(calls);
    const [, left, , width] = calls.find(([k]) => k === 'rect');
    expect(label.text).toBe('New');
    expect([left, left + width]).toEqual([30 + 1.6 * 46, 1920]);
    expect(first.x).toBeGreaterThan(left);
  });
  it('starts at the first message again after it was off', () => {
    const paint = createTicker();
    const first = texts(draw(paint, on(), [0]))[0].x;
    expect(texts(draw(paint, on(), every(50, 30, 50)))[0].x).toBeLessThan(first);
    draw(paint, on({ on: false }), [2000]);
    expect(texts(draw(paint, on(), [2050]))[0].x).toBe(first);
  });
  it('comes after the overlays and the old picture of a fade', () => {
    const order = [];
    const scene = { ...sceneFromSettings({ ...defaultSettings('x'), ticker: on() }), overlays: [{ visible: true }] };
    const ctx = fakeCtx();
    drawScene(ctx, {}, scene, {
      overlay: () => order.push('overlay'),
      transition: () => ({ picture: {}, alpha: 0.5 }),
      ticker: (c, s) => order.push(c.calls.some(([k]) => k === 'drawImage') ? 'ticker after the fade' : 'too early', s.ticker.on),
    });
    expect(order).toEqual(['overlay', 'ticker after the fade', true]);
  });
});
