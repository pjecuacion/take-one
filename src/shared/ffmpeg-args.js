// How to tidy a raw recording into an H.264 + AAC MP4, and the ffmpeg arguments for it.

/** copy: already H.264 + AAC (instant); audio: H.264 + other sound; full: re-encode both. */
export function chooseTidy(info) {
  if (info.video?.codec !== 'h264') return 'full';
  return !info.audio || info.audio.codec === 'aac' ? 'copy' : 'audio';
}

const MIDDLE = {
  copy: ['-c', 'copy'],
  audio: ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k'],
  full: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k'],
};

/** `-n` means ffmpeg never overwrites an existing file. */
export function tidyArgs(kind, input, output) {
  return [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-n',
    '-i', input,
    ...MIDDLE[kind],
    '-movflags', '+faststart',
    output,
  ];
}
