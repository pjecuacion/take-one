// Runs the bundled ffmpeg (from ffmpeg-static), also when packaged inside app.asar.
import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import { parseFfmpegInfo } from '../shared/ffmpeg-info.js';
import { progressSeconds } from '../shared/file-cleanup-plan.js';

const MAX_LOG = 100_000;

export function ffmpegPath() {
  // Packaged builds can't run a binary from inside the asar archive; it's unpacked next to it.
  return ffmpegStatic.replace(/app\.asar(?!\.unpacked)/, 'app.asar.unpacked');
}

/** Calls onProgress(seconds done) as ffmpeg's `-progress` lines come in on stdout. */
function watchProgress(stdout, onProgress) {
  let partial = '';
  stdout.on('data', (chunk) => {
    const lines = (partial + chunk).split('\n');
    partial = lines.pop(); // a line cut in half arrives with the next chunk
    const sec = progressSeconds(lines.join('\n'));
    if (sec != null) onProgress(sec);
  });
}

/**
 * onProgress(seconds): report how far ffmpeg has got (used by the file clean-up, R63).
 * signal: an AbortSignal that stops ffmpeg; the promise then rejects.
 */
export function runFfmpeg(args, { onProgress = null, signal } = {}) {
  return new Promise((resolve, reject) => {
    const fullArgs = onProgress ? ['-progress', 'pipe:1', '-nostats', ...args] : args;
    const child = spawn(ffmpegPath(), fullArgs, { windowsHide: true, signal });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-MAX_LOG);
    });
    if (onProgress) watchProgress(child.stdout, onProgress);
    let failure = null;
    child.on('error', (err) => {
      if (child.pid === undefined) reject(err); // ffmpeg never started
      else failure = err; // stopped: wait until it has exited and let go of its output file
    });
    child.on('close', (code) => (failure ? reject(failure) : resolve({ code, stderr })));
  });
}

export async function probe(file) {
  const { stderr } = await runFfmpeg(['-hide_banner', '-nostdin', '-i', file]);
  return parseFfmpegInfo(stderr);
}
