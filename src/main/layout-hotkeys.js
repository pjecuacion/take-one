// The keys that switch layouts while you're in any app (R86, R88). Windows gives a key like this to
// one app at a time, so they're held only while the layouts can be used.
export const LAYOUT_KEYS = [
  { key: 'Control+Alt+J', label: 'Ctrl+Alt+J', action: 'just-you' },
  { key: 'Control+Alt+K', label: 'Ctrl+Alt+K', action: 'side-bubble' },
];

/** onPress(action) is called when one of the keys is pressed. */
export function createLayoutHotkeys({ shortcuts, onPress }) {
  const held = new Set();
  return {
    /** Take the keys, or give them back. Answers the keys (labels) another app already has. */
    set(on) {
      for (const { key, action } of LAYOUT_KEYS) {
        if (on && !held.has(key) && shortcuts.register(key, () => onPress(action))) held.add(key);
        else if (!on && held.delete(key)) shortcuts.unregister(key);
      }
      return on ? LAYOUT_KEYS.filter(({ key }) => !held.has(key)).map(({ label }) => label) : [];
    },
  };
}
