// Sidon's input side in plain JavaScript (R69): the steps the model was trained with, so no
// Python is needed. 48 kHz sound → peak to 0.9 → 50 Hz high-pass → 16 kHz → the w2v-BERT speech
// features (80 mel bands, two frames side by side = 160 numbers per 20 ms). Checked against the
// Python version to 1.3e-5 (E:\enhance-lab\sidon-onnx, 2026-11-30).
import { fftPower } from './fft.js';

const FRAME = 400; // 25 ms at 16 kHz
const HOP = 160; // 10 ms
const NFFT = 512;
const NMEL = 80;
const MEL_FLOOR = 1.192092955078125e-7;

/** A 50 Hz high-pass (biquad, the same as scipy's lfilter), clipped to ±1. */
export function highpass(x, sr, fc = 50, q = 0.707) {
  const w0 = (2 * Math.PI * fc) / sr;
  const al = Math.sin(w0) / (2 * q);
  const c = Math.cos(w0);
  const a0 = 1 + al;
  const [b0, b1, b2] = [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0];
  const [a1, a2] = [(-2 * c) / a0, (1 - al) / a0];
  const y = new Float64Array(x.length);
  let z1 = 0;
  let z2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + z1;
    z1 = b1 * x[i] - a1 * v + z2;
    z2 = b2 * x[i] - a2 * v;
    y[i] = Math.min(1, Math.max(-1, v));
  }
  return y;
}

function besselI0(v) {
  let s = 1;
  let t = 1;
  for (let k = 1; k < 50; k++) {
    t *= (v / (2 * k)) ** 2;
    s += t;
  }
  return s;
}

/** The 61-tap low-pass that scipy's resample_poly(x, 1, 3) uses (Kaiser window, beta 5). */
export function decimTaps(down = 3, beta = 5) {
  const half = 10 * down;
  const n = 2 * half + 1;
  const fc = 1 / down;
  const h = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const m = i - half;
    const r = (2 * i) / (n - 1) - 1;
    const sinc = m === 0 ? 1 : Math.sin(Math.PI * fc * m) / (Math.PI * fc * m);
    h[i] = fc * sinc * (besselI0(beta * Math.sqrt(1 - r * r)) / besselI0(beta));
  }
  const sum = h.reduce((a, b) => a + b, 0);
  return h.map((v) => v / sum);
}

/** 48 kHz → 16 kHz, the same numbers as resample_poly(x, 1, 3). */
export function to16k(x) {
  const h = decimTaps(3);
  const half = 30;
  const y = new Float64Array(Math.ceil(x.length / 3));
  for (let i = 0; i < y.length; i++) {
    let s = 0;
    for (let j = 0; j < h.length; j++) {
      const k = 3 * i + half - j;
      if (k >= 0 && k < x.length) s += h[j] * x[k];
    }
    y[i] = s;
  }
  return y;
}

/** 48 kHz mono sound → the 16 kHz sound the model reads. */
export function prepare(x48) {
  let peak = 0;
  for (const v of x48) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? 0.9 / peak : 1;
  return to16k(highpass(Float64Array.from(x48, (v) => v * gain), 48_000));
}

const kaldiMel = (f) => 1127 * Math.log(1 + f / 700);
const POVEY = Float64Array.from({ length: FRAME }, (_, i) => (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1))) ** 0.85);
const MEL = (() => { // [80][257]: Kaldi's triangles in mel space, 20 Hz to 8 kHz
  const lo = kaldiMel(20);
  const hi = kaldiMel(8000);
  const pts = Array.from({ length: NMEL + 2 }, (_, i) => lo + ((hi - lo) * i) / (NMEL + 1));
  return Array.from({ length: NMEL }, (_, m) => Float64Array.from({ length: NFFT / 2 + 1 }, (_, k) => {
    const fm = kaldiMel((k * 16_000) / NFFT);
    return Math.max(0, Math.min((fm - pts[m]) / (pts[m + 1] - pts[m]), (pts[m + 2] - fm) / (pts[m + 2] - pts[m + 1])));
  }));
})();

/** One 25 ms frame → its 80 log-mel numbers (Kaldi style: DC out, pre-emphasis, Povey window). */
function melFrame(w, start) {
  const fr = new Float64Array(NFFT);
  let mean = 0;
  for (let i = 0; i < FRAME; i++) { fr[i] = w[start + i] * 32768; mean += fr[i] / FRAME; }
  for (let i = 0; i < FRAME; i++) fr[i] -= mean;
  for (let i = FRAME - 1; i > 0; i--) fr[i] -= 0.97 * fr[i - 1];
  fr[0] *= 1 - 0.97;
  for (let i = 0; i < FRAME; i++) fr[i] *= POVEY[i];
  const p = fftPower(fr);
  return Float64Array.from(MEL, (band) => {
    let s = 0;
    for (let k = 0; k < p.length; k++) s += p[k] * band[k];
    return Math.log(Math.max(s, MEL_FLOOR));
  });
}

/** Each mel band to mean 0 and variance 1 over the piece (unbiased, like SeamlessM4T). */
function normalise(m) {
  const nf = m.length;
  for (let j = 0; j < NMEL; j++) {
    let mu = 0;
    let v = 0;
    for (let f = 0; f < nf; f++) mu += m[f][j] / nf;
    for (let f = 0; f < nf; f++) v += (m[f][j] - mu) ** 2 / (nf - 1);
    for (let f = 0; f < nf; f++) m[f][j] = (m[f][j] - mu) / Math.sqrt(v + 1e-7);
  }
}

/** 16 kHz sound (already padded by 160 on each side) → { data: [T × 160], T }. */
export function features(w) {
  const nf = 1 + Math.floor((w.length - FRAME) / HOP);
  const m = Array.from({ length: nf }, (_, f) => melFrame(w, f * HOP));
  normalise(m);
  const T = Math.ceil(nf / 2); // an odd count gets a zero frame at the end
  const data = new Float32Array(T * 2 * NMEL);
  for (let f = 0; f < nf; f++) data.set(m[f], f * NMEL);
  return { data, T };
}
