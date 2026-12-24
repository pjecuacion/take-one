/*
 * Purpose: the AI voice model runs in its own process (R72), so a crash can't take Take One down,
 *   and a graphics-driver crash falls back to the processor.
 * Expected: progress messages come through; a hard crash on the graphics card is tried once more,
 *   then the processor is used; when every try fails the error says so in plain words; a stop
 *   ends the process and rejects; the model is only downloaded when it isn't there yet.
 * Related bug/lesson: LESSON-012 (the driver crashed at start-up while other programs used the GPU).
 * Preconditions: none (a stand-in worker, tests/integration/helpers/fake-sidon-worker.js).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { markChecked, modelDirFor } from '../../src/main/enhance/model-files.js';
import { createSidonEnhancer, runWithFallback, TRIES } from '../../src/main/enhance/sidon-enhancer.js';
import { runWorker } from '../../src/main/enhance/worker-process.js';

const workerPath = path.join(import.meta.dirname, 'helpers', 'fake-sidon-worker.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'takeone-worker-'));
const input = path.join(dir, 'in.wav');
const output = path.join(dir, 'out.wav');
fs.writeFileSync(input, 'sound');
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('one run of the model process', () => {
  it('passes on its progress and finishes', async () => {
    const seen = [];
    await runWorker([input, output, 'ok'], 'cpu', { workerPath, onProgress: (f) => seen.push(f) });
    expect(seen).toEqual([0.25, 1]);
    expect(fs.readFileSync(output, 'utf8')).toBe('sound');
  });

  it("rejects with the worker's own reason", async () => {
    await expect(runWorker([input, output, 'error-all'], 'cpu', { workerPath })).rejects.toThrow('the model could not start');
  });
});

describe('falling back when the graphics card crashes', () => {
  it('tries the graphics card twice, then the processor', () => {
    expect(TRIES).toEqual(['dml', 'dml', 'cpu']);
  });

  it('uses the processor after the graphics card crashes', async () => {
    const provider = await runWithFallback([input, output, 'crash-dml'], { workerPath });
    expect(provider).toBe('cpu');
  });

  it('says so in plain words when every try fails, and Take One keeps running', async () => {
    await expect(runWithFallback([input, output, 'crash-all'], { workerPath })).rejects.toThrow(/^The AI voice model stopped: /);
  });

  it('stops the process when the job is stopped', async () => {
    const stop = new AbortController();
    const run = runWithFallback([input, output, 'hang'], { workerPath, signal: stop.signal, onProgress: () => stop.abort() });
    await expect(run).rejects.toThrow();
    expect(stop.signal.aborted).toBe(true);
  });
});

describe('getting the model ready', () => {
  it("doesn't download a model that is already there and checked", async () => {
    const userData = fs.mkdtempSync(path.join(dir, 'data-'));
    const model = { name: 'tiny', baseUrl: 'http://127.0.0.1:9/never', files: [{ name: 'a.onnx', remote: 'a', size: 3, sha256: 'x' }] };
    const modelDir = modelDirFor(userData, model);
    fs.mkdirSync(modelDir, { recursive: true });
    fs.writeFileSync(path.join(modelDir, 'a.onnx'), 'abc');
    await markChecked(modelDir, model);
    const enhancer = createSidonEnhancer({ userData, model });
    expect(enhancer.modelDir).toBe(modelDir);
    expect(await enhancer.prepare()).toBeNull();
  });
});
