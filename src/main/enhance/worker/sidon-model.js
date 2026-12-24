// Runs Sidon (R69) with onnxruntime-node: the "predictor" cleans the speech features, the
// "vocoder" turns them back into 48 kHz sound. Long files go in pieces: the predictor in 20 s
// pieces whose features are blended where they overlap (blending finished sound made a 1.6 dB dip
// and a phasey sound), the vocoder in 10 s windows with 0.5 s of context each side.
import path from 'node:path';
import ort from 'onnxruntime-node';
import { features, prepare } from './frontend.js';

const HOP16 = 320; // one feature frame = 20 ms = 320 samples at 16 kHz
const HOP48 = 960; // … = 960 samples at 48 kHz
const DIM = 1024; // numbers per feature frame
const TAIL_PAD = 24_000; // 1.5 s of silence at 16 kHz, so the end isn't cut short
const MODEL_DELAY = 432; // the model's sound comes 9 ms late; it's taken back out (48 kHz samples)
const CHUNK_F = 1000; // predictor piece: 20 s (its memory grows with the square of the length)
const OVERLAP_F = 100; // 2 s overlap between pieces …
const FADE_F = 50; // … blended over 1 s in the middle
const VOC_WIN_F = 500; // vocoder window: 10 s …
const VOC_CTX_F = 25; // … plus 0.5 s each side

/** Loads both parts. provider: 'dml' (the graphics card, through DirectML) or 'cpu'.
 * onStep(name): what it's about to do. */
export async function loadSidon(modelDir, provider, onStep = () => {}) {
  const options = { executionProviders: [provider], graphOptimizationLevel: 'all', logSeverityLevel: 3 }; // errors only
  if (provider === 'dml') options.enableMemPattern = false; // DirectML needs this off
  const open = (name) => ort.InferenceSession.create(path.join(modelDir, name), options);
  onStep('opening the model (1 of 2)');
  const predictor = await open('sidon-predictor.onnx');
  onStep('opening the model (2 of 2)');
  return { predictor, vocoder: await open('sidon-vocoder.onnx') };
}

/** Where each predictor piece starts (in frames): evenly, and the last one ends at n. */
export function pieceStarts(n, chunk = CHUNK_F, overlap = OVERLAP_F) {
  if (n <= chunk) return [0];
  const starts = [];
  for (let i = 0; i < n - chunk; i += chunk - overlap) starts.push(i);
  return [...starts, n - chunk];
}

/** How much of the new piece to take at frame t of it (0…1), given its overlap with the last. */
export function blendWeight(t, overlap, fade = FADE_F) {
  if (overlap <= 0) return 1;
  const f = Math.min(fade, Math.floor(overlap / 2));
  const a = Math.floor((overlap - f) / 2); // the fade sits in the middle of the overlap
  if (t < a) return 0;
  return t >= a + f ? 1 : (t - a) / f;
}

async function predictPiece(predictor, w16) {
  const padded = new Float64Array(w16.length + 320);
  padded.set(w16, 160);
  const f = features(padded);
  const out = await predictor.run({ input_features: new ort.Tensor('float32', f.data, [1, f.T, 160]) });
  return out.features.data;
}

async function predictAll(predictor, w16, report) {
  const n = w16.length / HOP16;
  const out = new Float32Array(n * DIM);
  const starts = pieceStarts(n);
  let prevEnd = 0;
  for (const [i, s] of starts.entries()) {
    const e = Math.min(s + CHUNK_F, n);
    const h = await predictPiece(predictor, w16.subarray(s * HOP16, e * HOP16));
    const overlap = i === 0 ? 0 : prevEnd - s;
    for (let t = 0; t < e - s; t++) {
      const r = blendWeight(t, overlap);
      if (r === 0) continue;
      for (let d = 0, o = (s + t) * DIM; d < DIM; d++) out[o + d] = out[o + d] * (1 - r) + h[t * DIM + d] * r;
    }
    prevEnd = e;
    report((i + 1) / starts.length);
  }
  return out;
}

async function vocodeAll(vocoder, feats, report) {
  const n = feats.length / DIM;
  const out = new Float32Array(n * HOP48);
  for (let s = 0; s < n; s += VOC_WIN_F) {
    const e = Math.min(s + VOC_WIN_F, n);
    const a = Math.max(0, s - VOC_CTX_F);
    const b = Math.min(n, e + VOC_CTX_F);
    const r = await vocoder.run({ features: new ort.Tensor('float32', feats.slice(a * DIM, b * DIM), [1, b - a, DIM]) });
    const piece = r.audio.data.subarray((s - a) * HOP48, (e - a) * HOP48);
    out.set(piece.subarray(0, Math.min(piece.length, out.length - s * HOP48)), s * HOP48);
    report(e / n);
  }
  return out;
}

/**
 * 48 kHz mono sound → Sidon's 48 kHz sound, the same length and in time (the model's delay is
 * taken out). onProgress(0…1): the predictor is the first 70%, the vocoder the rest.
 */
export async function enhanceSound(x48, { predictor, vocoder }, onProgress = () => {}) {
  const p = prepare(x48);
  const len = p.length + TAIL_PAD;
  const w16 = new Float64Array(len + ((HOP16 - (len % HOP16)) % HOP16));
  w16.set(p);
  const feats = await predictAll(predictor, w16, (f) => onProgress(0.7 * f));
  const y = await vocodeAll(vocoder, feats, (f) => onProgress(0.7 + 0.3 * f));
  const out = new Float32Array(x48.length);
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, Math.max(-1, y[i + MODEL_DELAY] ?? 0));
  return out;
}
