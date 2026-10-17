// Finds raw recordings left behind in <folder>\.unfinished (e.g. after a crash).
import fs from 'node:fs/promises';
import path from 'node:path';

export async function findUnfinished(folder) {
  const dir = path.join(folder, '.unfinished');
  let names;
  try {
    names = await fs.readdir(dir);
  } catch {
    return [];
  }
  const found = [];
  for (const name of names) {
    if (!/\.raw\.(mp4|webm)$/i.test(name)) continue;
    const full = path.join(dir, name);
    const stats = await fs.stat(full).catch(() => null);
    if (stats?.isFile() && stats.size > 0) found.push({ full, time: stats.mtimeMs });
  }
  return found.sort((a, b) => a.time - b.time).map((f) => f.full);
}

/** Move an unfinished raw file into .unfinished\set-aside so it's no longer offered (BUG-011). */
export async function setAside(rawPath) {
  const dir = path.join(path.dirname(rawPath), 'set-aside');
  await fs.mkdir(dir, { recursive: true });
  const target = path.join(dir, path.basename(rawPath));
  await fs.rename(rawPath, target);
  return target;
}
