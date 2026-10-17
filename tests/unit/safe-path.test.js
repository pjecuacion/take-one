/*
 * Purpose: path checks that stop the page from reaching files outside allowed folders.
 * Expected: paths inside the root resolve; escapes, the root itself and wrong names are refused.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isUnfinishedRaw, isVideoFile, resolveInside } from '../../src/main/safe-path.js';

describe('resolveInside', () => {
  it('resolves a file inside the root', () => {
    expect(resolveInside('C:/root', 'renderer/app.js')).toBe(path.resolve('C:/root/renderer/app.js'));
  });
  it('refuses to escape the root', () => expect(resolveInside('C:/root', '../secret.txt')).toBeNull());
  it('refuses the root itself', () => expect(resolveInside('C:/root', '')).toBeNull());
});

describe('file name checks', () => {
  it('knows unfinished raw files', () => {
    expect(isUnfinishedRaw('C:/v/.unfinished/a.raw.mp4')).toBe(true);
    expect(isUnfinishedRaw('C:/v/.unfinished/a.raw.webm')).toBe(true);
    expect(isUnfinishedRaw('C:/v/a.raw.mp4')).toBe(false);
    expect(isUnfinishedRaw('C:/v/.unfinished/a.mp4')).toBe(false);
  });
  it('knows finished video files', () => {
    expect(isVideoFile('C:/v/take.mp4')).toBe(true);
    expect(isVideoFile('C:/v/notes.txt')).toBe(false);
    expect(isVideoFile('take.mp4')).toBe(false);
  });
});
