// Connects the Layout panel and the Ctrl+Alt+K key, which works from any app and during a take.
import { canSideBySide } from '../../shared/settings-layout.js';
import { mountLayoutPanel } from '../ui/layout-panel.js';
import { closeMessage, showMessage } from '../ui/messages.js';
import { pickPicture } from './pick-picture.js';

export function wireLayout({ state }) {
  mountLayoutPanel(state, { pickPicture });

  window.takeOne.layout.onToggle(() => state.update((s) => {
    if (!canSideBySide(s)) return s;
    return { ...s, layout: { ...s.layout, mode: s.layout.mode === 'side' ? 'bubble' : 'side' } };
  }));

  let wanted = null;
  async function holdKey(s) {
    const on = canSideBySide(s);
    if (on === wanted) return;
    wanted = on;
    const ok = await window.takeOne.layout.holdKey(on);
    if (on !== wanted) return; // changed again meanwhile
    if (on && !ok) {
      showMessage({
        title: 'Ctrl+Alt+K is used by another app', key: 'layout-key', tone: 'warn',
        detail: 'Switch layouts with the Bubble and Side by side buttons instead.',
      });
    } else closeMessage('layout-key');
  }
  state.subscribe(holdKey);
  holdKey(state.get());
}
