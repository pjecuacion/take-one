// The keys that work while you're in any app: layouts, zoom to the mouse and scenes. Windows gives a
// key like this to one app at a time, so each is held only while it can be used.
import { keyProblem } from '../shared/key-names.js';

/** onPress(action) is called when one of the keys is pressed. */
export function createHotkeys({ shortcuts, onPress }) {
  const held = new Map(); // key → action

  /** Hold exactly these keys: [{ key, action }]. Answers the keys another app already has. */
  return function hold(wanted) {
    const next = new Map(wanted.filter(({ key }) => !keyProblem(key)).map(({ key, action }) => [key, action]));
    for (const key of [...held.keys()].filter((k) => !next.has(k))) {
      shortcuts.unregister(key);
      held.delete(key);
    }
    const taken = [];
    for (const [key, action] of next) {
      if (held.has(key) || shortcuts.register(key, () => onPress(held.get(key)))) held.set(key, action);
      else taken.push(key);
    }
    return taken;
  };
}
