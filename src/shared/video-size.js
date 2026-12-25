// The sizes a video can be saved in (R135). Everything is placed on the same 1080p grid (see OUTPUT_SIZES);
// a bigger size only draws that grid with more pixels, so nothing moves.

const SIZES = {
  '1080p': { scale: 1, mbps: 12, lowSpaceGb: 2 },
  '1440p': { scale: 4 / 3, mbps: 20, lowSpaceGb: 4 },
  '4k': { scale: 2, mbps: 40, lowSpaceGb: 7 },
};

export const VIDEO_SIZES = Object.keys(SIZES);
export const DEFAULT_VIDEO_SIZE = '1080p';

const facts = (size) => SIZES[size] ?? SIZES[DEFAULT_VIDEO_SIZE];

/** How many times bigger than the 1080p grid the video is, in each direction. */
export const videoScale = (size) => facts(size).scale;

/** The most data a second of video may use. */
export const videoBitsPerSecond = (size) => facts(size).mbps * 1_000_000;

/** The most a minute of video takes on the disk, in MB (busy pictures get there; still ones take less). */
export const megabytesPerMinute = (size) => (facts(size).mbps * 60) / 8;

/** Under this many GB free, Take One asks before it records (R21): about 20 minutes of video. */
export const lowSpaceGb = (size) => facts(size).lowSpaceGb;
