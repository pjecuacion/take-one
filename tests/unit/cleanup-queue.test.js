/*
 * Purpose: the clean-up window's list (R63): files are cleaned one at a time, in the order added.
 * Expected: a file already waiting or being cleaned isn't added twice (but can be added again
 *   once it's finished); files Take One can't clean are listed straight away with the reason;
 *   only one file is cleaned at a time; the row text says what's happening in plain words.
 * Related bug/lesson: none.
 * Preconditions: none (no page or IPC).
 */
import { expect, it } from 'vitest';
import { createQueue, statusText } from '../../src/renderer/cleanup/queue.js';

it('cleans files one at a time, in the order they were added', () => {
  const q = createQueue();
  q.add(['C:\\a.mp4', 'C:\\b.mp4']);
  const first = q.next();
  expect(first.name).toBe('a.mp4');
  q.update(first.id, { state: 'working' });
  expect(q.next()).toBeNull(); // one at a time
  q.update(first.id, { state: 'done', output: 'C:\\a (clean).mp4' });
  expect(q.next().name).toBe('b.mp4');
});

it('does not add a file twice while it is waiting or being cleaned', () => {
  const q = createQueue();
  expect(q.add(['C:\\a.mp4', 'c:\\A.MP4'])).toHaveLength(1);
  const [item] = q.all();
  q.update(item.id, { state: 'working' });
  expect(q.add(['C:\\a.mp4'])).toHaveLength(0);
  q.update(item.id, { state: 'done', output: 'C:\\a (clean).mp4' });
  expect(q.add(['C:\\a.mp4'])).toHaveLength(1); // again, on purpose: it makes "(clean) (2)"
});

it('lists files it cannot clean with the reason, and never cleans them', () => {
  const q = createQueue();
  const [item] = q.add(['C:\\notes.txt']);
  expect(item).toMatchObject({ state: 'failed', reason: expect.stringMatching(/only clean up videos/) });
  expect(q.next()).toBeNull();
  expect(q.add([null, '', 42])).toHaveLength(0);
});

it('says what is happening in plain words', () => {
  expect(statusText({ state: 'waiting' })).toBe('Waiting…');
  expect(statusText({ state: 'working', fraction: 0 })).toBe('Cleaning up…');
  expect(statusText({ state: 'working', fraction: 0.426 })).toBe('Cleaning up… 42%');
  expect(statusText({ state: 'done', output: 'C:\\Videos\\a (clean).mp4' })).toBe('Saved as a (clean).mp4');
  expect(statusText({ state: 'failed', reason: 'This file has no sound to clean up.' }))
    .toBe('Not cleaned: This file has no sound to clean up.');
});
