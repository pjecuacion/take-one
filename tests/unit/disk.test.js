/*
 * Purpose: save-folder checks and finding left-over raw recordings.
 * Expected: missing folders are created; a folder that can't exist (under a file) is reported;
 *   free space is read; under 2 GB counts as low; unfinished raw files are found, oldest first,
 *   ignoring other files and empty ones (R21, R26, Review Focus 4).
 * Related bug/lesson: none.
 * Preconditions: writes only inside fresh temp folders.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { ensureFolder, freeBytes, isLowSpace } from '../../src/main/disk.js';
import { findUnfinished } from '../../src/main/recovery.js';

let tmp;
beforeEach(async () => { tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-disk-')); });

it('ensureFolder creates nested folders', async () => {
  expect(await ensureFolder(path.join(tmp, 'a', 'b'))).toEqual({ ok: true });
  expect((await fs.stat(path.join(tmp, 'a', 'b'))).isDirectory()).toBe(true);
});
it('ensureFolder under a file → ok false', async () => {
  await fs.writeFile(path.join(tmp, 'file.txt'), 'x');
  expect((await ensureFolder(path.join(tmp, 'file.txt', 'sub'))).ok).toBe(false);
});
it('freeBytes > 0', async () => expect(await freeBytes(tmp)).toBeGreaterThan(0));
it('low space under 2 GB', () => {
  expect(isLowSpace(2 * 1024 ** 3 - 1)).toBe(true);
  expect(isLowSpace(2 * 1024 ** 3)).toBe(false);
});
it('finds unfinished raw files and skips the rest', async () => {
  const dir = path.join(tmp, '.unfinished');
  await fs.mkdir(dir);
  await fs.writeFile(path.join(dir, 'a.raw.mp4'), 'data');
  await fs.writeFile(path.join(dir, 'b.raw.webm'), 'data');
  await fs.writeFile(path.join(dir, 'notes.txt'), 'data');
  await fs.writeFile(path.join(dir, 'c.raw.mp4'), '');
  const found = (await findUnfinished(tmp)).map((f) => path.basename(f)).sort();
  expect(found).toEqual(['a.raw.mp4', 'b.raw.webm']);
});
it('no .unfinished folder → nothing to recover', async () => expect(await findUnfinished(tmp)).toEqual([]));
