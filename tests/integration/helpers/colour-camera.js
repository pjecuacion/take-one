// A camera picture with a red, a green and a blue third, to see which part of it shows.
import { expect } from '@playwright/test';
import { near } from './frames.js';

export const [RED, GREEN, BLUE] = [[200, 40, 40], [40, 160, 60], [40, 70, 200]];

/** Opens the camera again as a picture in three colours. */
export async function useColourCamera(page, at) {
  await page.evaluate((colours) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
    const ctx = canvas.getContext('2d');
    const draw = () => colours.forEach((c, i) => {
      ctx.fillStyle = `rgb(${c.join()})`;
      ctx.fillRect(i * 640, 0, 640, 1080);
    });
    draw();
    setInterval(draw, 33);
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => (c.video ? canvas.captureStream(30) : real(c));
  }, [RED, GREEN, BLUE]);
  const other = await page.locator('#camera-select option').evaluateAll((all) => all.find((o) => !o.selected && o.value)?.value);
  await page.selectOption('#camera-select', other);
  await expect.poll(() => shown(page, at)).toEqual('green');
}

/** The colour at a point (in 1920x1080) of the preview. */
export async function shown(page, at) {
  const rgb = await page.evaluate(({ x, y }) => [...document.querySelector('#output').getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3), at);
  return Object.entries({ red: RED, green: GREEN, blue: BLUE }).find(([, c]) => near(rgb, c))?.[0] ?? `other ${rgb}`;
}

/** Drags sideways by dx from a point of the preview. */
export async function dragOn(page, dx, from) {
  const box = await page.locator('#edit-layer').boundingBox();
  const k = box.width / 1920;
  await page.mouse.move(box.x + from.x * k, box.y + from.y * k);
  await page.mouse.down();
  await page.mouse.move(box.x + (from.x + dx) * k, box.y + from.y * k, { steps: 8 });
  await page.mouse.up();
}
