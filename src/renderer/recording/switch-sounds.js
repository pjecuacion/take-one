// Remembers when the layout changed during a take, so the whooshes can be added to the saved video. They
// aren't played while you record: the mic would pick them up from the speakers and they'd be in it twice.
const MIN_GAP_SEC = 0.2; // two keys pressed at once give one whoosh

export function createSwitchSounds(state, now = () => performance.now()) {
  let startedAt = null;
  let sounds = [];
  return {
    begin() {
      startedAt = now();
      sounds = [];
    },
    /** The layout starts to move. Does nothing outside a take or with the whoosh off. */
    note() {
      const { sound, volume } = state.get().whoosh;
      if (startedAt === null || sound === 'off') return;
      const atSec = (now() - startedAt) / 1000;
      if (sounds.length && atSec - sounds.at(-1).atSec < MIN_GAP_SEC) return;
      sounds.push({ atSec, sound, volume });
    },
    /** The take is over: its whooshes. */
    end() {
      startedAt = null;
      return sounds;
    },
  };
}
