// Where the mouse is on the recorded monitor, for zoom to the mouse (0.15.0). Only watched while zoomed.
const EVERY_MS = 33;

/** screen: Electron's screen module. send({ x, y }): 0…1 of the monitor's width and height. */
export function createCursorWatch({ screen, send }) {
  let timer = null;

  /** null while the mouse is on another monitor, or when the monitor is gone. */
  function where(displayId) {
    const display = screen.getAllDisplays().find((d) => String(d.id) === String(displayId));
    if (!display) return null;
    // Both are in Windows' scaled units, so 125% or 150% makes no difference.
    const { x, y, width, height } = display.bounds;
    const mouse = screen.getCursorScreenPoint();
    const at = { x: (mouse.x - x) / width, y: (mouse.y - y) / height };
    return at.x >= 0 && at.x <= 1 && at.y >= 0 && at.y <= 1 ? at : null;
  }

  /** Watch this monitor (null: stop). Answers where the mouse is now. */
  return function watch(displayId) {
    clearInterval(timer);
    timer = null;
    if (!displayId) return null;
    timer = setInterval(() => {
      const at = where(displayId);
      if (at) send(at);
    }, EVERY_MS);
    return where(displayId);
  };
}
