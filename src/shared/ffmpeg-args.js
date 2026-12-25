import { whooshGraph, whooshInput } from './whoosh-mix.js';

// How to tidy a raw recording into an H.264 + AAC MP4, and the ffmpeg arguments for it.

/**
 * copy: already H.264 + AAC (instant); audio: H.264 + other sound, or sound to clean up or add (the
 * video is still copied); full: re-encode both.
 */
export function chooseTidy(info, { cleanSound = false, addSound = false } = {}) {
  if (info.video?.codec !== 'h264') return 'full';
  if (addSound) return 'audio';
  if (!info.audio) return 'copy';
  return info.audio.codec === 'aac' && !cleanSound ? 'copy' : 'audio';
}

const MIDDLE = {
  copy: ['-c', 'copy'],
  audio: ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k'],
  full: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k'],
};

/**
 * `-n` means ffmpeg never overwrites an existing file. audioFilter: the voice clean-up, if any.
 * whoosh: { file, hasAudio, durationSec } to mix in the whooshes (see whoosh-mix.js), or null.
 */
export function tidyArgs(kind, input, output, audioFilter = null, whoosh = null) {
  const sound = audioFilter && kind !== 'copy' ? ['-af', audioFilter] : [];
  const mixed = whoosh && ['-filter_complex', whooshGraph({ ...whoosh, voiceFilter: audioFilter }), '-map', '0:v:0', '-map', '[a]'];
  return [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-n',
    '-i', input,
    ...(whoosh ? whooshInput(whoosh.file) : []),
    ...MIDDLE[kind],
    ...(mixed ?? sound),
    '-movflags', '+faststart',
    output,
  ];
}
