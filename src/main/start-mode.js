// How Take One was started: the full recorder, or just the teleprompter (R52).

/** The "Take One Teleprompter" shortcut starts Take One with this. */
export const PROMPTER_ONLY_FLAG = '--teleprompter';

/** argv: process.argv, or the arguments a second copy was started with. */
export function wantsPrompterOnly(argv) {
  return Array.isArray(argv) && argv.includes(PROMPTER_ONLY_FLAG);
}
