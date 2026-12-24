// Turns Electron's capture sources into what the picker shows (screens first, then windows,
// without Take One's own windows), and decides what to answer the page's getDisplayMedia() with.

/** "window:123:0" → "window:123": the capture list and getMediaSourceId() can differ after that. */
const windowKey = (id) => String(id).split(':').slice(0, 2).join(':');

function thumbnailOf(s) {
  if (typeof s.thumbnail === 'string') return s.thumbnail;
  if (!s.thumbnail || s.thumbnail.isEmpty?.()) return ''; // thumbnails were skipped
  return s.thumbnail.toDataURL();
}

/** ownIds: media source ids of Take One's windows (BUG-030: by id, not by title). */
export function toSourceList(sources, ownIds = []) {
  const own = new Set(ownIds.map(windowKey));
  return sources
    .filter((s) => !own.has(windowKey(s.id)))
    .map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.id.startsWith('screen:') ? 'screen' : 'window',
      thumbnail: thumbnailOf(s),
      displayId: s.display_id || null, // which monitor; windows have none
    }))
    .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'screen' ? -1 : 1));
}

/**
 * The answer to getDisplayMedia(): the chosen source, plus computer sound when it's on and was
 * asked for. Anything else, a failure included, answers null: Electron's documented "no", so the
 * page is never left waiting and never gets something it didn't choose (BUG-029).
 */
export async function displayMediaAnswer(listSources, chosen, audioRequested) {
  try {
    const source = (await listSources()).find((s) => s.id === chosen.id);
    if (!source) return null;
    return chosen.sound && audioRequested ? { video: source, audio: 'loopback' } : { video: source };
  } catch {
    return null;
  }
}
