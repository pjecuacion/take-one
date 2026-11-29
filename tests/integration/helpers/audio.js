// Test clips with known sound (a quiet "voice" tone, a beep at a set time, steady hiss) and the
// measurements the voice clean-up tests need. Bundled ffmpeg only: same output every run.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const run = promisify(execFile);
const SR = 48000;

/** The sound part: a tone (all the time, or only as a beep from beepAt for 0.5 s) over hiss. */
export function soundSource({ seconds, levelDb, beepAt }) {
  const gate = beepAt == null ? '' : `,volume=enable='not(between(t,${beepAt},${beepAt + 0.5}))':volume=0`;
  const tone = levelDb == null ? 'volume=0' : `volume=${levelDb}dB${gate}`;
  return `sine=f=300:r=${SR}:d=${seconds},${tone}[t];`
    + `anoisesrc=d=${seconds}:a=0.003:seed=7:r=${SR}[n];[t][n]amix=inputs=2:normalize=0[out0]`;
}

/**
 * Makes an H.264 + Opus .mkv (the same container as Take One's .raw.webm files).
 * levelDb: the tone's level (null = only hiss, a "silent" take); audioDelay: the sound starts this
 * many seconds after the picture; sound: false makes a picture-only file.
 */
export async function makeVoiceClip(file, { seconds = 4, levelDb = -6, beepAt = null, audioDelay = 0, sound = true } = {}) {
  await run(ffmpegPath, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `testsrc2=size=320x240:rate=30:d=${seconds}`,
    '-itsoffset', String(audioDelay), '-f', 'lavfi', '-i', soundSource({ seconds, levelDb, beepAt }),
    '-map', '0:v', ...(sound ? ['-map', '1:a'] : []),
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'libopus', '-b:a', '128k', file,
  ]);
  return file;
}

async function ffmpegLog(file, filter) {
  const { stderr } = await run(ffmpegPath, ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', filter, '-f', 'null', '-']);
  return stderr;
}

/** Integrated loudness (LUFS) and true peak (dBFS). */
export async function loudness(file) {
  const log = await ffmpegLog(file, 'ebur128=peak=true:framelog=quiet');
  const pick = (re) => Number(re.exec(log)?.[1]);
  return { lufs: pick(/^\s*I:\s+(-?[\d.]+) LUFS/m), truePeak: pick(/Peak:\s+(-?[\d.]+) dBFS/) };
}

/** When the first sound louder than thresholdDb starts, in the file's own timeline (seconds). */
export async function soundStartsAt(file, thresholdDb = -30) {
  const log = await ffmpegLog(file, `silencedetect=n=${thresholdDb}dB:d=0.2`);
  return Number(/silence_end: ([\d.]+)/.exec(log)?.[1]);
}
