# Changelog (technical)

## [0.1.0] - 2026-10-17

### Files
- **Main process (`src/main/`):**
  - startup and window: `main.js`, `paths.js`, `protocol.js`, `close-guard.js`, `finalize-jobs.js`
  - IPC: `ipc.js`, `recording-ipc.js`, `image-ipc.js`
  - settings: `settings-store.js`
  - recording to disk: `recording-sink.js`, `finalize.js`, `ffmpeg.js`, `disk.js`, `recovery.js`
  - files: `images.js`, `safe-path.js`
- **Preload:** `src/preload/preload.cjs`, which exposes `window.takeOne`.
- **Shared:** `src/shared/` holds `settings-schema.js`, `file-names.js`, `ffmpeg-args.js`, `ffmpeg-info.js`.
- **Renderer (`src/renderer/`):**
  - `app.js` and `wiring/*` connect everything.
  - `media/*`: devices, media session, mic meter, compositor, recorder, formats, face tracker, auto-framer.
  - `scene/*`: camera fit, scene, shapes, text, laser, overlay dispatch, image cache, auto-frame maths.
  - `overlays/*`: model, actions, history, geometry, drag, keys, editor, selection layer.
  - `recording/*`: record state, countdown, controller, take messages, recovery prompt.
  - `ui/*`: panels, record bar, messages.
- **Build:** `electron-builder.yml`, `build/icon.png`, `scripts/make-icon.js`, `assets/models/blaze_face_short_range.tflite`.
- **Tests:**
  - `tests/unit/` (Vitest)
  - `tests/integration/*.node.test.js` (bundled ffmpeg)
  - `tests/integration/*.e2e.test.js` and `tests/regression/*.e2e.test.js` (Playwright + Electron, fake media)

### API (`window.takeOne`)
- `getInfo`
- `settings.load/save`
- `recording.begin/append/finish/checkFolder/listUnfinished/recover`
- `files.chooseFolder/show/play/openPrivacy`
- `images.pick`
- `app.onClosing/readyToQuit`

### Notes
- Recording pipeline:
  1. `MediaStreamTrackProcessor` (camera) → canvas compositor → `MediaStreamTrackGenerator`
  2. → `MediaRecorder` (`video/webm;codecs=h264,opus`, 12 Mbps, 1 s keyframes, 1 s timeslice)
  3. → chunks appended to `<folder>\.unfinished\<base>.raw.webm`
  4. → ffmpeg copies the video and converts the audio to AAC with `+faststart`
  5. → the result is probed and checked, then the raw file is deleted
- WebM is first because Chromium's MP4 recorder held data back until Stop (LESSON-003).
- Auto-frame uses `@mediapipe/tasks-vision` 1.0.1 served from `app://take-one/vendor/mediapipe/`;
  CSP allows `'wasm-unsafe-eval'`. Chromium's `FaceDetector` isn't implemented on Windows.
- Dependencies (exact):
  - electron 44.9.0
  - ffmpeg-static 5.3.0
  - @mediapipe/tasks-vision 1.0.1
  - vitest 5.0.5
  - @playwright/test 1.64.1
  - ffprobe-static 3.1.0
  - electron-builder 26.15.3

### Migration
- None (first release).
