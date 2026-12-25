// The whoosh when the layout changes (R118-R121): the five sounds, made here from filtered noise, so nobody
// else owns them, and their settings. Shared by the main process and the page.
export const WHOOSH_RATE = 48000;
export const WHOOSHES = {
  soft: { sec: 0.45, from: 300, top: 1500, to: 400, q: 0.8 },
  quick: { sec: 0.26, from: 700, top: 4200, to: 1100, q: 0.9 },
  deep: { sec: 0.6, from: 90, top: 520, to: 110, q: 1.1 },
  // rumble: a low hum under the noise, sliding from one pitch to the other.
  swoosh: { sec: 0.85, from: 60, top: 340, to: 55, q: 0.7, rumble: { level: 0.5, from: 75, to: 38 } },
  airy: { sec: 0.55, from: 1800, top: 6500, to: 2400, q: 0.6 },
};
export const WHOOSH_SOUNDS = ['off', ...Object.keys(WHOOSHES)];
const LOUDEST = 0.5; // the peak at full volume: half of the highest possible, so your voice stays on top
const MAX_SOUNDS = 5000; // far more than anyone switches in one take
const MAX_SEC = 24 * 3600;

const clamp01 = (v, fallback) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback);

/** Off at first, so an update never adds sound to someone's videos. */
export const defaultWhoosh = () => ({ sound: 'off', volume: 0.5 });

export function normalizeWhoosh(v) {
  const d = defaultWhoosh();
  return { sound: WHOOSH_SOUNDS.includes(v?.sound) ? v.sound : d.sound, volume: clamp01(v?.volume, d.volume) };
}

/** How high the sound peaks (0 to 1) at this volume. */
export const whooshPeak = (volume) => LOUDEST * volume;

/** Noise that is the same every time. */
function steadyNoise() {
  let seed = 20261225;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 31 - 1;
  };
}

/** From a to b as k goes from 0 to 1, evenly to the ear. */
const slide = (a, b, k) => a * (b / a) ** k;

/** One whoosh as samples from -1 to 1, its highest peak at 1. */
export function makeWhoosh(name, rate = WHOOSH_RATE) {
  const { sec, from, top, to, q, rumble } = WHOOSHES[name];
  const out = new Float32Array(Math.ceil(sec * rate));
  const noise = steadyNoise();
  let [x1, x2, y1, y2, peak, turn] = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < out.length; i += 1) {
    const k = i / out.length;
    const pitch = k < 0.45 ? slide(from, top, k / 0.45) : slide(top, to, (k - 0.45) / 0.55);
    const loud = k < 0.4 ? slide(0.001, 1, k / 0.4) : slide(1, 0.001, (k - 0.4) / 0.6);
    // A band-pass filter at that pitch (the usual "cookbook" one).
    const w = (2 * Math.PI * pitch) / rate;
    const alpha = Math.sin(w) / (2 * q);
    const x = noise();
    const y = (alpha * (x - x2) + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / (1 + alpha);
    [x2, x1, y2, y1] = [x1, x, y1, y];
    if (rumble) turn += (2 * Math.PI * slide(rumble.from, rumble.to, k)) / rate;
    out[i] = (y + (rumble ? rumble.level * Math.sin(turn) : 0)) * loud;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  return out.map((v) => v / peak);
}

/** The whooshes of a take, as the page sent them: [{ atSec, sound, volume }]. Anything odd is dropped. */
export function normalizeSounds(v) {
  if (!Array.isArray(v)) return [];
  return v
    .filter((s) => Object.hasOwn(WHOOSHES, s?.sound) && s.atSec >= 0 && s.atSec < MAX_SEC && s.volume > 0)
    .slice(0, MAX_SOUNDS)
    .map(({ atSec, sound, volume }) => ({ atSec, sound, volume: clamp01(volume, 0) }))
    .sort((a, b) => a.atSec - b.atSec);
}
