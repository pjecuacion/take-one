/*
 * Purpose: the voice clean-up in the Stop tidy-up, with the real bundled ffmpeg (R55–R58).
 * Expected: a quiet take comes out at −14 ±1 LUFS with true peak ≤ −1 dBFS ('voice' and
 *   'loudness'); 'off' leaves the level as it was; a silent take gets at most +24 dB and is still
 *   saved; if the clean-up fails the take is saved plainly and says so; the video is still copied.
 * Related bug/lesson: LESSON-007 (timing is checked in tests/regression).
 * Preconditions: bundled ffmpeg (ffmpeg-static) and ffprobe-static; temp folders only.
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { finalizeRecording } from '../../src/main/finalize.js';
import { loudness, makeVoiceClip } from './helpers/audio.js';
import { probeVideo } from './helpers/probe.js';

let folder;
let unfinished;
beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-voice-'));
  unfinished = path.join(folder, '.unfinished');
  await fs.mkdir(unfinished);
});
const raw = (name) => path.join(unfinished, name);

it('voice: a quiet take comes out at YouTube loudness without clipping', async () => {
  const rawPath = await makeVoiceClip(raw('a.raw.mkv'));
  expect((await loudness(rawPath)).lufs).toBeLessThan(-25);
  const result = await finalizeRecording({ rawPath, folder, base: 'a', expectedSec: 4, voice: 'voice' });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'a.mp4'), voiceCleanUp: 'done' });
  const out = await loudness(result.file);
  expect(out.lufs).toBeGreaterThanOrEqual(-15);
  expect(out.lufs).toBeLessThanOrEqual(-13);
  expect(out.truePeak).toBeLessThanOrEqual(-1);
  expect(await probeVideo(result.file)).toMatchObject({ video: { codec: 'h264' }, audio: { codec: 'aac' } });
  expect(existsSync(rawPath)).toBe(false);
});

it('loudness: only the level changes', async () => {
  const rawPath = await makeVoiceClip(raw('b.raw.mkv'));
  const result = await finalizeRecording({ rawPath, folder, base: 'b', expectedSec: 4, voice: 'loudness' });
  expect(result.voiceCleanUp).toBe('done');
  const out = await loudness(result.file);
  expect(Math.abs(out.lufs + 14)).toBeLessThanOrEqual(1);
  expect(out.truePeak).toBeLessThanOrEqual(-1);
});

it('off: the take is as loud as it was (as before 0.6.0)', async () => {
  const rawPath = await makeVoiceClip(raw('c.raw.mkv'));
  const before = await loudness(rawPath);
  const result = await finalizeRecording({ rawPath, folder, base: 'c', expectedSec: 4, voice: 'off' });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'c.mp4') });
  expect(Math.abs((await loudness(result.file)).lufs - before.lufs)).toBeLessThanOrEqual(0.5);
});

it('a silent take gets at most +24 dB and is still saved (R57)', async () => {
  const rawPath = await makeVoiceClip(raw('d.raw.mkv'), { levelDb: null });
  const before = await loudness(rawPath);
  const result = await finalizeRecording({ rawPath, folder, base: 'd', expectedSec: 4, voice: 'loudness' });
  expect(result.ok).toBe(true);
  expect((await loudness(result.file)).lufs).toBeLessThanOrEqual(before.lufs + 24.5);
});

it('if the clean-up fails, the take is saved plainly and says so (R58)', async () => {
  const rawPath = await makeVoiceClip(raw('e.raw.mkv'));
  const before = await loudness(rawPath);
  const broken = async () => 'no_such_filter=1';
  const result = await finalizeRecording(
    { rawPath, folder, base: 'e', expectedSec: 4, voice: 'voice' },
    { cleanUpFilter: broken },
  );
  expect(result).toEqual({ ok: true, file: path.join(folder, 'e.mp4'), voiceCleanUp: 'failed' });
  expect(Math.abs((await loudness(result.file)).lufs - before.lufs)).toBeLessThanOrEqual(0.5);
  expect(existsSync(rawPath)).toBe(false);
});

it('an unknown clean-up value from the page counts as off', async () => {
  const rawPath = await makeVoiceClip(raw('g.raw.mkv'));
  const result = await finalizeRecording({ rawPath, folder, base: 'g', expectedSec: 4, voice: 'louder!' });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'g.mp4') });
});

it('a take with no sound skips the clean-up', async () => {
  const rawPath = await makeVoiceClip(raw('f.raw.mkv'), { sound: false });
  const result = await finalizeRecording({ rawPath, folder, base: 'f', expectedSec: 4, voice: 'voice' });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'f.mp4'), voiceCleanUp: 'skipped' });
});
