// Which camera bubble is in effect. In the screen modes the camera is always a bubble (Full counts
// as Circle) and has its own spot per shape; in Screen only there is no camera at all. Side by side
// makes it a tall box with a fixed place, and Just you fills the frame.
import { isJustYou, isSideBySide } from '../../shared/settings-layout.js';
import { isScreenSource } from '../../shared/settings-source.js';

/** { shape, key, place }: key is the settings field the bubble's position lives in. */
export function bubbleLayout(settings) {
  const screenMode = isScreenSource(settings.source);
  let { shape } = settings.bubble;
  if (screenMode && shape === 'full') shape = 'circle';
  if (settings.source === 'screen') shape = 'none';
  if (isSideBySide(settings)) shape = 'tall';
  if (isJustYou(settings)) shape = 'full';
  const key = screenMode ? 'screenBubblePlace' : 'bubblePlace';
  return { shape, key, place: settings[key][settings.format] };
}
