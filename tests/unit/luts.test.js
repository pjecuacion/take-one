/*
 * Purpose: your own LUT files are checked and copied into the app's folder (R80).
 * Expected: a valid .cube is copied under a content-hash id and named from its TITLE (or file
 *   name); the same file twice gives one copy; non-.cube and broken files are refused with a
 *   reason; reading works by id only, never by path.
 * Related bug/lesson: none.
 * Preconditions: writes only inside a fresh temp folder.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { importLut, readLut } from '../../src/main/luts.js';

const CUBE = 'LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n';
let tmp;
let lutsDir;
beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-luts-'));
  lutsDir = path.join(tmp, 'luts');
});

it('copies a .cube under a hash id and names it after the file', async () => {
  const src = path.join(tmp, 'Teal Punch.cube');
  await fs.writeFile(src, CUBE);
  const result = await importLut(src, lutsDir);
  expect(result.id).toMatch(/^[0-9a-f]{12}$/);
  expect(result.name).toBe('Teal Punch');
  expect(await readLut(result.id, lutsDir)).toBe(CUBE);
});

it('uses the TITLE when there is one; the same file twice → one copy', async () => {
  const src = path.join(tmp, 'x.CUBE');
  await fs.writeFile(src, `TITLE "Golden hour"\n${CUBE}`);
  const a = await importLut(src, lutsDir);
  const b = await importLut(src, lutsDir);
  expect(a).toEqual(b);
  expect(a.name).toBe('Golden hour');
  expect(await fs.readdir(lutsDir)).toHaveLength(1);
});

it('refuses other files and broken LUTs, with a reason', async () => {
  const png = path.join(tmp, 'x.png');
  await fs.writeFile(png, 'x');
  await expect(importLut(png, lutsDir)).rejects.toThrow('Pick a .cube LUT file.');
  const broken = path.join(tmp, 'broken.cube');
  await fs.writeFile(broken, 'LUT_3D_SIZE 2\n0 0 0\n');
  await expect(importLut(broken, lutsDir)).rejects.toThrow(/should have 8 colour lines/);
});

it('reads by id only', async () => {
  await expect(readLut('../../secrets', lutsDir)).rejects.toThrow('Unknown LUT.');
});
