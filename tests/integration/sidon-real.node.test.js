/*
 * Purpose: the real AI voice model (R69) runs through Take One's own worker and keeps lips in time.
 * Expected: on a made-up 3 s "voice" (no recording), the model's sound is the same length, has no
 *   broken numbers, isn't silent, and its loud and quiet parts line up with the input's within
 *   10 ms (the model's 9 ms delay is taken out).
 * Related bug/lesson: LESSON-011 (lips and voice in time), LESSON-012 (the shoot-out).
 * Preconditions: the model files (sidon-predictor.onnx, sidon-vocoder.onnx) in
 *   TAKEONE_SIDON_MODEL_DIR, or in Take One's data folder after Pro mic has been used once;
 *   skipped otherwise. Uses the graphics card if it can, else the processor.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { MODEL, modelDirFor } from '../../src/main/enhance/model-files.js';
import { runWithFallback } from '../../src/main/enhance/sidon-enhancer.js';
import { readWav, writeWav } from '../../src/main/enhance/worker/wav.js';

const appData = process.env.APPDATA || path.join(os.homedir(), '.config');
const modelDir = process.env.TAKEONE_SIDON_MODEL_DIR || modelDirFor(path.join(appData, 'Take One'));
const haveModel = MODEL.files.every((f) => fs.existsSync(path.join(modelDir, f.name)));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'takeone-sidon-'));
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

/** Three "syllables" of a gliding buzz with a bit of hiss, with silence between them. */
function madeUpVoice(rate = 48_000) {
  let phase = 0;
  let seed = 1;
  const hiss = () => ((seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647 - 0.5) * 0.01;
  return Float32Array.from({ length: 3 * rate }, (_, i) => {
    const t = i / rate;
    phase += (2 * Math.PI * (110 + 40 * Math.sin(3 * t))) / rate;
    let x = 0;
    for (let k = 1; k <= 12; k++) x += Math.sin(k * phase) / k;
    const on = [[0.3, 0.8], [1.1, 1.6], [2.0, 2.6]].some(([a, b]) => t > a && t < b);
    return (on ? 0.25 * x : 0) + hiss();
  });
}

/** How late `b` is compared with `a` (ms), by matching their 10 ms loudness curves. */
function lagMs(a, b, rate) {
  const hop = rate / 100;
  const env = (x) => Array.from({ length: Math.floor(x.length / hop) }, (_, i) => x.subarray(i * hop, (i + 1) * hop).reduce((s, v) => s + Math.abs(v), 0));
  const [ea, eb] = [env(a), env(b)];
  let best = { lag: 0, score: -Infinity };
  for (let lag = -5; lag <= 5; lag++) {
    let score = 0;
    for (let i = 5; i < ea.length - 5; i++) score += ea[i] * eb[i + lag];
    if (score > best.score) best = { lag, score };
  }
  return best.lag * 10;
}

it.skipIf(!haveModel)('the real model keeps the length and the timing', async () => {
  const input = madeUpVoice();
  const [inWav, outWav] = [path.join(dir, 'in.wav'), path.join(dir, 'out.wav')];
  await writeWav(inWav, input, 48_000);
  await runWithFallback([inWav, outWav, modelDir]);
  const { samples, rate } = await readWav(outWav);
  expect(rate).toBe(48_000);
  expect(samples).toHaveLength(input.length);
  expect(samples.every(Number.isFinite)).toBe(true);
  const rms = Math.sqrt(samples.reduce((s, v) => s + v * v, 0) / samples.length);
  expect(rms).toBeGreaterThan(0.01);
  expect(Math.abs(lagMs(input, samples, rate))).toBeLessThanOrEqual(10);
}, 180_000);
