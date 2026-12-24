// Connects the Layout panel and its keys, which work from any app and during a take: one for each
// layout (Ctrl+1, 2 and 3 at first), and one that goes to the next (Ctrl+Alt+K).
import { canSideBySide, LAYOUT_MODES } from '../../shared/settings-layout.js';
import { mountFixedKey } from '../ui/key-field.js';
import { mountLayoutPanel } from '../ui/layout-panel.js';
import { pickPicture } from './pick-picture.js';

const nextOf = (mode) => LAYOUT_MODES[(LAYOUT_MODES.indexOf(mode) + 1) % LAYOUT_MODES.length];
/** What each key does: from the layout you have to the one you get. */
const TARGETS = {
  ...Object.fromEntries(LAYOUT_MODES.map((mode) => [`layout-${mode}`, () => mode])),
  'layout-next': nextOf,
};

export function wireLayout({ state, keys }) {
  mountLayoutPanel(state, { pickPicture });

  for (const [action, target] of Object.entries(TARGETS)) {
    keys.handle(action, () => state.update((s) => (
      canSideBySide(s) ? { ...s, layout: { ...s.layout, mode: target(s.layout.mode) } } : s
    )));
    mountFixedKey({ state, keys, action });
  }

  const follow = (s) => keys.setUsable(Object.keys(TARGETS), canSideBySide(s));
  state.subscribe(follow);
  follow(state.get());
}
