// Serves the UI from app://take-one/ and overlay images from app://images/.
import { protocol } from 'electron';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveInside } from './safe-path.js';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

export function registerAppScheme() {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

/**
 * app://take-one/<area>/… → folder on disk. Only these areas are reachable. Overlay images use the
 * same origin as the page on purpose: a cross-origin image would taint the canvas, and a tainted
 * canvas can't become video frames (BUG-001).
 */
function pickFile(host, rel, { srcDir, imagesDir }) {
  const root = path.resolve(srcDir, '..');
  if (host !== 'take-one') return null;
  if (/^(renderer|shared)\//.test(rel)) return resolveInside(srcDir, rel);
  if (rel.startsWith('images/')) return resolveInside(imagesDir, rel.slice('images/'.length));
  if (rel.startsWith('vendor/mediapipe/')) {
    return resolveInside(path.join(root, 'node_modules', '@mediapipe', 'tasks-vision'), rel.slice('vendor/mediapipe/'.length));
  }
  if (rel.startsWith('models/')) return resolveInside(path.join(root, 'assets', 'models'), rel.slice('models/'.length));
  return null;
}

export function handleAppProtocol(roots) {
  protocol.handle('app', async (request) => {
    const url = new URL(request.url);
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const file = pickFile(url.host, rel, roots);
    if (!file) return new Response('Not found', { status: 404 });
    try {
      const body = await readFile(file);
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      return new Response(body, { headers: { 'content-type': type } });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}
