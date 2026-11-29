/*
 * Purpose: the voice clean-up recipe used by the Stop tidy-up (R55–R57).
 * Expected: 'voice' runs rumble cut, hiss reduction (with its delay taken back out), the OBS EQ and
 *   the compressor; 'loudness' only sets the level; 'off' and unknown modes do nothing; the gain
 *   brings a take to −14 LUFS but is capped at −12…+24 dB; ffmpeg's loudness summary is read
 *   correctly, including a silent take; only mic-only takes get the full clean-up, takes with
 *   computer sound (and recovered takes) only the loudness.
 * Related bug/lesson: LESSON-007 (the hiss filter's 25 ms delay).
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import {
  LIMITER,
  finalFilter, loudnessGainDb, measureFilter, NOISE_DELAY_SEC, normalizeVoiceMode, parseIntegratedLufs,
  TARGET_LUFS, voiceFilters, voiceModeFor,
} from '../../src/shared/voice-chain.js';

describe('modes', () => {
  it('knows voice, loudness and off; anything else is off', () => {
    expect(['voice', 'loudness', 'off'].map(normalizeVoiceMode)).toEqual(['voice', 'loudness', 'off']);
    expect([undefined, null, 'loud', 3].map(normalizeVoiceMode)).toEqual(['off', 'off', 'off', 'off']);
  });

  it('voice: rumble, hiss (delay undone right after it), the OBS EQ, then the compressor', () => {
    const steps = voiceFilters('voice').map((s) => s.split('=')[0]);
    expect(steps).toEqual([
      'highpass', 'afftdn', 'asetpts', 'atrim', 'lowshelf', 'equalizer', 'highshelf', 'acompressor',
    ]);
    const chain = voiceFilters('voice').join(',');
    expect(chain).toContain(`asetpts=PTS-${NOISE_DELAY_SEC}/TB`);
    expect(chain).toMatch(/lowshelf=f=800:g=3,equalizer=f=2000:[^,]*g=-3,highshelf=f=5000:g=3/);
  });

  it('only a mic-only take gets the full clean-up (R56)', () => {
    expect(voiceModeFor({ cleanUp: true, computerSound: false })).toBe('voice');
    expect(voiceModeFor({ cleanUp: true, computerSound: true })).toBe('loudness');
    expect(voiceModeFor({ cleanUp: false, computerSound: false })).toBe('off');
    expect(voiceModeFor({ cleanUp: false, computerSound: true })).toBe('off');
  });

  it('loudness and off have no voice steps', () => {
    expect(voiceFilters('loudness')).toEqual([]);
    expect(voiceFilters('off')).toEqual([]);
  });
});

describe('gain', () => {
  it('brings a take to −14 LUFS', () => {
    expect(TARGET_LUFS).toBe(-14);
    expect(loudnessGainDb(-26.3)).toBe(12.3);
    expect(loudnessGainDb(-9)).toBe(-5);
  });

  it('is capped, so a silent take is not blown up (R57)', () => {
    expect(loudnessGainDb(-70)).toBe(24);
    expect(loudnessGainDb(10)).toBe(-12);
  });

  it('is unknown without a measurement', () => {
    expect(loudnessGainDb(null)).toBeNull();
    expect(loudnessGainDb(Number.NaN)).toBeNull();
  });
});

describe('filters', () => {
  it('measures after the same voice steps', () => {
    expect(measureFilter('voice')).toBe(`${voiceFilters('voice').join(',')},ebur128=framelog=quiet`);
    expect(measureFilter('loudness')).toBe('ebur128=framelog=quiet');
  });

  it('adds the gain and a limiter with no added delay', () => {
    expect(LIMITER).toBe('lowpass=f=19500,aresample=192000,alimiter=limit=-2.5dB:level=0:latency=1,aresample=48000'); // BUG-033
    expect(finalFilter('loudness', 12.3)).toBe(`volume=12.3dB,${LIMITER}`);
    expect(finalFilter('voice', 5)).toBe(`${voiceFilters('voice').join(',')},volume=5dB,${LIMITER}`);
  });

  it('does nothing when off, or when loudness-only has no measurement', () => {
    expect(finalFilter('off', 12)).toBeNull();
    expect(finalFilter('loudness', null)).toBeNull();
    expect(finalFilter('voice', null)).toBe(voiceFilters('voice').join(','));
  });
});

describe('reading the loudness', () => {
  const summary = (i) => [
    '[Parsed_ebur128_0 @ 000001] Summary:',
    '',
    '  Integrated loudness:',
    `    I:         ${i} LUFS`,
    '    Threshold: -36.6 LUFS',
    '',
    '  Loudness range:',
    '    LRA:         6.3 LU',
  ].join('\n');

  it('reads the integrated loudness from the summary', () => {
    expect(parseIntegratedLufs(summary('-26.3'))).toBe(-26.3);
  });

  it('reads a silent take (ffmpeg reports −70)', () => {
    expect(parseIntegratedLufs(summary('-70.0'))).toBe(-70);
  });

  it('gives null for anything else', () => {
    expect(parseIntegratedLufs(summary('-inf'))).toBeNull();
    expect(parseIntegratedLufs('no summary here')).toBeNull();
    expect(parseIntegratedLufs(undefined)).toBeNull();
  });
});
