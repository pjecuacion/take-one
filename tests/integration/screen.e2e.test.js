/*
 * Purpose: screen + camera recording (R41–R49).
 * Expected:
 *   - the picker lists the screens/windows; choosing one shows it with the camera bubble, and a
 *     take is a 1920×1080 MP4 with sound (mic mixed with computer sound);
 *   - Screen only turns the camera off and still records a steady ~30 fps;
 *   - Screen + camera stays at ~30 fps when the camera slows down (dim room), and screen takes
 *     keep their frames while Take One is minimised;
 *   - a screen that goes away mid-take stops and saves the take; an unplugged camera in
 *     Screen + camera doesn't (the screen keeps recording, without the bubble);
 *   - Take One hides its windows from capture only in the screen modes;
 *   - with no screen chosen, Record asks you to choose one.
 * Related bug/lesson: none.
 * Preconditions: fake media with two fake cameras (the second plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { largestFrameGap, probeVideo } from './helpers/probe.js';
import { recordFor, startTake, waitForSaved } from './helpers/ui.js';

const TEST_SCREEN = { id: 'test:screen', name: 'Test screen' };
const screenReady = (page) => page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
const minimised = (app, on) => app.evaluate(({ BrowserWindow }, min) => {
  const win = BrowserWindow.getAllWindows()[0];
  if (min) win.minimize();
  else win.restore();
}, on);
const protectedNow = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isContentProtected());

test('pick a screen, see it with the camera bubble, record it with sound', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  await page.click('#source-screen-camera'); // first time: the picker opens by itself
  const card = page.locator('.source-card[data-id="test:screen"]');
  await expect(card).toBeVisible();
  await card.click();
  await screenReady(page);
  await expect(page.locator('#screen-name')).toHaveText('Test screen');
  expect(await page.evaluate(() => window.__takeOneTest.cameraOn())).toBe(true);
  expect(await page.evaluate(() => window.__takeOneTest.bubble())).toMatchObject({ id: 'camera' });
  const result = await recordFor(page, 2000);
  const info = await probeVideo(result.file);
  expect(info.video).toMatchObject({ codec: 'h264', width: 1920, height: 1080 });
  expect(info.audio).toMatchObject({ codec: 'aac' });
  await closeApp(app);
});

test('Screen only turns the camera off and records a steady picture', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen', screen: TEST_SCREEN } });
  await screenReady(page);
  expect(await page.evaluate(() => window.__takeOneTest.cameraOn())).toBe(false);
  const result = await recordFor(page, 3000);
  const info = await probeVideo(result.file, { countFrames: true });
  expect(info.video.frames).toBeGreaterThanOrEqual(Math.floor(0.75 * 30 * info.durationSec));
  expect(await largestFrameGap(result.file)).toBeLessThan(0.5);
  // picking a camera while in Screen only remembers it, but leaves the camera off
  await page.selectOption('#camera-select', { index: 1 });
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.getState().camera?.label)).toBe('fake_device_1');
  expect(await page.evaluate(() => window.__takeOneTest.cameraOn())).toBe(false);
  await page.click('#source-camera');
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.cameraTrack()?.label)).toBe('fake_device_1');
  await closeApp(app);
});

test('Screen + camera stays at 30 fps when the camera slows down', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen+camera', screen: TEST_SCREEN } });
  await screenReady(page);
  // Many webcams drop to 15 fps in a dim room; the screen must stay smooth anyway.
  await page.evaluate(() => window.__takeOneTest.cameraTrack().applyConstraints({ frameRate: { max: 15 } }));
  expect(await page.evaluate(() => window.__takeOneTest.cameraTrack().getSettings().frameRate)).toBeLessThanOrEqual(15);
  const result = await recordFor(page, 3000);
  const info = await probeVideo(result.file, { countFrames: true });
  expect(info.video.frames).toBeGreaterThanOrEqual(Math.floor(0.75 * 30 * info.durationSec));
  expect(await largestFrameGap(result.file)).toBeLessThan(0.5);
  await closeApp(app);
});

test('a screen take keeps its frames while Take One is minimised', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen', screen: TEST_SCREEN } });
  await screenReady(page);
  await startTake(page);
  await minimised(app, true);
  await page.waitForTimeout(4000);
  await minimised(app, false);
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  const info = await probeVideo(file, { countFrames: true });
  expect(info.durationSec).toBeGreaterThan(3.5);
  expect(info.video.frames).toBeGreaterThanOrEqual(Math.floor(0.75 * 30 * info.durationSec));
  expect(await largestFrameGap(file)).toBeLessThan(0.5);
  await closeApp(app);
});

test('a screen that goes away mid-take stops and saves it', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen+camera', screen: TEST_SCREEN } });
  await screenReady(page);
  await startTake(page);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const track = window.__takeOneTest.screenTrack();
    track.stop();
    track.dispatchEvent(new Event('ended'));
  });
  expect((await waitForSaved(page)).ok).toBe(true);
  await expect(page.locator('.message', { hasText: 'went away' }).first()).toBeVisible();
  await closeApp(app);
});

test('an unplugged camera in Screen + camera keeps the take going without the bubble', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen+camera', screen: TEST_SCREEN } });
  await screenReady(page);
  await startTake(page);
  await page.evaluate(() => {
    const track = window.__takeOneTest.cameraTrack();
    track.stop();
    track.dispatchEvent(new Event('ended'));
  });
  await expect(page.locator('.message', { hasText: 'still recording' }).first()).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__takeOneTest.phase())).toBe('recording');
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  const info = await probeVideo(file, { countFrames: true });
  expect(info.durationSec).toBeGreaterThan(1.5);
  expect(info.video.frames).toBeGreaterThanOrEqual(Math.floor(0.75 * 30 * info.durationSec));
  expect(await largestFrameGap(file)).toBeLessThan(0.5); // no freeze when the bubble goes
  await closeApp(app);
});

test('Take One hides itself from capture only in the screen modes', async () => {
  const { app, page } = await launchApp({ seedSettings: { source: 'screen+camera', screen: TEST_SCREEN } });
  await screenReady(page);
  await expect.poll(() => protectedNow(app)).toBe(true);
  await page.click('#source-camera');
  await expect.poll(() => protectedNow(app)).toBe(false);
  await closeApp(app);
});

test('with no screen chosen, Record asks you to choose one', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen+camera' } });
  await page.locator('.message', { hasText: 'Choose what to record' }).first().waitFor();
  await page.keyboard.press('F9');
  await expect(page.locator('.message', { hasText: 'Choose what to record first' })).toBeVisible();
  expect(await page.evaluate(() => window.__takeOneTest.phase())).toBe('idle');
  await closeApp(app);
});
