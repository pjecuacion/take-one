// Your own colour filters: .cube LUT files are checked, then copied into the app's own folder
// (so they still work if the original moves) under a name made from their content.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { MAX_BYTES, parseCube } from '../shared/cube-lut.js';
import { LUT_ID } from '../shared/settings-camera-look.js';

/** A friendly name: the file's TITLE, else its file name without ".cube". */
function nameFor(srcPath, title) {
  const fromFile = path.basename(srcPath).replace(/\.cube$/i, '');
  return (title || fromFile).trim().slice(0, 60) || 'My LUT';
}

/** Check and copy a .cube file → { id, name }. Throws with a plain reason when it can't be used. */
export async function importLut(srcPath, lutsDir) {
  if (path.extname(srcPath).toLowerCase() !== '.cube') throw new Error('Pick a .cube LUT file.');
  const stat = await fs.stat(srcPath);
  if (stat.size > MAX_BYTES) throw new Error('The file is too big for a LUT.');
  const text = await fs.readFile(srcPath, 'utf8');
  const lut = parseCube(text); // throws with the reason
  const id = createHash('sha1').update(text).digest('hex').slice(0, 12);
  await fs.mkdir(lutsDir, { recursive: true });
  await fs.writeFile(path.join(lutsDir, `${id}.cube`), text, { flag: 'wx' }).catch((err) => {
    if (err.code !== 'EEXIST') throw err; // same LUT already copied
  });
  return { id, name: nameFor(srcPath, lut.title) };
}

/** The text of a copied LUT, by id only (never a path from the page). */
export async function readLut(id, lutsDir) {
  if (typeof id !== 'string' || !LUT_ID.test(id)) throw new Error('Unknown LUT.');
  return fs.readFile(path.join(lutsDir, `${id}.cube`), 'utf8');
}
