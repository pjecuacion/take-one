// Turns a raw recording into a clean MP4 (with the voice clean-up and the whooshes when asked), checks
// it, and only then deletes the raw file.
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chooseTidy, tidyArgs } from '../shared/ffmpeg-args.js';
import { uniqueName } from '../shared/file-names.js';
import { normalizeVoiceMode } from '../shared/voice-chain.js';
import { normalizeSounds } from '../shared/whoosh.js';
import { probe, runFfmpeg } from './ffmpeg.js';
import { cleanUpFilter as defaultCleanUpFilter } from './voice-cleanup.js';
import { writeWhooshTrack } from './whoosh-track.js';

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
async function tidy({ rawInfo, rawPath, file, expectedSec }, audioFilter = null, whooshFile = null) {
  const kind = chooseTidy(rawInfo, { cleanSound: Boolean(audioFilter), addSound: Boolean(whooshFile) });
  const whoosh = whooshFile && { file: whooshFile, hasAudio: Boolean(rawInfo.audio), durationSec: expectedSec };
  const { code, stderr } = await runFfmpeg(tidyArgs(kind, rawPath, file, audioFilter, whoosh));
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

/** With the whooshes (R118): true when that made a good file. Any problem just leaves them out. */
async function tidyWithWhooshes(job, filter, sounds) {
  if (!sounds.length) return false;
  const track = `${job.rawPath}.whoosh.pcm`;
  try {
    await writeWhooshTrack(track, sounds);
    return (await tidy(job, filter, track)) === null;
  } catch {
    return false;
  } finally {
    await fs.rm(track, { force: true }).catch(() => {});
  }
}

/** voice: 'voice', 'loudness' or 'off' (R55–R58). sounds: the whooshes. cleanUpFilter can be swapped in tests. */
export async function finalizeRecording(
  { rawPath, folder, base, expectedSec = null, voice = 'off', sounds = [] },
  { cleanUpFilter = defaultCleanUpFilter } = {},
) {
  const rawInfo = await probe(rawPath);
  if (!rawInfo.video) return { ok: false, rawPath, reason: 'The recording has no readable picture.' };

  const file = path.join(folder, uniqueName(base, 'mp4', (name) => existsSync(path.join(folder, name))));
  const job = { rawInfo, rawPath, file, expectedSec };
  const mode = normalizeVoiceMode(voice); // it comes from the page: anything unknown is off
  const filter = await cleanUpFilter(rawPath, rawInfo, mode);
  // With everything first; if that fails for any reason, without the whooshes, then plainly (R58).
  const wanted = normalizeSounds(sounds); // from the page too
  const whooshed = await tidyWithWhooshes(job, filter, wanted);
  const cleaned = Boolean(filter) && (whooshed || (await tidy(job, filter)) === null);
  const reason = whooshed || cleaned ? null : await tidy(job);
  if (reason) return { ok: false, rawPath, reason };

  // The MP4 is good. If the raw can't be deleted (e.g. antivirus holds it), that's not a failure:
  // it just stays in .unfinished and can be set aside later (BUG-009).
  await removeRaw(rawPath);
  return { ok: true, file, ...cleanUpNote(mode, filter, cleaned), ...(wanted.length && !whooshed ? { whoosh: 'failed' } : {}) };
}

export async function removeRaw(rawPath, rm = fs.rm) {
  try {
    await rm(rawPath, { force: true, maxRetries: 5, retryDelay: 200 });
    return true;
  } catch {
    return false;
  }
}
