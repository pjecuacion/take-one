// "Pro mic (AI)" for one file (R67–R72): the file's sound goes through the AI voice model, then
// gets YouTube loudness and is put back with the picture copied. Like the clean-up, the copy is
// made as a .part file next to the original, checked, then given its real name.
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { decodeArgs, enhancedArgs, stageFraction } from '../../shared/enhance-plan.js';
import { checkCleaned, planCleanUp } from '../../shared/file-cleanup-plan.js';
import { preGainDb, studioFinalFilter, studioMeasureFilter } from '../../shared/studio-chain.js';
import { loudnessGainDb } from '../../shared/voice-chain.js';
import { freeName } from '../copy-name.js';
import { probe, runFfmpeg } from '../ffmpeg.js';
import { measureLufs } from '../voice-cleanup.js';

const lastLine = (text) => text.trim().split(/\r?\n/).pop() || 'unknown error';

/** ffmpeg with its progress mapped onto `stage` of the whole job. */
function stageRunner(stage, durationSec, onProgress, signal) {
  const report = durationSec > 0 ? (sec) => onProgress(stageFraction(stage, sec / durationSec)) : () => {};
  return (args) => runFfmpeg(args, { onProgress: report, signal });
}

/** The model's version of the file's sound, in `dir`. Resolves the WAV's path, or { reason }. */
async function enhancedSound(input, dir, { enhancer, info, onProgress, signal }) {
  const raw = path.join(dir, 'sound.wav');
  const decoded = await stageRunner('decode', info.durationSec, onProgress, signal)(decodeArgs(input, raw));
  if (decoded.code !== 0) return { reason: `ffmpeg couldn't read the sound: ${lastLine(decoded.stderr)}` };
  const out = path.join(dir, 'enhanced.wav');
  try {
    await enhancer.run(raw, out, { onProgress: (f) => onProgress(stageFraction('model', f)), signal });
  } catch (err) {
    if (signal?.aborted) throw err;
    return { reason: err.message }; // "The AI voice model stopped: …" (R72)
  }
  return { file: out };
}

/** The finish for the model's sound (R71): EQ, compressor and YouTube loudness. null if unmeasurable. */
async function finishFilter(sound, { info, onProgress, signal }) {
  const stage = (name) => stageRunner(name, info.durationSec, onProgress, signal);
  const preDb = preGainDb(await measureLufs(sound, 'ebur128=framelog=quiet', stage('level')));
  if (preDb == null) return null;
  const gainDb = loudnessGainDb(await measureLufs(sound, studioMeasureFilter(preDb), stage('measure')));
  return gainDb == null ? null : studioFinalFilter(preDb, gainDb);
}

/** Saves the copy into `part`: null when that worked, otherwise the reason. */
async function saveInto(part, { input, sound, plan, info, onProgress, signal }) {
  const filter = await finishFilter(sound, { info, onProgress, signal });
  if (!filter) return "Take One couldn't measure the enhanced sound.";
  const run = stageRunner('save', info.durationSec, onProgress, signal);
  const { code, stderr } = await run(enhancedArgs(plan, input, sound, part, filter));
  if (code !== 0) return `ffmpeg couldn't save the copy: ${lastLine(stderr)}`;
  return checkCleaned(plan, info, await probe(part));
}

/**
 * enhancer: { prepare({ onProgress, signal }), run(inWav, outWav, { onProgress, signal }) }, see
 * ./index.js. onProgress(fraction, stage): stage 'download' while the model is fetched (once),
 * then 'enhance'. signal: stops the job; the promise then rejects and nothing is left behind.
 * Resolves { ok: true, file } or { ok: false, reason }.
 */
export async function enhanceFile(input, { enhancer, onProgress = () => {}, signal } = {}) {
  const info = await probe(input);
  const plan = planCleanUp(input, info);
  if (plan.reason) return { ok: false, reason: plan.reason };
  const ready = await enhancer.prepare({ onProgress: (f) => onProgress(f, 'download'), signal });
  if (ready?.reason) return { ok: false, reason: ready.reason };

  const progress = (f) => onProgress(f, 'enhance');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-enhance-'));
  const target = freeName(input, plan.ext, 'enhanced');
  const part = `${target}.part`;
  try {
    const sound = await enhancedSound(input, dir, { enhancer, info, onProgress: progress, signal });
    if (sound.reason) return { ok: false, reason: sound.reason };
    const reason = await saveInto(part, { input, sound: sound.file, plan, info, onProgress: progress, signal });
    if (reason) return { ok: false, reason };
    const file = existsSync(target) ? freeName(input, plan.ext, 'enhanced') : target; // never overwrite (R60)
    await fs.rename(part, file);
    progress(1);
    return { ok: true, file };
  } finally {
    await fs.rm(part, { force: true }).catch(() => {});
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
