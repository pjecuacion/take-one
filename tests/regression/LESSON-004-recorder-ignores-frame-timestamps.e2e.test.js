/*
 * Purpose: LESSON-004. Chromium's MediaRecorder times frames from a MediaStreamTrackGenerator by
 *   when they arrive, not by their own timestamps. The compositor relies on this: its frames can
 *   switch between the camera's clock and the 30 fps clock mid-take (e.g. when a screen ends).
 * Expected: 60 frames written about 33 ms apart, whose timestamps jump back 5 s halfway, record as
 *   about 2 s of evenly spaced frames that only go forward.
 * Related bug/lesson: LESSON-004.
 * Preconditions: the real app in test mode (for its Chromium), temp folder, bundled ffprobe.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from '../integration/helpers/launch.js';
import { frameTimes } from '../integration/helpers/probe.js';

test('a backwards jump in frame timestamps does not reach the file', async () => {
  const { app, page } = await launchApp();
  const base64 = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(320, 180);
    const ctx = canvas.getContext('2d');
    const generator = new MediaStreamTrackGenerator({ kind: 'video' });
    const writer = generator.writable.getWriter();
    const recorder = new MediaRecorder(new MediaStream([generator]), { mimeType: 'video/webm;codecs=h264' });
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.start(500);
    for (let i = 0; i < 60; i += 1) {
      ctx.fillStyle = `rgb(${i * 4}, 80, 160)`;
      ctx.fillRect(0, 0, 320, 180);
      const base = i < 30 ? 100_000_000 : 95_000_000; // microseconds: back 5 s halfway
      await writer.write(new VideoFrame(canvas, { timestamp: base + i * 33_333 }));
      await new Promise((resolve) => { setTimeout(resolve, 33); });
    }
    await new Promise((resolve) => { recorder.onstop = resolve; recorder.stop(); });
    const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    let text = '';
    for (const b of bytes) text += String.fromCharCode(b);
    return btoa(text);
  });
  await closeApp(app);

  const file = path.join(await makeTempDir('takeone-lesson4-'), 'jump.webm');
  await fs.writeFile(file, Buffer.from(base64, 'base64'));
  const times = await frameTimes(file);
  const steps = times.slice(1).map((t, i) => t - times[i]);
  expect(Math.min(...steps)).toBeGreaterThan(0); // only forward
  expect(times.at(-1) - times[0]).toBeGreaterThan(1.5); // about 2 s, not 7 s or less than 0
  expect(times.at(-1) - times[0]).toBeLessThan(3);
});
