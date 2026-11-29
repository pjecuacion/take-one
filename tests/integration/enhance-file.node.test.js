/*
 * Purpose: "Pro mic (AI)" on a file, end to end with the real bundled ffmpeg (R67–R72). The AI
 *   model itself is replaced by the stand-in (fake-enhancer.js), so this runs on any machine.
 * Expected:
 *   - A quiet portrait phone video comes out next to it as "<name> (enhanced).mp4" at −14 ±1
 *     LUFS, true peak ≤ −1 dBFS, picture copied bit for bit and still portrait, the original
 *     unchanged, progress in order up to 1, the download stage reported first.
 *   - Lips and voice stay in time (within 5 ms), also when the sound starts after the picture.
 *   - Sound files become "(enhanced).m4a"; nothing is ever overwritten ("(enhanced) (2)").
 *   - A model that can't get ready, or fails, gives a plain reason and leaves nothing behind.
 *   - Stopping halfway leaves nothing behind, in the folder or in the temp folder.
 * Related bug/lesson: LESSON-007 (lips and voice in time).
 * Preconditions: bundled ffmpeg (ffmpeg-static) and ffprobe-static; temp folders only.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeEnhancer } from '../../src/main/enhance/fake-enhancer.js';
import { enhanceFile } from '../../src/main/enhance/enhance-file.js';
import { cleanUpFile } from '../../src/main/file-cleanup.js';
import { loudness, soundStartsAt } from './helpers/audio.js';
import { fileHash, makePhoneVideo, makeSoundFile, pictureHash, pictureInfo } from './helpers/phone-clips.js';

let folder;
beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-enhance-test-'));
});
const at = (name) => path.join(folder, name);
const listing = () => fs.readdir(folder).then((names) => names.sort());
const enhancer = createFakeEnhancer();
const tempLeftovers = async () => (await fs.readdir(os.tmpdir())).filter((n) => n.startsWith('takeone-enhance-') && !n.startsWith('takeone-enhance-test-'));

/** How far the sound moved (seconds), measured at the same level relative to each file's loudness. */
async function shiftOf(input, output) {
  const gain = (await loudness(output)).lufs - (await loudness(input)).lufs;
  return (await soundStartsAt(output, -30 + gain)) - (await soundStartsAt(input));
}

describe('a phone video', () => {
  it('gets YouTube loudness and keeps its picture; the original is untouched', async () => {
    const input = await makePhoneVideo(at('20261130_101500.mp4'), { rotate: 90 });
    const before = { file: await fileHash(input), picture: await pictureHash(input) };
    const seen = [];
    const result = await cleanUpFile(input, { mode: 'studio', enhancer, onProgress: (f, stage) => seen.push([f, stage]) });
    expect(result).toEqual({ ok: true, file: at('20261130_101500 (enhanced).mp4') });

    const level = await loudness(result.file);
    expect(Math.abs(level.lufs + 14)).toBeLessThanOrEqual(1);
    expect(level.truePeak).toBeLessThanOrEqual(-1);
    expect(await pictureHash(result.file)).toBe(before.picture);
    expect(await pictureInfo(result.file)).toMatchObject({ codec: 'h264', rotation: 90 });
    expect(await fileHash(input)).toBe(before.file);
    expect(seen[0][1]).toBe('download');
    const enhancing = seen.filter(([, stage]) => stage === 'enhance').map(([f]) => f);
    expect(enhancing.at(-1)).toBe(1);
    expect(enhancing.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= enhancing[i - 1]))).toBe(true);
    expect(await listing()).toEqual(['20261130_101500 (enhanced).mp4', '20261130_101500.mp4']);
  });

  it('keeps lips and voice in time, also when the sound starts after the picture', async () => {
    for (const audioDelay of [0, 0.25]) {
      const input = await makePhoneVideo(at(`clap ${audioDelay}.mp4`), { levelDb: 0, beepAt: 1.5, audioDelay });
      const result = await enhanceFile(input, { enhancer });
      expect(Math.abs(await shiftOf(input, result.file))).toBeLessThanOrEqual(0.005);
    }
  });

  it('never overwrites: a second go gets "(enhanced) (2)"; sound files become .m4a', async () => {
    const input = await makePhoneVideo(at('a.mp4'));
    expect((await enhanceFile(input, { enhancer })).file).toBe(at('a (enhanced).mp4'));
    expect((await enhanceFile(input, { enhancer })).file).toBe(at('a (enhanced) (2).mp4'));
    const memo = await makeSoundFile(at('memo.wav'));
    expect((await enhanceFile(memo, { enhancer })).file).toBe(at('memo (enhanced).m4a'));
  });
});

describe('when the model lets it down', () => {
  it("says so if the model can't get ready, and writes nothing", async () => {
    const input = await makePhoneVideo(at('b.mp4'));
    const offline = { ...enhancer, prepare: async () => ({ reason: "Take One couldn't download the AI voice model." }) };
    expect(await enhanceFile(input, { enhancer: offline })).toEqual({ ok: false, reason: "Take One couldn't download the AI voice model." });
    expect(await listing()).toEqual(['b.mp4']);
  });

  it('says why and leaves nothing behind when the model fails', async () => {
    const input = await makePhoneVideo(at('c.mp4'));
    const broken = { ...enhancer, run: async () => { throw new Error('out of memory'); } };
    expect(await enhanceFile(input, { enhancer: broken })).toEqual({ ok: false, reason: 'out of memory' });
    expect(await listing()).toEqual(['c.mp4']);
    expect(await tempLeftovers()).toEqual([]);
  });
});

it('stopping halfway leaves nothing behind', async () => {
  const input = await makeSoundFile(at('long.m4a'), { kind: 'aac', seconds: 240 });
  const controller = new AbortController();
  const onProgress = (f, stage) => { if (stage === 'enhance' && f > 0.9) controller.abort(); }; // while saving
  await expect(enhanceFile(input, { enhancer, onProgress, signal: controller.signal })).rejects.toThrow();
  await expect.poll(listing).toEqual(['long.m4a']);
  expect(await tempLeftovers()).toEqual([]);
});
