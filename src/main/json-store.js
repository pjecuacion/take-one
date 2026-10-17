// A small JSON file that is read with repair and written safely (temp file, then rename).
// A broken file is kept as <name>.bad.json and the defaults are used.
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

/** normalize(raw) must return a complete, valid value; normalize(undefined) gives the defaults. */
export function createJsonStore(file, normalize) {
  let queue = Promise.resolve();
  const badFile = file.replace(/\.json$/, '.bad.json');

  async function load() {
    let raw;
    try {
      raw = await fs.readFile(file, 'utf8');
    } catch {
      return normalize(undefined);
    }
    try {
      return normalize(JSON.parse(raw));
    } catch {
      await fs.rename(file, badFile).catch(() => {});
      return normalize(undefined);
    }
  }

  async function write(value) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(normalize(value), null, 2));
    await fs.rename(tmp, file);
  }

  return {
    load,
    /** Saves run one after another so two quick saves never race on the temp file. */
    save(value) {
      queue = queue.then(() => write(value), () => write(value));
      return queue;
    },
    /** For tiny values written while the app is closing, when there's no time to wait. */
    saveSync(value) {
      fsSync.mkdirSync(path.dirname(file), { recursive: true });
      fsSync.writeFileSync(`${file}.tmp`, JSON.stringify(normalize(value), null, 2));
      fsSync.renameSync(`${file}.tmp`, file);
    },
  };
}
