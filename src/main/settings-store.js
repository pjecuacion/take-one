// Reads and writes settings.json safely: write a temp file, then rename it over the real one.
import fs from 'node:fs/promises';
import path from 'node:path';
import { defaultSettings, normalizeSettings } from '../shared/settings-schema.js';

export function createSettingsStore(dir, outputFolder) {
  const file = path.join(dir, 'settings.json');
  let queue = Promise.resolve();

  async function load() {
    let raw;
    try {
      raw = await fs.readFile(file, 'utf8');
    } catch {
      return defaultSettings(outputFolder);
    }
    try {
      return normalizeSettings(JSON.parse(raw), outputFolder);
    } catch {
      await fs.rename(file, path.join(dir, 'settings.bad.json')).catch(() => {});
      return defaultSettings(outputFolder);
    }
  }

  async function write(settings) {
    await fs.mkdir(dir, { recursive: true });
    const tmp = `${file}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(normalizeSettings(settings, outputFolder), null, 2));
    await fs.rename(tmp, file);
  }

  /** Saves run one after another so two quick saves never race on the temp file. */
  function save(settings) {
    queue = queue.then(() => write(settings), () => write(settings));
    return queue;
  }

  return { load, save };
}
