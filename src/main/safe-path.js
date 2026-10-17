// Path checks used before the main process touches a file on behalf of the page.
import path from 'node:path';

/** Resolve `rel` under `root`; null if the result would escape `root`. */
export function resolveInside(root, rel) {
  const base = path.resolve(root);
  const full = path.resolve(base, rel);
  return full.startsWith(base + path.sep) ? full : null;
}

/**
 * app://take-one/<area>/<rest> → file on disk. Each area is checked inside its own folder, so
 * "renderer/../main/…" can't reach other source folders.
 * roots: { srcDir, imagesDir }.
 */
export function resolveAppUrl(host, rel, { srcDir, imagesDir }) {
  if (host !== 'take-one') return null;
  const root = path.resolve(srcDir, '..');
  const areas = [
    ['renderer/', path.join(srcDir, 'renderer')],
    ['shared/', path.join(srcDir, 'shared')],
    ['images/', imagesDir],
    ['models/', path.join(root, 'assets', 'models')],
    ['vendor/mediapipe/', path.join(root, 'node_modules', '@mediapipe', 'tasks-vision')],
  ];
  const match = areas.find(([prefix]) => rel.startsWith(prefix));
  return match ? resolveInside(match[1], rel.slice(match[0].length)) : null;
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
