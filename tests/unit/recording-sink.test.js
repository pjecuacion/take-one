/*
 * Purpose: recording chunks go straight to disk in the right place and order (R23).
 * Expected: begin makes .unfinished/<base>.raw.mp4 (creating folders); chunks append in order;
 *   an unknown id is refused; two takes in the same second get different names.
 * Related bug/lesson: none.
 * Preconditions: writes only inside a fresh temp folder; the clock is a fixed date.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { createRecordingSink } from '../../src/main/recording-sink.js';

const fixedNow = () => new Date(2026, 9, 17, 14, 32, 5);
let folder;
beforeEach(async () => {
  folder = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-sink-')), 'not', 'yet', 'there');
});

it('begin makes .unfinished/<base>.raw.mp4 and creates missing folders', async () => {
  const sink = createRecordingSink(fixedNow);
  const take = await sink.begin(folder, 'mp4');
  expect(take.base).toBe('2026-10-17 14-32-05');
  expect(take.rawPath).toBe(path.join(folder, '.unfinished', '2026-10-17 14-32-05.raw.mp4'));
  await sink.end(take.id);
});
it('appends chunks in order', async () => {
  const sink = createRecordingSink(fixedNow);
  const { id } = await sink.begin(folder, 'mp4');
  await sink.append(id, Buffer.from('ab'));
  await sink.append(id, Buffer.from('cd'));
  const { rawPath } = await sink.end(id);
  expect(await fs.readFile(rawPath, 'utf8')).toBe('abcd');
});
it('unknown id is refused', async () => {
  await expect(createRecordingSink(fixedNow).append('nope', Buffer.from('x'))).rejects.toThrow(/Unknown recording/);
});
it('two takes in the same second get different names', async () => {
  const sink = createRecordingSink(fixedNow);
  const a = await sink.begin(folder, 'mp4');
  const b = await sink.begin(folder, 'mp4');
  expect(b.base).toBe('2026-10-17 14-32-05 (2)');
  expect(a.rawPath).not.toBe(b.rawPath);
  await sink.end(a.id);
  await sink.end(b.id);
});
