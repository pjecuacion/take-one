// While you record, Windows runs Take One's processes before ordinary programs. Without it, a PC that
// is flat out (a render, a game) makes Take One wait its turn, and the video loses frames (BUG-037).
import os from 'node:os';

const RAISED = os.constants.priority.PRIORITY_ABOVE_NORMAL; // not High: the PC must stay usable
const CHECK_MS = 2000; // processes can start during a take, e.g. for a camera plugged in again

/**
 * pids(): the app's processes right now.
 * Returns { raise(), lower() }: call them when a take starts and ends. Neither ever throws.
 */
export function createTakePriority({ pids, get = os.getPriority, set = os.setPriority }) {
  const before = new Map(); // pid → the priority it had
  let timer = null;

  function raiseAll() {
    for (const pid of pids()) {
      try {
        const now = get(pid);
        if (now <= RAISED) continue; // a lower number goes first: already high enough
        set(pid, RAISED);
        if (!before.has(pid)) before.set(pid, now);
      } catch {
        // it has just closed, or Windows said no: the take goes on as it is
      }
    }
  }

  function lower() {
    clearInterval(timer);
    timer = null;
    for (const [pid, was] of before) {
      try {
        set(pid, was);
      } catch {
        // it has closed
      }
    }
    before.clear();
  }

  return {
    raise() {
      if (timer) return;
      raiseAll();
      timer = setInterval(raiseAll, CHECK_MS);
    },
    lower,
  };
}
