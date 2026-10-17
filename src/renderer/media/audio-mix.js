// Mixes the mic and the computer sound into one track (Web Audio), for screen recordings.
// Computer sound goes in at half level (−6 dB), so your voice stays on top and loud music or game
// sound doesn't clip. The output track stays the same; set() just rewires what goes into it.
export const COMPUTER_LEVEL = 0.5;

export function createAudioMix() {
  let ctx = null;
  let out = null;
  let inputs = [];

  function input(track, level) {
    const source = ctx.createMediaStreamSource(new MediaStream([track]));
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.connect(gain).connect(out);
    return [source, gain];
  }

  return {
    /** Mix { mic, computer } (either may be null) and return the mixed track. */
    set({ mic, computer }) {
      if (!ctx) {
        ctx = new AudioContext({ sampleRate: 48000 });
        out = ctx.createMediaStreamDestination();
      }
      inputs.forEach((node) => node.disconnect());
      inputs = [mic && input(mic, 1), computer && input(computer, COMPUTER_LEVEL)].filter(Boolean).flat();
      ctx.resume().catch(() => {});
      return out.stream.getAudioTracks()[0];
    },
    close() {
      inputs.forEach((node) => node.disconnect());
      inputs = [];
      ctx?.close().catch(() => {});
      ctx = null;
      out = null;
    },
  };
}
