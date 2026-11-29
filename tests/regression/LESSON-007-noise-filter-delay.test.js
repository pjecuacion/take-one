/*
 * Purpose: LESSON-007. The voice clean-up must not move the sound against the picture.
 * Expected: a beep at 1.0 s starts within 5 ms of the raw file's beep after the 'voice' and
 *   'loudness' clean-ups, also when the sound starts 0.04 s after the picture. (ffmpeg's hiss
 *   filter alone delays it by 25 ms; voice-chain.js takes that back out.)
 * Related bug/lesson: LESSON-007.
 * Preconditions: bundled ffmpeg (ffmpeg-static); temp folders only.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { finalizeRecording } from '../../src/main/finalize.js';
import { loudness, makeVoiceClip, soundStartsAt } from '../integration/helpers/audio.js';

const TOLERANCE_SEC = 0.005;

async function beepShift({ voice, audioDelay }) {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-sync-'));
  const rawPath = await makeVoiceClip(path.join(folder, 'take.raw.mkv'), { levelDb: 0, beepAt: 1, audioDelay });
  const rawStart = await soundStartsAt(rawPath);
  const rawLufs = (await loudness(rawPath)).lufs;
  const result = await finalizeRecording({ rawPath, folder, base: 'take', expectedSec: 4, voice });
  expect(result.voiceCleanUp).toBe('done');
  // Detect at the same level relative to each file's loudness, so the gain doesn't matter.
  const gain = (await loudness(result.file)).lufs - rawLufs;
  return (await soundStartsAt(result.file, -30 + gain)) - rawStart;
}

it.each([
  ['voice', 0], ['voice', 0.04], ['loudness', 0], ['loudness', 0.04],
])('%s clean-up keeps the beep in place (sound starts %s s late)', async (voice, audioDelay) => {
  expect(Math.abs(await beepShift({ voice, audioDelay }))).toBeLessThanOrEqual(TOLERANCE_SEC);
});
