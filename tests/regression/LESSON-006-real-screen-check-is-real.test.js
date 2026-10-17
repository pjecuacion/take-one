/*
 * Purpose: LESSON-006. A real-screen check (TAKEONE_REAL_SCREEN=1) must reach Take One's own
 *   getDisplayMedia() handler, not Chromium's fake picker.
 * Expected: with fake media, the "approve without asking" switch is on for normal tests and off
 *   for a real-screen check; the fake camera and mic stay on in both, so the real webcam is never used.
 * Related bug/lesson: LESSON-006.
 * Preconditions: none (a stand-in for app.commandLine; the environment is restored after each test).
 */
import { afterEach, expect, it } from 'vitest';
import { applySwitches } from '../../src/main/paths.js';

const saved = { ...process.env };
afterEach(() => { process.env = { ...saved }; });

function switchesWith(env) {
  Object.assign(process.env, env);
  const names = [];
  applySwitches({ commandLine: { appendSwitch: (name) => names.push(name) } });
  return names;
}

it('normal tests approve requests without asking', () => {
  delete process.env.TAKEONE_REAL_SCREEN;
  const names = switchesWith({ TAKEONE_FAKE_MEDIA: '1' });
  expect(names).toContain('use-fake-ui-for-media-stream');
  expect(names).toContain('use-fake-device-for-media-stream');
});

it("a real-screen check asks Take One's handler, with the fake camera and mic still on", () => {
  const names = switchesWith({ TAKEONE_FAKE_MEDIA: '1', TAKEONE_REAL_SCREEN: '1' });
  expect(names).not.toContain('use-fake-ui-for-media-stream');
  expect(names).toContain('use-fake-device-for-media-stream');
});
