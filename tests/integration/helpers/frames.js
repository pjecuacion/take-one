// Reads one pixel from a video frame with the bundled ffmpeg.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const run = promisify(execFile);

export async function readPixel(file, timeSec, x, y) {
  const { stdout } = await run(ffmpegPath, [
    '-hide_banner', '-loglevel', 'error', '-ss', String(timeSec), '-i', file,
    // 4:2:0 video can't be cropped to one pixel, so convert to RGB first.
    '-frames:v', '1', '-vf', `format=rgb24,crop=1:1:${Math.round(x)}:${Math.round(y)}`,
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { encoding: 'buffer' });
  return [stdout[0], stdout[1], stdout[2]];
}

export const near = (rgb, target, tolerance = 40) => rgb.every((v, i) => Math.abs(v - target[i]) <= tolerance);

/** One pixel in every frame of a video, in order: [[r, g, b], …]. */
export async function readPixelTrack(file, x, y) {
  const { stdout } = await run(ffmpegPath, [
    '-hide_banner', '-loglevel', 'error', '-i', file, '-fps_mode', 'passthrough',
    '-vf', `format=rgb24,crop=1:1:${Math.round(x)}:${Math.round(y)}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { encoding: 'buffer' });
  return Array.from({ length: stdout.length / 3 }, (_v, i) => [...stdout.subarray(i * 3, i * 3 + 3)]);
}
