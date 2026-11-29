/*
 * Purpose: the WAV files passed between ffmpeg and the AI voice model (R69) are read and written
 *   correctly.
 * Expected: 32-bit float mono survives a round trip exactly; 16-bit stereo is mixed to mono;
 *   files that aren't WAV, or are a kind it can't read, are refused with a clear error.
 * Related bug/lesson: none.
 * Preconditions: none (writes to a temp folder).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { readWav, writeWav } from '../../src/main/enhance/worker/wav.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'takeone-wav-'));
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

function wav16Stereo(frames) {
  const b = Buffer.alloc(44 + frames.length * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + frames.length * 4, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(44_100, 24); b.writeUInt32LE(44_100 * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(frames.length * 4, 40);
  frames.forEach(([l, r], i) => { b.writeInt16LE(l, 44 + i * 4); b.writeInt16LE(r, 46 + i * 4); });
  return b;
}

describe('the model WAV files', () => {
  it('round-trips 32-bit float mono exactly', async () => {
    const file = path.join(dir, 'f.wav');
    const samples = Float32Array.from([0, 0.5, -0.25, 1, -1, 0.123456]);
    await writeWav(file, samples, 48_000);
    const back = await readWav(file);
    expect(back.rate).toBe(48_000);
    expect([...back.samples]).toEqual([...samples]);
  });

  it('mixes 16-bit stereo to mono', async () => {
    const file = path.join(dir, 's.wav');
    fs.writeFileSync(file, wav16Stereo([[16_384, 0], [-32_768, -32_768]]));
    const back = await readWav(file);
    expect(back.rate).toBe(44_100);
    expect([...back.samples]).toEqual([0.25, -1]);
  });

  it('refuses files that are not WAV, or a kind it cannot read', async () => {
    const notWav = path.join(dir, 'n.wav');
    fs.writeFileSync(notWav, 'hello there, not a wav file at all');
    await expect(readWav(notWav)).rejects.toThrow('not a WAV file');
    const odd = path.join(dir, 'o.wav');
    const b = wav16Stereo([[1, 1]]);
    b.writeUInt16LE(24, 34);
    fs.writeFileSync(odd, b);
    await expect(readWav(odd)).rejects.toThrow(/unsupported WAV/);
  });
});
