// Downloads the AI voice model the first time Pro mic is used (R69, R70): each file goes into a
// .part file while its SHA-256 is worked out, and only gets its real name when the sum matches.
// A file that's already there at the right size is kept (so a stopped download picks up there).
// A download that stops getting data for 30 s is dropped and tried once more, so the window can
// never sit at "0%" for ever (a first try in the built app once did, 2026-11-30).
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { markChecked, totalBytes } from './model-files.js';

const NO_DOWNLOAD = "Take One couldn't download the AI voice model. Check the internet connection and try again.";
const STALL_MS = 30_000;
const ATTEMPTS = 2;

/** An AbortController that also stops with `outer`, and by itself after `ms` without a kick(). */
function watchdog(outer, ms) {
  const inner = new AbortController();
  const follow = () => inner.abort(outer.reason);
  outer?.addEventListener('abort', follow, { once: true });
  let timer;
  const kick = () => { clearTimeout(timer); timer = setTimeout(() => inner.abort(new Error('no data')), ms); };
  const done = () => { clearTimeout(timer); outer?.removeEventListener('abort', follow); };
  kick();
  return { signal: inner.signal, kick, done };
}

/** Streams `url` into `part`, hashing on the way. Resolves the hex SHA-256. */
async function fetchInto(url, part, { onBytes, signal, stallMs }) {
  const dog = watchdog(signal, stallMs);
  let got = 0;
  try {
    const res = await fetch(url, { signal: dog.signal, redirect: 'follow' });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const hash = createHash('sha256');
    const body = Readable.fromWeb(res.body);
    body.on('data', (chunk) => { dog.kick(); hash.update(chunk); got += chunk.length; onBytes(chunk.length); });
    await pipeline(body, createWriteStream(part), { signal: dog.signal });
    return hash.digest('hex');
  } catch (err) {
    onBytes(-got); // the next try starts this file again
    throw err;
  } finally {
    dog.done();
  }
}

/** Fetches one file, trying again once if the connection fails or stalls. */
async function fetchWithRetry(url, part, options) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchInto(url, part, options);
    } catch (err) {
      if (options.signal?.aborted || attempt >= ATTEMPTS) throw err;
    }
  }
}

async function downloadFile(file, dir, baseUrl, options) {
  const target = path.join(dir, file.name);
  if (existsSync(target) && statSync(target).size === file.size) { options.onBytes(file.size); return null; }
  const part = `${target}.part`;
  try {
    const sum = await fetchWithRetry(`${baseUrl}/${file.remote}`, part, options);
    if (sum !== file.sha256) return `The AI voice model didn't download correctly (${file.name} is damaged). Try again.`;
    await fs.rename(part, target);
    return null;
  } finally {
    await fs.rm(part, { force: true }).catch(() => {});
  }
}

/**
 * Downloads `model` into `dir`. onProgress(0…1) by bytes. Resolves null when it's ready, or
 * { reason } in plain words. A stop (signal) rejects, leaving no .part file.
 */
export async function downloadModel(model, dir, { baseUrl = model.baseUrl, onProgress = () => {}, signal, stallMs = STALL_MS } = {}) {
  await fs.mkdir(dir, { recursive: true });
  const total = totalBytes(model);
  let done = 0;
  const onBytes = (n) => { done += n; onProgress(Math.min(1, Math.max(0, done / total))); };
  for (const file of model.files) {
    let reason;
    try {
      reason = await downloadFile(file, dir, baseUrl, { onBytes, signal, stallMs });
    } catch (err) {
      if (signal?.aborted) throw err;
      return { reason: NO_DOWNLOAD };
    }
    if (reason) return { reason };
  }
  await markChecked(dir, model);
  return null;
}
