// The finish after the AI voice model (R71). Sidon gives every voice the same "house" tone (a bit
// boxy around 1 kHz, dull from 3 to 10 kHz, light in the bass), so an EQ takes it back toward
// Prince's AM8 sound (the take he likes, with his OBS EQ). Then a gentle compressor evens out
// loud and quiet phrases, and the loudness step brings it to −14 LUFS. Tuned on the shoot-out
// clips (E:\enhance-lab, LESSON-012): tone gap to the AM8 4.0 → 1.9 dB, UTMOS within 0.1.
import { LIMITER } from './voice-chain.js';

/** The compressor's settings are for sound at this loudness, so the sound is brought there first. */
export const STUDIO_LEVEL_LUFS = -26;
const PRE_GAIN_LIMITS = { min: -20, max: 30 };

export const STUDIO_STEPS = [
  'highpass=f=80', // rumble
  'lowshelf=f=350:g=4', // back the bass the model takes away
  'equalizer=f=1000:t=o:w=1.2:g=-3.5', // less boxy
  'equalizer=f=4000:t=o:w=1:g=3', 'equalizer=f=7000:t=o:w=1.2:g=8', // the clarity a good mic has
  'acompressor=threshold=-24dB:ratio=2:knee=6:attack=10:release=200', // gentle: evens out phrases
];

/** The gain (dB, one decimal) that brings the model's sound from `lufs` to STUDIO_LEVEL_LUFS. */
export function preGainDb(lufs) {
  if (!Number.isFinite(lufs)) return null;
  const gain = Math.min(PRE_GAIN_LIMITS.max, Math.max(PRE_GAIN_LIMITS.min, STUDIO_LEVEL_LUFS - lufs));
  return Math.round(gain * 10) / 10;
}

const studioFilters = (preDb) => [`volume=${preDb}dB`, ...STUDIO_STEPS];

/** The measuring pass after the finish: how loud it is before the final gain. */
export const studioMeasureFilter = (preDb) => [...studioFilters(preDb), 'ebur128=framelog=quiet'].join(',');

/** The whole finish: EQ, compressor, the final gain and the limiter (peaks under −2 dB). */
export const studioFinalFilter = (preDb, gainDb) => [...studioFilters(preDb), `volume=${gainDb}dB`, LIMITER].join(',');
