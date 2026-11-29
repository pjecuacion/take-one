/*
 * Purpose: cleaning up the sound of a file with the real bundled ffmpeg (R60–R64).
 * Expected:
 *   - A quiet portrait phone video comes out next to it as "<name> (clean).mp4" at −14 ±1 LUFS,
 *     true peak ≤ −1 dBFS. Its picture is copied bit for bit and stays portrait, the original
 *     doesn't change, progress goes up to 1, and no .part file is left.
 *   - HEVC becomes an MP4 tagged hvc1; VP9 WebM becomes an .mkv; WAV and MP3 (with album art)
 *     become .m4a with sound only.
 *   - Lips and voice stay in time (within 5 ms, as LESSON-007).
 *   - Cleaning the same file twice gives "(clean) (2)"; nothing is ever overwritten.
 *   - Files without sound, broken files and other kinds are refused, and nothing is written.
 *   - Stopping halfway leaves nothing behind.
 * Related bug/lesson: LESSON-007.
 * Preconditions: bundled ffmpeg (ffmpeg-static) and ffprobe-static; temp folders only.
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanUpFile } from '../../src/main/file-cleanup.js';
import { loudness, soundStartsAt } from './helpers/audio.js';
import { fileHash, makePhoneVideo, makeSoundFile, pictureHash, pictureInfo } from './helpers/phone-clips.js';
import { probeVideo } from './helpers/probe.js';

let folder;
beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-files-'));
});
const at = (name) => path.join(folder, name);
const listing = () => fs.readdir(folder).then((names) => names.sort());

describe('a phone video', () => {
  it('gets YouTube loudness, keeps its picture and rotation, and the original is untouched', async () => {
    const input = await makePhoneVideo(at('20261130_101500.mp4'), { rotate: 90 });
    const before = { file: await fileHash(input), picture: await pictureHash(input) };
    expect((await loudness(input)).lufs).toBeLessThan(-28);

    const progress = [];
    const result = await cleanUpFile(input, { mode: 'voice', onProgress: (f) => progress.push(f) });
    expect(result).toEqual({ ok: true, file: at('20261130_101500 (clean).mp4') });

    const level = await loudness(result.file);
    expect(Math.abs(level.lufs + 14)).toBeLessThanOrEqual(1);
    expect(level.truePeak).toBeLessThanOrEqual(-1);
    expect(await pictureHash(result.file)).toBe(before.picture);
    expect(await pictureInfo(result.file)).toMatchObject({ codec: 'h264', rotation: 90 });
    expect((await probeVideo(result.file)).audio).toEqual({ codec: 'aac' });
    expect(await fileHash(input)).toBe(before.file);
    expect(progress.at(-1)).toBe(1);
    expect(progress.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= progress[i - 1]))).toBe(true);
    expect(await listing()).toEqual(['20261130_101500 (clean).mp4', '20261130_101500.mp4']);
  });

  it('"Has music" only changes the loudness', async () => {
    const input = await makePhoneVideo(at('band.mp4'));
    const result = await cleanUpFile(input, { mode: 'loudness' });
    expect(Math.abs((await loudness(result.file)).lufs + 14)).toBeLessThanOrEqual(1);
  });

  it('keeps lips and voice in time', async () => {
    const input = await makePhoneVideo(at('clap.mp4'), { levelDb: 0, beepAt: 1.5 });
    const result = await cleanUpFile(input, { mode: 'voice' });
    // Detect at the same level relative to each file's loudness, so the gain doesn't matter.
    const gain = (await loudness(result.file)).lufs - (await loudness(input)).lufs;
    const shift = (await soundStartsAt(result.file, -30 + gain)) - (await soundStartsAt(input));
    expect(Math.abs(shift)).toBeLessThanOrEqual(0.005);
  });

  it('never overwrites: a second clean-up gets "(clean) (2)"', async () => {
    const input = await makePhoneVideo(at('a.mp4'));
    expect((await cleanUpFile(input)).file).toBe(at('a (clean).mp4'));
    expect((await cleanUpFile(input)).file).toBe(at('a (clean) (2).mp4'));
  });
});

describe('other kinds of file', () => {
  it('HEVC becomes an MP4 that Windows players read (hvc1), with the same picture', async () => {
    const input = await makePhoneVideo(at('iphone.mov'), { picture: 'hevc' });
    const result = await cleanUpFile(input);
    expect(result.file).toBe(at('iphone (clean).mp4'));
    expect(await pictureInfo(result.file)).toMatchObject({ codec: 'hevc', tag: 'hvc1' });
    expect(await pictureHash(result.file)).toBe(await pictureHash(input));
  });

  it('a VP9 WebM keeps its picture in an .mkv', async () => {
    const input = await makePhoneVideo(at('clip.webm'), { picture: 'vp9', audio: 'opus' });
    const result = await cleanUpFile(input);
    expect(result.file).toBe(at('clip (clean).mkv'));
    expect(await pictureHash(result.file)).toBe(await pictureHash(input));
    expect((await probeVideo(result.file)).audio).toEqual({ codec: 'aac' });
  });

  it('sound files become .m4a, and album art in an MP3 is left out', async () => {
    for (const [name, opts] of [['memo.wav', {}], ['song.mp3', { kind: 'mp3', cover: true }]]) {
      const result = await cleanUpFile(await makeSoundFile(at(name), opts));
      expect(result.ok).toBe(true);
      expect(path.extname(result.file)).toBe('.m4a');
      expect(await probeVideo(result.file)).toMatchObject({ video: null, audio: { codec: 'aac' } });
      expect(Math.abs((await loudness(result.file)).lufs + 14)).toBeLessThanOrEqual(1);
    }
  });
});

describe('files it refuses', () => {
  it('says why, and writes nothing', async () => {
    await makePhoneVideo(at('mute.mp4'), { audio: null });
    await fs.writeFile(at('broken.mp4'), 'this is not a video');
    await fs.writeFile(at('notes.txt'), 'hello');
    expect(await cleanUpFile(at('mute.mp4'))).toEqual({ ok: false, reason: 'This file has no sound to clean up.' });
    expect(await cleanUpFile(at('broken.mp4'))).toEqual({ ok: false, reason: "Take One can't read this file." });
    expect((await cleanUpFile(at('notes.txt'))).reason).toMatch(/only clean up videos and sound files/);
    expect((await cleanUpFile(at('gone.mp4'))).ok).toBe(false);
    expect(await listing()).toEqual(['broken.mp4', 'mute.mp4', 'notes.txt']);
  });
});

it('stopping halfway leaves nothing behind', async () => {
  const input = await makeSoundFile(at('long.m4a'), { kind: 'aac', seconds: 240 });
  const controller = new AbortController();
  const onProgress = (f) => { if (f > 0.5) controller.abort(); }; // while the copy is being written
  await expect(cleanUpFile(input, { onProgress, signal: controller.signal })).rejects.toThrow();
  await expect.poll(listing).toEqual(['long.m4a']);
  expect(existsSync(at('long (clean).m4a'))).toBe(false);
});
