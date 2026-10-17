// Save-folder checks: can we write there, and how much space is left?
import fs from 'node:fs/promises';
import path from 'node:path';

export const LOW_SPACE_BYTES = 2 * 1024 ** 3;

export const isLowSpace = (bytes) => bytes < LOW_SPACE_BYTES;

/** Creates the folder if needed and proves it can be written to. */
export async function ensureFolder(folder) {
  try {
    await fs.mkdir(folder, { recursive: true });
    const probeFile = path.join(folder, `.takeone-write-test-${process.pid}`);
    await fs.writeFile(probeFile, '');
    await fs.rm(probeFile, { force: true });
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err.code || err.message };
  }
}

export async function freeBytes(folder) {
  const stats = await fs.statfs(folder);
  return stats.bavail * stats.bsize;
}
