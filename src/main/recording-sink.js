// Writes recording chunks straight to disk, into <folder>\.unfinished\<base>.raw.<ext>.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { rawName, takeName, uniqueName } from '../shared/file-names.js';

export function createRecordingSink(now = () => new Date()) {
  const open = new Map(); // id → { handle, rawPath, folder, base }

  function entry(id) {
    const found = open.get(id);
    if (!found) throw new Error(`Unknown recording ${id}`);
    return found;
  }

  return {
    async begin(folder, ext) {
      const dir = path.join(folder, '.unfinished');
      await fs.mkdir(dir, { recursive: true });
      const taken = (name) => {
        const base = name.replace(/\.mp4$/, '');
        return existsSync(path.join(folder, name)) || existsSync(path.join(dir, rawName(base, ext)));
      };
      const base = uniqueName(takeName(now()), 'mp4', taken).replace(/\.mp4$/, '');
      const rawPath = path.join(dir, rawName(base, ext));
      const handle = await fs.open(rawPath, 'wx');
      const id = randomUUID();
      open.set(id, { handle, rawPath, folder, base });
      return { id, base, rawPath };
    },

    async append(id, bytes) {
      await entry(id).handle.write(bytes);
    },

    async end(id) {
      const { handle, rawPath, folder, base } = entry(id);
      open.delete(id);
      await handle.sync().catch(() => {});
      await handle.close();
      return { rawPath, folder, base };
    },

    /** The recorder never started: close and remove the empty raw file (BUG-012). */
    async abort(id) {
      const { handle, rawPath } = entry(id);
      open.delete(id);
      await handle.close().catch(() => {});
      await fs.rm(rawPath, { force: true }).catch(() => {});
    },
  };
}
