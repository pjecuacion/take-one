// Path checks used before the main process touches a file on behalf of the page.
import path from 'node:path';

/** Resolve `rel` under `root`; null if the result would escape `root`. */
export function resolveInside(root, rel) {
  const base = path.resolve(root);
  const full = path.resolve(base, rel);
  return full.startsWith(base + path.sep) ? full : null;
}

/** True for `<anything>\.unfinished\<name>.raw.mp4|webm`. */
export function isUnfinishedRaw(file) {
  const dir = path.basename(path.dirname(file));
  return dir === '.unfinished' && /\.raw\.(mp4|webm)$/i.test(file);
}

/** True for finished video files the page may ask to show or play. */
export function isVideoFile(file) {
  return typeof file === 'string' && path.isAbsolute(file) && /\.(mp4|webm)$/i.test(file);
}
