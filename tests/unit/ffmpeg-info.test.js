/*
 * Purpose: reading duration and streams from `ffmpeg -i` output, and choosing the tidy-up.
 * Expected: real ffmpeg output (fixtures) parses to the right codecs, size and length; junk
 *   parses to nulls; H.264+AAC is copied, H.264+Opus converts audio, anything else re-encodes;
 *   sound to clean up is re-encoded with its filter next to the audio settings (0.6.0); album art
 *   in a sound file is marked as a cover (0.7.0).
 * Related bug/lesson: none.
 * Preconditions: fixtures in tests/unit/fixtures (made with the bundled ffmpeg 6.1).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { chooseTidy, tidyArgs } from '../../src/shared/ffmpeg-args.js';
import { parseFfmpegInfo } from '../../src/shared/ffmpeg-info.js';

const fixture = (name) => fs.readFileSync(path.join(import.meta.dirname, 'fixtures', `ffmpeg-i-${name}.txt`), 'utf8');

describe('parseFfmpegInfo', () => {
  it('parses h264+aac', () => {
    const info = parseFfmpegInfo(fixture('h264-aac'));
    expect(info.durationSec).toBeCloseTo(3, 1);
    expect(info).toMatchObject({ video: { codec: 'h264', width: 1920, height: 1080 }, audio: { codec: 'aac' } });
  });
  it('parses vp9+opus', () => {
    expect(parseFfmpegInfo(fixture('vp9-opus'))).toMatchObject({ video: { codec: 'vp9', width: 1920 }, audio: { codec: 'opus' } });
  });
  it('video only → audio null', () => expect(parseFfmpegInfo(fixture('video-only')).audio).toBeNull());
  it("marks an MP3's album art as a cover, not a video (0.7.0)", () => {
    expect(parseFfmpegInfo(fixture('mp3-cover'))).toMatchObject({ video: { codec: 'mjpeg', cover: true }, audio: { codec: 'mp3' } });
    expect(parseFfmpegInfo(fixture('h264-aac')).video.cover).toBe(false);
  });
  it('junk → all null', () => expect(parseFfmpegInfo(fixture('junk'))).toEqual({ durationSec: null, video: null, audio: null }));
  it('Duration: N/A → null', () => expect(parseFfmpegInfo('  Duration: N/A, start: 0').durationSec).toBeNull());
});

describe('tidy-up', () => {
  it('chooses copy, audio or full', () => {
    expect(chooseTidy({ video: { codec: 'h264' }, audio: { codec: 'aac' } })).toBe('copy');
    expect(chooseTidy({ video: { codec: 'h264' }, audio: null })).toBe('copy');
    expect(chooseTidy({ video: { codec: 'h264' }, audio: { codec: 'opus' } })).toBe('audio');
    expect(chooseTidy({ video: { codec: 'vp9' }, audio: { codec: 'opus' } })).toBe('full');
  });
  it('never overwrites and always moves the index to the front', () => {
    const args = tidyArgs('copy', 'in.mp4', 'out.mp4');
    expect(args).toContain('-n');
    expect(args.slice(-3)).toEqual(['-movflags', '+faststart', 'out.mp4']);
  });
  it('full re-encodes to H.264 + AAC', () => {
    const args = tidyArgs('full', 'in.webm', 'out.mp4');
    expect(args).toEqual(expect.arrayContaining(['libx264', 'aac', '192k']));
  });
  it('sound to clean up is re-encoded, but the H.264 video is still copied (R55)', () => {
    const clean = { cleanSound: true };
    expect(chooseTidy({ video: { codec: 'h264' }, audio: { codec: 'aac' } }, clean)).toBe('audio');
    expect(chooseTidy({ video: { codec: 'h264' }, audio: null }, clean)).toBe('copy');
    expect(chooseTidy({ video: { codec: 'vp9' }, audio: { codec: 'opus' } }, clean)).toBe('full');
  });
  it('puts the sound filter with the audio settings, before the output', () => {
    const args = tidyArgs('audio', 'in.webm', 'out.mp4', 'volume=3dB');
    const at = args.indexOf('-af');
    expect(args[at + 1]).toBe('volume=3dB');
    expect(at).toBeGreaterThan(args.indexOf('-c:a'));
    expect(args.slice(-3)).toEqual(['-movflags', '+faststart', 'out.mp4']);
    expect(tidyArgs('audio', 'in.webm', 'out.mp4')).not.toContain('-af');
  });
});
