/*
 * Purpose: Take One is free and open source (MIT, R74). Keep the licence, the list of bundled
 *   parts and the installer settings in step, so every copy carries the right notices.
 * Expected: LICENSE is MIT with Prince's name; package.json says MIT and points at the public repo;
 *   THIRD-PARTY-NOTICES.md names every runtime dependency and both bundled models, and says where
 *   ffmpeg's source is; the installer puts LICENSE and the notices next to Take One.exe.
 * Related bug/lesson: none (0.9.2 open-source release).
 * Preconditions: none; reads files in the repo only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));

describe('open-source licence', () => {
  it('is MIT, in Prince\'s name', () => {
    const licence = read('LICENSE');
    expect(licence).toMatch(/^MIT License/);
    expect(licence).toContain('Copyright (c) 2026 Prince Ecuacion');
    expect(pkg.license).toBe('MIT');
    expect(pkg.repository?.url).toBe('https://github.com/pjecuacion/take-one.git');
  });

  it('lists every bundled part and model, with ffmpeg\'s source', () => {
    const notices = read('THIRD-PARTY-NOTICES.md');
    for (const dep of Object.keys(pkg.dependencies)) expect(notices).toContain(`\`${dep}\``);
    for (const model of fs.readdirSync(path.join(root, 'assets/models'))) expect(notices).toContain(model);
    expect(notices).toMatch(/GPL-3\.0/);
    expect(notices).toContain('https://github.com/FFmpeg/FFmpeg');
    expect(notices).toContain('Sidon');
  });

  it('installs the licence and notices next to the app', () => {
    const builder = read('electron-builder.yml');
    expect(builder).toMatch(/extraFiles:[\s\S]*from: LICENSE\s+to: LICENSE\.txt/);
    expect(builder).toMatch(/from: THIRD-PARTY-NOTICES\.md/);
  });
});
