// The line under the 4K switch: what the camera really sends (R134).

/** size: { width, height } of the open camera, or null. Returns '' when there's nothing to say. */
export function cameraSizeNote(in4k, size) {
  if (!in4k || !size?.width || !size?.height) return '';
  const sent = `${size.width} × ${size.height}`;
  if (size.width * size.height >= 3840 * 2160) return `Getting ${sent} from the camera. The video stays 1080p.`;
  return `The camera sends ${sent}, not 4K. If it goes through another app, such as YoloCam, look for a 4K setting there.`;
}
