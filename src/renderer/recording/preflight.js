// The checks before a take: a folder that works, enough space (or "record anyway"), and
// something to record: a screen in the screen modes, else a camera. Each shows its own message.
import { isScreenSource } from '../../shared/settings-source.js';
import { lowSpaceGb } from '../../shared/video-size.js';
import * as say from './take-messages.js';

/** True when the source has its picture; otherwise shows why not and returns false. */
export function sourceReady({ state, session, chooseScreen }) {
  if (isScreenSource(state.get().source)) {
    if (session.screenTrack?.()) return true;
    say.showNoScreen(chooseScreen);
    return false;
  }
  if (session.cameraTrack()) return true;
  say.showNoCamera();
  return false;
}

/**
 * Resolves true when the take may start. The source check comes last, after waiting for a screen
 * that is still opening, so a take never starts on a screen that's about to be replaced (BUG-024).
 */
export async function preflight(checks, { lowSpaceOk, recordAnyway }) {
  const { state, session, api, chooseFolder } = checks;
  const check = await api.checkFolder(state.get().outputFolder);
  if (!check.ok) return say.showFolderProblem(chooseFolder), false;
  const neededGb = lowSpaceGb(state.get().videoSize);
  if (check.freeBytes < neededGb * 1024 ** 3 && !lowSpaceOk) return say.askLowSpace(recordAnyway, neededGb), false;
  await session.screenReady?.();
  if (!sourceReady(checks)) return false;
  if (!session.micTrack()) say.showNoMic();
  return true;
}
