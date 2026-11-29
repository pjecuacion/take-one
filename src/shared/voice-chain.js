// The voice clean-up done in the Stop tidy-up (R55–R57): which ffmpeg audio filters to run and how
// much to turn the take up. Pure, so it's easy to test; main/voice-cleanup.js runs the measuring.

/** voice: the full clean-up (mic only); loudness: only the level (takes with computer sound). */
export const VOICE_MODES = ['voice', 'loudness', 'off'];
export const TARGET_LUFS = -14; // YouTube's loudness
const GAIN_LIMITS = { min: -12, max: 24 }; // dB; a silent take isn't blown up into loud hiss (R57)

/** ffmpeg's hiss filter (afftdn) delays the sound by this much; it's taken back out (LESSON-007). */
export const NOISE_DELAY_SEC = 0.025;

const VOICE_STEPS = [
  'highpass=f=80', // rumble
  'afftdn=nr=10:nf=-50:tn=1', // steady hiss and fan noise
  `asetpts=PTS-${NOISE_DELAY_SEC}/TB`, 'atrim=start=0', // back in time with the picture
  // The 3-band EQ from Prince's OBS ("fifine AM8"): bass +3, middle −3, treble +3.
  'lowshelf=f=800:g=3', 'equalizer=f=2000:t=o:w=2.6:g=-3', 'highshelf=f=5000:g=3',
  'acompressor=threshold=-30dB:ratio=2.5:knee=6:attack=5:release=150', // evens out loud and soft
];
// Peaks under −1 dB after AAC (R57), no delay. At 48 kHz the limiter missed the peaks between
// samples, and AAC's own top-end cut added more (BUG-033: −0.6 dB on a real phone clip, +0.7 on a
// punchy test clip). So the top above 19.5 kHz (which AAC drops anyway) goes first, and the
// limiter works at 4× the sample rate, at −2.5 dB.
export const LIMITER = 'lowpass=f=19500,aresample=192000,alimiter=limit=-2.5dB:level=0:latency=1,aresample=48000';

export const normalizeVoiceMode = (mode) => (VOICE_MODES.includes(mode) ? mode : 'off');

/**
 * The clean-up a take gets (R56): all of it only when the sound is just your mic. Takes with
 * computer sound get only the loudness (EQ and hiss reduction would change the music or game);
 * pass computerSound: true for a recovered take too, since it may have had some.
 */
export function voiceModeFor({ cleanUp, computerSound }) {
  if (!cleanUp) return 'off';
  return computerSound ? 'loudness' : 'voice';
}

/** The steps before the gain: all of them for 'voice', none otherwise. */
export function voiceFilters(mode) {
  return mode === 'voice' ? [...VOICE_STEPS] : [];
}

/** The gain (dB, one decimal) that brings a take measured at `lufs` to −14 LUFS; null if unknown. */
export function loudnessGainDb(lufs) {
  if (!Number.isFinite(lufs)) return null;
  const gain = Math.min(GAIN_LIMITS.max, Math.max(GAIN_LIMITS.min, TARGET_LUFS - lufs));
  return Math.round(gain * 10) / 10;
}

/** The measuring pass: the same steps, then the loudness meter. */
export const measureFilter = (mode) => [...voiceFilters(mode), 'ebur128=framelog=quiet'].join(',');

/** The tidy-up's audio filter, or null when there's nothing to do. */
export function finalFilter(mode, gainDb) {
  const gain = Number.isFinite(gainDb) ? [`volume=${gainDb}dB`, LIMITER] : [];
  const steps = mode === 'off' ? [] : [...voiceFilters(mode), ...gain];
  return steps.length ? steps.join(',') : null;
}

/** The integrated loudness from ffmpeg's ebur128 summary, or null. */
export function parseIntegratedLufs(stderr) {
  const found = [...String(stderr ?? '').matchAll(/^\s*I:\s+(-?\d+(?:\.\d+)?)\s+LUFS/gm)];
  return found.length ? Number(found.at(-1)[1]) : null;
}
