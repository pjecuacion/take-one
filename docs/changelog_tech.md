# Changelog (technical)

## [0.2.0] - 2026-10-17

### Files
- **Shared:**
  - `src/shared/settings-look.js` (new): background, bubble, bubble place, with defaults and repair.
  - `src/shared/prompter-schema.js` (new).
  - `src/shared/settings-schema.js`: four formats (`landscape`, `portrait`, `square`, `feed`),
    new `background` / `bubble` / `bubblePlace` keys.
- **Renderer, media:** `mediapipe.js` (shared loader), `segmenter.js` (selfie segmenter, 256×144,
  synchronous per frame). `face-tracker.js` now uses the shared loader.
- **Renderer, scene:**
  - new: `person-mask.js`, `backdrop.js`, `camera-painter.js`, `bubble.js`, `bubble-painter.js`, `draw-crop.js`
  - `draw-scene.js` now takes painters `{ camera, overlay }`
  - `draw-laser.js` gains circle paths
  - `camera-fit.js` gains `square` and `feed` sizes
- **Renderer, UI and wiring:** `ui/look-panel.js`, `wiring/look-wiring.js`, plus a bubble
  pseudo-item in `overlays/actions.js` and `editor.js` (`getItems`). `drag.js` keeps the bubble square.
- **Teleprompter:**
  - main: `src/main/prompter-window.js`, `json-store.js` (`settings-store.js` now uses it)
  - preload: `src/preload/prompter-preload.cjs`
  - page: `src/renderer/prompter/*`
  - The record controller gets an `onTake` callback.
- **Assets:** `assets/models/selfie_segmenter_landscape.tflite`.

### API
- `window.takeOne.prompter.toggle()` and `.recording('start'|'stop')`.
- `window.prompter` in the teleprompter window: `load`, `save`, `openFile`, `setOpacity`, `close`, `onCommand`.
- New IPC channels: `prompter:toggle`, `prompter:recording`, `prompter:load`, `prompter:save`,
  `prompter:open-file`, `prompter:opacity`, `prompter:close`.

### Migration
- None needed. 0.1.x settings files gain the new keys with defaults when loaded.

## [0.1.1] - 2026-10-17

### Files
- **New:** `src/renderer/app-closing.js` (`closeSafely`).
- **Main process:**
  - `src/main/main.js`: `window-all-closed` listener that waits for finalizes.
  - `src/main/close-guard.js`: 10-minute limit after the page acknowledges.
  - `src/main/protocol.js` + `safe-path.js`: `resolveAppUrl` resolves each area inside its own folder;
    overlay images are served from `app://take-one/images/`.
  - `src/main/images.js`: returns same-origin image URLs.
  - `src/main/finalize.js`: `removeRaw()` never throws.
  - `src/main/recording-sink.js`: `abort(id)`.
  - `src/main/recovery.js`: `setAside()`.
  - `src/main/recording-ipc.js`: `rec:abort`, `rec:set-aside`.
- **Renderer:**
  - `media/media-session.js`: ended tracks count as missing; re-check on unlock; only the newest open wins.
  - `media/recorder.js`: `onRecorderError` after start; aborts the raw file on a failed start.
  - `recording/controller.js`: timer cleared after the start has finished; recorder errors → `failed`.
  - `recording/recovery-prompt.js`: keeps going after errors; Set aside.
  - `overlays/keys.js`: only text-like inputs block shortcuts.
  - `wiring/recording-wiring.js`: ignores repeated F9.
  - `media/compositor.js`: reports once if a frame can't be made, instead of stopping.
- **Tests:** `tests/bugs/BUG-001…013` (BUG-002 and BUG-004 to BUG-013 fail on 0.1.0 and pass
  now; BUG-001 was checked by hand before its fix; BUG-003 guards a new helper).

### API (`window.takeOne`)
- Added `recording.abort(id)` and `recording.setAside(rawPath)`.

### Migration
- Overlay image URLs changed from `app://images/…` to `app://take-one/images/…`. Settings saved
  by 0.1.0 with picture overlays would need re-adding (0.1.0 was never released to anyone).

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
