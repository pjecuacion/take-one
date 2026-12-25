/*
 * Purpose: the question about free space before a take, for every video size (R21, R139).
 * Expected: under 2 GB free in 1080p and under 7 GB in 4K it asks; "Record anyway" goes ahead.
 * Related bug/lesson: none.
 * Preconditions: none (the message is a stand-in).
 */
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('../../src/renderer/recording/take-messages.js', () => ({ askLowSpace: vi.fn(), showNoMic: vi.fn() }));
const { askLowSpace } = await import('../../src/renderer/recording/take-messages.js');
const { preflight } = await import('../../src/renderer/recording/preflight.js');

const GB = 1024 ** 3;
const ready = (videoSize, freeBytes, lowSpaceOk = false) => preflight({
  state: { get: () => ({ videoSize, source: 'camera', outputFolder: 'C:/v' }) },
  session: { cameraTrack: () => ({}), micTrack: () => ({}) },
  api: { checkFolder: async () => ({ ok: true, freeBytes }) },
}, { lowSpaceOk, recordAnyway: () => {} });

beforeEach(() => askLowSpace.mockClear());

it('asks under 2 GB in 1080p', async () => {
  expect(await ready('1080p', 2 * GB)).toBe(true);
  expect(await ready('1080p', 2 * GB - 1)).toBe(false);
  expect(askLowSpace).toHaveBeenCalledWith(expect.any(Function), 2);
});
it('asks under 7 GB in 4K', async () => {
  expect(await ready('4k', 7 * GB)).toBe(true);
  expect(await ready('4k', 6 * GB)).toBe(false);
  expect(askLowSpace).toHaveBeenCalledWith(expect.any(Function), 7);
});
it('"Record anyway" goes ahead', async () => expect(await ready('4k', GB, true)).toBe(true));
