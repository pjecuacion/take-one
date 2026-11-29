// How Take One was started: the full recorder, just the teleprompter (R52), or just the clean-up
// window with some files (R59).
import path from 'node:path';
import { accepts } from '../shared/file-cleanup-plan.js';

/** The "Take One Teleprompter" shortcut starts Take One with this. */
export const PROMPTER_ONLY_FLAG = '--teleprompter';

/** The "Take One Clean-up" shortcut (and Send to) starts Take One with this, then the files. */
export const CLEAN_UP_FLAG = '--clean-up';

/** argv: process.argv, or the arguments a second copy was started with. */
export function wantsPrompterOnly(argv) {
  return Array.isArray(argv) && argv.includes(PROMPTER_ONLY_FLAG);
}

const isFullPath = (arg) => typeof arg === 'string' && !arg.startsWith('-') && path.isAbsolute(arg);

const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

/**
 * The files to clean up in argv. With the flag (the clean-up shortcut and Send to), every full
 * path counts, so a file it can't clean is listed with the reason. Without it, only videos and
 * sound files count (dropped on the Take One shortcut). Never counted: Chromium's own switches,
 * Take One.exe (argv[0]) and appPath, the app folder Electron passes when run from source.
 * Positions don't matter: a second start gets its arguments reordered, switches first.
 */
export function filesToCleanUp(argv, appPath = null) {
  if (!Array.isArray(argv)) return [];
  const paths = argv.slice(1).filter((arg) => isFullPath(arg) && !(appPath && same(arg, appPath)));
  return argv.includes(CLEAN_UP_FLAG) ? paths : paths.filter(accepts);
}

/** The clean-up shortcut, or a video dropped on any Take One shortcut. */
export function wantsCleanUp(argv, appPath = null) {
  return Array.isArray(argv) && (argv.includes(CLEAN_UP_FLAG) || filesToCleanUp(argv, appPath).length > 0);
}
