/*
 * Purpose: the Stop tidy-up turns raw recordings into good MP4s and never loses a take (R25).
 * Expected: fragmented H.264+AAC and VP9+Opus raws become H.264+AAC MP4s and the raw is deleted;
 *   a length mismatch or junk input keeps the raw and leaves no output; name clashes get " (2)".
 * Related bug/lesson: none.
 * Preconditions: bundled ffmpeg (ffmpeg-static) and ffprobe-static; temp folders only.
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { finalizeRecording, removeRaw } from '../../src/main/finalize.js';
import { makeClip } from './helpers/clips.js';
import { probeVideo } from './helpers/probe.js';

let folder;
let unfinished;
beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-finalize-'));
  unfinished = path.join(folder, '.unfinished');
  await fs.mkdir(unfinished);
});
const raw = (name) => path.join(unfinished, name);

it('fragmented h264+aac raw → MP4, raw deleted', async () => {
  const rawPath = await makeClip(raw('a.raw.mp4'), { kind: 'h264-aac', fragmented: true });
  const result = await finalizeRecording({ rawPath, folder, base: 'a', expectedSec: 3 });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'a.mp4') });
  expect(await probeVideo(result.file)).toMatchObject({ video: { codec: 'h264' }, audio: { codec: 'aac' } });
  expect(existsSync(rawPath)).toBe(false);
});
it('vp9+opus raw → H.264 + AAC MP4', async () => {
  const rawPath = await makeClip(raw('b.raw.webm'), { kind: 'vp9-opus' });
  const result = await finalizeRecording({ rawPath, folder, base: 'b', expectedSec: 3 });
  expect(result.ok).toBe(true);
  expect(await probeVideo(result.file)).toMatchObject({ video: { codec: 'h264' }, audio: { codec: 'aac' } });
});
it('h264+opus raw → audio converted to AAC', async () => {
  const rawPath = await makeClip(raw('c.raw.mp4'), { kind: 'h264-opus', fragmented: true });
  const result = await finalizeRecording({ rawPath, folder, base: 'c', expectedSec: 3 });
  expect(await probeVideo(result.file)).toMatchObject({ audio: { codec: 'aac' } });
});
it('length mismatch → raw kept, no output left behind', async () => {
  const rawPath = await makeClip(raw('d.raw.mp4'), { kind: 'h264-aac', fragmented: true });
  const result = await finalizeRecording({ rawPath, folder, base: 'd', expectedSec: 10 });
  expect(result.ok).toBe(false);
  expect(existsSync(rawPath)).toBe(true);
  expect(existsSync(path.join(folder, 'd.mp4'))).toBe(false);
});
it('junk raw → raw kept', async () => {
  const rawPath = raw('e.raw.mp4');
  await fs.writeFile(rawPath, 'not a video');
  const result = await finalizeRecording({ rawPath, folder, base: 'e', expectedSec: 3 });
  expect(result).toMatchObject({ ok: false, rawPath });
  expect(existsSync(rawPath)).toBe(true);
});
it('a raw file that cannot be deleted does not turn a good take into an error (BUG-009)', async () => {
  const locked = async () => { const err = new Error('EPERM'); err.code = 'EPERM'; throw err; };
  expect(await removeRaw('C:/nowhere/x.raw.webm', locked)).toBe(false);
  expect(await removeRaw(path.join(folder, 'missing.raw.webm'))).toBe(true);
});
it('a name clash gets " (2)"', async () => {
  await fs.writeFile(path.join(folder, 'f.mp4'), 'an older take');
  const rawPath = await makeClip(raw('f.raw.mp4'), { kind: 'h264-aac', fragmented: true });
  const result = await finalizeRecording({ rawPath, folder, base: 'f', expectedSec: null });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'f (2).mp4') });
});
