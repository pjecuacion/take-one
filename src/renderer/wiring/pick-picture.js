// Opens the file picker for a picture. Resolves to its address in Take One, or null.
import { showMessage } from '../ui/messages.js';

export async function pickPicture() {
  try {
    const picked = await window.takeOne.images.pick();
    return picked?.src ?? null;
  } catch (err) {
    showMessage({
      title: "That picture can't be used",
      detail: /unsupported/.test(err.message) ? 'Use a PNG, JPG or WebP file.' : err.message,
      tone: 'error', timeoutMs: 10_000,
    });
    return null;
  }
}
