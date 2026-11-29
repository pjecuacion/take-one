// Cleans up the sound of a video or sound file (R59–R64): measure it, clean it into a .part file
// next to the original, check that, then give it its real name. The original is only ever read.
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { checkCleaned, cleanArgs, cleanBase, planCleanUp } from '../shared/file-cleanup-plan.js';
import { uniqueName } from '../shared/file-names.js';
import { finalFilter } from '../shared/voice-chain.js';
import { probe, runFfmpeg } from './ffmpeg.js';
import { measureGainDb } from './voice-cleanup.js';

const lastLine = (text) => text.trim().split(/\r?\n/).pop() || 'unknown error';

/** A free name next to the original: "<name> (clean).mp4", then "<name> (clean) (2).mp4", … */
function freeName(input, ext) {
  const dir = path.dirname(input);
  const taken = (name) => existsSync(path.join(dir, name)) || existsSync(path.join(dir, `${name}.part`));
  return path.join(dir, uniqueName(cleanBase(input), ext, taken));
}

/** onProgress(0…1) for one pass that covers [start, start + 0.5] of the whole job. */
function halfOf(onProgress, durationSec, start) {
  if (!(durationSec > 0)) return () => {};
  return (sec) => onProgress(Math.min(1, start + Math.min(1, sec / durationSec) / 2));
}

/** Cleans into `part`: null when that worked, otherwise the reason. */
async function cleanInto(part, { input, plan, info, filter, run }) {
  const { code, stderr } = await run(cleanArgs(plan, input, part, filter));
  if (code !== 0) return `ffmpeg couldn't clean it up: ${lastLine(stderr)}`;
  return checkCleaned(plan, info, await probe(part));
}

/**
 * mode: 'voice' (the full clean-up) or 'loudness' (loudness only, for files with music, R62).
 * onProgress(fraction): measuring is the first half, cleaning the second (R63).
 * signal: stops the job; the promise then rejects and no .part file is left.
 * Resolves { ok: true, file } or { ok: false, reason }.
 */
export async function cleanUpFile(input, { mode = 'voice', onProgress = () => {}, signal } = {}) {
  const info = await probe(input);
  const plan = planCleanUp(input, info);
  if (plan.reason) return { ok: false, reason: plan.reason };
  const voice = mode === 'loudness' ? 'loudness' : 'voice';

  const measure = (args) => runFfmpeg(args, { onProgress: halfOf(onProgress, info.durationSec, 0), signal });
  const gainDb = await measureGainDb(input, voice, measure);
  if (gainDb == null) return { ok: false, reason: "Take One couldn't measure this file's sound." };

  const target = freeName(input, plan.ext);
  const part = `${target}.part`;
  const run = (args) => runFfmpeg(args, { onProgress: halfOf(onProgress, info.durationSec, 0.5), signal });
  try {
    const reason = await cleanInto(part, { input, plan, info, filter: finalFilter(voice, gainDb), run });
    if (reason) return { ok: false, reason };
    const file = existsSync(target) ? freeName(input, plan.ext) : target; // never overwrite (R60)
    await fs.rename(part, file);
    onProgress(1);
    return { ok: true, file };
  } finally {
    await fs.rm(part, { force: true }).catch(() => {});
  }
}
