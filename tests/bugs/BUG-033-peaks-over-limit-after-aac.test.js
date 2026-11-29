/*
 * Purpose: BUG-033: after the AAC step, peaks went over the −1 dB promise (R57) because the
 *   limiter only looked at the stored samples, not the peaks between them.
 * Expected: a quiet, punchy "voice" (buzzy stressed syllables, plus short clap-like clicks for
 *   Light clean-up) comes out with a true peak at or under −1 dB in Light clean-up and Has music,
 *   and isn't made much quieter (the gain limit stops it reaching −14 LUFS anyway). Before the
 *   fix: +0.7 dB and +0.4 dB.
 * Related bug/lesson: BUG-033.
 * Preconditions: bundled ffmpeg; temp folders only. The "random" clicks use ffmpeg's fixed seed,
 *   so the file is the same every run.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import { afterAll, describe, expect, it } from 'vitest';
import { cleanUpFile } from '../../src/main/file-cleanup.js';
import { loudness } from '../integration/helpers/audio.js';

const run = promisify(execFile);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'takeone-bug033-'));
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

/**
 * 20 s of a quiet buzz with louder short syllables. With clicks: 50 ms syllables every 0.9 s and
 * a short burst of noise every 3 s; without: 40 ms syllables every 0.7 s.
 */
async function punchyVoice(file, { clicks }) {
  const voice = clicks
    ? String.raw`(0.008+0.1*lt(mod(t\,0.9)\,0.05))*(mod(t*140\,1)-0.5)`
    : String.raw`(0.01+0.12*lt(mod(t\,0.7)\,0.04))*(mod(t*150\,1)-0.5)`;
  const click = clicks ? String.raw`+0.3*(random(0)-0.5)*lt(mod(t\,3)\,0.015)` : '';
  await run(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi',
    '-i', `aevalsrc='${voice}${click}':s=48000:d=20`, '-ac', '1', '-c:a', 'pcm_s16le', file]);
  return file;
}

describe('BUG-033: peaks after the AAC step', () => {
  it.each([['voice', true], ['loudness', false]])('stay at or under −1 dB with %s', async (mode, clicks) => {
    const input = await punchyVoice(path.join(dir, `${mode}.wav`), { clicks });
    const result = await cleanUpFile(input, { mode });
    expect(result.ok).toBe(true);
    const { lufs, truePeak } = await loudness(result.file);
    expect(truePeak).toBeLessThanOrEqual(-1);
    expect(lufs).toBeGreaterThan(-25);
  });
});
