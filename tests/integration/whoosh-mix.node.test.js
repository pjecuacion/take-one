/*
 * Purpose: the whooshes in the finished MP4, with the real bundled ffmpeg (R118-R121).
 * Expected: a whoosh is heard at its moment, also when the sound starts late; the voice is as loud as without
 *   it and stays in time; peaks stay under -1 dB; a take without a mic gets them too; the video is only
 *   copied; if they can't be added the take is still saved, with a note; no extra file is left behind.
 * Related bug/lesson: LESSON-007 (the noise filter's delay).
 * Preconditions: bundled ffmpeg (ffmpeg-static) and ffprobe-static; temp folders only.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { finalizeRecording } from '../../src/main/finalize.js';
import { makeWhoosh, whooshPeak } from '../../src/shared/whoosh.js';
import { loudness, makeVoiceClip, soundStartsAt } from './helpers/audio.js';
import { probeVideo } from './helpers/probe.js';
import { peakBetween, samplesOf, startsAt } from './helpers/whoosh-sound.js';

let folder;
beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-whoosh-'));
  await fs.mkdir(path.join(folder, '.unfinished'));
});
const LEAD = startsAt(makeWhoosh('soft')); // how long the sound itself takes to be heard
const one = (atSec, volume = 1) => [{ atSec, sound: 'soft', volume }];
async function finish(clip, more) {
  const rawPath = await makeVoiceClip(path.join(folder, '.unfinished', 'a.raw.mkv'), clip);
  return finalizeRecording({ rawPath, folder, base: 'a', expectedSec: 4, ...more });
}

it.each([0, 0.3])('is heard at its moment, with the sound starting %s s late', async (audioDelay) => {
  const { ok, file, whoosh } = await finish({ levelDb: null, audioDelay }, { sounds: one(2) });
  expect({ ok, whoosh }).toEqual({ ok: true, whoosh: undefined });
  const sound = await samplesOf(file);
  expect(Math.abs(startsAt(sound, 1, 3.5) - 2 - LEAD)).toBeLessThan(0.03);
  expect(peakBetween(sound, 2, 2.5)).toBeGreaterThan(whooshPeak(1) * 0.7);
  expect(peakBetween(sound, 0.5, 1.9)).toBeLessThan(0.03);
  expect(await fs.readdir(path.join(folder, '.unfinished'))).toEqual([]);
});

it('the voice keeps its loudness and its moment, and peaks stay under -1 dB', async () => {
  const plain = await loudness((await finish({}, { voice: 'voice' })).file);
  const result = await finish({}, { voice: 'voice', sounds: one(2, 0.5) });
  expect(result.voiceCleanUp).toBe('done');
  const mixed = await loudness(result.file);
  expect(Math.abs(mixed.lufs - plain.lufs)).toBeLessThan(0.7);
  expect(mixed.truePeak).toBeLessThanOrEqual(-1);
  const beep = await finish({ beepAt: 1 }, { voice: 'voice', sounds: one(3, 0.2) });
  expect(Math.abs((await soundStartsAt(beep.file)) - 1)).toBeLessThan(0.05);
});

it('a take without a mic gets them too, and the picture is only copied', async () => {
  const { file } = await finish({ sound: false }, { sounds: [...one(0.5), ...one(3)] });
  const info = await probeVideo(file);
  expect(info).toMatchObject({ video: { codec: 'h264' }, audio: { codec: 'aac' } });
  expect(Math.abs(info.durationSec - 4)).toBeLessThan(0.2);
  expect(Math.abs(startsAt(await samplesOf(file), 2, 4) - 3 - LEAD)).toBeLessThan(0.03);
});

it("if they can't be added, the take is saved without them and says so", async () => {
  const blocked = path.join(folder, '.unfinished', 'a.raw.mkv.whoosh.pcm');
  await fs.mkdir(blocked); // a folder where the sound file should go
  const result = await finish({}, { voice: 'voice', sounds: one(2) });
  expect(result).toEqual({ ok: true, file: path.join(folder, 'a.mp4'), voiceCleanUp: 'done', whoosh: 'failed' });
});
