// Cleaning up the sound of a file (R59–R64): which files are taken, what the cleaned copy is
// called and what kind of file it is, the ffmpeg arguments, and the check afterwards.
// Pure (no disk, no ffmpeg), so the clean-up page can use it too.

export const VIDEO_EXTS = ['mp4', 'mov', 'm4v', 'mkv', 'webm'];
export const SOUND_EXTS = ['m4a', 'mp3', 'wav', 'aac'];

// Picture kinds that go into an MP4 and play in Windows and CapCut. Others keep an .mkv.
const MP4_PICTURES = ['h264', 'hevc', 'av1', 'mpeg4'];
const LENGTH_TOLERANCE_SEC = 1;

const extOf = (file) => /\.([^.\\/]+)$/.exec(String(file))?.[1].toLowerCase() ?? '';

/** True for a video or sound file the clean-up takes (by its name). */
export const accepts = (file) => [...VIDEO_EXTS, ...SOUND_EXTS].includes(extOf(file));

/** The file name without its folder. */
export const fileName = (file) => String(file).split(/[\\/]/).pop();

/** "C:\Videos\My video.mp4" → "My video (clean)", or "My video (enhanced)" for Pro mic (R68). */
export const cleanBase = (file, suffix = 'clean') => `${fileName(file).replace(/\.[^.]*$/, '')} (${suffix})`;

/**
 * studio: Pro mic (AI) (R67); voice: the light clean-up (filters only, R59); loudness: files with
 * music or other sound (R62). The first is the default.
 */
export const CLEANUP_MODES = ['studio', 'voice', 'loudness'];

/** What the copy is called after: "(enhanced)" for Pro mic, "(clean)" for the others. */
export const copySuffix = (mode) => (mode === 'studio' ? 'enhanced' : 'clean');

/** The one setting, kept between starts (R62). */
export function normalizeCleanUpSettings(raw) {
  return { mode: CLEANUP_MODES.includes(raw?.mode) ? raw.mode : CLEANUP_MODES[0] };
}

/**
 * What the cleaned copy will be: { kind: 'video' | 'sound', ext, format, hevc }, or { reason }
 * when the file can't be cleaned. info: probe() of the file.
 */
export function planCleanUp(file, info) {
  if (!accepts(file)) return { reason: 'Take One can only enhance videos and sound files.' };
  if (!info?.audio && !info?.video) return { reason: "Take One can't read this file." };
  if (!info.audio) return { reason: 'This file has no sound to enhance.' };
  const picture = info.video && !info.video.cover ? info.video : null; // an MP3's album cover isn't a video
  if (!picture) return { kind: 'sound', ext: 'm4a', format: 'mp4', hevc: false };
  const mp4 = MP4_PICTURES.includes(picture.codec);
  return { kind: 'video', ext: mp4 ? 'mp4' : 'mkv', format: mp4 ? 'mp4' : 'matroska', hevc: picture.codec === 'hevc' };
}

/**
 * The clean-up pass. The picture is copied untouched (R61); the first sound track is cleaned with
 * `filter`. `-n`: never overwrite. No `+faststart`: on a big phone video it would copy the whole
 * file a second time, and editors and YouTube don't need it.
 */
export function cleanArgs(plan, input, output, filter) {
  const picture = plan.kind === 'video'
    ? ['-map', '0:v:0', '-c:v', 'copy', ...(plan.hevc && plan.format === 'mp4' ? ['-tag:v', 'hvc1'] : [])]
    : [];
  return [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-n',
    '-i', input,
    ...picture,
    '-map', '0:a:0', '-c:a', 'aac', '-b:a', '192k', '-af', filter,
    '-f', plan.format, output,
  ];
}

/** null when the cleaned copy is good, otherwise a plain-English reason. */
export function checkCleaned(plan, original, cleaned) {
  if (!cleaned?.audio) return 'The cleaned copy lost its sound.';
  if (plan.kind === 'video' && !cleaned.video) return 'The cleaned copy lost its picture.';
  const want = original?.durationSec;
  if (Number.isFinite(want) && !(Math.abs(cleaned.durationSec - want) <= LENGTH_TOLERANCE_SEC)) {
    const got = Number.isFinite(cleaned.durationSec) ? `${cleaned.durationSec.toFixed(1)} s` : 'empty';
    return `The cleaned copy is ${got} long, but the original is ${want.toFixed(1)} s.`;
  }
  return null;
}

/** The last position (seconds) in some lines of ffmpeg's `-progress` output, or null. */
export function progressSeconds(text) {
  const found = [...String(text).matchAll(/^out_time_us=(\d+)\s*$/gm)];
  return found.length ? Number(found.at(-1)[1]) / 1e6 : null;
}
