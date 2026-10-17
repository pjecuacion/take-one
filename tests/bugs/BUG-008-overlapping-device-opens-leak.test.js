/*
 * Purpose: BUG-008. Picking cameras quickly in a row must not leave an old camera stream running.
 * Expected: when a slow open (camera B) finishes after a newer pick (camera A), B's stream is
 *   stopped at once and A stays the live camera.
 * Related bug/lesson: BUG-008 (the slow stream overwrote the newer one without stopping it).
 * Preconditions: fake navigator.mediaDevices; banners mocked (no DOM).
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { createState } from '../../src/renderer/state.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

vi.mock('../../src/renderer/ui/messages.js', () => ({ showMessage: vi.fn(), closeMessage: vi.fn() }));
const { createMediaSession } = await import('../../src/renderer/media/media-session.js');

const DEVICES = [
  { kind: 'videoinput', deviceId: 'a', label: 'Cam A' },
  { kind: 'videoinput', deviceId: 'b', label: 'Cam B' },
  { kind: 'audioinput', deviceId: 'm', label: 'Mic' },
];
let stopped;
let held; // id → release(), for opens we want to finish late

function fakeStream(id) {
  const track = { id, readyState: 'live', stop() { this.readyState = 'ended'; stopped.push(id); } };
  return { getTracks: () => [track], getVideoTracks: () => [track], getAudioTracks: () => [track] };
}

beforeEach(() => {
  stopped = [];
  held = {};
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        enumerateDevices: async () => DEVICES,
        getUserMedia: (c) => new Promise((resolve) => {
          const id = (c.video || c.audio).deviceId.exact;
          if (id === 'b') held.b = () => resolve(fakeStream('b'));
          else resolve(fakeStream(id));
        }),
        addEventListener() {},
        removeEventListener() {},
      },
    },
  });
});

it('a slow camera pick that loses to a newer one is stopped', async () => {
  const session = createMediaSession({ state: createState(defaultSettings('x'), () => {}), onStreams() {}, onDevices() {} });
  await session.start(); // opens Cam A and the mic
  const slowB = session.pick('camera', 'b');
  await session.pick('camera', 'a');
  held.b();
  await slowB;
  expect(stopped).toContain('b');
  expect(session.cameraTrack().id).toBe('a');
  expect(session.cameraTrack().readyState).toBe('live');
});
