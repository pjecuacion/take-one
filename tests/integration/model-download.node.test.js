/*
 * Purpose: the AI voice model is downloaded once and checked (R70) before Take One runs it.
 * Expected: every file arrives with the right SHA-256 and a "checked" note, with progress rising
 *   to 1; a damaged file or no internet gives a plain reason and leaves nothing half-made; a stop
 *   leaves no .part file; a file that's already there at full size isn't downloaded again; a
 *   dropped connection is tried once more; a download that gets no data gives up (it can't sit
 *   at 0% for ever).
 * Related bug/lesson: LESSON-012 (a first download in the built app once sat at 0%).
 * Preconditions: none (a local test server, no internet).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { downloadModel } from '../../src/main/enhance/download.js';
import { isModelReady } from '../../src/main/enhance/model-files.js';

const BODIES = { 'm/one.onnx': Buffer.alloc(300_000, 7), 'm/two.onnx': Buffer.from('second file') };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const fileOf = (remote) => ({ name: path.basename(remote), remote, size: BODIES[remote].length, sha256: sha(BODIES[remote]) });
const model = { name: 'tiny', files: Object.keys(BODIES).map(fileOf) };
const requests = [];
let server;
let baseUrl;
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'takeone-download-'));
let n = 0;
const freshDir = () => path.join(root, `case-${n++}`);
const leftovers = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.part'));

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const name = decodeURIComponent(req.url.slice(1));
    requests.push(name);
    if (name.startsWith('stall/')) { res.writeHead(200, { 'content-length': 1000 }); res.write(Buffer.alloc(500)); return; }
    if (name === 'flaky/two.onnx' && requests.filter((r) => r === name).length === 1) {
      res.writeHead(200, { 'content-length': 11 }); res.write('sec'); setTimeout(() => res.destroy(), 20); return;
    }
    const body = name.startsWith('bad/') ? Buffer.from('not the model') : BODIES[name.replace(/^flaky\//, 'm/')];
    if (!body) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
  fs.rmSync(root, { recursive: true, force: true });
});

describe('downloading the model', () => {
  it('fetches every file, checks it and notes that it was checked', async () => {
    const dir = freshDir();
    const seen = [];
    expect(await downloadModel(model, dir, { baseUrl, onProgress: (f) => seen.push(f) })).toBeNull();
    expect(fs.readFileSync(path.join(dir, 'one.onnx')).equals(BODIES['m/one.onnx'])).toBe(true);
    expect(isModelReady(dir, model)).toBe(true);
    expect(seen.at(-1)).toBe(1);
    expect(seen.every((f, i) => i === 0 || f >= seen[i - 1])).toBe(true);
    expect(leftovers(dir)).toEqual([]);
  });

  it("doesn't download a file again that is already there", async () => {
    const dir = freshDir();
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'one.onnx'), BODIES['m/one.onnx']);
    requests.length = 0;
    expect(await downloadModel(model, dir, { baseUrl })).toBeNull();
    expect(requests).toEqual(['m/two.onnx']);
  });

  it('refuses a damaged file and keeps nothing of it', async () => {
    const dir = freshDir();
    const bad = { ...model, files: [{ ...model.files[1], remote: 'bad/two.onnx', size: 13 }] };
    const result = await downloadModel(bad, dir, { baseUrl });
    expect(result.reason).toMatch(/didn't download correctly \(two\.onnx is damaged\)/);
    expect(fs.readdirSync(dir)).toEqual([]);
    expect(isModelReady(dir, bad)).toBe(false);
  });

  it('says to check the internet when the server is missing or the file is not there', async () => {
    const plain = /couldn't download the AI voice model\. Check the internet connection/;
    expect((await downloadModel(model, freshDir(), { baseUrl: `${baseUrl}/nothing` })).reason).toMatch(plain);
    expect((await downloadModel(model, freshDir(), { baseUrl: 'http://127.0.0.1:9' })).reason).toMatch(plain);
  });

  it('leaves no .part file when it is stopped halfway', async () => {
    const dir = freshDir();
    const stop = new AbortController();
    const stalled = { ...model, files: [{ ...model.files[0], remote: 'stall/one.onnx' }] };
    const run = downloadModel(stalled, dir, { baseUrl, signal: stop.signal, onProgress: () => stop.abort() });
    await expect(run).rejects.toThrow();
    expect(leftovers(dir)).toEqual([]);
    expect(isModelReady(dir, stalled)).toBe(false);
  });
});

describe('when the connection is bad', () => {
  it('tries a dropped download once more, and the progress never goes past 1', async () => {
    const dir = freshDir();
    const flaky = { ...model, files: [{ ...model.files[1], remote: 'flaky/two.onnx' }] };
    const seen = [];
    expect(await downloadModel(flaky, dir, { baseUrl: `${baseUrl}`, onProgress: (f) => seen.push(f), stallMs: 2000 })).toBeNull();
    expect(requests.filter((r) => r === 'flaky/two.onnx')).toHaveLength(2);
    expect(Math.max(...seen)).toBe(1);
    expect(seen.at(-1)).toBe(1);
  });

  it('gives up with the plain reason when no data comes, leaving no .part file', async () => {
    const dir = freshDir();
    const stalled = { ...model, files: [{ ...model.files[0], remote: 'stall/again.onnx' }] };
    const started = Date.now();
    const result = await downloadModel(stalled, dir, { baseUrl, stallMs: 200 });
    expect(result.reason).toMatch(/Check the internet connection/);
    expect(Date.now() - started).toBeLessThan(5000);
    expect(requests.filter((r) => r === 'stall/again.onnx')).toHaveLength(2);
    expect(leftovers(dir)).toEqual([]);
  });
});

describe('is the model ready?', () => {
  it('is not ready without the checked note, or with a file the wrong size', async () => {
    const dir = freshDir();
    await downloadModel(model, dir, { baseUrl });
    fs.writeFileSync(path.join(dir, 'two.onnx'), 'short');
    expect(isModelReady(dir, model)).toBe(false);
    expect(isModelReady(freshDir(), model)).toBe(false);
  });
});
