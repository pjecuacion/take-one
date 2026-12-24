// Ctrl+Alt+K switches between Side by side and the bubble while you're in any app (R86). Windows
// gives a key like this to one app at a time, so it's held only while the layout can be used.
export const LAYOUT_KEY = 'Control+Alt+K';

export function createLayoutHotkey({ shortcuts, onPress }) {
  let held = false;
  return {
    /** Resolves to whether things are as asked: false means another app already has the key. */
    set(on) {
      if (on && !held) held = shortcuts.register(LAYOUT_KEY, onPress);
      else if (!on && held) {
        shortcuts.unregister(LAYOUT_KEY);
        held = false;
      }
      return held === Boolean(on);
    },
  };
}
