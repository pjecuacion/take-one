// Watches the tracks of a take. A camera, mic or screen that ends (unplugged, window closed) stops
// the take, except the camera while a screen is recorded: the screen is the main picture there,
// so only the bubble is lost and the take goes on.
import { isScreenSource } from '../../shared/settings-source.js';

const UNPLUGGED = {
  camera: 'Your camera was unplugged. We saved what was recorded.',
  mic: 'Your microphone was unplugged. We saved what was recorded.',
  screen: 'The screen or window you were recording went away. We saved what was recorded.',
};

/** onStop(message) stops the take; onBubbleLost() says the bubble is gone. Returns "stop watching". */
export function watchTracks({ state, session }, { onStop, onBubbleLost }) {
  const bubbleOnly = isScreenSource(state.get().source);
  const offs = [['camera', session.cameraTrack()], ['mic', session.micTrack()], ['screen', session.screenTrack?.()]]
    .filter(([, track]) => track)
    .map(([kind, track]) => {
      const onEnded = kind === 'camera' && bubbleOnly ? onBubbleLost : () => onStop(UNPLUGGED[kind]);
      track.addEventListener('ended', onEnded);
      return () => track.removeEventListener('ended', onEnded);
    });
  return () => offs.forEach((off) => off());
}
