// Runs the bundled ffmpeg (from ffmpeg-static), also when packaged inside app.asar.
import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import { parseFfmpegInfo } from '../shared/ffmpeg-info.js';

const MAX_LOG = 100_000;

export function ffmpegPath() {
  // Packaged builds can't run a binary from inside the asar archive; it's unpacked next to it.
  return ffmpegStatic.replace(/app\.asar(?!\.unpacked)/, 'app.asar.unpacked');
}

export function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath(), args, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-MAX_LOG);
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stderr }));
  });
}

export async function probe(file) {
  const { stderr } = await runFfmpeg(['-hide_banner', '-nostdin', '-i', file]);
  return parseFfmpegInfo(stderr);
}
