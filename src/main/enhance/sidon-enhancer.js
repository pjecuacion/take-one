// The real AI voice model for "Pro mic (AI)" (R69, R72). prepare() downloads Sidon once; run()
// starts its own process (worker/sidon-worker.js) for each file, so a crash in the graphics driver
// can't take Take One down. The graphics card is tried twice (its driver sometimes crashes when
// other programs use it, then works), then the processor, which is slower but always there.
import { fork } from 'node:child_process';
import path from 'node:path';
import { SRC_DIR } from '../paths.js';
import { downloadModel } from './download.js';
import { isModelReady, MODEL, modelDirFor } from './model-files.js';

const WORKER = path.join(SRC_DIR, 'main', 'enhance', 'worker', 'sidon-worker.js');
export const TRIES = ['dml', 'dml', 'cpu'];

/** Runs the worker once. Resolves when it's done; rejects with why (or the stop, once it has exited). */
export function runWorker(args, provider, { onProgress = () => {}, signal, workerPath = WORKER } = {}) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' }; // inside Take One: Electron as plain Node
    const child = fork(workerPath, [...args, provider], { env, signal, stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
    let done = false;
    let error = '';
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk).slice(-2000); });
    child.on('message', (m) => {
      if (m?.type === 'progress') onProgress(m.fraction);
      else if (m?.type === 'done') done = true;
      else if (m?.type === 'error') error = m.message;
    });
    child.on('error', () => {}); // a stop shows up here first; 'exit' says when it's really over
    child.on('exit', (code) => {
      if (signal?.aborted) reject(signal.reason ?? new Error('stopped'));
      else if (code === 0 && done) resolve();
      else reject(new Error(error || stderr.trim().split(/\r?\n/).pop() || `it stopped unexpectedly (code ${code})`));
    });
  });
}

/** Tries each provider in turn until one works. Resolves the one that did. */
export async function runWithFallback(args, { tries = TRIES, onProgress, signal, workerPath } = {}) {
  let lastError = null;
  for (const provider of tries) {
    try {
      await runWorker(args, provider, { onProgress, signal, workerPath });
      return provider;
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err;
    }
  }
  throw new Error(`The AI voice model stopped: ${lastError.message}`);
}

/** The enhancer (see ./index.js). userData: Take One's data folder; the rest is for tests. */
export function createSidonEnhancer({ userData, model = MODEL, baseUrl, workerPath, tries } = {}) {
  const dir = modelDirFor(userData, model);
  return {
    modelDir: dir,
    async prepare({ onProgress = () => {}, signal } = {}) {
      if (isModelReady(dir, model)) return null;
      return downloadModel(model, dir, { baseUrl, onProgress, signal });
    },
    async run(inWav, outWav, { onProgress, signal } = {}) {
      await runWithFallback([inWav, outWav, dir], { tries, onProgress, signal, workerPath });
    },
  };
}
