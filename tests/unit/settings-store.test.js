/*
 * Purpose: settings.json is read and written safely.
 * Expected: no file → defaults; save/load round-trips; no temp file left behind; a broken file is
 *   kept as settings.bad.json and the defaults are used.
 * Related bug/lesson: none.
 * Preconditions: writes only inside a fresh temp folder.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { createSettingsStore } from '../../src/main/settings-store.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

let dir;
beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-settings-')); });

it('no file → defaults', async () => {
  expect(await createSettingsStore(dir, 'C:/v').load()).toEqual(defaultSettings('C:/v'));
});
it('save then load round-trips', async () => {
  const store = createSettingsStore(dir, 'C:/v');
  await store.save({ ...defaultSettings('C:/v'), mirror: false, format: 'portrait' });
  expect(await store.load()).toMatchObject({ mirror: false, format: 'portrait' });
});
it('leaves no .tmp file behind', async () => {
  const store = createSettingsStore(dir, 'C:/v');
  await Promise.all([store.save(defaultSettings('C:/v')), store.save(defaultSettings('C:/v'))]);
  expect(await fs.readdir(dir)).toEqual(['settings.json']);
});
it('bad JSON → defaults, and settings.bad.json exists', async () => {
  await fs.writeFile(path.join(dir, 'settings.json'), '{ not json');
  expect(await createSettingsStore(dir, 'C:/v').load()).toEqual(defaultSettings('C:/v'));
  expect(await fs.readdir(dir)).toContain('settings.bad.json');
});
