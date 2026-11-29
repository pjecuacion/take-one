// Turns a raw recording into a clean MP4 (with the voice clean-up when asked), checks it, and only
// then deletes the raw file.
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chooseTidy, tidyArgs } from '../shared/ffmpeg-args.js';
import { uniqueName } from '../shared/file-names.js';
import { normalizeVoiceMode } from '../shared/voice-chain.js';
import { probe, runFfmpeg } from './ffmpeg.js';
import { cleanUpFilter as defaultCleanUpFilter } from './voice-cleanup.js';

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

/** One tidy-up into `file`: null when it's good, otherwise the reason (and `file` is removed). */
async function tidy({ rawInfo, rawPath, file, expectedSec }, audioFilter = null) {
  const kind = chooseTidy(rawInfo, { cleanSound: Boolean(audioFilter) });
  const { code, stderr } = await runFfmpeg(tidyArgs(kind, rawPath, file, audioFilter));
  const reason = code === 0
    ? checkResult(rawInfo, await probe(file), expectedSec)
    : `ffmpeg couldn't tidy the file: ${lastLine(stderr)}`;
  if (reason) await fs.rm(file, { force: true }).catch(() => {});
  return reason;
}

/** What happened to the voice clean-up, for the Saved message; nothing when it was off. */
function cleanUpNote(mode, filter, cleaned) {
  if (mode === 'off') return {};
  if (!filter) return { voiceCleanUp: 'skipped' };
  return { voiceCleanUp: cleaned ? 'done' : 'failed' };
}

/** voice: 'voice', 'loudness' or 'off' (R55–R58). cleanUpFilter can be swapped in tests. */
export async function finalizeRecording(
  { rawPath, folder, base, expectedSec = null, voice = 'off' },
  { cleanUpFilter = defaultCleanUpFilter } = {},
) {
  const rawInfo = await probe(rawPath);
  if (!rawInfo.video) return { ok: false, rawPath, reason: 'The recording has no readable picture.' };

  const file = path.join(folder, uniqueName(base, 'mp4', (name) => existsSync(path.join(folder, name))));
  const job = { rawInfo, rawPath, file, expectedSec };
  const mode = normalizeVoiceMode(voice); // it comes from the page: anything unknown is off
  const filter = await cleanUpFilter(rawPath, rawInfo, mode);
  // With the clean-up first; if that fails for any reason, plainly, as before (R58).
  const cleaned = Boolean(filter) && (await tidy(job, filter)) === null;
  const reason = cleaned ? null : await tidy(job);
  if (reason) return { ok: false, rawPath, reason };

  // The MP4 is good. If the raw can't be deleted (e.g. antivirus holds it), that's not a failure:
  // it just stays in .unfinished and can be set aside later (BUG-009).
  await removeRaw(rawPath);
  return { ok: true, file, ...cleanUpNote(mode, filter, cleaned) };
}

export async function removeRaw(rawPath, rm = fs.rm) {
  try {
    await rm(rawPath, { force: true, maxRetries: 5, retryDelay: 200 });
    return true;
  } catch {
    return false;
  }
}
