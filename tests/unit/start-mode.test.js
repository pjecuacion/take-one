/*
 * Purpose: how Take One knows it was started as just the teleprompter (R52).
 * Expected: the --teleprompter flag counts wherever it is in the arguments (Chromium may add its
 *   own switches around it); look-alikes and missing arguments don't count.
 * Related bug/lesson: none.
 * Preconditions: none (pure function).
 */
import { expect, it } from 'vitest';
import { PROMPTER_ONLY_FLAG, wantsPrompterOnly } from '../../src/main/start-mode.js';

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
