// "Pro mic (AI)" (R67–R72): the ffmpeg steps around the AI voice model, and how the progress bar
// is shared between them. Pure (no disk, no ffmpeg), so it's easy to test.

/** The model works on one mono track at this rate; the copy's sound is made from its output. */
export const ENHANCE_RATE = 48_000;

/** How the row's 0…1 is shared out (the one-time model download has its own bar). */
export const STAGES = {
  decode: [0, 0.05], // the file's sound → a mono WAV for the model
  model: [0.05, 0.85], // the AI rebuilds the voice
  level: [0.85, 0.87], // how loud it came out
  measure: [0.87, 0.9], // how loud it is after the finish (EQ and compressor, R71)
  save: [0.9, 1], // the copy: picture copied, the finished sound at YouTube loudness
};

/** Maps a stage's own 0…1 onto the whole job's 0…1. */
export function stageFraction(stage, fraction) {
  const [from, to] = STAGES[stage];
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  return from + (to - from) * f;
}

/**
 * The first sound track as a mono 32-bit WAV at ENHANCE_RATE, for the model. A WAV can't say
 * when its sound starts, so `first_pts=0` puts silence before sound that starts after the
 * picture, and `async=1` fills gaps in the recording with silence: the WAV's 0 s is the video's
 * 0 s, and lips and voice stay in time when it's put back.
 */
export function decodeArgs(input, wav) {
  return [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-y',
    '-i', input, '-map', '0:a:0', '-vn', '-af', 'aresample=async=1:first_pts=0',
    '-ac', '1', '-ar', String(ENHANCE_RATE), '-c:a', 'pcm_f32le', wav,
  ];
}

/**
 * The copy: the picture copied untouched from `input` (R61), the sound from the model's `sound`
 * WAV with `filter` (loudness and limiter). `-n`: never overwrite. Sound-only files get no picture.
 */
export function enhancedArgs(plan, input, sound, output, filter) {
  const picture = plan.kind === 'video'
    ? ['-map', '0:v:0', '-c:v', 'copy', ...(plan.hevc && plan.format === 'mp4' ? ['-tag:v', 'hvc1'] : [])]
    : [];
  return [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-n',
    '-i', input, '-i', sound,
    ...picture,
    '-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-af', filter,
    '-f', plan.format, output,
  ];
}
