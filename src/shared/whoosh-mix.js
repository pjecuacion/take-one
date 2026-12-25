// The ffmpeg part that puts the whooshes under a take's sound. They go in after the voice clean-up, which
// would take them for noise.
import { LIMITER } from './voice-chain.js';
import { WHOOSH_RATE } from './whoosh.js';

/** How ffmpeg reads the file whoosh-track.js writes. */
export const whooshInput = (file) => ['-f', 's16le', '-ar', String(WHOOSH_RATE), '-ac', '1', '-i', file];

/**
 * voiceFilter: the clean-up, or null. hasAudio: false for a take without a mic, where the whooshes are the
 * only sound, as long as the picture (durationSec). Gaps in the recorded sound are filled with silence and
 * it starts at 0, so everything stays in time with the picture. The limiter stops peaks adding up too high.
 */
export function whooshGraph({ voiceFilter, hasAudio, durationSec }) {
  if (!hasAudio) return `[1:a]apad${durationSec ? `=whole_dur=${durationSec}` : ''}[a]`;
  const voice = [voiceFilter, `aresample=${WHOOSH_RATE}:async=1:first_pts=0`, 'aformat=channel_layouts=stereo'];
  return [
    `[0:a]${voice.filter(Boolean).join(',')}[voice]`,
    '[1:a]aformat=channel_layouts=stereo[whoosh]',
    `[voice][whoosh]amix=inputs=2:duration=first:normalize=0,${LIMITER}[a]`,
  ].join(';');
}
