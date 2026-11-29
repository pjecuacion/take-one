// Reading and writing the WAV files that pass between ffmpeg and the model (R69): mono 32-bit
// float (what decodeArgs makes) or 16-bit; several channels are mixed to one.
import fs from 'node:fs/promises';

function chunksOf(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not a WAV file');
  let fmt = null;
  let data = null;
  for (let p = 12; p + 8 <= buf.length;) {
    const id = buf.toString('ascii', p, p + 4);
    const size = Math.min(buf.readUInt32LE(p + 4), buf.length - p - 8);
    if (id === 'fmt ') {
      fmt = { tag: buf.readUInt16LE(p + 8), channels: buf.readUInt16LE(p + 10), rate: buf.readUInt32LE(p + 12), bits: buf.readUInt16LE(p + 22) };
      if (fmt.tag === 0xfffe) fmt.tag = buf.readUInt16LE(p + 32); // WAVE_FORMAT_EXTENSIBLE: the real kind
    }
    if (id === 'data') data = buf.subarray(p + 8, p + 8 + size);
    p += 8 + size + (size & 1);
  }
  if (!fmt || !data) throw new Error('the WAV file has no sound');
  return { fmt, data };
}

/** { samples: Float32Array (mono), rate } from a float or 16-bit WAV. */
export async function readWav(file) {
  const { fmt, data } = chunksOf(await fs.readFile(file));
  const float = fmt.tag === 3 && fmt.bits === 32;
  if (!float && !(fmt.tag === 1 && fmt.bits === 16)) throw new Error(`unsupported WAV (kind ${fmt.tag}, ${fmt.bits} bit)`);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const step = fmt.bits / 8;
  const n = Math.floor(data.length / step / fmt.channels);
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let c = 0; c < fmt.channels; c++) {
      const at = (i * fmt.channels + c) * step;
      sum += float ? view.getFloat32(at, true) : view.getInt16(at, true) / 32768;
    }
    samples[i] = sum / fmt.channels;
  }
  return { samples, rate: fmt.rate };
}

/** Writes mono 32-bit float samples as a WAV. */
export async function writeWav(file, samples, rate) {
  const header = Buffer.alloc(44);
  const bytes = samples.length * 4;
  header.write('RIFF', 0); header.writeUInt32LE(36 + bytes, 4); header.write('WAVE', 8);
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(3, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 4, 28); header.writeUInt16LE(4, 32); header.writeUInt16LE(32, 34);
  header.write('data', 36); header.writeUInt32LE(bytes, 40);
  const body = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  await fs.writeFile(file, Buffer.concat([header, body]));
}
