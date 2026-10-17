/*
 * Purpose: the screen-recording sound mix (R44).
 * Expected: the mic goes in at full level and computer sound at half level (−6 dB), both reach
 *   the one mixed track; a missing input is skipped; set() again rewires instead of adding more.
 * Related bug/lesson: none (0.3.0 review: loud computer sound could drown the voice and clip).
 * Preconditions: stand-ins for AudioContext and MediaStream (Node has no Web Audio).
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { COMPUTER_LEVEL, createAudioMix } from '../../src/renderer/media/audio-mix.js';

class FakeNode {
  constructor(kind, track = null) {
    this.kind = kind;
    this.track = track;
    this.next = null;
    this.gain = { value: 1 };
  }

  connect(node) {
    this.next = node;
    return node;
  }

  disconnect() {
    this.next = null;
  }
}

let ctx = null;
class FakeContext {
  constructor() {
    ctx = this;
    this.sources = [];
    this.out = new FakeNode('out');
    this.out.stream = { getAudioTracks: () => ['mixed track'] };
  }

  createMediaStreamDestination() { return this.out; }

  createMediaStreamSource(stream) {
    const node = new FakeNode('source', stream.tracks[0]);
    this.sources.push(node);
    return node;
  }

  createGain() { return new FakeNode('gain'); }

  resume() { return Promise.resolve(); }

  close() { return Promise.resolve(); }
}

/** The level each track reaches the output with (null when it doesn't reach it). */
const levels = () => Object.fromEntries(ctx.sources.map((s) => [s.track, s.next?.next === ctx.out ? s.next.gain.value : null]));

beforeEach(() => {
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('MediaStream', class { constructor(tracks) { this.tracks = tracks; } });
});
afterEach(() => vi.unstubAllGlobals());

it('mixes the mic at full level and computer sound at half level', () => {
  const mix = createAudioMix();
  expect(mix.set({ mic: 'mic', computer: 'pc' })).toBe('mixed track');
  expect(COMPUTER_LEVEL).toBe(0.5);
  expect(levels()).toEqual({ mic: 1, pc: 0.5 });
});

it('skips a missing input and rewires on the next set()', () => {
  const mix = createAudioMix();
  mix.set({ mic: 'mic', computer: 'pc' });
  mix.set({ mic: null, computer: 'pc2' });
  expect(levels()).toEqual({ mic: null, pc: null, pc2: 0.5 });
});
