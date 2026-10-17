// Reads duration and stream info from `ffmpeg -i <file>` output (printed on stderr).

const DURATION = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/;
const VIDEO = /Stream #\d+:\d+[^:\n]*: Video: (\w+)[^\n]*?, (\d{2,5})x(\d{2,5})/;
const AUDIO = /Stream #\d+:\d+[^:\n]*: Audio: (\w+)/;

export function parseFfmpegInfo(stderr) {
  const d = DURATION.exec(stderr);
  const v = VIDEO.exec(stderr);
  const a = AUDIO.exec(stderr);
  return {
    durationSec: d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + parseFloat(d[3]) : null,
    video: v ? { codec: v[1], width: Number(v[2]), height: Number(v[3]) } : null,
    audio: a ? { codec: a[1] } : null,
  };
}
