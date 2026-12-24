// Swaps the "Test screen" for a 2560×1440 picture in four colours, one per corner, so a test can see
// which part of the screen is in the video.
export const CORNERS = { topLeft: [200, 40, 40], topRight: [40, 160, 60], bottomLeft: [40, 70, 200], bottomRight: [220, 180, 40] };

/** ended: hand over a screen that has already ended, as when Windows refuses the capture. */
export async function useColourScreen(page, { ended = false } = {}) {
  await page.evaluate(({ colours, over }) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 2560, height: 1440 });
    const ctx = canvas.getContext('2d');
    const draw = () => colours.forEach((c, i) => {
      ctx.fillStyle = `rgb(${c.join()})`;
      ctx.fillRect((i % 2) * 1280, Math.floor(i / 2) * 720, 1280, 720);
    });
    draw();
    setInterval(draw, 33);
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream(30);
      if (over) stream.getTracks().forEach((t) => t.stop());
      return stream;
    };
  }, { colours: Object.values(CORNERS), over: ended });
  await page.click('#screen-sound'); // opens the screen again
}
