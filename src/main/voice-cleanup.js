// The voice clean-up's measuring pass (R55–R57): how loud the take is after the voice steps, so the
// tidy-up can bring it to −14 LUFS. The recipe itself is in shared/voice-chain.js.
import { finalFilter, loudnessGainDb, measureFilter, normalizeVoiceMode, parseIntegratedLufs } from '../shared/voice-chain.js';
import { runFfmpeg } from './ffmpeg.js';

/** The gain in dB for `mode`, or null if the take couldn't be measured. */
export async function measureGainDb(rawPath, mode, run = runFfmpeg) {
  const args = ['-hide_banner', '-nostdin', '-nostats', '-i', rawPath, '-vn', '-af', measureFilter(mode), '-f', 'null', '-'];
  const { code, stderr } = await run(args);
  return code === 0 ? loudnessGainDb(parseIntegratedLufs(stderr)) : null;
}

/** The tidy-up's audio filter for this take, or null (clean-up off, or no sound to clean). */
export async function cleanUpFilter(rawPath, rawInfo, voice) {
  const mode = normalizeVoiceMode(voice);
  if (mode === 'off' || !rawInfo.audio) return null;
  const gainDb = await measureGainDb(rawPath, mode).catch(() => null);
  return finalFilter(mode, gainDb);
}
