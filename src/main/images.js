// Copies overlay images into the app's own folder so they still work if the original moves.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ALLOWED = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export async function importImage(srcPath, imagesDir) {
  const ext = path.extname(srcPath).toLowerCase();
  if (!ALLOWED.has(ext)) throw new Error('unsupported');
  const data = await fs.readFile(srcPath);
  const name = `${createHash('sha1').update(data).digest('hex').slice(0, 12)}${ext}`;
  await fs.mkdir(imagesDir, { recursive: true });
  await fs.writeFile(path.join(imagesDir, name), data, { flag: 'wx' }).catch((err) => {
    if (err.code !== 'EEXIST') throw err; // same picture already copied
  });
  return { src: `app://take-one/images/${name}` }; // same origin as the page (BUG-001)
}
