/*
 * Purpose: how Take One knows it was started as just the teleprompter (R52), or as just the
 *   clean-up window with some files (R59).
 * Expected: the --teleprompter flag counts wherever it is in the arguments (Chromium may add its
 *   own switches around it); look-alikes and missing arguments don't count. The clean-up opens
 *   with its flag or with files. With the flag every full path counts (a wrong file is then
 *   listed with the reason); without it only full paths to videos and sound files count. The
 *   order doesn't matter, and the app's own folder never counts.
 * Related bug/lesson: none.
 * Preconditions: none (pure function).
 */
import { describe, expect, it } from 'vitest';
import {
  CLEAN_UP_FLAG, filesToCleanUp, PROMPTER_ONLY_FLAG, wantsCleanUp, wantsPrompterOnly,
} from '../../src/main/start-mode.js';

it('uses the flag the shortcut passes', () => expect(PROMPTER_ONLY_FLAG).toBe('--teleprompter'));

it('finds the flag anywhere in the arguments', () => {
  expect(wantsPrompterOnly(['C:/Take One/Take One.exe', '--teleprompter'])).toBe(true);
  expect(wantsPrompterOnly(['electron.exe', '--allow-file-access-from-files', '--teleprompter', '.'])).toBe(true);
});

it('starts the full app without it', () => {
  expect(wantsPrompterOnly(['C:/Take One/Take One.exe'])).toBe(false);
  expect(wantsPrompterOnly(['x.exe', 'teleprompter', '--teleprompter=1', '--Teleprompter'])).toBe(false);
});

it('copes with missing arguments', () => {
  expect(wantsPrompterOnly(undefined)).toBe(false);
  expect(wantsPrompterOnly([])).toBe(false);
});

describe('the clean-up window (R59)', () => {
  const exe = String.raw`C:\Users\me\AppData\Local\Programs\take-one\Take One.exe`;
  const a = String.raw`C:\Phone\a.mp4`;
  const memo = String.raw`D:\Voice memo.m4a`;

  it('uses the flag the clean-up shortcut and Send to pass', () => expect(CLEAN_UP_FLAG).toBe('--clean-up'));

  it('opens with the flag, with or without files', () => {
    expect(wantsCleanUp([exe, '--clean-up'])).toBe(true);
    expect(wantsCleanUp([exe, '--clean-up', a, String.raw`C:\Phone\b.MOV`])).toBe(true);
  });

  it('opens for a video dropped on any Take One shortcut', () => {
    expect(wantsCleanUp([exe, a])).toBe(true);
    expect(wantsCleanUp([exe])).toBe(false);
    expect(wantsCleanUp([exe, '--teleprompter'])).toBe(false);
    expect(wantsCleanUp(undefined)).toBe(false);
  });

  it('with the flag, takes every full path, so a wrong file can be listed with the reason', () => {
    const notes = String.raw`C:\notes.txt`;
    const argv = [exe, '--clean-up', a, 'relative.mp4', notes, '--some-chromium-switch', memo];
    expect(filesToCleanUp(argv)).toEqual([a, notes, memo]);
    expect(filesToCleanUp([exe, '--clean-up'])).toEqual([]);
  });

  it('works whatever the order (a second start gets switches first) and skips the app folder', () => {
    const root = String.raw`E:\Git\take-one`;
    const reordered = ['electron.exe', '--clean-up', '--allow-file-access-from-files', root, a];
    expect(filesToCleanUp(reordered, root)).toEqual([a]);
    expect(filesToCleanUp(reordered, String.raw`e:\git\TAKE-ONE`)).toEqual([a]); // Windows ignores case
    expect(wantsCleanUp(['electron.exe', root], root)).toBe(false);
  });

  it('without the flag, takes only full paths to videos and sound files', () => {
    expect(filesToCleanUp([exe, a, String.raw`C:\notes.txt`, 'relative.mp4', memo])).toEqual([a, memo]);
    expect(filesToCleanUp(null)).toEqual([]);
  });
});
