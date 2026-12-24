// The real AI voice model for "Pro mic (AI)" (R69, R72). prepare() downloads Sidon once; run()
// starts its own process (worker-process.js) for each file, so a crash or a freeze in the graphics
// driver can't take Take One down. The graphics card is tried twice (its driver sometimes crashes when
// other programs use it, then works), then the processor, which is slower but always there.
import fs from 'node:fs/promises';
import path from 'node:path';
import { downloadModel } from './download.js';
import { isModelReady, MODEL, modelDirFor } from './model-files.js';
import { runWorker } from './worker-process.js';

export const TRIES = ['dml', 'dml', 'cpu'];

/** Tries each provider in turn until one works. Resolves the one that did. onRetry(provider, err): one didn't. */
export async function runWithFallback(args, { tries = TRIES, onProgress, onRetry = () => {}, signal, workerPath, limits } = {}) {
  let lastError = null;
  for (const provider of tries) {
    try {
      await runWorker(args, provider, { onProgress, signal, workerPath, limits });
      return provider;
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err;
      onRetry(provider, err);
    }
  }
  throw new Error(`The AI voice model stopped: ${lastError.message}`);
}

/** Notes a failed try in enhance-problems.log (when, where and why; no file names), to find BUG-034's cause. */
function noteProblem(userData, provider, err) {
  const line = `${new Date().toISOString()} ${provider}: ${err.message}\n`;
  return fs.appendFile(path.join(userData, 'enhance-problems.log'), line).catch(() => {});
}

/** The enhancer (see ./index.js). userData: Take One's data folder; the rest is for tests. */
export function createSidonEnhancer({ userData, model = MODEL, baseUrl, workerPath, tries, limits } = {}) {
  const dir = modelDirFor(userData, model);
  return {
    modelDir: dir,
    async prepare({ onProgress = () => {}, signal } = {}) {
      if (isModelReady(dir, model)) return null;
      return downloadModel(model, dir, { baseUrl, onProgress, signal });
    },
    async run(inWav, outWav, { onProgress, signal } = {}) {
      const onRetry = (provider, err) => noteProblem(userData, provider, err);
      await runWithFallback([inWav, outWav, dir], { tries, onProgress, onRetry, signal, workerPath, limits });
    },
  };
}
