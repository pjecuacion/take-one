/*
 * Purpose: check what this Electron's Chromium can do, so an upgrade can't silently break recording.
 * Expected: at least one of our recording types is supported, and the camera frame APIs exist.
 *   The full table (plus FaceDetector for auto-frame) is attached to the test output.
 * Related bug/lesson: LESSON-001.
 * Preconditions: npm install done. Uses fake media and temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';

test('Electron can record one of our types and read camera frames', async () => {
  const { app, page } = await launchApp();
  const report = await page.evaluate(async () => {
    const m = await import('app://take-one/renderer/media/formats.js');
    return {
      chromium: navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1],
      types: m.RECORDING_TYPES.map((t) => [t.mimeType, MediaRecorder.isTypeSupported(t.mimeType)]),
      picked: m.pickRecordingType((t) => MediaRecorder.isTypeSupported(t)),
      frames: m.frameApiSupport(),
      faceDetector: typeof globalThis.FaceDetector === 'function',
    };
  });
  test.info().annotations.push({ type: 'capabilities', description: JSON.stringify(report) });
  console.log('capabilities', JSON.stringify(report, null, 2));
  expect(report.picked).not.toBeNull();
  expect(report.frames).toEqual({ processor: true, generator: true });
  await closeApp(app);
});
