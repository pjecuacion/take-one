// Loads each overlay image once and remembers which ones failed to load.

export function createImageCache(onChange = () => {}) {
  const entries = new Map(); // src → { img, state: 'loading' | 'ready' | 'broken' }

  function load(src) {
    const img = new Image();
    const entry = { img, state: 'loading' };
    entries.set(src, entry);
    img.onload = () => {
      entry.state = 'ready';
      onChange();
    };
    img.onerror = () => {
      entry.state = 'broken';
      onChange();
    };
    img.src = src;
    return entry;
  }

  return {
    /** The image when ready; null while loading or when broken (nothing is drawn). */
    get(src) {
      if (!src) return null;
      const entry = entries.get(src) ?? load(src);
      return entry.state === 'ready' ? entry.img : null;
    },
    isBroken(src) {
      if (!src) return true;
      if (!entries.has(src)) load(src);
      return entries.get(src).state === 'broken';
    },
  };
}
