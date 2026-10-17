// Turns Electron's capture sources into what the picker shows: screens first, then windows,
// without Take One's own windows.
export const OWN_TITLES = ['Take One', 'Teleprompter'];

const thumbnailOf = (s) => (typeof s.thumbnail === 'string' ? s.thumbnail : s.thumbnail?.toDataURL?.() ?? '');

export function toSourceList(sources, ownTitles = OWN_TITLES) {
  return sources
    .filter((s) => !ownTitles.includes(s.name))
    .map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.id.startsWith('screen:') ? 'screen' : 'window',
      thumbnail: thumbnailOf(s),
    }))
    .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'screen' ? -1 : 1));
}
