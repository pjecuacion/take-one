// Undo/redo for overlay changes. Snapshots are immutable overlay lists.

export function createHistory(limit = 100) {
  let past = [];
  let future = [];
  return {
    push(snapshot) {
      past = [...past, snapshot].slice(-limit);
      future = [];
    },
    /** Returns the list to go back to, or null. `current` becomes redo-able. */
    undo(current) {
      if (!past.length) return null;
      const previous = past[past.length - 1];
      past = past.slice(0, -1);
      future = [...future, current];
      return previous;
    },
    redo(current) {
      if (!future.length) return null;
      const next = future[future.length - 1];
      future = future.slice(0, -1);
      past = [...past, current];
      return next;
    },
    clear() {
      past = [];
      future = [];
    },
  };
}
