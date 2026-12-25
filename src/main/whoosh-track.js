// Writes a take's whooshes to a plain sound file (16-bit, one channel) that ffmpeg mixes in. Written a
// second at a time, so a long take never fills the memory.
import fs from 'node:fs/promises';
import { makeWhoosh, WHOOSH_RATE, whooshPeak } from '../shared/whoosh.js';

/** Where each whoosh goes: { start (in samples), samples, gain }. */
function placeSounds(sounds) {
  const made = {};
  return sounds.map(({ atSec, sound, volume }) => {
    made[sound] ??= makeWhoosh(sound);
    return { start: Math.round(atSec * WHOOSH_RATE), samples: made[sound], gain: whooshPeak(volume) };
  });
}

/** The second that begins at sample `from`, with every whoosh that reaches into it. */
function second(placed, from) {
  const mix = new Float32Array(WHOOSH_RATE);
  for (const { start, samples, gain } of placed) {
    const first = Math.max(from, start);
    const last = Math.min(from + WHOOSH_RATE, start + samples.length);
    for (let i = first; i < last; i += 1) mix[i - from] += samples[i - start] * gain;
  }
  return Int16Array.from(mix, (v) => Math.round(Math.min(1, Math.max(-1, v)) * 32767));
}

/** sounds: see normalizeSounds in shared/whoosh.js. */
export async function writeWhooshTrack(file, sounds) {
  const placed = placeSounds(sounds);
  const end = placed.reduce((max, p) => Math.max(max, p.start + p.samples.length), 0);
  const handle = await fs.open(file, 'w');
  try {
    for (let from = 0; from < end; from += WHOOSH_RATE) {
      const near = placed.filter((p) => p.start < from + WHOOSH_RATE && p.start + p.samples.length > from);
      const { buffer } = second(near, from);
      await handle.write(Buffer.from(buffer));
    }
  } finally {
    await handle.close();
  }
}
