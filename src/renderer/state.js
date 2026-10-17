// App state: one immutable settings object, change events, and a delayed save.

export function createState(initial, save, delayMs = 500) {
  let current = initial;
  let timer = null;
  const subscribers = new Set();

  function scheduleSave() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      save(current);
    }, delayMs);
  }

  return {
    get: () => current,
    update(change) {
      const next = change(current);
      if (next === current) return;
      current = next;
      subscribers.forEach((fn) => fn(current));
      scheduleSave();
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    flush() {
      clearTimeout(timer);
      timer = null;
      return save(current);
    },
  };
}

/** Shallow-merge helper: state.update(patch({ mirror: false })). */
export const patch = (changes) => (s) => ({ ...s, ...changes });
