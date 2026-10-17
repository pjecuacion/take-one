// Which recording type MediaRecorder should use, and which frame APIs this Chromium has.

/**
 * Best first. Every type ends up as the same H.264 + AAC MP4 after the tidy-up.
 * WebM + H.264 comes first because it streams to disk every second, so a crash loses at most a
 * second; Chromium's MP4 recorder held data back until Stop in our tests (LESSON-003).
 */
export const RECORDING_TYPES = [
  { mimeType: 'video/webm;codecs=h264,opus', ext: 'webm' },
  { mimeType: 'video/mp4;codecs=avc1.640028,mp4a.40.2', ext: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
];

/** One keyframe a second, so the finished MP4 is easy to scrub in an editor. */
export const KEYFRAME_INTERVAL_MS = 1000;

export function pickRecordingType(isSupported) {
  return RECORDING_TYPES.find((type) => isSupported(type.mimeType)) ?? null;
}

export function frameApiSupport(scope = globalThis) {
  return {
    processor: typeof scope.MediaStreamTrackProcessor === 'function',
    generator: typeof scope.MediaStreamTrackGenerator === 'function',
  };
}
