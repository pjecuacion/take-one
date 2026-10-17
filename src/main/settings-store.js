// The app's settings.json: read with repair, written safely (see json-store.js).
import path from 'node:path';
import { normalizeSettings } from '../shared/settings-schema.js';
import { createJsonStore } from './json-store.js';

export function createSettingsStore(dir, outputFolder) {
  const store = createJsonStore(path.join(dir, 'settings.json'), (raw) => normalizeSettings(raw, outputFolder));
  return { load: store.load, save: store.save };
}
