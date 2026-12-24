// One run of the AI voice model's process (R72), watched so it can't be waited on forever
// (BUG-034): the graphics driver can freeze it without a crash, most likely while it shuts down
// after a finished job. So it's closed from here as soon as it has said how it went.
import { fork } from 'node:child_process';
import path from 'node:path';
import { SRC_DIR } from '../paths.js';

const WORKER = path.join(SRC_DIR, 'main', 'enhance', 'worker', 'sidon-worker.js');

/**
 * quietMs: how long the process may say nothing before it counts as stuck. Measured on Prince's PC:
 * at most 1.3 s on the graphics card and 2.8 s on the processor. The processor is the last way
 * left, so it gets much longer, for slow PCs. closeMs: how long it may take to close once it's told to.
 */
export const LIMITS = { quietMs: { dml: 60_000, cpu: 300_000 }, closeMs: 5000 };

/** Calls onQuiet when heard() hasn't been called for `ms`. */
function quietTimer(ms, onQuiet) {
  let timer = setTimeout(onQuiet, ms);
  const stop = () => clearTimeout(timer);
  return { stop, heard() { stop(); timer = setTimeout(onQuiet, ms); } };
}

/** What the process has said so far, and what that means if it ended now (null: all is well). */
function listen(child, onProgress) {
  const said = { done: false, error: '', step: 'starting', stderr: '' };
  child.stderr.on('data', (chunk) => { said.stderr = (said.stderr + chunk).slice(-2000); });
  child.on('message', (m) => {
    if (m?.type === 'progress') onProgress(m.fraction);
    else if (m?.type === 'step') said.step = m.name;
    else if (m?.type === 'done') said.done = true;
    else if (m?.type === 'error') said.error = m.message;
  });
  said.reason = (code) => said.error || said.stderr.trim().split(/\r?\n/).pop() || `it stopped unexpectedly (code ${code})`;
  return said;
}

/** Settles the promise once: when the process has closed, or closeMs after it was told to. */
function ending(child, closeMs, settle) {
  let timer = null;
  let error = null;
  const finish = (err) => { clearTimeout(timer); settle(err); };
  return {
    get begun() { return timer !== null; },
    finish: (err) => finish(timer ? error : err),
    /** Closes the process. err: why (null: it's done). */
    begin(err) {
      if (timer) return; // the first reason counts
      error = err;
      timer = setTimeout(() => finish(error), closeMs);
      child.kill();
    },
  };
}

/** Runs the worker once. Resolves when it's done; rejects with why, or with the stop. */
export function runWorker(args, provider, { onProgress = () => {}, signal, workerPath = WORKER, limits = LIMITS, start = fork } = {}) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' }; // inside Take One: Electron as plain Node
    const child = start(workerPath, [...args, provider], { env, stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
    const said = listen(child, onProgress);
    const quietMs = limits.quietMs[provider];
    const end = ending(child, limits.closeMs, (err) => {
      quiet.stop();
      signal?.removeEventListener('abort', onStop);
      if (signal?.aborted) reject(signal.reason);
      else if (err) reject(err);
      else resolve();
    });
    const onStop = () => end.begin(signal.reason);
    const quiet = quietTimer(quietMs, () => {
      end.begin(new Error(`it got stuck while ${said.step} (nothing for ${Math.round(quietMs / 1000)} s)`));
    });
    child.on('message', () => {
      if (said.done) end.begin(null); // the sound is saved
      else if (said.error) end.begin(new Error(said.error));
      if (end.begun) quiet.stop();
      else quiet.heard();
    });
    child.on('error', (err) => { if (child.pid === undefined) end.finish(err); }); // never started: no 'exit' will come
    child.on('exit', (code) => end.finish(new Error(said.reason(code))));
    if (signal?.aborted) onStop();
    else signal?.addEventListener('abort', onStop, { once: true });
  });
}
