/*
 * Purpose: BUG-029. The main process must always answer the page's getDisplayMedia() request.
 * Expected: the chosen source is given (with computer sound only when it's on and was asked for);
 *   an unknown id or a failure while listing sources answers null (Electron's documented "no")
 *   instead of never answering.
 * Related bug/lesson: BUG-029 (a failed source list left getDisplayMedia() waiting forever).
 * Preconditions: none (pure function with fake sources).
 */
import { expect, it } from 'vitest';
import { displayMediaAnswer } from '../../src/main/source-list.js';

const screen = { id: 'screen:0:0', name: 'Screen 1' };
const list = async () => [screen, { id: 'window:7:0', name: 'Notes' }];

it('gives the chosen source, with computer sound only when on and asked for', async () => {
  expect(await displayMediaAnswer(list, { id: 'screen:0:0', sound: true }, true)).toEqual({ video: screen, audio: 'loopback' });
  expect(await displayMediaAnswer(list, { id: 'screen:0:0', sound: false }, true)).toEqual({ video: screen });
  expect(await displayMediaAnswer(list, { id: 'screen:0:0', sound: true }, false)).toEqual({ video: screen });
});

it('says no (null) for an unknown source', async () => {
  expect(await displayMediaAnswer(list, { id: 'window:99:0', sound: true }, true)).toBeNull();
  expect(await displayMediaAnswer(list, { id: null, sound: true }, true)).toBeNull();
});

it('says no (null) when listing the sources fails, instead of never answering', async () => {
  const broken = async () => { throw new Error('capture service crashed'); };
  expect(await displayMediaAnswer(broken, { id: 'screen:0:0', sound: true }, true)).toBeNull();
});
