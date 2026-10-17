// Makes short test clips with the bundled ffmpeg: no camera needed, same output every run.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const run = promisify(execFile);
const X264 = ['-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p'];
const CODECS = {
  'h264-aac': [...X264, '-c:a', 'aac'],
  'h264-opus': [...X264, '-c:a', 'libopus'],
  'vp9-opus': ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-c:a', 'libopus', '-f', 'webm'],
  'video-only': [...X264, '-an'],
};

export async function makeClip(file, { kind = 'h264-aac', seconds = 3, size = '640x360', fragmented = false } = {}) {
  const args = [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=30`,
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000',
    '-t', String(seconds),
    ...CODECS[kind],
    ...(fragmented ? ['-movflags', 'frag_keyframe+empty_moov'] : []),
    file,
  ];
  await run(ffmpegPath, args);
  return file;
}
