/*
 * Purpose: the small safe JSON file used for teleprompter settings and window position.
 * Expected: no file → defaults; save/load and saveSync/load round-trip (repaired on the way);
 *   no temp file is left; a broken file is kept as .bad.json and the defaults are used.
 * Related bug/lesson: none.
 * Preconditions: writes only inside a fresh temp folder.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, expect, it } from 'vitest';
import { createJsonStore } from '../../src/main/json-store.js';
import { normalizePrompter } from '../../src/shared/prompter-schema.js';

let dir;
let file;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'takeone-json-'));
  file = path.join(dir, 'prompter.json');
});

it('no file → defaults', async () => expect(await createJsonStore(file, normalizePrompter).load()).toEqual(normalizePrompter()));
it('save then load round-trips, repaired', async () => {
  const store = createJsonStore(file, normalizePrompter);
  await store.save({ script: 'Hello', speed: 50 });
  expect(await store.load()).toMatchObject({ script: 'Hello', speed: 10 });
  expect(await fs.readdir(dir)).toEqual(['prompter.json']);
});
it('saveSync works too', async () => {
  const store = createJsonStore(file, normalizePrompter);
  store.saveSync({ fontSize: 60 });
  expect((await store.load()).fontSize).toBe(60);
});
it('a broken file is kept aside and the defaults are used', async () => {
  await fs.writeFile(file, '{ nope');
  expect(await createJsonStore(file, normalizePrompter).load()).toEqual(normalizePrompter());
  expect(await fs.readdir(dir)).toContain('prompter.bad.json');
});
