// Which recording type MediaRecorder should use, and which frame APIs this Chromium has.

/** Best first. Every type ends up as the same H.264 + AAC MP4 after the tidy-up. */
export const RECORDING_TYPES = [
  { mimeType: 'video/mp4;codecs=avc1.640028,mp4a.40.2', ext: 'mp4' },
  { mimeType: 'video/mp4;codecs=avc1.640028,opus', ext: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
];

export function pickRecordingType(isSupported) {
  return RECORDING_TYPES.find((type) => isSupported(type.mimeType)) ?? null;
}

export function frameApiSupport(scope = globalThis) {
  return {
    processor: typeof scope.MediaStreamTrackProcessor === 'function',
    generator: typeof scope.MediaStreamTrackGenerator === 'function',
  };
}
