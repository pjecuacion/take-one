// Live mic level for the level bar.

export function levelFromSamples(samples) {
  let peak = 0;
  let sum = 0;
  for (const s of samples) {
    const a = Math.abs(s);
    if (a > peak) peak = a;
    sum += s * s;
  }
  const rms = samples.length ? Math.sqrt(sum / samples.length) : 0;
  const peakDb = peak > 0 ? Math.max(-100, 20 * Math.log10(peak)) : -100;
  return { rms, peakDb, clipping: peakDb > -1 };
}

/** Bar width in percent: -60 dB (silence) → 0%, 0 dB (full scale) → 100%. */
export function levelPercent(peakDb) {
  return Math.min(100, Math.max(0, ((peakDb + 60) / 60) * 100));
}

export function createMicMeter(stream, onLevel) {
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);
  const buffer = new Float32Array(analyser.fftSize);
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(buffer);
    onLevel(levelFromSamples(buffer));
  }, 50);
  return {
    stop() {
      clearInterval(timer);
      source.disconnect();
      ctx.close().catch(() => {});
    },
  };
}
