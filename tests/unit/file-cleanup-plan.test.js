/*
 * Purpose: the plan for cleaning up a file's sound (R60–R64): which files are taken, what the
 *   cleaned copy is called and what kind of file it becomes, the ffmpeg arguments, the check
 *   afterwards, and reading ffmpeg's progress lines.
 * Expected: phone videos (H.264 or HEVC) become MP4s with the picture copied (HEVC tagged hvc1);
 *   pictures an MP4 can't hold keep an .mkv; sound files and MP3s with album art become .m4a;
 *   files without sound or that can't be read are refused with a plain reason; the cleaned copy
 *   must keep its sound, picture and length.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import {
  accepts, checkCleaned, cleanArgs, cleanBase, CLEANUP_MODES, copySuffix, normalizeCleanUpSettings, planCleanUp,
  progressSeconds,
} from '../../src/shared/file-cleanup-plan.js';

const phone = { durationSec: 60, video: { codec: 'h264', cover: false }, audio: { codec: 'aac' } };
const after = (args, flag) => args[args.indexOf(flag) + 1];

describe('which files are taken', () => {
  it('takes videos and sound files, whatever the case of the name', () => {
    for (const f of ['a.mp4', 'b.MOV', 'c.m4v', 'd.mkv', 'e.webm', 'f.m4a', 'g.MP3', 'h.wav', 'i.aac']) {
      expect(accepts(`C:\\Videos\\${f}`)).toBe(true);
    }
  });

  it('refuses other files, folders and half-made copies', () => {
    for (const f of ['notes.txt', 'photo.jpg', 'C:\\Videos', 'x (clean).mp4.part', '', 'mp4']) {
      expect(accepts(f)).toBe(false);
    }
  });

  it('names the copy after the original', () => {
    expect(cleanBase('C:\\Videos\\My video.mp4')).toBe('My video (clean)');
    expect(cleanBase('D:/phone/20261130_101500.mp4')).toBe('20261130_101500 (clean)');
    expect(cleanBase('C:\\a.b.c.mov')).toBe('a.b.c (clean)');
  });

  it('calls a Pro mic copy "(enhanced)" and the others "(clean)" (R68)', () => {
    expect(cleanBase('C:\\Videos\\My video.mp4', copySuffix('studio'))).toBe('My video (enhanced)');
    expect(copySuffix('voice')).toBe('clean');
    expect(copySuffix('loudness')).toBe('clean');
  });
});

describe('what the cleaned copy becomes', () => {
  it('a phone video stays an MP4 with its picture copied', () => {
    expect(planCleanUp('C:\\v.mp4', phone)).toEqual({ kind: 'video', ext: 'mp4', format: 'mp4', hevc: false });
    const hevc = { ...phone, video: { codec: 'hevc', cover: false } };
    expect(planCleanUp('C:\\v.mov', hevc)).toEqual({ kind: 'video', ext: 'mp4', format: 'mp4', hevc: true });
  });

  it('a picture an MP4 cannot hold keeps an .mkv', () => {
    const vp9 = { ...phone, video: { codec: 'vp9', cover: false }, audio: { codec: 'opus' } };
    expect(planCleanUp('C:\\v.webm', vp9)).toMatchObject({ kind: 'video', ext: 'mkv', format: 'matroska' });
  });

  it('sound files, and MP3s with album art, become .m4a', () => {
    expect(planCleanUp('C:\\a.wav', { durationSec: 9, video: null, audio: { codec: 'pcm_s16le' } }))
      .toEqual({ kind: 'sound', ext: 'm4a', format: 'mp4', hevc: false });
    const cover = { durationSec: 9, video: { codec: 'mjpeg', cover: true }, audio: { codec: 'mp3' } };
    expect(planCleanUp('C:\\a.mp3', cover)).toMatchObject({ kind: 'sound', ext: 'm4a' });
  });

  it('refuses files it cannot clean, saying why', () => {
    expect(planCleanUp('C:\\a.txt', phone).reason).toMatch(/only enhance videos and sound/);
    expect(planCleanUp('C:\\a.mp4', { durationSec: null, video: null, audio: null }).reason).toMatch(/can't read/);
    expect(planCleanUp('C:\\a.mp4', { ...phone, audio: null }).reason).toMatch(/no sound/);
  });
});

describe('the ffmpeg arguments', () => {
  it('copy the picture, clean the first sound track and never overwrite', () => {
    const args = cleanArgs(planCleanUp('C:\\v.mp4', phone), 'C:\\v.mp4', 'C:\\v (clean).mp4.part', 'volume=3dB');
    expect(args).toContain('-n');
    expect(after(args, '-c:v')).toBe('copy');
    expect(args.join(' ')).toContain('-map 0:v:0');
    expect(args.join(' ')).toContain('-map 0:a:0 -c:a aac -b:a 192k -af volume=3dB');
    expect(args.slice(-3)).toEqual(['-f', 'mp4', 'C:\\v (clean).mp4.part']);
    expect(args).not.toContain('-tag:v');
    expect(args).not.toContain('+faststart'); // a big phone video would be copied twice
  });

  it('tag HEVC as hvc1 so Windows players and CapCut read it', () => {
    const plan = planCleanUp('C:\\v.mp4', { ...phone, video: { codec: 'hevc', cover: false } });
    expect(after(cleanArgs(plan, 'in', 'out', 'f'), '-tag:v')).toBe('hvc1');
  });

  it('leave out the picture for a sound file', () => {
    const plan = planCleanUp('C:\\a.mp3', { durationSec: 9, video: { codec: 'mjpeg', cover: true }, audio: { codec: 'mp3' } });
    const args = cleanArgs(plan, 'in', 'out', 'f');
    expect(args).not.toContain('0:v:0');
    expect(args).not.toContain('-c:v');
  });
});

describe('the check afterwards', () => {
  const plan = planCleanUp('C:\\v.mp4', phone);
  it('passes a copy with picture, sound and the same length', () => {
    expect(checkCleaned(plan, phone, { ...phone, durationSec: 60.02 })).toBeNull();
  });

  it('fails a copy that lost its sound, its picture or its length', () => {
    expect(checkCleaned(plan, phone, { ...phone, audio: null })).toMatch(/lost its sound/);
    expect(checkCleaned(plan, phone, { ...phone, video: null })).toMatch(/lost its picture/);
    expect(checkCleaned(plan, phone, { ...phone, durationSec: 31 })).toMatch(/31\.0 s long, but the original is 60\.0 s/);
    expect(checkCleaned(plan, phone, { ...phone, durationSec: null })).toMatch(/empty/);
  });
});

it('reads the last position from progress lines', () => {
  expect(progressSeconds('frame=1\nout_time_us=1500000\nout_time_us=2250000\nprogress=continue\n')).toBe(2.25);
  expect(progressSeconds('out_time_us=N/A\nprogress=continue')).toBeNull();
  expect(progressSeconds('')).toBeNull();
});

it('remembers only a valid mode, and "Pro mic (AI)" by default (R67)', () => {
  expect(CLEANUP_MODES).toEqual(['studio', 'voice', 'loudness']);
  expect(normalizeCleanUpSettings(undefined)).toEqual({ mode: 'studio' });
  expect(normalizeCleanUpSettings({ mode: 'voice' })).toEqual({ mode: 'voice' });
  expect(normalizeCleanUpSettings({ mode: 'loudness' })).toEqual({ mode: 'loudness' });
  expect(normalizeCleanUpSettings({ mode: 'off' })).toEqual({ mode: 'studio' });
});
