# Take One 0.1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Take One, a small Windows webcam recorder: pick camera and mic, place live overlays, record a ready-to-edit MP4.

**Architecture:** An Electron app. One output-size canvas is drawn for every camera frame (camera +
overlays). It is both the preview and the recorded video track; the editing UI sits on a separate
layer. MediaRecorder chunks go to disk every second through the main process. At Stop, the bundled
ffmpeg tidies the raw file into an MP4 and checks it before the raw file is deleted.

**Tech Stack:**
- Electron 44.9.0, plain JavaScript ES modules (no bundler, no UI framework)
- ffmpeg-static 5.3.0
- Vitest 5.0.5 and Playwright 1.64.1 (`_electron`), with ffprobe-static 3.1.0 for tests only
- electron-builder 26.15.3

**Spec:** `docs/requirements.md`. R1–R29 below refer to it.

**Status:** built 2026-10-17 (Prince approved the plan; Native execution). Waiting on Prince's real-hardware checklist. See Review at the end.
**Board card:** [Build Take One](https://app.notion.com/p/3fca4069a23d81d1930ae97e5865778e). Move it to In progress when building starts.
**Plan location:** this file, per Prince's rules. That overrides the skill's default folder.

## Scope, non-goals, testing
- **Scope:** everything in spec §2.1–2.4 (R1–R29).
- **Non-goals:** spec §2.5. No editing or trimming, timeline, screen capture, multi-camera, scenes,
  streaming, filters, pause, Mac/Linux builds or auto-update.
- **How it's tested:**
  - **Unit tests** (Vitest, `tests/unit/`): every pure module, with a mocked clock.
  - **Node integration tests** (`tests/integration/*.node.test.js`): use the real bundled ffmpeg.
  - **End-to-end tests** (`tests/integration/*.e2e.test.js`): Playwright drives the real app with Chromium's fake camera and mic.
  - **Manual checklist** for real hardware (Task 13).
  - Commands: `npm test` (unit + node integration) and `npm run test:e2e` (end-to-end).

## Global Constraints
- **Platform and dependencies:**
  - Windows 11 x64 only; Node 24 for development.
  - Exact dependency versions as listed in Tech Stack. No other runtime dependency without asking Prince.
  - `package.json`: `"type": "module"`, `"main": "src/main/main.js"`, `"version": "0.1.0"`. This is the only place the version lives.
  - The preload is CommonJS (`src/preload/preload.cjs`); everything else is ESM.
- **Code size:** files aim for 50–150 lines, hard max 200; functions aim for 5–25 lines, max 40. If a file would pass 150 lines, split it.
- **Security:**
  - `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `backgroundThrottling: false`.
  - CSP meta tag in index.html.
  - The permission handler grants only `media`.
  - Navigation and new windows are blocked.
- **Serving:**
  - The UI comes from `app://take-one/`, which maps to `src/` and serves only the `renderer/` and `shared/` subfolders.
  - Overlay images come from `app://images/`, which maps to `<userData>/overlay-images`.
- **Video and audio:**
  - Output sizes: landscape 1920×1080, portrait 1080×1920.
  - Camera request: ideal 1920×1080, frameRate ideal 30, max 30.
  - MediaRecorder: timeslice 1000 ms, video 12 000 000 bps, audio 192 000 bps.
  - Final file: MP4, H.264 + AAC 192k, `+faststart`.
- **File names:**
  - `YYYY-MM-DD HH-mm-ss.mp4` in local time; a clash becomes ` (2)`, ` (3)`, and so on.
  - Raw files are `<base>.raw.<mp4|webm>` in `<folder>\.unfinished\`.
- **Spec numbers:**
  - settings save delay 500 ms
  - low disk below 2 × 1024³ bytes
  - countdown 3 s
  - zoom 1–3, pan −1…1
  - check tolerance ±2 s
- **Test environment variables** (read in `src/main/paths.js`):
  - `TAKEONE_DATA_DIR` sets userData.
  - `TAKEONE_OUTPUT_DIR` sets the default output folder.
  - `TAKEONE_FAKE_MEDIA=1` adds the switches `use-fake-device-for-media-stream=fps=30` and `use-fake-ui-for-media-stream`.
  - `TAKEONE_TEST=1` makes `getInfo().test` true.
- **Test hook:** when `getInfo().test` is true, `app.js` sets
  `window.__takeOneTest = { getState, getSelectedId, cameraTrack, micTrack, frameCount }`. Production code never depends on it.
- **Stable element ids** (tests rely on them):
  - Preview: `#output`, `#edit-layer`, `#countdown`
  - Devices: `#camera-select`, `#mic-select`, `#mic-level`, `#noise-toggle`
  - Picture: `#format-landscape`, `#format-portrait`, `#mirror-toggle`, `#zoom`, `#pan-x`, `#pan-y`, `#framing-reset`
  - Recording: `#record-btn`, `#timer`, `#countdown-toggle`, `#folder-label`, `#folder-change`
  - Overlays: `#add-text`, `#add-box`, `#add-ellipse`, `#add-arrow`, `#add-image`, `#props`, and `#layers-list` (rows `.layer-row` with `.layer-eye`, `.layer-up`, `.layer-down`, `.layer-delete`)
  - Other: `#messages` (each banner is `.message`, its buttons `.message-action`), `#app-version`
- **Tests:** every test file starts with a header comment giving purpose, expected behaviour, related
  bug/lesson ID (or "none") and preconditions. No network and no randomness. Unit tests mock the clock (`vi.useFakeTimers()`).
- **UI wording:** short, plain English, using the spec R27 wording.
- **Git:**
  - Work on `change/first-version`, one commit per task, Conventional Commit messages.
  - End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Never push.

## Review Focus
1. **Closing the window mid-take.** The take is stopped, saved and checked before the app quits (R28).
   Test: Task 8 `close-while-recording.e2e.test.js`.
2. **Very short take, or F9 pressed many times fast.** Exactly one valid MP4, nothing left in
   `.unfinished`, and presses during saving are ignored. Tests: Task 7 reducer table and the "half-second take" e2e.
3. **The saved camera or mic is gone at startup** (unplugged, or a new USB port changed its id). The app
   matches by name, otherwise uses the first device and shows a "switched" message. Tests: Task 4 `pickDevice` and `devices.e2e.test.js`.
4. **The save folder is missing or unusable** (deleted, or the drive was unplugged). It's recreated if
   possible; otherwise Record doesn't start and the app asks for another folder. Tests: Task 6 `disk.test.js` and the Task 7 "unusable folder" e2e.
5. **The app is opened twice.** The second copy exits and focuses the first, so the camera is never
   fought over (R29). Test: Task 1 `app-starts.e2e.test.js`.

## Shared interface: `window.takeOne` (preload)
Each task adds its rows. The channel names are fixed. `FinalizeResult = { ok: true, file } | { ok: false, rawPath, reason }`. `Settings` = spec §3.5.

| Call | Returns | IPC channel | Task |
|---|---|---|---|
| `getInfo()` | `{ version, test }` | `app:info` | 1 |
| `settings.load()` / `settings.save(s)` | `Settings` / `void` | `settings:load` / `settings:save` | 3 |
| `files.openPrivacy('camera'\|'mic')` | `void` | `files:open-privacy` | 4 |
| `recording.begin(folder, ext)` | `{ id, base }` | `rec:begin` | 6 |
| `recording.append(id, bytes: ArrayBuffer)` | `void` | `rec:append` | 6 |
| `recording.finish(id, expectedSec)` | `FinalizeResult` | `rec:finish` | 6 |
| `recording.checkFolder(folder)` | `{ ok: true, freeBytes, lowSpace } \| { ok: false, reason }` | `rec:check-folder` | 6 |
| `files.chooseFolder()` | `string \| null` | `files:choose-folder` | 6 |
| `files.show(path)` / `files.play(path)` | `void` (only `.mp4`/`.webm`) | `files:show` / `files:play` | 6 |
| `recording.listUnfinished(folder)` | `string[]` | `rec:list-unfinished` | 8 |
| `recording.recover(rawPath)` | `FinalizeResult` | `rec:recover` | 8 |
| `app.onClosing(cb)` / `app.readyToQuit()` | `void` | `app:closing` (main → page) / `app:ready-to-quit` | 8 |
| `images.pick()` | `{ src } \| null` | `images:pick` | 10 |

---

### Task 1: App skeleton with one secure window

**Files:**
- Create:
  - setup: `package.json`, `.gitignore` (`node_modules/`, `dist/`, `test-results/`, `playwright-report/`), `vitest.config.js`, `playwright.config.js`
  - main and preload: `src/main/main.js`, `src/main/paths.js`, `src/main/protocol.js`, `src/main/ipc.js`, `src/preload/preload.cjs`
  - page: `src/renderer/index.html`, `src/renderer/styles.css`, `src/renderer/app.js`
  - test helper: `tests/integration/helpers/launch.js`
- Test: `tests/integration/app-starts.e2e.test.js`

**Interfaces:**
- Produces in `helpers/launch.js`:
  - `launchApp({ dataDir?, outputDir?, seedSettings? }) -> Promise<{ app, page, dataDir, outputDir }>`. It makes temp dirs with `fs.mkdtemp`, writes `seedSettings` to `<dataDir>/settings.json` before launch, and sets all four `TAKEONE_*` variables.
  - `closeApp(app)`.
- Produces in `paths.js`: `applyPathOverrides(app)`, `defaultOutputFolder(app): string` (`<Videos>\Take One` unless overridden), `imagesDir(app): string`, `SRC_DIR`.
- Produces in `protocol.js`: `registerAppScheme()` (called before ready) and `handleAppProtocol({ srcDir, imagesDir })`. Any path that resolves outside its root gets a 404.
- Produces the layout shell with every element id from Global Constraints. Empty placeholders are fine.

- [x] **Step 1: Install the tools.**
  - Run `npm init -y`, set the fields from Global Constraints, then `npm i -D -E electron@44.9.0 vitest@5.0.5 @playwright/test@1.64.1`.
  - Scripts: `"start": "electron ."`, `"test": "vitest run"`, `"test:e2e": "playwright test"`.
  - Vitest includes `tests/{unit,bugs,regression}/**/*.test.js` and `tests/integration/**/*.node.test.js`.
  - Playwright: `testDir: 'tests/integration'`, `testMatch: '**/*.e2e.test.js'`, `workers: 1`, `timeout: 60_000`.
- [x] **Step 2: Write the failing test**
```js
test('opens one window called Take One', async () => {
  const { app, page } = await launchApp();
  expect(await page.title()).toBe('Take One');
  expect(app.windows()).toHaveLength(1);
  await expect(page.locator('#app-version')).toHaveText('0.1.0');
  await closeApp(app);
});
test('page has no Node access, only window.takeOne', async () => {
  // page.evaluate: typeof require === 'undefined' and typeof window.takeOne.getInfo === 'function'
});
test('a second copy exits and leaves one window', async () => {
  // launch A; launch B with A's dataDir; B's process 'exit' fires within 5 s; A still has 1 window
});
```
- [x] **Step 3: Run it and expect FAIL** `npx playwright test tests/integration/app-starts.e2e.test.js` (there's no app yet).
- [x] **Step 4: Build the skeleton.**
  - `main.js` startup order:
    1. `applyPathOverrides`
    2. `app.requestSingleInstanceLock()`: quit if false; on `second-instance`, restore and focus the window
    3. the switches `disable-renderer-backgrounding`, `disable-background-timer-throttling`, `disable-backgrounding-occluded-windows`, plus the fake-media switches when the env var is set
    4. `registerAppScheme()`
  - On ready:
    - call `handleAppProtocol`
    - allow only `media` in `setPermissionRequestHandler` and `setPermissionCheckHandler`
    - create a 1280×800 window (min 960×600, `backgroundColor: '#111318'`, no menu) that loads `app://take-one/renderer/index.html`
    - block `will-navigate` and `setWindowOpenHandler`
  - `ipc.js` answers `app:info`.
  - CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' app://images blob: data:; media-src 'self' blob: mediastream:; object-src 'none'; base-uri 'none'`.
  - Layout: the preview (two stacked canvases plus `#countdown`) with the record bar under it, the sidebar on the right, and `#messages` on top. Dark theme using CSS colour tokens. The version goes in the sidebar footer.
- [x] **Step 5: Run it and expect PASS** (same command).
- [x] **Step 6: Commit** `feat: secure app window with test launcher`

### Task 2: Capability check (the spike, kept as a test)

**Files:**
- Create: `src/renderer/media/formats.js`, `docs/tasks/lessons.md`
- Test: `tests/unit/formats.test.js`, `tests/integration/capabilities.e2e.test.js`

**Interfaces:**
- Produces:
  - `RECORDING_TYPES: Array<{ mimeType, ext: 'mp4'|'webm' }>`, in the spec §3.3 order
  - `pickRecordingType(isSupported: (mime) => boolean): RecordingType | null`
  - `frameApiSupport(scope = globalThis): { processor: boolean, generator: boolean }`
  - All pure, with no DOM access at import time.

- [x] **Step 1: Write the failing unit test**
```js
it('lists the three spec types in order', () => expect(RECORDING_TYPES.map(t => t.mimeType)).toEqual([
  'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/webm;codecs=vp9,opus']));
it('picks the first supported type', () => expect(pickRecordingType(() => true)).toEqual(RECORDING_TYPES[0]));
it('skips unsupported types', () => expect(pickRecordingType(m => m.startsWith('video/webm')).ext).toBe('webm'));
it('returns null when nothing works', () => expect(pickRecordingType(() => false)).toBeNull());
```
- [x] **Step 2: Run it and expect FAIL** `npx vitest run tests/unit/formats.test.js`
- [x] **Step 3: Implement `formats.js`.**
- [x] **Step 4: Run it and expect PASS.**
- [x] **Step 5: Write the e2e check.** In the page, `import('app://take-one/renderer/media/formats.js')`, then:
  - assert that `pickRecordingType(t => MediaRecorder.isTypeSupported(t))` is not null
  - assert that `frameApiSupport()` equals `{ processor: true, generator: true }`
  - attach the full support table and `navigator.userAgent` to the test output
- [x] **Step 6: Run** `npx playwright test tests/integration/capabilities.e2e.test.js`.
  **Decision point:** if no type is supported, or the frame APIs are missing, STOP and re-plan Tasks 5–7
  with Prince. The options are a compositor in a worker using `transferControlToOffscreen`, or the
  timer + `captureStream()` fallback from spec §3.2.
- [x] **Step 7: Write LESSON-001 in `docs/tasks/lessons.md`.** Record:
  - the guess: type 1 works and the frame APIs are there
  - the experiment: this test
  - the result: which type was picked, and the Chromium version
  - "no test: guarded by capabilities.e2e.test.js"
- [x] **Step 8: Commit** `test: check which recording formats Electron supports`

### Task 3: Settings and app state

**Files:**
- Create: `src/shared/settings-schema.js`, `src/main/settings-store.js`, `src/renderer/state.js`
- Modify: `src/main/ipc.js`, `src/preload/preload.cjs`, `src/renderer/app.js`
- Test: `tests/unit/settings-schema.test.js`, `tests/unit/settings-store.test.js`, `tests/unit/state.test.js`

**Interfaces:**
- Produces `defaultSettings(outputFolder): Settings`.
- Produces `normalizeSettings(raw: unknown, outputFolder): Settings`, which:
  - fills in missing fields
  - clamps zoom to 1–3 and pan to −1…1
  - forces `format` to `landscape` or `portrait`
  - keeps only overlays that have an `id` and a type in `text|box|ellipse|arrow|image`
- Produces `createSettingsStore(dir, outputFolder) -> { load(): Promise<Settings>, save(s): Promise<void> }`.
  It writes `settings.json.tmp` and then renames it. Bad JSON is renamed to `settings.bad.json` and the defaults are returned.
- Produces `createState(initial, save, delayMs = 500) -> { get(), update(fn: s => s), subscribe(fn) -> unsubscribe, flush() }`.
  Updates are immutable, subscribers are called synchronously, the save is debounced, and `flush()` saves right away.

- [x] **Step 1: Write the failing tests**
```js
// settings-schema
it('defaults match the spec', () => expect(defaultSettings('C:/v')).toMatchObject({ version: 1, format: 'landscape',
  mirror: true, countdown: true, noiseReduction: false, framing: { zoom: 1, panX: 0, panY: 0 },
  outputFolder: 'C:/v', overlays: { landscape: [], portrait: [] } }));
it('fills missing fields', () => expect(normalizeSettings({}, 'C:/v')).toEqual(defaultSettings('C:/v')));
it('clamps framing', () => expect(normalizeSettings({ framing: { zoom: 7, panX: -5, panY: 0.5 } }, 'x').framing)
  .toEqual({ zoom: 3, panX: -1, panY: 0.5 }));
it('rejects an unknown format', () => expect(normalizeSettings({ format: 'square' }, 'x').format).toBe('landscape'));
it('drops unknown overlay types', () => { /* landscape [{id:'ov_1',type:'video'},{id:'ov_2',type:'box'}] → only ov_2 */ });
it('survives junk input', () => [null, 'x', 42].forEach(v => expect(normalizeSettings(v, 'x')).toEqual(defaultSettings('x'))));
// settings-store (real temp dir)
it('no file → defaults'); it('save then load round-trips'); it('leaves no .tmp file behind');
it('bad JSON → defaults, and settings.bad.json exists');
// state (fake timers)
it('update notifies subscribers with the new state');
it('three quick updates → one save, with the last state, after 500 ms');
it('flush saves right away'); it('update never mutates the previous state object');
```
- [x] **Step 2: Run them and expect FAIL** `npx vitest run tests/unit/settings-schema.test.js tests/unit/settings-store.test.js tests/unit/state.test.js`
- [x] **Step 3: Implement** the three modules. Add `settings:load` and `settings:save` to `ipc.js` and the preload, and make `app.js` start from the loaded settings.
- [x] **Step 4: Run them and expect PASS.**
- [x] **Step 5: Commit** `feat: settings with safe saving and app state`

### Task 4: Camera, mic, level bar and messages

**Files:**
- Create: `src/renderer/media/devices.js`, `src/renderer/media/mic-meter.js`, `src/renderer/ui/device-panel.js`, `src/renderer/ui/messages.js`
- Modify: `src/renderer/app.js`, `src/main/ipc.js`, `src/preload/preload.cjs` (`files.openPrivacy`)
- Test: `tests/unit/devices.test.js`, `tests/unit/mic-meter.test.js`, `tests/integration/devices.e2e.test.js`

**Interfaces:**
- Consumes: `createState` (Task 3).
- Produces in `devices.js`:
  - `listDevices(): Promise<{ cameras: Device[], mics: Device[] }>`, where `Device = { id, label }`. It calls getUserMedia once if the labels are empty.
  - `pickDevice(devices, saved: {id,label}|null): { device: Device|null, fellBack: boolean }`
  - `videoConstraints(id)` and `audioConstraints(id, noiseReduction)`
  - `openCamera(id): Promise<MediaStream>` and `openMic(id, noiseReduction): Promise<MediaStream>`
  - `describeMediaError(err, kind: 'camera'|'mic'): { title, detail, action: 'retry'|'privacy'|null }`
  - `watchDevices(onChange): () => void`
- Produces in `mic-meter.js`:
  - `levelFromSamples(samples: Float32Array): { rms, peakDb, clipping }`. peakDb never goes below −100; clipping means peakDb > −1.
  - `createMicMeter(stream, onLevel): { stop() }`, using an AnalyserNode polled every 50 ms with `setInterval`.
- Produces in `messages.js`: `showMessage({ title, detail?, tone: 'info'|'warn'|'error', actions?: [{ label, onClick }] }): { close() }`.
- Produces in `device-panel.js`: `mountDevicePanel(root, { state, onPickCamera, onPickMic }) -> { setDevices(lists), setLevel(level), setLocked(bool) }`.

- [x] **Step 1: Write the failing unit tests**
```js
const cams = [{ id: 'a', label: 'Logitech BRIO' }, { id: 'b', label: 'OBS Virtual Camera' }];
it('exact id wins', () => expect(pickDevice(cams, { id: 'b', label: 'x' })).toEqual({ device: cams[1], fellBack: false }));
it('same name counts as a match', () => expect(pickDevice(cams, { id: 'gone', label: 'Logitech BRIO' })).toEqual({ device: cams[0], fellBack: false }));
it('no match → first device, fellBack', () => expect(pickDevice(cams, { id: 'gone', label: 'Old Cam' })).toEqual({ device: cams[0], fellBack: true }));
it('nothing saved → first device, no note', () => expect(pickDevice(cams, null)).toEqual({ device: cams[0], fellBack: false }));
it('no devices → null', () => expect(pickDevice([], null).device).toBeNull());
it('call filters off by default', () => expect(audioConstraints('m', false).audio)
  .toMatchObject({ echoCancellation: false, autoGainControl: false, noiseSuppression: false }));
it('noise switch only turns on suppression', () => expect(audioConstraints('m', true).audio)
  .toMatchObject({ echoCancellation: false, autoGainControl: false, noiseSuppression: true }));
it('camera asks for 1080p30', () => expect(videoConstraints('c').video)
  .toMatchObject({ width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 30 } }));
it('busy camera', () => expect(describeMediaError({ name: 'NotReadableError' }, 'camera')).toMatchObject({ title: 'Your camera is busy', action: 'retry' }));
it('privacy block', () => expect(describeMediaError({ name: 'NotAllowedError' }, 'mic').action).toBe('privacy'));
// mic-meter
it('silence', () => expect(levelFromSamples(new Float32Array(512))).toMatchObject({ peakDb: -100, clipping: false }));
it('half scale ≈ -6 dB', () => expect(levelFromSamples(Float32Array.from({ length: 512 }, (_, i) => (i % 2 ? 0.5 : -0.5))).peakDb).toBeCloseTo(-6.02, 1));
it('full scale clips', () => expect(levelFromSamples(Float32Array.of(1, -1)).clipping).toBe(true));
```
- [x] **Step 2: Run them and expect FAIL** `npx vitest run tests/unit/devices.test.js tests/unit/mic-meter.test.js`
- [x] **Step 3: Implement** `devices.js`, `mic-meter.js` and `messages.js`, using this exact copy:
  - **Busy:** "Your camera is busy" / "Another app is using it (OBS, Zoom or Teams?). Close that app, then press Try again." Button: **Try again**.
  - **Privacy:** "Windows is blocking the camera" (or "microphone") / "Open Windows Settings and allow desktop apps to use it."
    Button: **Open settings**, which opens `ms-settings:privacy-webcam` / `ms-settings:privacy-microphone` via `files.openPrivacy`.
  - **Fallback:** "We switched to another camera" (or "microphone") / "<old name> wasn't found, so we're using <new name>."
  - **None found:** "No camera found" (or "microphone") / "Plug one in. It will show up here by itself."
- [x] **Step 4: Run them and expect PASS.**
- [x] **Step 5: Write the failing e2e test** (`devices.e2e.test.js`):
  - The fake camera and mic each show at least one option in `#camera-select` / `#mic-select`.
  - `#mic-level` gets a width above 0% within 3 s (the fake mic beeps).
  - Launched with `seedSettings: { camera: { id: 'gone', label: 'Old Cam' } }`, a `.message` with "We switched to another camera" appears.
- [x] **Step 6: Build `device-panel.js` and the boot wiring in `app.js`.** List, pick, open, then start the meter. Re-list on `devicechange`, save picks to state, and show errors with `describeMediaError`. The level bar turns red while `clipping` is true.
- [x] **Step 7: Run the e2e test and expect PASS** `npx playwright test tests/integration/devices.e2e.test.js`
- [x] **Step 8: Commit** `feat: pick camera and mic with a live level bar`

### Task 5: Live preview on the output canvas

**Files:**
- Create: `src/renderer/scene/camera-fit.js`, `src/renderer/scene/draw-scene.js`, `src/renderer/media/compositor.js`, `src/renderer/ui/picture-panel.js`
- Modify: `src/renderer/app.js`
- Test: `tests/unit/camera-fit.test.js`, `tests/unit/draw-scene.test.js`, `tests/integration/preview.e2e.test.js`

**Interfaces:**
- Consumes: `openCamera` (Task 4) and state (Task 3).
- Produces in `camera-fit.js`:
  - `OUTPUT_SIZES = { landscape: { w: 1920, h: 1080 }, portrait: { w: 1080, h: 1920 } }`
  - `cameraSourceRect(src: {w,h}, out: {w,h}, framing): { sx, sy, sw, sh }`
- Produces in `draw-scene.js`:
  - `sceneFromSettings(settings): Scene`, where `Scene = { out, framing, mirror, overlays: settings.overlays[settings.format] }`
  - `drawScene(ctx, frame, scene, drawOverlay = () => {})`. It clears the canvas and draws the camera (mirror flips the camera only, inside save/restore). Then it calls `drawOverlay` for each visible overlay in array order; index 0 is at the back.
- Produces `createCompositor(canvas, getScene) -> { start(cameraTrack), stop(), outputTrack: MediaStreamTrack, frameCount(): number }`.
  It resizes the canvas when `scene.out` changes and makes one output frame per camera frame, carrying the camera frame's timestamp.
- Produces `mountPicturePanel(root, { state }) -> { setLocked(bool) }`.

- [x] **Step 1: Write the failing unit tests**
```js
const cam = { w: 1920, h: 1080 }, L = OUTPUT_SIZES.landscape, P = OUTPUT_SIZES.portrait;
const f = (o) => ({ zoom: 1, panX: 0, panY: 0, ...o });
it('same shape, no zoom → whole frame', () => expect(cameraSourceRect(cam, L, f())).toEqual({ sx: 0, sy: 0, sw: 1920, sh: 1080 }));
it('portrait crops the middle', () => expect(cameraSourceRect(cam, P, f())).toEqual({ sx: 656.25, sy: 0, sw: 607.5, sh: 1080 }));
it('zoom 2 halves the crop', () => expect(cameraSourceRect(cam, L, f({ zoom: 2 }))).toEqual({ sx: 480, sy: 270, sw: 960, sh: 540 }));
it('pan reaches the edges', () => { const r = cameraSourceRect(cam, L, f({ zoom: 2, panX: 1, panY: -1 })); expect(r.sx + r.sw).toBe(1920); expect(r.sy).toBe(0); });
it('4:3 camera crops top and bottom', () => expect(cameraSourceRect({ w: 1280, h: 960 }, L, f())).toEqual({ sx: 0, sy: 120, sw: 1280, sh: 720 }));
it('clamps zoom and pan', () => expect(cameraSourceRect(cam, L, f({ zoom: 9, panX: 4 }))).toEqual(cameraSourceRect(cam, L, f({ zoom: 3, panX: 1 }))));
// draw-scene, with a fake ctx that records [method, ...args]
it('mirror flips the camera only', () => { /* calls include ['translate',1920,0], ['scale',-1,1] before drawImage, and 'restore' before the first drawOverlay */ });
it('no mirror → no flip'); it('hidden overlays are skipped'); it('overlays are drawn in array order');
```
- [x] **Step 2: Run them and expect FAIL** `npx vitest run tests/unit/camera-fit.test.js tests/unit/draw-scene.test.js`
- [x] **Step 3: Implement `cameraSourceRect` and `draw-scene.js`.** The crop is the biggest rect with `out`'s shape that fits inside `src`, divided by the clamped zoom. Centre it, then shift it by `pan × slack / 2` on each axis, where `slack = src − crop`.
- [x] **Step 4: Run them and expect PASS.**
- [x] **Step 5: Write the failing e2e test** (`preview.e2e.test.js`):
  - `#output` is 1920×1080, and a 3×3 grid of sampled pixels isn't all one colour.
  - Clicking `#format-portrait` makes the canvas 1080×1920.
  - **Core risk check:**
    1. Read `__takeOneTest.frameCount()`.
    2. Minimise the window with `app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].minimize())`.
    3. Wait 2 s, then restore.
    4. The count must have gone up by at least 45 (30 fps × 2 s × 0.75).
- [x] **Step 6: Implement `compositor.js` and `picture-panel.js`.**
  - Compositor pipeline: MediaStreamTrackProcessor → `drawScene` → `new VideoFrame(canvas, { timestamp })` → MediaStreamTrackGenerator writer. Close every camera frame after drawing.
  - Picture panel controls: 16:9 / 9:16 buttons, Mirror, Zoom 1–3 in steps of 0.05, Left/Right and Up/Down −1…1, and Reset.
  - Start or restart the compositor whenever the camera stream changes.
- [x] **Step 7: Run the e2e test and expect PASS** `npx playwright test tests/integration/preview.e2e.test.js`. If the minimise check fails, STOP. That's the core risk: write it up in lessons.md and re-plan with Prince.
- [x] **Step 8: Commit** `feat: live preview drawn on the output canvas`

### Task 6: Saving to disk and tidying into MP4 (main process)

**Files:**
- Create:
  - shared: `src/shared/file-names.js`, `src/shared/ffmpeg-info.js`, `src/shared/ffmpeg-args.js`
  - main: `src/main/ffmpeg.js`, `src/main/recording-sink.js`, `src/main/finalize.js`, `src/main/disk.js`, `src/main/recording-ipc.js`
  - fixtures: `tests/unit/fixtures/ffmpeg-i-*.txt`
- Modify: `package.json` (`npm i -E ffmpeg-static@5.3.0` and `npm i -D -E ffprobe-static@3.1.0`), `src/main/ipc.js`, `src/preload/preload.cjs`
- Test:
  - unit: `tests/unit/file-names.test.js`, `tests/unit/ffmpeg-info.test.js`, `tests/unit/ffmpeg-args.test.js`, `tests/unit/recording-sink.test.js`, `tests/unit/disk.test.js`
  - node integration: `tests/integration/finalize.node.test.js`

**Interfaces:**
- Produces in `file-names.js`: `takeName(date): string`, `uniqueName(base, ext, exists: (name) => boolean): string`, `rawName(base, ext): string`, `baseFromRaw(fileName): string`.
- Produces in `ffmpeg-info.js`: `parseFfmpegInfo(stderr): MediaInfo`, where `MediaInfo = { durationSec: number|null, video: { codec, width, height }|null, audio: { codec }|null }`.
- Produces in `ffmpeg-args.js`:
  - `chooseTidy(info): 'copy'|'audio'|'full'`: h264 + aac → `copy`; h264 + anything else → `audio`; otherwise `full`.
  - `tidyArgs(kind, input, output): string[]`, always `-hide_banner -n -i input … -movflags +faststart output`, with the middle depending on the kind:
    - copy: `-c copy`
    - audio: `-c:v copy -c:a aac -b:a 192k`
    - full: `-c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k`
- Produces in `ffmpeg.js`: `ffmpegPath()` (swaps `app.asar` for `app.asar.unpacked`), `runFfmpeg(args): Promise<{ code, stderr }>` (no shell), `probe(file): Promise<MediaInfo>`.
- Produces in `recording-sink.js`: `createRecordingSink(now = () => new Date()) -> { begin(folder, ext): Promise<{ id, base, rawPath }>, append(id, bytes: Uint8Array): Promise<void>, end(id): Promise<{ rawPath, folder, base }> }`.
  Append errors reject with the fs error `code`, e.g. `ENOSPC`.
- Produces in `finalize.js`: `finalizeRecording({ rawPath, folder, base, expectedSec: number|null }): Promise<FinalizeResult>`.
  - The check is "has video and audio, and `|duration − expectedSec| ≤ 2`". When `expectedSec` is null, it's "has video and duration > 0".
  - The raw file is deleted only when the check passes. On failure, any half-made output is deleted.
- Produces in `disk.js`: `ensureFolder(folder): Promise<{ ok: true } | { ok: false, reason }>`, `freeBytes(folder): Promise<number>`, `isLowSpace(bytes): boolean` (below 2 × 1024³).

- [x] **Step 1: Make the ffmpeg fixtures.**
  - Use the bundled ffmpeg to make 3 s clips from `-f lavfi -i testsrc2=size=1920x1080:rate=30 -f lavfi -i sine`: an h264+aac mp4, a vp9+opus webm and a video-only mp4.
  - Save each clip's `ffmpeg -hide_banner -i <file>` stderr to `tests/unit/fixtures/ffmpeg-i-{h264-aac,vp9-opus,video-only}.txt`.
  - Save the output for a file containing the text `not a video` as `ffmpeg-i-junk.txt`.
- [x] **Step 2: Write the failing unit tests**
```js
it('take name', () => expect(takeName(new Date(2026, 9, 17, 14, 32, 5))).toBe('2026-10-17 14-32-05'));
it('no clash', () => expect(uniqueName('a', 'mp4', () => false)).toBe('a.mp4'));
it('clash → (2), (3)', () => { const have = new Set(['a.mp4', 'a (2).mp4']); expect(uniqueName('a', 'mp4', n => have.has(n))).toBe('a (3).mp4'); });
it('raw names round-trip', () => expect(baseFromRaw(rawName('2026-10-17 14-32-05', 'webm'))).toBe('2026-10-17 14-32-05'));
it('parses h264+aac', () => { const i = parseFfmpegInfo(fixture('h264-aac')); expect(i.durationSec).toBeCloseTo(3, 1);
  expect(i).toMatchObject({ video: { codec: 'h264', width: 1920, height: 1080 }, audio: { codec: 'aac' } }); });
it('parses vp9+opus'); it('video only → audio null'); it('junk → durationSec, video and audio all null');
it('tidy choice', () => { expect(chooseTidy({ video: { codec: 'h264' }, audio: { codec: 'aac' } })).toBe('copy');
  expect(chooseTidy({ video: { codec: 'h264' }, audio: { codec: 'opus' } })).toBe('audio');
  expect(chooseTidy({ video: { codec: 'vp9' }, audio: { codec: 'opus' } })).toBe('full'); });
it('never overwrites', () => expect(tidyArgs('copy', 'i', 'o')).toContain('-n'));
// recording-sink (temp dir)
it('begin makes .unfinished/<base>.raw.mp4'); it('appends chunks in order'); it('unknown id rejects'); it('creates a missing folder');
// disk (temp dir)
it('ensureFolder creates nested folders');
it('ensureFolder under a file → ok false', async () => { /* write tmp/file.txt, then ensureFolder(tmp/file.txt/sub) */ });
it('freeBytes > 0'); it('low space under 2 GB', () => { expect(isLowSpace(2 * 1024 ** 3 - 1)).toBe(true); expect(isLowSpace(2 * 1024 ** 3)).toBe(false); });
```
- [x] **Step 3: Run them and expect FAIL** `npx vitest run tests/unit/file-names.test.js tests/unit/ffmpeg-info.test.js tests/unit/ffmpeg-args.test.js tests/unit/recording-sink.test.js tests/unit/disk.test.js`
- [x] **Step 4: Implement** the shared and main modules (all except `finalize.js`).
- [x] **Step 5: Run them and expect PASS.**
- [x] **Step 6: Write the failing Node integration test** (`finalize.node.test.js`). It uses the real ffmpeg, a temp dir, and inputs made with lavfi as in Step 1:
  - a fragmented h264+aac raw (`-movflags frag_keyframe+empty_moov`) → ok; ffprobe-static says the output is h264/aac; the raw is deleted
  - a vp9+opus webm raw → ok; the output is h264/aac
  - `expectedSec: 10` for a 3 s raw → `ok: false`; the raw is kept; no output is left behind
  - a raw containing `not a video` → `ok: false`; the raw is kept
  - two takes with the same base → the second output is `<base> (2).mp4`
- [x] **Step 7: Run it and expect FAIL. Implement `finalize.js`, then run again and expect PASS.** `npx vitest run tests/integration/finalize.node.test.js`
- [x] **Step 8: Wire up IPC** in `recording-ipc.js`, and add the preload calls:
  - `rec:begin` and `rec:append`
  - `rec:finish` (`sink.end` → `finalizeRecording`)
  - `rec:check-folder` (`ensureFolder` + `freeBytes` + `isLowSpace`)
  - `files:choose-folder`
  - `files:show` and `files:play`, refusing anything that isn't `.mp4` or `.webm`
- [x] **Step 9: Commit** `feat: save recordings to disk and tidy them into MP4`

### Task 7: Recording from the UI

**Files:**
- Create:
  - recording: `src/renderer/recording/record-state.js`, `src/renderer/recording/countdown.js`, `src/renderer/recording/controller.js`, `src/renderer/media/recorder.js`, `src/renderer/ui/record-bar.js`
  - test helpers: `tests/integration/helpers/probe.js`, `tests/integration/helpers/ui.js`
- Modify: `src/renderer/app.js`
- Test: `tests/unit/record-state.test.js`, `tests/unit/countdown.test.js`, `tests/integration/record-basic.e2e.test.js`

**Interfaces:**
- Consumes:
  - `compositor.outputTrack` (Task 5) and the mic stream (Task 4)
  - `pickRecordingType` (Task 2)
  - `recording.*` and `files.*` (Task 6)
  - `showMessage`, and `setLocked` on both panels
- Produces in `record-state.js`:
  - `initialRecordState = { phase: 'idle', error: null }`
  - `recordReducer(state, event): { state, effect }`
    - events: `press {countdownOn}`, `cancel`, `countdown-done`, `failed {message}`, `saved`, `save-failed {message}`
    - effects: `start-countdown | cancel-countdown | start-recording | stop-recording | null`
  - `formatElapsed(ms): string`
- Produces in `countdown.js`: `startCountdown(seconds, onTick(left), onDone): cancel`.
- Produces in `recorder.js`: `createRecorder({ videoTrack, audioTrack, type, api, folder }) -> { start(): Promise<void>, stop(): Promise<FinalizeResult> }`.
  Appends are chained so chunks reach the disk in order. `stop()` waits for the last chunk, then calls `api.finish(id, elapsedSec)`.
- Produces in `controller.js`: `createRecordingController(deps) -> { press(), cancel(), phase() }`. Before starting it calls `checkFolder`:
  - `ok: false` → error "Can't save to this folder", with a **Choose folder** action
  - `lowSpace` → warning "Less than 2 GB free on this drive.", with **Record anyway** / **Cancel**
- Produces test helpers:
  - `probeVideo(file, { countFrames } = {}) -> { durationSec, video: { codec, width, height, frames? }, audio: { codec }|null }`, using ffprobe-static JSON
  - `recordFor(page, ms) -> savedFilePath`: press F9, wait, press F9, wait for the "Saved" message, return its file

- [x] **Step 1: Write the failing unit tests**
```js
const go = (phase, event) => recordReducer({ phase, error: null }, event);
it.each([
  ['idle', { type: 'press', countdownOn: true }, 'countdown', 'start-countdown'],
  ['idle', { type: 'press', countdownOn: false }, 'recording', 'start-recording'],
  ['countdown', { type: 'press' }, 'idle', 'cancel-countdown'],
  ['countdown', { type: 'cancel' }, 'idle', 'cancel-countdown'],
  ['countdown', { type: 'countdown-done' }, 'recording', 'start-recording'],
  ['recording', { type: 'press' }, 'saving', 'stop-recording'],
  ['recording', { type: 'cancel' }, 'recording', null],                         // Esc never stops a take
  ['recording', { type: 'failed', message: 'unplugged' }, 'saving', 'stop-recording'],
  ['saving', { type: 'press' }, 'saving', null],                                // F9 pressed while saving
  ['saving', { type: 'saved' }, 'idle', null],
  ['saving', { type: 'save-failed', message: 'x' }, 'idle', null],
])('%s + %o → %s / %s', (from, ev, to, effect) => { const r = go(from, ev); expect(r.state.phase).toBe(to); expect(r.effect).toBe(effect); });
it('failed keeps its message for after saving', () => expect(go('recording', { type: 'failed', message: 'unplugged' }).state.error).toBe('unplugged'));
it.each([[0, '00:00'], [65_000, '01:05'], [3_723_000, '1:02:03']])('formatElapsed(%i) = %s', (ms, s) => expect(formatElapsed(ms)).toBe(s));
// countdown (fake timers)
it('ticks 3, 2, 1, then done at 3000 ms'); it('cancel at 1500 ms → done never called');
```
- [x] **Step 2: Run them and expect FAIL** `npx vitest run tests/unit/record-state.test.js tests/unit/countdown.test.js`
- [x] **Step 3: Implement** `record-state.js` and `countdown.js`.
- [x] **Step 4: Run them and expect PASS.**
- [x] **Step 5: Write the failing e2e test** (`record-basic.e2e.test.js`, launched with `seedSettings: { countdown: false }`):
  - **3-second take:** `recordFor(page, 3000)`.
    - The name matches `/^\d{4}-\d\d-\d\d \d\d-\d\d-\d\d\.mp4$/`.
    - Probe: h264 1920×1080, aac, duration 3 ± 0.7.
    - `.unfinished` is empty.
  - **Portrait:** click `#format-portrait` and record 2 s → 1080×1920.
  - **Half-second take, F9 pressed many times:** F9, wait 500 ms, F9, then F9 three more times right away.
    Exactly one MP4, with video and duration > 0; `.unfinished` is empty.
  - **Locked while recording:** during a take, `#camera-select`, `#mic-select` and `#format-portrait` are disabled. After saving they work again.
  - **Unusable folder:** `seedSettings.outputFolder` is a path under a file. F9 shows "Can't save to this folder" and `#timer` stays `00:00`.
  - **Countdown:** with the countdown on, `#countdown` shows 3, 2, 1, and the take starts after it.
- [x] **Step 6: Implement** `recorder.js`, `controller.js` and `record-bar.js`:
  - **recorder.js:** MediaRecorder with the Global Constraints values.
  - **controller.js:**
    - Runs the reducer's effects.
    - F9 is handled on window `keydown` in the capture phase, so it works inside text inputs; Esc → `cancel`.
    - Locks the panels while a take is running and updates `#timer` every 250 ms.
    - `save-failed` shows "We couldn't finish the video. The raw recording is kept." with **Show in folder**.
  - **record-bar.js:**
    - A red Record/Stop button, the timer, the 3-2-1 toggle, and the folder label with **Change**.
    - The `#countdown` number over the preview.
    - A "Saved" message with **Show in folder** and **Play**.
- [x] **Step 7: Run the e2e test and expect PASS** `npx playwright test tests/integration/record-basic.e2e.test.js`
- [x] **Step 8: Commit** `feat: record button, countdown and MP4 output`

### Task 8: Never lose a take

**Files:**
- Create: `src/main/recovery.js`
- Modify: `src/main/recording-ipc.js`, `src/main/main.js`, `src/main/ipc.js`, `src/preload/preload.cjs`, `src/renderer/recording/controller.js`, `src/renderer/app.js`
- Test:
  - unit: `tests/unit/recovery.test.js`
  - e2e: `tests/integration/record-minimised.e2e.test.js`, `tests/integration/crash-recovery.e2e.test.js`, `tests/integration/close-while-recording.e2e.test.js`, `tests/integration/unplugged.e2e.test.js`

**Interfaces:**
- Consumes: `finalizeRecording` and `baseFromRaw` (Task 6); the `failed` event of `recordReducer` (Task 7).
- Produces `findUnfinished(folder): Promise<string[]>`: files in `<folder>\.unfinished` named `*.raw.mp4` or `*.raw.webm` with size > 0, oldest first. A missing folder gives `[]`.
- Produces `rec:list-unfinished` and `rec:recover`. Recover runs finalize with `expectedSec: null`, using the parent of `.unfinished` as the folder. It refuses any path that isn't a `*.raw.mp4|webm` inside a `.unfinished` folder.
- Produces the close handshake:
  1. On window `close`, main calls `preventDefault()` and sends `app:closing`.
  2. The page flushes settings, stops and saves any running take, then calls `app.readyToQuit()`.
  3. Main closes the window. It closes anyway after 60 s, or right away if the page process is gone.

- [x] **Step 1: Write the failing unit test** (`recovery.test.js`, temp dir):
  - finds `a.raw.mp4` and `b.raw.webm`
  - ignores `notes.txt` and an empty `c.raw.mp4`
  - no `.unfinished` folder → `[]`
- [x] **Step 2: Run it and expect FAIL. Implement `recovery.js`, then run again and expect PASS.** `npx vitest run tests/unit/recovery.test.js`
- [x] **Step 3: Write the failing e2e tests**
  - **record-minimised:** start a take, minimise, wait 4 s, restore, stop.
    - Frames ≥ 0.85 × the camera `frameRate` (from `__takeOneTest.cameraTrack().getSettings()`) × 4.
    - Duration is 4 ± 0.8.
  - **crash-recovery:**
    1. Record 3 s, then kill the process (`app.process().kill()`).
    2. Wait for its `exit` event, then relaunch with the same dirs.
    3. A `.message` contains "unfinished recording". Click **Recover**.
    4. Expect an MP4 with video and duration ≥ 2 s, and `.unfinished` empty.
  - **close-while-recording:** record 2 s, then close the window. The process exits within 15 s and the folder has an MP4 with duration ≥ 1.5 s (R28).
  - **unplugged:** record 2 s, then call `__takeOneTest.cameraTrack().dispatchEvent(new Event('ended'))`.
    A message contains "camera was unplugged", and an MP4 with duration ≥ 1.5 s exists.
- [x] **Step 4: Run them and expect FAIL.**
- [x] **Step 5: Implement:**
  - The recovery IPC and preload calls.
  - On boot, if `listUnfinished` isn't empty, show "We found an unfinished recording. Recover it?" with **Recover** / **Not now**.
  - In the controller, `ended` on either track and any append error trigger `failed`, with these messages:
    - "Your camera was unplugged. We saved what was recorded."
    - "Your microphone was unplugged. We saved what was recorded."
    - "Your disk is full or can't be written. We kept what was recorded."
  - The close handshake in `main.js`, `ipc.js` and `app.js`.
- [x] **Step 6: Run them and expect PASS** `npx playwright test tests/integration/record-minimised.e2e.test.js tests/integration/crash-recovery.e2e.test.js tests/integration/close-while-recording.e2e.test.js tests/integration/unplugged.e2e.test.js`
- [x] **Step 7: Commit** `feat: recover takes and stop safely when things go wrong`

### Task 9: Overlay logic (pure)

**Files:**
- Create: `src/renderer/overlays/model.js`, `src/renderer/overlays/history.js`, `src/renderer/overlays/geometry.js`
- Test: `tests/unit/overlay-model.test.js`, `tests/unit/overlay-history.test.js`, `tests/unit/overlay-geometry.test.js`

**Interfaces:**
- Produces the `Overlay` shapes. Every overlay has `id: 'ov_<n>'`, `type`, `name`, `visible` and `opacity`. New ones are centred, visible and have opacity 1. Per type, with defaults:

  | Type | Fields | Defaults |
  |---|---|---|
  | box | `x, y, w, h, fill, stroke, strokeWidth, radius` | 480×200, fill `#e11d48`, stroke null, strokeWidth 0, radius 16 |
  | ellipse | `x, y, w, h, fill, stroke, strokeWidth` | 300×300, fill null, stroke `#facc15`, strokeWidth 12 |
  | arrow | `x1, y1, x2, y2, color, thickness` | centre ± 200 px horizontally, `#facc15`, thickness 14 |
  | text | `x, y, w, h, text, font, size, color, bold, outline, bg, bgColor, bgOpacity, bgRadius` | "Your text", Segoe UI, 72, `#ffffff`, bold, no outline, background on, `#111827`, 0.8, radius 12. Task 11 sets `w`/`h`. |
  | image | `x, y, w, h, src, naturalW, naturalH` | width = min(naturalW, 40% of the output width), keeps its shape |

  Names are "Text n", "Box n", "Circle n", "Arrow n", "Image n".
- Produces in `model.js` (every function returns a new array and never changes its input):
  - `OVERLAY_TYPES`
  - `createOverlay(type, out, n, extra = {})`
  - `addOverlay(list, o)`: appends, which puts it in front
  - `updateOverlay(list, id, patch)`, `removeOverlay(list, id)`, `toggleVisible(list, id)`
  - `moveLayer(list, id, 'up'|'down')`: 'up' moves it one step toward the front
  - `duplicateOverlay(list, id, newId)`: offset +40/+40, placed right above the original
  - `nextOverlayNumber(lists): number`
- Produces in `history.js`: `createHistory(limit = 100) -> { push(snapshot), undo(current) -> snapshot|null, redo(current) -> snapshot|null, clear() }`.
- Produces in `geometry.js`:
  - `bounds(o)`
  - `hitTest(list, pt): id|null`: the topmost visible overlay. Arrows count within thickness/2 + 12 px; ellipses use the ellipse shape, not its box.
  - `handlesFor(o): Array<{ name, x, y }>`: `nw|ne|sw|se`, or `p1|p2` (the two ends) for arrows
  - `hitHandle(o, pt, radius): name|null`
  - `resizeBox(box, handle, pt, { keepRatio, min = 20 })`: the opposite corner stays fixed
  - `moveBy(o, dx, dy)` and `clampOnCanvas(o, out, keepVisible = 40)`
  - `toCanvasPoint(client, rect, out)`: handles the letterbox and pillarbox from `object-fit: contain`
  - `canvasScale(rect, out): number`

- [x] **Step 1: Write the failing tests**
```js
const OUT = { w: 1920, h: 1080 };
it('new box is centred', () => { const b = createOverlay('box', OUT, 1); expect(b).toMatchObject({ id: 'ov_1', name: 'Box 1', visible: true }); expect(b.x + b.w / 2).toBe(960); });
it('move up, and the front one stays put', () => { /* [a,b,c] up(b) → [a,c,b]; up(b) again → same */ });
it('duplicate sits right above, offset 40', () => { /* [a,b] dup(a,'ov_9') → [a, a', b]; a'.x = a.x + 40 */ });
it('update does not change the input', () => { const l = [createOverlay('box', OUT, 1)]; updateOverlay(l, 'ov_1', { x: 5 }); expect(l[0].x).not.toBe(5); });
it('next number', () => expect(nextOverlayNumber([[{ id: 'ov_3' }], [{ id: 'ov_7' }]])).toBe(8));
// history
it('undo, undo, redo', () => { /* push A, push B; undo(C) → B; undo(B) → A; redo(A) → B */ });
it('a new push clears redo'); it('keeps at most `limit` steps');
// geometry
it('hit picks the front one'); it('hidden overlays are not hit');
it('arrow: 10 px off hits, 30 px off misses'); it('corner of an ellipse box misses');
it('arrow handles are its two ends');
it('se drag grows w/h, x/y fixed'); it('nw drag moves x/y, se corner fixed');
it('keepRatio keeps the w/h ratio'); it('dragging past the far corner stops at min 20');
it('toCanvasPoint, landscape in 960×540 at (100,50)', () =>
  expect(toCanvasPoint({ x: 580, y: 320 }, { left: 100, top: 50, width: 960, height: 540 }, OUT)).toEqual({ x: 960, y: 540 }));
it('toCanvasPoint, portrait with side bars', () =>
  expect(toCanvasPoint({ x: 428.125, y: 50 }, { left: 100, top: 50, width: 960, height: 540 }, { w: 1080, h: 1920 })).toEqual({ x: 0, y: 0 }));
it('clampOnCanvas pulls a lost box back', () => { /* box at x 5000 → x ≤ 1920 − 40 */ });
```
- [x] **Step 2: Run them and expect FAIL** `npx vitest run tests/unit/overlay-model.test.js tests/unit/overlay-history.test.js tests/unit/overlay-geometry.test.js`
- [x] **Step 3: Implement** the three modules.
- [x] **Step 4: Run them and expect PASS.**
- [x] **Step 5: Commit** `feat: overlay model, undo history and geometry`

### Task 10: Drawing overlays into the video

**Files:**
- Create: `src/renderer/scene/draw-text.js`, `src/renderer/scene/draw-shapes.js`, `src/renderer/scene/image-cache.js`, `src/main/images.js`
- Modify: `src/renderer/scene/draw-scene.js`, `src/main/ipc.js`, `src/preload/preload.cjs`
- Test: `tests/unit/draw-text.test.js`, `tests/unit/draw-shapes.test.js`, `tests/unit/images.test.js`

**Interfaces:**
- Consumes: the Overlay shapes (Task 9) and the `drawOverlay` hook in `drawScene` (Task 5).
- Produces in `draw-text.js`:
  - `fontString(o): string`, e.g. `bold 72px "Segoe UI"`
  - `layoutText(o, measure: (text, font) => number): { lines, lineHeight, padding, w, h }`
    - lineHeight = 1.2 × size
    - padding = 0.3 × size when `bg` is on, else 0
    - w = widest line + 2 × padding, but at least 40
    - h = lines × lineHeight + 2 × padding
  - `drawText(ctx, o)`
- Produces in `draw-shapes.js`:
  - `arrowHead(x1, y1, x2, y2, thickness): [tip, side1, side2]`: length 4 × thickness, half-width 2 × thickness, with side1 on the `(−dy, dx)` side
  - `drawBox`, `drawEllipse`, `drawArrow`, `drawImage(ctx, o, cache)`
- Produces in `image-cache.js`: `createImageCache(onChange) -> { get(src): HTMLImageElement|null, isBroken(src): boolean }`. A broken image draws nothing in the video; Task 12 shows a placeholder on the edit layer.
- Produces in `images.js`:
  - `importImage(srcPath, imagesDir): Promise<{ src }>`: copies to `<first 12 hex of sha1>.<ext>`; only `png|jpg|jpeg|webp`, anything else rejects with `'unsupported'`
  - the `images:pick` IPC: open dialog → `importImage`

- [x] **Step 1: Write the failing tests**
```js
const measure = (t) => t.length * 10, T = { text: 'Hi', size: 72, bold: true, font: 'Segoe UI', bg: false };
it('font string', () => expect(fontString(T)).toBe('bold 72px "Segoe UI"'));
it('one line, no background', () => expect(layoutText(T, measure)).toMatchObject({ w: 40, h: 86.4 }));   // 20 wide → min 40
it('background adds padding', () => expect(layoutText({ ...T, text: 'Hello world', bg: true }, measure)).toMatchObject({ w: 153.2, h: 129.6 }));
it('two lines', () => expect(layoutText({ ...T, text: 'a\nb' }, measure).h).toBeCloseTo(172.8));
it('empty text still has a box', () => expect(layoutText({ ...T, text: '' }, measure).w).toBe(40));
it('arrow head', () => expect(arrowHead(0, 0, 100, 0, 10)).toEqual([[100, 0], [60, 20], [60, -20]]));
// images (temp dir; a tiny PNG written from a base64 constant in the test)
it('copies a PNG and returns app://images/<hash>.png'); it('same file twice → one copy, same src'); it('.gif → rejects unsupported');
```
- [x] **Step 2: Run them and expect FAIL** `npx vitest run tests/unit/draw-text.test.js tests/unit/draw-shapes.test.js tests/unit/images.test.js`
- [x] **Step 3: Implement** the modules and the `drawOverlay` dispatch in `draw-scene.js`. Opacity uses `globalAlpha`; the text outline is a black `strokeText` with lineWidth = size / 12.
- [x] **Step 4: Run them and expect PASS.**
- [x] **Step 5: Commit** `feat: draw text, shapes and images on the video`

### Task 11: Overlay panels and a remembered setup

**Files:**
- Create: `src/renderer/overlays/actions.js`, `src/renderer/ui/layers-panel.js`, `src/renderer/ui/properties-panel.js`
- Modify: `src/renderer/app.js`
- Test: `tests/unit/overlay-actions.test.js`, `tests/integration/overlays-panel.e2e.test.js`

**Interfaces:**
- Consumes: model and history (Task 9), `layoutText` (Task 10), state (Task 3), `images.pick` (Task 10).
- Produces `createOverlayActions({ state, history, measure })`, returning:
  - `list()`, `add(type, extra?)`, `checkpoint()`
  - `update(id, patch, { record = true } = {})`
  - `remove(id)`, `move(id, dir)`, `toggle(id)`, `duplicate(id)`
  - `undo()`, `redo()`, `select(id|null)`, `selectedId()`

  Behaviour:
  - It always works on `settings.overlays[settings.format]`.
  - `record: true` pushes a history step first.
  - Text patches re-measure `w`/`h` with `layoutText`.
  - Switching format clears the selection.
- Produces `mountLayersPanel(root, actions) -> { render(list, selectedId) }`: the `#add-*` buttons, plus rows with the front one on top, each with eye, up, down and delete. Click a row to select it.
- Produces `mountPropertiesPanel(root, actions) -> { render(overlay|null) }`, with the controls from R8–R10:
  - colour pickers
  - opacity 0–1, thickness 1–40, radius 0–80
  - a text box and the six fonts
  - bold, outline and background switches

- [x] **Step 1: Write the failing unit test** (`overlay-actions.test.js`, using the real `createState` with a save that does nothing):
  - `add('box')` in landscape → `overlays.landscape` has one item and `overlays.portrait` is still empty
  - after switching `format` to portrait → `list()` is `[]` and `selectedId()` is null
  - `update(id, { text: 'Hello world' })` on a text overlay → `w`/`h` match `layoutText` with the fake measure
  - `undo()` after `remove(id)` brings it back, and `redo()` removes it again
  - `update(id, { x: 5 }, { record: false })` adds no history step
- [x] **Step 2: Run it and expect FAIL. Implement `actions.js`, then run again and expect PASS.** `npx vitest run tests/unit/overlay-actions.test.js`
- [x] **Step 3: Write the failing e2e test** (`overlays-panel.e2e.test.js`):
  - **Add:** click `#add-box` → one `.layer-row` "Box 1". The preview pixel at the canvas centre is within ±40 of `#e11d48` on each channel.
  - **Eye:** click `.layer-eye` → the centre pixel is no longer that colour.
  - **Own sets:** click `#format-portrait` → no rows. Back to landscape → one row.
  - **Remembered (R22):** add a box, turn mirror off, close the app, relaunch with the same dirs → one row, and `#mirror-toggle` is unchecked.
- [x] **Step 4: Build both panels and wire them in `app.js`.** For Image: `images.pick()`, load the picture to read its natural size, then `add('image', { src, naturalW, naturalH })`. The settings flush on close already happens in the Task 8 handshake.
- [x] **Step 5: Run the e2e test and expect PASS** `npx playwright test tests/integration/overlays-panel.e2e.test.js`
- [x] **Step 6: Commit** `feat: add, list and edit overlays`

### Task 12: Drag, resize and keys on the preview

**Files:**
- Create: `src/renderer/overlays/keys.js`, `src/renderer/overlays/editor.js`, `src/renderer/overlays/selection-layer.js`, `tests/integration/helpers/frames.js`
- Modify: `src/renderer/app.js`
- Test: `tests/unit/overlay-keys.test.js`, `tests/integration/editor.e2e.test.js`

**Interfaces:**
- Consumes: geometry (Task 9), actions (Task 11), the image cache's `isBroken` (Task 10).
- Produces in `keys.js`: `keyToCommand({ key, ctrlKey, shiftKey, targetTag }): { type: 'remove'|'nudge'|'duplicate'|'undo'|'redo'|'deselect', dx?, dy? } | null`.
- Produces in `editor.js`: `attachEditor(editCanvas, { actions, getScene, outputCanvas }) -> { detach() }`.
  - Pointer down: on a handle of the selected overlay → resize; on an overlay → select and move; on nothing → deselect.
  - Each drag calls `actions.checkpoint()` once, then `update(…, { record: false })` while moving.
  - Text and images always keep their shape; text scales `size` by the height ratio. Box and Circle keep their shape only with Shift held.
  - `clampOnCanvas` runs at the end of each drag.
- Produces in `selection-layer.js`: `createSelectionLayer(editCanvas) -> { render({ overlay, scene, rect, brokenSrcs }) }`.
  - Draws a dashed `#38bdf8` box, 10 px square handles in screen pixels, and a dashed "Image missing" placeholder for broken images.
  - The layer is sized to its CSS box × devicePixelRatio and redraws on state changes and on resize (ResizeObserver).
- Produces the test helper `readPixel(file, timeSec, x, y): Promise<[r, g, b]>`, using the bundled ffmpeg: `-ss t -i file -frames:v 1 -vf crop=1:1:x:y -f rawvideo -pix_fmt rgb24 -`.

- [x] **Step 1: Write the failing unit test**
```js
const k = (key, o = {}) => keyToCommand({ key, ctrlKey: false, shiftKey: false, targetTag: 'BODY', ...o });
it('Delete and Backspace remove', () => { expect(k('Delete')).toEqual({ type: 'remove' }); expect(k('Backspace')).toEqual({ type: 'remove' }); });
it('arrows nudge 1, Shift 10', () => { expect(k('ArrowLeft')).toEqual({ type: 'nudge', dx: -1, dy: 0 });
  expect(k('ArrowUp', { shiftKey: true })).toEqual({ type: 'nudge', dx: 0, dy: -10 }); });
it('undo, redo, duplicate', () => { expect(k('z', { ctrlKey: true }).type).toBe('undo'); expect(k('y', { ctrlKey: true }).type).toBe('redo');
  expect(k('Z', { ctrlKey: true, shiftKey: true }).type).toBe('redo'); expect(k('d', { ctrlKey: true }).type).toBe('duplicate'); });
it('Esc deselects', () => expect(k('Escape')).toEqual({ type: 'deselect' }));
it('typing in a text box is left alone', () => expect(k('Delete', { targetTag: 'TEXTAREA' })).toBeNull());
```
- [x] **Step 2: Run it and expect FAIL. Implement `keys.js`, then run again and expect PASS.** `npx vitest run tests/unit/overlay-keys.test.js`
- [x] **Step 3: Write the failing e2e test** (`editor.e2e.test.js`):
  - **Drag:** add a box and drag it from the preview centre by (+100, +50) screen px → its `x` grew by 100 × `canvasScale` (±2).
  - **Resize:** drag the `se` handle outwards → `w` and `h` grew.
  - **Delete and Ctrl+Z:** Delete → no rows; Ctrl+Z → one row again.
  - **Overlay recorded, handles not (R15):** add a box and keep it selected so the handles show. Record 2 s.
    `readPixel` at the box centre is within ±40 of `#e11d48`; at the `se` handle spot it is not within ±40 of `#38bdf8`.
- [x] **Step 4: Implement** `editor.js` and `selection-layer.js` and wire them in `app.js`. While a countdown is running, Esc goes to the controller first.
- [x] **Step 5: Run the e2e test and expect PASS** `npx playwright test tests/integration/editor.e2e.test.js`
- [x] **Step 6: Run the full suite** `npm test && npm run test:e2e`. Everything must pass.
- [x] **Step 7: Commit** `feat: drag, resize and keyboard editing on the preview`

### Task 13: Installer, docs and version 0.1.0

**Files:**
- Create: `electron-builder.yml`, `scripts/make-icon.js`, `build/icon.png`, `README.md`, `docs/manual-test-checklist.md`, `docs/changelog_plain.md`, `docs/changelog_tech.md`
- Modify: `package.json` (`npm i -D -E electron-builder@26.15.3`; script `"dist": "electron-builder --win nsis"`)
- Test: `tests/integration/packaged.e2e.test.js`

**Interfaces:**
- Consumes everything above. The packaged build must find ffmpeg at `resources/app.asar.unpacked/node_modules/ffmpeg-static/ffmpeg.exe` through `ffmpegPath()` (Task 6).

- [x] **Step 1: Write the failing test** (`packaged.e2e.test.js`):
  - Launch `dist/win-unpacked/Take One.exe` through `_electron.launch({ executablePath })` with the test env vars.
  - Record 2 s → a valid MP4. This proves the bundled ffmpeg is found inside the installed build.
  - Skip with a clear reason when the exe doesn't exist.
- [x] **Step 2: Make the icon.** `scripts/make-icon.js` runs the bundled ffmpeg with a `geq` filter to draw a red dot (`#e11d48`, radius 180) on `#111318` at 512×512, saved as `build/icon.png`.
- [x] **Step 3: Configure electron-builder:**
  - appId `com.pjecuacion.takeone`, productName `Take One`
  - `files: ['src/**', 'package.json']`, `asarUnpack: ['node_modules/ffmpeg-static/**']`
  - NSIS: `oneClick: true`, `perMachine: false`, desktop and Start-menu shortcuts, artifact `${productName} Setup ${version}.${ext}`
- [x] **Step 4: Build and run.**
  1. `npm run dist`
  2. `npx playwright test tests/integration/packaged.e2e.test.js` → PASS
  3. Install the setup exe once and check that the desktop shortcut opens the app.
- [x] **Step 5: Write the docs:**
  - README: what it is, install, run, test, build, where files go.
  - `docs/manual-test-checklist.md`: the spec §4 manual list, with Pass/Fail columns.
  - Both changelogs, starting with `## [0.1.0] - <date>`. The plain one is an Added list in simple words; the tech one lists files and the API and says no migration is needed.
- [ ] **Step 6: Run the manual checklist with Prince:**
  - real webcam and mic
  - a 10-minute clap test
  - unplugging the camera
  - OBS holding the camera
  - the Windows privacy switch

  Log any bug in `docs/bugs/`, with a `tests/bugs/` test, before fixing it.
- [x] **Step 7: Commit** `chore(release): 0.1.0 installer, docs and changelog`, then tag `v0.1.0` locally. No push without Prince's OK.
- [ ] **Step 8: Wrap up.** Move the board card to Done and fill in the Review section below.

## Review (2026-10-17)

**Result:** Take One 0.1.0 works end to end on this PC.
- The installer `dist/Take One Setup 0.1.0.exe` was built and installed per-user, with a desktop shortcut.
- **Unit + Node integration:** 168 tests, all passing (`npm test`).
- **End-to-end:** 30 tests, all passing (`npm run test:e2e`). They include crash recovery, closing
  mid-take, unplugged camera, minimised recording, and handles kept out of the file. Two of them
  run against the packaged app; both were also run against the installed copy.
- What's left is Prince's real-hardware checklist (Step 6), so the board card is *Waiting / check*, not Done.

**What changed from the plan, and why:**
1. **Recording type** (LESSON-003): WebM + H.264 + Opus comes first, not MP4. Chromium's MP4
   recorder held everything back until Stop (36 bytes on disk after 3 s), which broke "data on
   disk every second". Asking for 1 s keyframes didn't fix it (5 of 5 runs failed); WebM passed
   5 of 5. The finished file is still an H.264 + AAC MP4; only the sound is converted at Stop.
2. **Prince's additions after approval** (spec R30–R33):
   - square, rounded square, triangle and star
   - the animated laser frame (rainbow / neon pulse / light sweep)
   - auto-frame
   - mirror off by default, so writing behind you isn't flipped in the recording
3. **Auto-frame engine:** Chromium's `FaceDetector` exists but reports "Face Detection not
   implemented" on Windows. MediaPipe BlazeFace (offline, bundled) replaced it. It was checked by
   hand on a moving real face (following, pan -0.97 → +0.41) before writing the fake-detector tests.
4. **Packaging was moved before auto-frame,** so a working installer existed early.
5. **Extra small files** appeared while building (listed in spec §3.4, "Added while building").
   Every source file is under 150 lines.
6. **Test layout:** Playwright runs `tests/**/*.e2e.test.js`, so the LESSON-003 regression test
   lives in `tests/regression/`. Two flaky tests were fixed at the cause:
   - the level-bar test now records the peak level, and the meter falls back smoothly
   - the crash test kills the whole process tree and waits for the "Recovered" message

**Whole-branch review (after the build):**
- A fresh reviewer read the whole branch. It found no way to lose a take in the normal
  Record → Stop path, but it listed 12 problems. 11 were real and are fixed in **0.1.1**, each with
  a `tests/bugs/BUG-0xx` test (see `docs/bugs/log.md`):
  - a mic or camera that died mid-take was never reopened
  - the window couldn't close if saving settings failed
  - quitting mid tidy-up cut the MP4 short
  - a mid-take recorder error was ignored
  - and smaller ones
- BUG-001 (a picture overlay tainted the canvas and broke recording) was found separately, by a
  new end-to-end test written while the review ran.
- The 12th point (variable frame rate in Premiere) is now a manual check (checklist item 3).

**Open items:**
- Step 6: the manual checklist on real hardware (`docs/manual-test-checklist.md`).
- Nothing is pushed (no remote). The work is on branch `change/first-version`, tagged `v0.1.0` and `v0.1.1` locally.
- Later ideas: named layouts per channel, overlay fade in/out, pause, a global hotkey.
