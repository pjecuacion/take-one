/*
 * Purpose: Pro mic must never wait forever for the AI voice model's process.
 * Expected: a model that goes quiet is stopped and the next way is tried (graphics card again, then
 *   the processor); a model that finished but never closes still counts as finished; a process that
 *   can't start or won't close is reported; a slow model that keeps reporting is left alone.
 * Related bug/lesson: BUG-034 (the real model hung twice, for 2 and 3 minutes).
 * Preconditions: none (a stand-in worker, tests/integration/helpers/stuck-sidon-worker.js).
 */
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { runWithFallback } from '../../src/main/enhance/sidon-enhancer.js';
import { LIMITS, runWorker } from '../../src/main/enhance/worker-process.js';

const workerPath = path.join(import.meta.dirname, '..', 'integration', 'helpers', 'stuck-sidon-worker.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'takeone-stuck-'));
const input = path.join(dir, 'in.wav');
fs.writeFileSync(input, 'sound');
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

// Long enough for a busy PC to start the process, short enough for a test.
const limits = { quietMs: { dml: 1500, cpu: 1500 }, closeMs: 300 };
const args = (behaviour) => [input, path.join(dir, `${behaviour}.wav`), behaviour];

/** A process that never starts, answers or closes, however hard it's told to. */
function deadProcess(pid) {
  return Object.assign(new EventEmitter(), { pid, stderr: new EventEmitter(), kill: () => true });
}

it('moves on to the processor when the graphics card goes quiet', async () => {
  const stuck = [];
  const provider = await runWithFallback(args('stuck-dml'), { workerPath, limits, onRetry: (p, err) => stuck.push(`${p}: ${err.message}`) });
  expect(provider).toBe('cpu');
  expect(stuck).toHaveLength(2);
  expect(stuck[0]).toMatch(/^dml: it got stuck while opening the model/);
  expect(fs.readFileSync(args('stuck-dml')[1], 'utf8')).toBe('sound');
}, 20_000);

it('says so when every way gets stuck', async () => {
  await expect(runWithFallback(args('stuck-all'), { workerPath, limits })).rejects.toThrow(/^The AI voice model stopped: it got stuck/);
}, 20_000);

it("counts as finished when the sound is ready but the process doesn't close", async () => {
  const patient = { quietMs: { dml: 60_000 }, closeMs: 60_000 }; // so only closing it can end this in time
  await runWorker(args('stuck-exit'), 'dml', { workerPath, limits: patient });
  expect(fs.readFileSync(args('stuck-exit')[1], 'utf8')).toBe('sound');
}, 20_000);

it('leaves a slow model alone while it keeps reporting', async () => {
  const seen = [];
  await runWorker(args('slow'), 'cpu', { workerPath, limits, onProgress: (f) => seen.push(f) });
  expect(seen).toHaveLength(8); // 2 s of work, with a 1.5 s limit on being quiet
}, 20_000);

it("reports a process that can't start", async () => {
  const child = deadProcess(undefined);
  const run = runWorker(args('ok'), 'dml', { limits, start: () => child });
  child.emit('error', new Error('spawn EAGAIN'));
  await expect(run).rejects.toThrow('spawn EAGAIN');
});

it('Cancel works even when the stuck process refuses to close', async () => {
  const stop = new AbortController();
  const run = runWorker(args('ok'), 'dml', { limits, signal: stop.signal, start: () => deadProcess(1) });
  stop.abort();
  await expect(run).rejects.toThrow(/abort/i);
});

it('gives the processor far longer than the graphics card', () => {
  expect(LIMITS.quietMs.dml).toBeGreaterThanOrEqual(60_000);
  expect(LIMITS.quietMs.cpu).toBeGreaterThanOrEqual(5 * LIMITS.quietMs.dml);
});
