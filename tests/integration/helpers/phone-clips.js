// Made-up "phone" files for the file clean-up tests: videos like a phone saves (H.264 or HEVC
// MP4/MOV, portrait via a rotation flag, WebM), sound files (WAV, M4A, MP3 with album art), and
// the checks those tests need. Bundled ffmpeg and ffprobe only: same output every run.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import ffprobe from 'ffprobe-static';
import { soundSource } from './audio.js';

const run = promisify(execFile);
const ffmpeg = (args) => run(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

const PICTURES = {
  h264: ['-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p'],
  hevc: ['-c:v', 'libx265', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-x265-params', 'log-level=error'],
  vp9: ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8'],
};
const SOUNDS = { aac: ['-c:a', 'aac'], opus: ['-c:a', 'libopus'], wav: ['-c:a', 'pcm_s16le'], mp3: ['-c:a', 'libmp3lame'] };

/**
 * A phone-like video. picture: 'h264' | 'hevc' | 'vp9'; audio: 'aac' | 'opus' | null (no sound);
 * rotate: degrees, stored as a flag like phones do for portrait; the sound is a tone at levelDb
 * (or a beep at beepAt) over light hiss, as in audio.js. The default level is about −33 LUFS,
 * a quiet phone recording (the tone itself starts at −18 dBFS). audioDelay: the sound starts this
 * many seconds after the picture.
 */
export async function makePhoneVideo(file, { seconds = 4, picture = 'h264', audio = 'aac', rotate = 0, levelDb = -12, beepAt = null, audioDelay = 0 } = {}) {
  const plain = rotate ? `${file}.plain${file.slice(file.lastIndexOf('.'))}` : file;
  await ffmpeg([
    '-f', 'lavfi', '-i', `testsrc2=size=320x240:rate=30:d=${seconds}`,
    '-itsoffset', String(audioDelay), '-f', 'lavfi', '-i', soundSource({ seconds, levelDb, beepAt }),
    '-map', '0:v', ...(audio ? ['-map', '1:a', ...SOUNDS[audio]] : []),
    ...PICTURES[picture], plain,
  ]);
  if (rotate) {
    await ffmpeg(['-display_rotation', String(rotate), '-i', plain, '-c', 'copy', file]);
    await fs.rm(plain);
  }
  return file;
}

/** A sound file: kind 'wav' | 'aac' (in .m4a) | 'mp3'; cover: add album art (MP3). */
export async function makeSoundFile(file, { seconds = 4, kind = 'wav', cover = false, levelDb = -12 } = {}) {
  const png = `${file}.cover.png`; // album art from a still image (a lavfi picture cut the MP3 short)
  if (cover) await ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=200x200', '-frames:v', '1', png]);
  const art = cover ? ['-i', png, '-map', '1:v', '-c:v', 'mjpeg', '-disposition:v', 'attached_pic', '-id3v2_version', '3'] : [];
  await ffmpeg([
    '-f', 'lavfi', '-i', soundSource({ seconds, levelDb, beepAt: null }),
    ...art.slice(0, 2), '-map', '0:a', ...SOUNDS[kind], ...art.slice(2), file,
  ]);
  if (cover) await fs.rm(png);
  return file;
}

/** The picture's packets, hashed: equal only if the picture was copied bit for bit. */
export async function pictureHash(file) {
  const { stdout } = await run(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-i', file, '-map', '0:v:0', '-c', 'copy', '-f', 'streamhash', '-hash', 'sha256', '-']);
  return stdout.trim().split('=').pop();
}

/** The picture stream's codec, tag and rotation (degrees, 0 when none), from ffprobe. */
export async function pictureInfo(file) {
  const { stdout } = await run(ffprobe.path, ['-v', 'error', '-select_streams', 'v:0', '-show_streams', '-print_format', 'json', file]);
  const stream = JSON.parse(stdout).streams[0];
  if (!stream) return null;
  const matrix = (stream.side_data_list ?? []).find((d) => d.rotation != null);
  return { codec: stream.codec_name, tag: stream.codec_tag_string, rotation: Math.abs(matrix?.rotation ?? 0) };
}

export async function fileHash(file) {
  return createHash('sha256').update(await fs.readFile(file)).digest('hex');
}
