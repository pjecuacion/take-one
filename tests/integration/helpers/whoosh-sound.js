// Reads a file's sound as samples, and finds when something loud starts or the picture changes.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const run = promisify(execFile);
const RATE = 48000;

/** The whole sound, as one channel of samples from -1 to 1. */
export async function samplesOf(file) {
  const args = ['-v', 'error', '-i', file, '-vn', '-af', 'aresample=async=1:first_pts=0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'];
  const { stdout } = await run(ffmpegPath, args, { encoding: 'buffer', maxBuffer: 2 ** 28 });
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
}

export function peakBetween(samples, fromSec, toSec) {
  return samples.slice(fromSec * RATE, toSec * RATE).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
}

/** When the sound is first louder than a fifth of the loudest part of this stretch (seconds). */
export function startsAt(samples, fromSec = 0, toSec = samples.length / RATE) {
  const limit = peakBetween(samples, fromSec, toSec) / 5;
  const from = Math.round(fromSec * RATE);
  return (from + samples.slice(from, toSec * RATE).findIndex((v) => Math.abs(v) > limit)) / RATE;
}

/** The times (seconds) of the frames where this part ({ x, y, w, h }) differs clearly from the frame before. */
export async function pictureChanges(file, { x, y, w, h }) {
  const filter = `crop=${w}:${h}:${x}:${y},scale=160:-2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-`;
  const { stdout } = await run(ffmpegPath, ['-v', 'error', '-i', file, '-an', '-vf', filter, '-f', 'null', '-'], { maxBuffer: 2 ** 26 });
  const found = [...stdout.matchAll(/pts_time:([\d.]+)\s+lavfi\.signalstats\.YAVG=([\d.]+)/g)];
  return found.filter(([, , change]) => Number(change) > 0.5).map(([, time]) => Number(time));
}
