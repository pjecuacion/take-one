/*
 * Purpose: BUG-009. A good, checked MP4 must not be reported as a failure just because the raw
 *   file can't be deleted right away (e.g. antivirus holds it).
 * Expected: removeRaw returns false instead of throwing when the delete fails, and true when the
 *   file is gone (or was never there).
 * Related bug/lesson: BUG-009.
 * Preconditions: an injected failing delete; a temp folder.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { removeRaw } from '../../src/main/finalize.js';

it('a locked raw file does not throw', async () => {
  const locked = async () => {
    const err = new Error('EPERM: operation not permitted');
    err.code = 'EPERM';
    throw err;
  };
  expect(await removeRaw('C:/v/.unfinished/take.raw.webm', locked)).toBe(false);
});
it('a normal delete works, and a missing file is fine', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-rm-'));
  const raw = path.join(dir, 'take.raw.webm');
  await fs.writeFile(raw, 'x');
  expect(await removeRaw(raw)).toBe(true);
  expect(await removeRaw(raw)).toBe(true);
});
