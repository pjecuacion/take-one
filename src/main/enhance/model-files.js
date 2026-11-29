// The AI voice model's files (R69): Sidon v0.1 as ONNX (soniqo/Sidon-ONNX, MIT), full precision.
// Pinned to one revision, with sizes and SHA-256 sums, so Take One only ever runs the files that
// were tested (E:\enhance-lab, 2026-11-30). They're downloaded once into Take One's data folder.
import { existsSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

export const MODEL = {
  name: 'sidon-onnx-fp32-a6dce24',
  baseUrl: 'https://huggingface.co/soniqo/Sidon-ONNX/resolve/a6dce244cbcd0361ef79c030e246e6f9671770c1',
  files: [
    { name: 'sidon-predictor.onnx', remote: 'fp32/sidon-predictor.onnx', size: 774_666_339, sha256: '4311e64704b6c7d07616f5655640ac39442e1dfb6756d7ff1dcaf87f6d2429e7' },
    { name: 'sidon-vocoder.onnx', remote: 'fp32/sidon-vocoder.onnx', size: 209_947_463, sha256: '9d672758a4b920b18bc56f17763d21cac4a6d2e04354642b45ec51a1d7a5a178' },
  ],
};

const MARKER = 'checked.json'; // written once every file's SHA-256 has matched

/** Where the model lives: <data folder>/models/<name>. */
export const modelDirFor = (userData, model = MODEL) => path.join(userData, 'models', model.name);

/** The model's total download size in bytes. */
export const totalBytes = (model = MODEL) => model.files.reduce((sum, f) => sum + f.size, 0);

/** True when every file is there at its full size and was checked after downloading. */
export function isModelReady(dir, model = MODEL) {
  if (!existsSync(path.join(dir, MARKER))) return false;
  return model.files.every((f) => existsSync(path.join(dir, f.name)) && statSync(path.join(dir, f.name)).size === f.size);
}

/** Notes that the files in `dir` were checked (after the last one downloaded). */
export async function markChecked(dir, model = MODEL) {
  const note = { model: model.name, checkedAt: new Date().toISOString(), files: model.files.map((f) => f.sha256) };
  await fs.writeFile(path.join(dir, MARKER), JSON.stringify(note, null, 2));
}
