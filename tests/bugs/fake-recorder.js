// A stand-in for the browser's MediaRecorder and MediaStream, for Node tests of the record flow.

export class FakeRecorder {
  static failStart = false;
  static last = null;

  constructor(stream, options) {
    this.stream = stream;
    this.options = options;
    this.state = 'inactive';
    FakeRecorder.last = this;
  }

  start() {
    if (FakeRecorder.failStart) {
      queueMicrotask(() => this.onerror?.({ error: new Error('encoder failed to start') }));
      return;
    }
    this.state = 'recording';
    queueMicrotask(() => this.onstart?.());
  }

  stop() {
    this.state = 'inactive';
    queueMicrotask(() => this.onstop?.());
  }
}

export function installFakes() {
  FakeRecorder.failStart = false;
  globalThis.MediaRecorder = FakeRecorder;
  globalThis.MediaStream = class {
    constructor(tracks) {
      this.tracks = tracks;
    }
  };
}

export function fakeApi(overrides = {}) {
  return {
    begin: async () => ({ id: 'r1', base: 'take' }),
    append: async () => {},
    finish: async () => ({ ok: true, file: 'C:/v/take.mp4' }),
    abort: async () => {},
    checkFolder: async () => ({ ok: true, freeBytes: 1e12, lowSpace: false }),
    ...overrides,
  };
}
