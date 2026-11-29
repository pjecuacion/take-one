/*
 * Purpose: the AI voice model's input side in JavaScript (R69) gives the same numbers as the
 *   Python version the model was checked with (E:\enhance-lab\sidon-onnx\sidon_frontend.py).
 * Expected: the 50 Hz high-pass removes hum and keeps the voice; 48 → 16 kHz keeps 1 kHz and
 *   removes 10 kHz; on a made-up 1 s "voice" the features match the Python fixture to 1e-3
 *   (shape [T × 160], an odd frame count padded with zeros).
 * Related bug/lesson: LESSON-012 (the shoot-out that picked Sidon).
 * Preconditions: none (pure maths, the fixture is in tests/fixtures).
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decimTaps, features, highpass, prepare, to16k } from '../../src/main/enhance/worker/frontend.js';

const fixture = JSON.parse(fs.readFileSync(new URL('../fixtures/sidon-frontend-1s.json', import.meta.url)));
const sine = (hz, n, rate) => Float64Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * hz * i) / rate));
const rms = (x, from = 0) => Math.sqrt(x.subarray(from).reduce((s, v) => s + v * v, 0) / (x.length - from));

/** The same made-up signal as the fixture: a gliding 120–220 Hz buzz, two "syllables". */
function madeUpVoice() {
  const rate = 48_000;
  let phase = 0;
  return Float64Array.from({ length: rate }, (_, i) => {
    const t = i / rate;
    phase += (2 * Math.PI * (120 + 100 * t)) / rate;
    let x = 0;
    for (let k = 1; k <= 8; k++) x += Math.sin(k * phase) / k;
    const env = (t > 0.1 && t < 0.45 ? 1 : 0) + (t > 0.55 && t < 0.9 ? 0.6 : 0);
    return 0.3 * x * env;
  });
}

describe('getting the sound ready', () => {
  it('takes out hum under 50 Hz and keeps the voice', () => {
    expect(rms(highpass(sine(10, 48_000, 48_000), 48_000), 24_000)).toBeLessThan(0.05);
    expect(rms(highpass(sine(300, 48_000, 48_000), 48_000), 24_000)).toBeCloseTo(Math.SQRT1_2, 2);
  });

  it('goes from 48 to 16 kHz with the same 61-tap filter as scipy', () => {
    const h = decimTaps(3);
    expect(h).toHaveLength(61);
    expect(h.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(h[0]).toBeCloseTo(h[60], 15);
    expect(to16k(new Float64Array(48_001))).toHaveLength(16_001);
    expect(rms(to16k(sine(1000, 48_000, 48_000)), 100)).toBeCloseTo(Math.SQRT1_2, 2);
    expect(rms(to16k(sine(10_000, 48_000, 48_000)), 100)).toBeLessThan(0.01);
  });

  it('peaks at 0.9 before the filters, like the Python version', () => {
    const p = prepare(madeUpVoice());
    expect(p).toHaveLength(fixture.prepared_len);
    fixture.prepared_head.forEach((v, i) => expect(p[4800 + i]).toBeCloseTo(v, 6));
  });
});

describe('the speech features', () => {
  const p = prepare(madeUpVoice());
  const w = new Float64Array(p.length + 320);
  w.set(p, 160);
  const f = features(w);

  it('are T rows of 160 numbers (two 10 ms frames side by side)', () => {
    expect(f.T).toBe(fixture.T);
    expect(f.data).toHaveLength(f.T * 160);
  });

  it('match the Python numbers', () => {
    for (const [row, want] of Object.entries(fixture.rows)) {
      const got = f.data.subarray(Number(row) * 160, Number(row) * 160 + 160);
      const worst = Math.max(...want.map((v, i) => Math.abs(v - got[i])));
      expect(worst, `row ${row}`).toBeLessThan(1e-3);
    }
    const meanAbs = f.data.reduce((s, v) => s + Math.abs(v), 0) / f.data.length;
    expect(meanAbs).toBeCloseTo(fixture.mean_abs, 3);
  });

  it('pad an odd number of frames with a row of zeros at the end', () => {
    const odd = features(new Float64Array(400 + 160 * 4)); // 5 frames → 3 rows
    expect(odd.T).toBe(3);
    expect([...odd.data.subarray(400, 480)].every((v) => v === 0)).toBe(true);
  });
});
