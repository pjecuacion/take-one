// The clean-up list (R63): files waiting, being cleaned, saved or failed, cleaned one at a time.
// No page or IPC code here, so it's easy to test.
import { accepts, fileName } from '../../shared/file-cleanup-plan.js';

const NOT_ACCEPTED = 'Take One can only clean up videos and sound files.';
const isActive = (item) => item.state === 'waiting' || item.state === 'working';

export function createQueue() {
  let items = [];
  let nextId = 1;

  /** Adds files and returns the new items. A file already waiting or being cleaned isn't added twice. */
  function add(files) {
    const active = new Set(items.filter(isActive).map((item) => item.file.toLowerCase()));
    const added = [];
    for (const file of files) {
      if (typeof file !== 'string' || !file || active.has(file.toLowerCase())) continue;
      active.add(file.toLowerCase());
      const base = { id: nextId++, file, name: fileName(file), fraction: 0 };
      added.push(accepts(file) ? { ...base, state: 'waiting' } : { ...base, state: 'failed', reason: NOT_ACCEPTED });
    }
    items = [...items, ...added];
    return added;
  }

  /** The next file to clean, or null while one is being cleaned or none is waiting. */
  const next = () => (items.some((item) => item.state === 'working') ? null : items.find((item) => item.state === 'waiting') ?? null);

  function update(id, changes) {
    items = items.map((item) => (item.id === id ? { ...item, ...changes } : item));
    return items.find((item) => item.id === id);
  }

  const working = () => items.find((item) => item.state === 'working') ?? null;
  return { add, next, update, working, all: () => items };
}

/** What the row says about the file. */
export function statusText(item) {
  if (item.state === 'waiting') return 'Waiting…';
  if (item.state === 'working') {
    return item.fraction > 0 ? `Cleaning up… ${Math.floor(item.fraction * 100)}%` : 'Cleaning up…';
  }
  if (item.state === 'done') return `Saved as ${fileName(item.output)}`;
  return `Not cleaned: ${item.reason}`;
}
