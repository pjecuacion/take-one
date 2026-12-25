// Keys nobody presses, for the app's test copies: tests then never take Ctrl+1 and the like away from
// the person at this PC, and don't fail when their own Take One is open and has those keys.
const odd = (n) => `Control+Alt+Shift+F${n}`;

export const TEST_KEYS = {
  'layout-camera': odd(1), 'layout-side': odd(2), 'layout-bubble': odd(3), 'layout-next': odd(4), zoom: odd(5), ticker: odd(12),
};
export const SCENE_KEYS = [odd(6), odd(7), odd(10)];
export const SPARE_KEY = odd(11);
export const shown = (key) => key.replace('Control', 'Ctrl');
export const isHeld = (app, key) => app.evaluate(({ globalShortcut }, k) => globalShortcut.isRegistered(k), key);
