/*
 * Purpose: overlay images are copied into the app's own folder (R11).
 * Expected: a PNG is copied under a content-hash name and served from app://take-one/images/; the same
 *   picture twice gives one copy; unsupported types are refused.
 * Related bug/lesson: none.
 * Preconditions: writes only inside a fresh temp folder; a 1×1 PNG from a fixed base64 string.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { importImage } from '../../src/main/images.js';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
let tmp;
let imagesDir;
beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-images-'));
  imagesDir = path.join(tmp, 'overlay-images');
});

it('copies a PNG and returns a same-origin app://take-one/images/<hash>.png (BUG-001)', async () => {
  const src = path.join(tmp, 'logo.png');
  await fs.writeFile(src, PNG);
  const result = await importImage(src, imagesDir);
  expect(result.src).toMatch(/^app:\/\/take-one\/images\/[0-9a-f]{12}\.png$/);
  expect(await fs.readdir(imagesDir)).toHaveLength(1);
});
it('same file twice → one copy, same src', async () => {
  const src = path.join(tmp, 'logo.png');
  await fs.writeFile(src, PNG);
  const a = await importImage(src, imagesDir);
  const b = await importImage(src, imagesDir);
  expect(a).toEqual(b);
  expect(await fs.readdir(imagesDir)).toHaveLength(1);
});
it('.gif → rejects unsupported', async () => {
  await expect(importImage(path.join(tmp, 'x.gif'), imagesDir)).rejects.toThrow('unsupported');
});
