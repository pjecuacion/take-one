// Turns a raw recording into a clean MP4, checks it, and only then deletes the raw file.
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chooseTidy, tidyArgs } from '../shared/ffmpeg-args.js';
import { uniqueName } from '../shared/file-names.js';
import { probe, runFfmpeg } from './ffmpeg.js';

const TOLERANCE_SEC = 2;

/** null when the finished file is good, otherwise a plain-English reason. */
export function checkResult(rawInfo, outInfo, expectedSec) {
  if (!outInfo.video) return 'The finished file has no picture.';
  if (rawInfo.audio && !outInfo.audio) return 'The finished file lost its sound.';
  if (!(outInfo.durationSec > 0)) return 'The finished file is empty.';
  if (expectedSec != null && Math.abs(outInfo.durationSec - expectedSec) > TOLERANCE_SEC) {
    return `The finished file is ${outInfo.durationSec.toFixed(1)} s long, but ${expectedSec.toFixed(1)} s were recorded.`;
  }
  return null;
}

const lastLine = (text) => text.trim().split(/\r?\n/).pop() || 'unknown error';

export async function finalizeRecording({ rawPath, folder, base, expectedSec = null }) {
  const rawInfo = await probe(rawPath);
  if (!rawInfo.video) return { ok: false, rawPath, reason: 'The recording has no readable picture.' };

  const file = path.join(folder, uniqueName(base, 'mp4', (name) => existsSync(path.join(folder, name))));
  const { code, stderr } = await runFfmpeg(tidyArgs(chooseTidy(rawInfo), rawPath, file));
  const reason = code === 0
    ? checkResult(rawInfo, await probe(file), expectedSec)
    : `ffmpeg couldn't tidy the file: ${lastLine(stderr)}`;

  if (reason) {
    await fs.rm(file, { force: true }).catch(() => {});
    return { ok: false, rawPath, reason };
  }
  // The MP4 is good. If the raw can't be deleted (e.g. antivirus holds it), that's not a failure:
  // it just stays in .unfinished and can be set aside later (BUG-009).
  await removeRaw(rawPath);
  return { ok: true, file };
}

export async function removeRaw(rawPath, rm = fs.rm) {
  try {
    await rm(rawPath, { force: true, maxRetries: 5, retryDelay: 200 });
    return true;
  } catch {
    return false;
  }
}
