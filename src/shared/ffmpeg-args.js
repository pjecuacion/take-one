// How to tidy a raw recording into an H.264 + AAC MP4, and the ffmpeg arguments for it.

/**
 * copy: already H.264 + AAC (instant); audio: H.264 + other sound, or sound to clean up (the video
 * is still copied); full: re-encode both.
 */
export function chooseTidy(info, { cleanSound = false } = {}) {
  if (info.video?.codec !== 'h264') return 'full';
  if (!info.audio) return 'copy';
  return info.audio.codec === 'aac' && !cleanSound ? 'copy' : 'audio';
}

const MIDDLE = {
  copy: ['-c', 'copy'],
  audio: ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k'],
  full: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k'],
};

/** `-n` means ffmpeg never overwrites an existing file. audioFilter: the voice clean-up, if any. */
export function tidyArgs(kind, input, output, audioFilter = null) {
  return [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-n',
    '-i', input,
    ...MIDDLE[kind],
    ...(audioFilter && kind !== 'copy' ? ['-af', audioFilter] : []),
    '-movflags', '+faststart',
    output,
  ];
}
