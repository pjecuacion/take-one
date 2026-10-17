// Reads a video file's streams and length with ffprobe (from ffprobe-static).
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffprobe from 'ffprobe-static';

const run = promisify(execFile);

export async function probeVideo(file, { countFrames = false } = {}) {
  const args = ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams'];
  if (countFrames) args.push('-count_frames');
  const { stdout } = await run(ffprobe.path, [...args, file]);
  const info = JSON.parse(stdout);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  return {
    durationSec: Number(info.format.duration),
    video: v
      ? { codec: v.codec_name, width: v.width, height: v.height, frames: v.nb_read_frames ? Number(v.nb_read_frames) : undefined }
      : null,
    audio: a ? { codec: a.codec_name } : null,
  };
}

/** Each video frame's time in seconds, in file order. */
export async function frameTimes(file) {
  const args = ['-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', file];
  const { stdout } = await run(ffprobe.path, args);
  return stdout.split(/\r?\n/).filter(Boolean).map(Number);
}

/** The longest time between two video frames, in seconds (a freeze in the picture). */
export async function largestFrameGap(file) {
  const times = (await frameTimes(file)).sort((a, b) => a - b);
  return times.slice(1).reduce((max, t, i) => Math.max(max, t - times[i]), 0);
}
