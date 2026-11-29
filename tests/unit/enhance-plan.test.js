/*
 * Purpose: the ffmpeg steps around the AI voice model for "Pro mic (AI)" (R67–R72), and how the
 *   progress bar is shared between them.
 * Expected: the sound is read as one mono 48 kHz track that starts at the video's 0 s (silence put
 *   before late sound, gaps filled), so lips stay in time; the copy keeps the picture untouched
 *   (HEVC tagged hvc1), takes its sound from the model's WAV and never overwrites; the stages fill
 *   0…1 in order without going past their own share.
 * Related bug/lesson: LESSON-007 (lips and voice in time).
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { decodeArgs, ENHANCE_RATE, enhancedArgs, stageFraction, STAGES } from '../../src/shared/enhance-plan.js';
import { planCleanUp } from '../../src/shared/file-cleanup-plan.js';

const phone = { durationSec: 60, video: { codec: 'h264', cover: false }, audio: { codec: 'aac' } };
const after = (args, flag) => args[args.indexOf(flag) + 1];

describe('reading the sound for the model', () => {
  const args = decodeArgs('C:\\phone.mp4', 'C:\\tmp\\sound.wav');

  it('takes the first sound track as one mono 48 kHz float track', () => {
    expect(ENHANCE_RATE).toBe(48_000);
    expect(after(args, '-map')).toBe('0:a:0');
    expect(after(args, '-ac')).toBe('1');
    expect(after(args, '-ar')).toBe('48000');
    expect(after(args, '-c:a')).toBe('pcm_f32le');
    expect(args.at(-1)).toBe('C:\\tmp\\sound.wav');
  });

  it("starts the WAV at the video's 0 s and fills gaps, so lips stay in time", () => {
    expect(after(args, '-af')).toBe('aresample=async=1:first_pts=0');
  });
});

describe('the enhanced copy', () => {
  it("copies the picture, takes the model's sound and never overwrites", () => {
    const args = enhancedArgs(planCleanUp('C:\\v.mp4', phone), 'C:\\v.mp4', 'C:\\t\\e.wav', 'C:\\v (enhanced).mp4.part', 'volume=3dB');
    expect(args).toContain('-n');
    expect(args.join(' ')).toContain('-i C:\\v.mp4 -i C:\\t\\e.wav');
    expect(args.join(' ')).toContain('-map 0:v:0 -c:v copy');
    expect(args.join(' ')).toContain('-map 1:a:0 -c:a aac -b:a 192k -af volume=3dB');
    expect(args.slice(-3)).toEqual(['-f', 'mp4', 'C:\\v (enhanced).mp4.part']);
  });

  it('tags HEVC as hvc1, and leaves the picture out of sound files', () => {
    const hevc = planCleanUp('C:\\v.mov', { ...phone, video: { codec: 'hevc', cover: false } });
    expect(after(enhancedArgs(hevc, 'i', 's', 'o', 'f'), '-tag:v')).toBe('hvc1');
    const memo = planCleanUp('C:\\a.wav', { durationSec: 9, video: null, audio: { codec: 'pcm_s16le' } });
    expect(enhancedArgs(memo, 'i', 's', 'o', 'f')).not.toContain('-c:v');
  });
});

describe('the progress bar', () => {
  it('gives each stage its own share, in order, ending at 1', () => {
    const order = ['decode', 'model', 'level', 'measure', 'save'];
    expect(order.map((s) => STAGES[s][0])).toEqual([0, ...order.slice(0, -1).map((s) => STAGES[s][1])]);
    expect(STAGES.save[1]).toBe(1);
    expect(STAGES.model[1] - STAGES.model[0]).toBeGreaterThan(0.5); // the model is the slow part
  });

  it("maps a stage's 0…1 into its share, and keeps odd values inside it", () => {
    expect(stageFraction('model', 0)).toBe(STAGES.model[0]);
    expect(stageFraction('model', 1)).toBe(STAGES.model[1]);
    expect(stageFraction('model', 0.5)).toBeCloseTo((STAGES.model[0] + STAGES.model[1]) / 2);
    expect(stageFraction('save', 7)).toBe(1);
    expect(stageFraction('decode', -1)).toBe(0);
    expect(stageFraction('measure', NaN)).toBe(STAGES.measure[0]);
  });
});
