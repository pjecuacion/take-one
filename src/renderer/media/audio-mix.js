// Mixes the mic and the computer sound into one track (Web Audio), for screen recordings.
// The output track stays the same; set() just rewires what goes into it.

export function createAudioMix() {
  let ctx = null;
  let out = null;
  let inputs = [];

  return {
    /** Mix these tracks (nulls are skipped) and return the mixed track. */
    set(tracks) {
      if (!ctx) {
        ctx = new AudioContext({ sampleRate: 48000 });
        out = ctx.createMediaStreamDestination();
      }
      inputs.forEach((node) => node.disconnect());
      inputs = tracks.filter(Boolean).map((track) => {
        const node = ctx.createMediaStreamSource(new MediaStream([track]));
        node.connect(out);
        return node;
      });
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
