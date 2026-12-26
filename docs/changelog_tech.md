# Changelog (technical)

## [0.25.1] - 2026-12-26

### Files
- Changed: `ticker.js` (`SAMPLE`), `app.js` (`preview` in the scene: true while no take is on), `draw-scene.js`
  (comment), `index.html` (the hint).
- Tests: `BUG-038-ticker-on-but-invisible.e2e.test.js`, `ticker.test.js`.

### API
- The scene has `preview`. No settings changed.

### Migration
- None.

## [0.25.0] - 2026-12-26

### Files
- New: `src/shared/video-size.js`, `src/renderer/scene/pixel-scale.js`, `src/renderer/ui/video-size-panel.js`.
- Changed: `compositor.js` (canvas = grid × scale, `setTransform`), `camera-painter.js`, `layout-painter.js` and
  `draw-laser.js` (helper canvases and `shadowBlur` follow the scale), `draw-scene.js` (`scene.scale`),
  `recorder.js`, `encoder-warmup.js`, `recording-wiring.js` (warms up again after a change of size), `controller.js`,
  `preflight.js`, `take-messages.js`, `media-wiring.js` (`use4kCamera`), `camera-size-note.js`, `app.js`,
  `index.html`, `settings-schema.js`, `recording-ipc.js`, `disk.js`.
- Tests: `video-size.test.js`, `low-space.test.js`, `video-size.e2e.test.js`, `disk.test.js`,
  `camera-size-note.test.js`, `webcam-4k.e2e.test.js`.

### API
- New setting `videoSize` (`1080p`, `1440p`, `4k`; default `1080p`).
- `recorderOptions(type, videoSize)`, `warmUpEncoder(track, type, videoSize)` (also returns `stop`).
- `rec:check-folder` no longer returns `lowSpace`; the page compares `freeBytes` itself. `isLowSpace` is gone.

### Migration
- None. Older settings get `videoSize: '1080p'`.

## [0.24.0] - 2026-12-26

### Files
- New: `src/renderer/ui/camera-size-note.js`.
- Changed: `devices.js` (`videoConstraints(id, in4k)`, `openCamera(id, in4k)`), `media-session.js`
  (`setCamera4k`), `media-wiring.js`, `device-panel.js`, `index.html`, `settings-schema.js`.
- Tests: `devices.test.js`, `camera-size-note.test.js`, `settings-schema.test.js`, `webcam-4k.e2e.test.js`.

### API
- New setting `camera4k` (true/false, default false).

### Migration
- None. Older settings get `camera4k: false`.

## [0.23.1] - 2026-12-25

### Files
- New: `src/main/take-priority.js`. Changed: `src/main/recording-ipc.js` (raise on `rec:begin`, lower on
  `rec:finish` and `rec:abort`).
- Tests: `take-priority.test.js`, `BUG-037-busy-pc-drops-frames.e2e.test.js`.

### API
- None.

### Migration
- None.

## [0.23.0] - 2026-12-25

### Files
- New: `src/shared/settings-ticker.js`, `src/renderer/scene/ticker.js`, `src/renderer/ui/ticker-panel.js`,
  `src/renderer/wiring/ticker-wiring.js`.
- Changed: `settings-schema.js`, `settings-scenes.js` (key `ticker`), `draw-scene.js` (`painters.ticker`, drawn
  last), `app.js`, `index.html`.
- Tests: `ticker.test.js`, `ticker.e2e.test.js`, `settings-scenes.test.js`, `helpers/test-keys.js`.

### API
- Settings: new `ticker: { on, text, label, place, colour, textColour, strength, size, speed }` and `keys.ticker`.

### Migration
- None: old settings get an empty ticker that is off. If you already use Ctrl+Alt+T for something else, the
  ticker starts with no key.

## [0.22.0] - 2026-12-25

### Files
- Changed: `simple-patterns.js` (drawn in units of a picture 540 high, was 360; 36 lines, 26 rings),
  `motion-background.js` (sizes and counts of glow, waves, dots and ribbons).
- Changed: `whoosh.js` (new sound with an optional `rumble`), `index.html`.
- Tests: `background-size.test.js`, `whoosh.test.js`.

### API
- Settings: `whoosh.sound` also takes `swoosh`.

### Migration
- None. Saved scenes with a moving background show the smaller shapes too.

## [0.21.0] - 2026-12-25

### Files
- Changed: `motion-background.js`, `simple-patterns.js` (shapes draw with `ink(alpha)`), `settings-layout.js`,
  `layout-panel.js`, `index.html`.
- Tests: `motion-background.test.js`, `settings-layout.test.js`, `layout-panel.e2e.test.js`.

### API
- Settings: new `layout.strength`, 0 to 1. Each shape's alpha is multiplied by `strength * 2`, at most 1.

### Migration
- None: settings and scenes without it get 0.5, which draws exactly what 0.20.0 drew.

## [0.20.0] - 2026-12-25

### Files
- New: `src/shared/whoosh.js` (sounds, settings), `src/shared/whoosh-mix.js` (ffmpeg graph),
  `src/main/whoosh-track.js`, `src/renderer/recording/switch-sounds.js`, `src/renderer/ui/whoosh-panel.js`,
  `src/renderer/scene/simple-patterns.js`. Removed: `src/renderer/scene/dot-field.js`.
- Changed: `finalize.js`, `ffmpeg-args.js`, `recording-ipc.js`, `preload.cjs`, `recorder.js`, `controller.js`,
  `recording-wiring.js`, `take-messages.js`, `transition-clock.js` (`onMove`), `motion-background.js`,
  `settings-layout.js`, `settings-schema.js`, `app.js`, `index.html`.
- Tests: `whoosh.test.js`, `whoosh-mix.node.test.js`, `whoosh.e2e.test.js`, `helpers/whoosh-sound.js`.

### API
- `rec:finish` takes a 4th value, `sounds`: `[{ atSec, sound, volume }]`. The result may have `whoosh: 'failed'`.
- Settings: new `whoosh: { sound, volume }`; `layout.motion` also takes `plus`, `dashes`, `lines`, `squares`, `rings`.

### Migration
- None: `black` keeps its id and now draws the new Dots.

## [0.19.0] - 2026-12-25

### Files
- Changed: `camera-spot.js`, `settings-look.js` (`normalizeSpot`, new `fillSpotZoom`), `settings-schema.js`,
  `auto-framer.js`, `picture-panel.js`, `spot-drag.js` (`zoom`), `editor.js` (Ctrl + wheel), `index.html`.
- Tests: `spot-zoom.test.js`, `layout-zoom.test.js`, `layout-zoom.e2e.test.js`.

### API
- Settings: `layout.spot` and `bubble.spot` are now `{ x, y, zoom }`, zoom from 1 to 3.

### Migration
- Automatic: spots without a zoom, in the settings and in scenes, get `framing.zoom` when loaded.

## [0.18.0] - 2026-12-25

### Files
- Renamed: `side-spot.js` is now `camera-spot.js` (new `spotHome`), as it serves the bubble too.
- Changed: `spot-drag.js`, `editor.js` (`behind` is now `inside`; Ctrl on the bubble), `overlay-wiring.js`,
  `settings-look.js` (`normalizeSpot`, `bubble.spot`), `settings-layout.js`, `picture-panel.js`, `index.html`.
- Tests: `camera-spot.test.js` (was `side-spot`), `bubble-spot.e2e.test.js`, `helpers/colour-camera.js`.

### API
- Settings: new `bubble.spot`, `{ x, y }` from -1 to 1, or `null` to follow the Picture sliders.

### Migration
- None: old bubbles and scenes get no spot.

## [0.17.0] - 2026-12-25

### Files
- New: `src/renderer/scene/side-spot.js`, `src/renderer/overlays/spot-drag.js`.
- Changed: `settings-layout.js` (`spot`), `editor.js` (`behind`: what a drag does where nothing can be
  clicked), `overlay-wiring.js`, `picture-panel.js`, `auto-framer.js`, `draw-scene.js`, `app.js`, `index.html`.
- Tests: `side-spot.test.js`, `side-spot.e2e.test.js`.

### API
- Settings: new `layout.spot`, `{ x, y }` from -1 to 1, or `null` to follow the Picture sliders.

### Migration
- None: old layouts and scenes get no spot.

## [0.16.0] - 2026-12-25

### Files
- New: `src/shared/settings-scenes.js`, `src/shared/key-names.js`, `src/renderer/ui/scenes-panel.js`,
  `src/renderer/ui/key-field.js`, `src/renderer/scene/warm-draw.js`, `src/renderer/wiring/scenes-wiring.js`, `src/renderer/wiring/keys-wiring.js`.
- `src/main/layout-hotkeys.js` is now `src/main/hotkeys.js` and holds any list of keys.
- Changed: `transition-clock.js` (fades on a scene switch), `look-wiring.js` (`prepare`, `release`,
  `warmUp`), `camera-look-wiring.js` and `camera-look-stage.js` (`warmUp`), `segmenter.js` (`preload`,
  `failed`), `app.js` (version in the title), `layout-wiring.js`, `zoom-wiring.js`, `settings-schema.js`, `main.js`, `preload.cjs`.
- Tests: `settings-scenes`, `key-names`, `hotkeys`, `look-wiring`, `transition`, `scenes.e2e`.

### API
- `window.takeOne.keys`: `hold([{ key, action }])` and `onPress`. They replace `layout.holdKeys`,
  `layout.onKey`, `zoom.holdKey` and `zoom.onKey`.
- Key actions: `layout-camera`, `layout-side`, `layout-bubble`, `layout-next` and `zoom` (`just-you` and
  `side-bubble` are gone).
- Settings: new `scenes`, `activeScene` and `keys`.

### Migration
- None: old settings get no scenes and the usual keys.

## [0.15.0] - 2026-12-25

### Files
- New: `src/main/cursor-watch.js`, `src/renderer/scene/screen-zoom.js`, `src/renderer/ui/zoom-panel.js`,
  `src/renderer/wiring/zoom-wiring.js`.
- Changed: `layout-hotkeys.js` (`ZOOM_KEYS`, `keys`), `main.js`, `preload.cjs`, `source-list.js`
  (`displayId`), `screen-session.js` (2560×1440, `onEnded({ atOnce })`), `source-wiring.js` (`onTarget`),
  `screen-painter.js`, `layout-painter.js`, `moving-painter.js`, `draw-scene.js` (`painters.zoom`),
  `follow.js` (exports `spring`), `look-thumbs.js`, `look-worker.js` (camera still drawn on the processor).
- Tests: `screen-zoom` (unit and e2e), `cursor-watch`, `BUG-036-blank-look-tiles`.

### API
- `window.takeOne.zoom`: `holdKey`, `onKey`, `watch`, `onMouse`.
- Settings: new `screen.zoom` (1.5, 2 or 2.5).

### Migration
- None: old settings get 1.5.

## [0.14.1] - 2026-12-24

### Files
- New `src/main/enhance/worker-process.js`: `runWorker` (moved from `sidon-enhancer.js`), `LIMITS`.
- Changed: `sidon-enhancer.js` (`onRetry`, `limits`, notes failed tries in `enhance-problems.log`),
  `worker/sidon-worker.js` and `worker/sidon-model.js` (say which step they're on).
- Tests: `tests/bugs/BUG-034-enhance-stuck.node.test.js`, stand-in `stuck-sidon-worker.js`.

### API
- Worker messages: new `{ type: 'step', name }`. The parent closes the worker after `done` or `error`.

### Migration
- None.

## [0.14.0] - 2026-12-24

### Files
- New shared: `looks/*.js` (one file per group of looks); `colour-ops.js` gains `cast`, `turnHue`, `band`.
- New renderer: `look-gl/look-worker.js` (bakes looks and draws tiles off the main thread),
  `look-gl/look-jobs.js` (sends it work), `look-gl/look-thumbs.js`, `look-gl/colour-pixels.js`,
  `ui/look-tiles.js` (the picker).
- Changed: `builtin-looks.js` (`LOOK_GROUPS`), `settings-camera-look.js`, `filter-options.js` (groups
  instead of a `<select>`), `lut-source.js`, `camera-look-panel.js`, `camera-look-wiring.js`,
  `index.html`, `styles.css`.
- README, requirements §18 (R90–R93), manual checklist 39, BUG-035 notes.
- Tests: new e2e `look-tiles`; `builtin-looks`, `filter-options`, `settings-camera-look` and the e2e
  `camera-look` extended; new helper `pickLook`.

### API
- Settings: new `cameraLook.favourites` (filter ids).
- `createLutSource({ readLut, bakeLook })`: baking is passed in and may be async.

### Migration
- None: old settings files get an empty `favourites`, and the 14 old look ids still work.

## [0.13.0] - 2026-12-24

### Files
- New renderer: `scene/layout-view.js` (where everything is in each layout), `scene/transition.js`
  (motion maths), `scene/transition-clock.js` (notices a change, runs the switch),
  `scene/crop-glide.js` (camera crop during a switch), `scene/moving-painter.js`.
- Renamed: `main/layout-hotkey.js` → `main/layout-hotkeys.js` (two keys).
- Changed: `settings-layout.js`, `bubble-layout.js`, `bubble.js`, `layout-painter.js`,
  `camera-painter.js`, `draw-scene.js`, `auto-framer.js`, `app.js`, `layout-panel.js`,
  `look-panel.js`, `layout-wiring.js`, `main.js`, `preload.cjs`, `index.html`.
- README, requirements §17 (R87–R89), manual checklist 37–38.
- Tests: new unit `transition`, `auto-frame-transition`; `layout-hotkeys` (renamed) and the e2e
  `layout-panel` extended; new helper `readPixelTrack`.

### API
- Settings: `layout.mode` also takes `camera`; new `layout.transition` (`pop`, `push`, `fade`, `cut`).
- Preload: `layout.holdKey` → `layout.holdKeys(on)`, which answers the keys another app has;
  `layout.onToggle` → `layout.onKey(callback)` with `just-you` or `side-bubble`.
- `drawScene` painters: `sideBySide` → `layout` (`{ behind, screen, sideBySide }`), new `transition`.

### Migration
- None: old settings files get `layout.transition: 'pop'`.

## [0.12.0] - 2026-12-24

### Files
- New shared: `settings-layout.js` (`layout` defaults/repair, `canSideBySide`, `isSideBySide`,
  `BACKGROUND_COLOURS`).
- New renderer: `scene/side-by-side.js` (box sizes), `scene/motion-background.js`,
  `scene/motion-palette.js`, `scene/dot-field.js`, `scene/layout-painter.js`, `ui/layout-panel.js`,
  `wiring/layout-wiring.js`, `wiring/pick-picture.js` (moved out of `look-wiring.js`).
- New main: `layout-hotkey.js` (global Ctrl+Alt+K, held only in Screen + camera at 16:9).
- Changed: `bubble-layout.js` (shape `tall`), `bubble.js`, `draw-scene.js`, `camera-painter.js`,
  `bubble-painter.js`, `screen-painter.js`, `auto-framer.js` (9:16 crop), `settings-schema.js`,
  `app.js`, `main.js`, `preload.cjs`, `look-panel.js`, `index.html`, `styles.css`.
- README, requirements §16 (R82–R86), manual checklist 35–36.
- Tests: new unit `settings-layout`, `side-by-side`, `auto-frame-tall`, `motion-background`,
  `motion-palette`, `layout-hotkey`; new e2e `side-by-side`, `layout-panel`.

### API
- Settings: new `layout: { mode, cameraSide, behind, motion, colour, speed, picture }`.
- Preload: `takeOne.layout.holdKey(on)` → `false` if another app has the key;
  `takeOne.layout.onToggle(callback)`.

### Migration
- None: old settings files get `layout.mode: 'bubble'`.

## [0.11.0] - 2026-12-01

### Files
- New shared: `settings-camera-look.js` (`cameraLook` defaults/repair, `lutIdOf`, `cameraLookActive`,
  `cameraLookNeedsFace`), `cube-lut.js` (`parseCube`, `formatCube`, `sampleLut`), `colour-ops.js`,
  `builtin-looks.js` (14 recipes, `bakeLook` → 33³ LUT), `camera-look-params.js` (`SOFT_SKIN`,
  `faceEllipse`, `easeFace`, `lookUniforms`).
- New renderer: `look-gl/` (`camera-look-stage.js` WebGL2 stage: 2-pass edge-keeping blur, final
  pass with YCbCr skin mask × face ellipse, screen-style face lift, 3D LUT + strength;
  `shaders.js`, `gl-utils.js`, `lut-source.js`), `ui/camera-look-panel.js`,
  `ui/filter-options.js`, `wiring/camera-look-wiring.js`.
- New main: `luts.js` (`importLut`, `readLut`), `lut-ipc.js` (`luts:pick`, `luts:read`;
  `TAKEONE_TEST_LUT` in test mode), `paths.js` `lutsDir`.
- Changed: `camera-painter.js` (`filterFrame` option, applied before drawing), `app.js`,
  `autoframe-wiring.js` (returns `{ framer, tracker }`), `settings-schema.js` (`cameraLook`),
  `preload.cjs` (`takeOne.luts`), `index.html` + `styles.css` (Camera look section).
- README, requirements §15 (R77–R81), manual checklist 33–34.
- Tests: new unit `cube-lut`, `builtin-looks`, `settings-camera-look`, `camera-look-params`,
  `luts`, `filter-options`; new e2e `camera-look.e2e.test.js`; packaged test for the camera look.

### API
- Settings: new `cameraLook: { softSkin, faceLight, filter, filterStrength, luts: [{ id, name }] }`.
- Preload: `takeOne.luts.pick()` → `{ id, name } | null`, `takeOne.luts.read(id)` → `.cube` text.

### Migration
- None: old settings files get `cameraLook` with everything off.

## [0.10.0] - 2026-12-01

### Files
- New `src/renderer/ui/eye-contact-tip.js`: `eyeContactTip(cameras, cameraId)` (R76), a pure
  function that returns the tip text, or `''` when no camera label contains "NVIDIA Broadcast".
- `src/renderer/ui/device-panel.js`: shows the tip in `#eye-contact-tip` when the device list or
  the chosen camera changes. `src/renderer/index.html`: the new `<p id="eye-contact-tip">`.
- README (eye contact under Teleprompter), requirements §14 (R76).
- Tests: new `tests/unit/eye-contact-tip.test.js`.

### API
- None.

### Migration
- None.

## [0.9.2] - 2026-11-30

### Files
- New `LICENSE` (MIT) and `THIRD-PARTY-NOTICES.md` (bundled parts, models, licences, FFmpeg source).
- `electron-builder.yml`: `extraFiles` copies `LICENSE` → `LICENSE.txt` and the notices next to
  `Take One.exe`.
- `package.json`: `license` MIT (was UNLICENSED), `homepage`, `repository`, `bugs`.
- README (download link, build from source, licence), requirements §13 (R74, R75),
  `tests/fixtures/sidon-frontend-1s.json` (note no longer names a local folder).
- Tests: new `tests/unit/open-source-licence.test.js`.
- Docs: 0.9 plan moved to `docs/tasks/archive/0.9-plan.md`; new `docs/tasks/todo.md`.

### Release
- Assets: `Take-One-Setup-0.9.2.exe` and the same file as `Take-One-Setup.exe` (R75).
- The GitHub repo `pjecuacion/take-one` goes from private to public.

### API
- None.

### Migration
- None.

## [0.9.1] - 2026-11-30

### Files
- `src/shared/voice-chain.js`: `LIMITER` is now `lowpass=f=19500,aresample=192000,
  alimiter=limit=-2.5dB:level=0:latency=1,aresample=48000` (BUG-033). Used by `finalFilter` and
  `studioFinalFilter`, so recordings, Light clean-up, Has music and Pro mic all get it.
- Tests: new `tests/bugs/BUG-033-peaks-over-limit-after-aac.test.js`; `voice-chain.test.js` pins the
  limiter; `studio-chain.test.js` compares the whole chain (the limiter has commas in it now).
- Docs: `docs/bugs/BUG-033.md`, `docs/bugs/log.md`.

### API
- None.

### Migration
- None. Finished sound is now always 48 kHz (44.1 kHz sound files used to keep 44.1 kHz).

## [0.9.0] - 2026-11-30

### Files
- New `src/shared/enhance-plan.js`: `ENHANCE_RATE` (48000), `STAGES`, `stageFraction`,
  `decodeArgs` (`-map 0:a:0 -af aresample=async=1:first_pts=0 -ac 1 -ar 48000 -c:a pcm_f32le`),
  `enhancedArgs(plan, input, sound, output, filter)` (picture copied, sound from input 1).
- New `src/shared/studio-chain.js`: `STUDIO_LEVEL_LUFS` (−26), `STUDIO_STEPS` (high-pass, EQ,
  `acompressor` 2:1), `preGainDb`, `studioMeasureFilter`, `studioFinalFilter`.
- New `src/main/enhance/`: `enhance-file.js` (`enhanceFile(input, { enhancer, onProgress,
  signal })`), `index.js` (`createEnhancer(app)`), `sidon-enhancer.js` (`createSidonEnhancer`,
  `runWorker`, `runWithFallback`, `TRIES = ['dml', 'dml', 'cpu']`), `model-files.js` (`MODEL`
  pinned to soniqo/Sidon-ONNX@a6dce244 fp32 with SHA-256s, `modelDirFor`, `isModelReady`,
  `markChecked`), `download.js` (`downloadModel`, `.part` + SHA-256, one retry, 30 s no-data
  guard), `fake-enhancer.js`.
- New `src/main/enhance/worker/`: `sidon-worker.js` (forked with `ELECTRON_RUN_AS_NODE=1`; IPC
  `progress` / `done` / `error`), `sidon-model.js` (`loadSidon`, `pieceStarts`, `blendWeight`,
  `enhanceSound`), `frontend.js` + `fft.js` (Kaldi 80-mel w2v-BERT features), `wav.js`.
- New `src/main/copy-name.js`: `freeName(input, ext, suffix)` (moved out of `file-cleanup.js`).
- `src/main/file-cleanup.js`: `cleanUpFile(..., { mode: 'studio', enhancer })` calls
  `enhanceFile`. `src/main/voice-cleanup.js`: new `measureLufs(file, filter)`.
- `src/shared/file-cleanup-plan.js`: `CLEANUP_MODES = ['studio', 'voice', 'loudness']` (default
  `studio`), `copySuffix(mode)`, `cleanBase(file, suffix)`; new reason texts.
  `src/shared/voice-chain.js`: `LIMITER` exported.
- `src/main/cleanup-window.js`, `src/preload/cleanup-preload.cjs`, `src/renderer/cleanup/*`:
  Enhance wording, the Pro mic radio, `cleanup:progress` carries a stage (`download` / `enhance`).
- `src/renderer/index.html`: `#cleanup-btn` text. `build/installer.nsh`: "Take One Enhance.lnk"
  (desktop, Start menu, Send to); `removeOldLinks` deletes "Take One Clean-up.lnk".
- `electron-builder.yml`: `asarUnpack` `node_modules/onnxruntime-node/bin/**`; darwin, linux and
  win32/arm64 binaries left out.
- `package.json`: dependency `onnxruntime-node` 1.31.1 (exact).
- Tests: new `tests/unit/{enhance-plan,sidon-frontend,sidon-pieces,sidon-wav,studio-chain}`,
  `tests/integration/{enhance-file,model-download,sidon-enhancer,sidon-real}.node.test.js`,
  `tests/integration/helpers/fake-sidon-worker.js`, `tests/fixtures/sidon-frontend-1s.json`;
  `packaged.e2e.test.js` runs the real model from the build; `launch.js` sets
  `TAKEONE_FAKE_ENHANCER=1`; `phone-clips.js` `audioDelay`.

### API
- `cleanup:progress` is now `(file, fraction, stage)`; settings `mode` may be `studio`.
- New env `TAKEONE_FAKE_ENHANCER=1` (test mode only) swaps in the stand-in model.

### Migration
- None for settings (an unknown mode falls back to `studio`). The installer removes the old
  "Take One Clean-up" shortcuts. The model downloads to `%APPDATA%\Take One\models\` on first
  use (about 985 MB) and is kept on uninstall like other data.

## [0.8.0] - 2026-11-29

### Files
- `src/renderer/index.html`: `#cleanup-btn` (a link under `#voice-hint`); `styles.css` spacing.
- `src/renderer/wiring/media-wiring.js`: the button calls `window.takeOne.cleanUp.open()`.
- `src/preload/preload.cjs`: `cleanUp.open()` → IPC `cleanup:open`.
- `src/main/cleanup-window.js`: handles `cleanup:open` (opens or focuses the window).
- Tests: `tests/integration/cleanup-window.e2e.test.js` (the button opens one window).

### API
- New IPC `cleanup:open` (no arguments).

### Migration
- None.

## [0.7.0] - 2026-11-29

### Files
- New `src/shared/file-cleanup-plan.js`: `VIDEO_EXTS`, `SOUND_EXTS`, `accepts`, `fileName`,
  `cleanBase`, `normalizeCleanUpSettings`, `planCleanUp(file, info)` (`{ kind, ext, format, hevc }`
  or `{ reason }`), `cleanArgs(plan, input, output, filter)` (`-map 0:v:0 -c:v copy`, `-tag:v hvc1`
  for HEVC in MP4, `-map 0:a:0 -c:a aac -b:a 192k -af <filter>`, `-n`, no `+faststart`),
  `checkCleaned(plan, original, cleaned)` (±1 s), `progressSeconds(text)`.
- New `src/main/file-cleanup.js`: `cleanUpFile(input, { mode, onProgress, signal })` →
  `{ ok: true, file }` or `{ ok: false, reason }`; rejects when stopped.
- New `src/main/cleanup-window.js`: `createCleanUp(app)` → `{ open(files) }`; IPC
  `cleanup:load|save|take-waiting|choose|run|show|play`, events `cleanup:files`,
  `cleanup:progress`; settings file `cleanup.json` (`{ mode: 'voice' | 'loudness' }`); test
  override `TAKEONE_TEST_CLEANUP_FILES` for Choose files….
- New `src/preload/cleanup-preload.cjs` (`window.cleanUp`) and `src/renderer/cleanup/`
  (`index.html`, `cleanup.css`, `cleanup.js`, `queue.js`, `row-view.js`).
- `src/main/ffmpeg.js`: `runFfmpeg(args, { onProgress, signal })`. With `onProgress` it adds
  `-progress pipe:1 -nostats`; when stopped it rejects only after ffmpeg has exited.
- `src/shared/ffmpeg-info.js`: `video.cover` is true for album art (`(attached pic)`).
- `src/main/start-mode.js`: `CLEAN_UP_FLAG`, `filesToCleanUp(argv, appPath)`,
  `wantsCleanUp(argv, appPath)`. `src/main/main.js`: `openFor(argv)` for the first and second start.
- `build/installer.nsh`: generic `addLink`/`removeLink` macros; "Take One Clean-up.lnk"
  (`--clean-up`) on the desktop, in the Start menu and in `$SENDTO`.
- Tests:
  - New: `tests/unit/file-cleanup-plan.test.js`, `tests/unit/cleanup-queue.test.js`,
    `tests/integration/file-cleanup.node.test.js`, `tests/integration/cleanup-window.e2e.test.js`,
    and helper `tests/integration/helpers/phone-clips.js`.
  - Updated: `tests/unit/start-mode.test.js`, `tests/unit/ffmpeg-info.test.js` (+ fixture
    `ffmpeg-i-mp3-cover.txt`), `tests/integration/packaged.e2e.test.js`, helpers `launch.js`
    (`launchCleanUp`) and `audio.js` (`soundSource` exported).

### API
- New start flag `--clean-up [files…]`. A video or sound file passed without the flag also opens
  the clean-up window.

### Migration
- None. The installer adds the new shortcuts; uninstalling removes them.

## [0.6.0] - 2026-11-29

### Files
- New `src/shared/voice-chain.js`: `VOICE_MODES`, `TARGET_LUFS` (−14), `NOISE_DELAY_SEC` (0.025),
  `normalizeVoiceMode`, `voiceModeFor({ cleanUp, computerSound })`, `voiceFilters(mode)`,
  `loudnessGainDb(lufs)` (capped −12…+24), `measureFilter(mode)`, `finalFilter(mode, gainDb)`,
  `parseIntegratedLufs(stderr)`.
  - Chain: `highpass=f=80`, `afftdn=nr=10:nf=-50:tn=1`, `asetpts=PTS-0.025/TB`, `atrim=start=0`,
    `lowshelf=f=800:g=3`, `equalizer=f=2000:t=o:w=2.6:g=-3`, `highshelf=f=5000:g=3`,
    `acompressor=threshold=-30dB:ratio=2.5:knee=6:attack=5:release=150`, then `volume=<gain>dB`
    and `alimiter=limit=-2dB:level=0:latency=1`.
- New `src/main/voice-cleanup.js`: `measureGainDb(rawPath, mode)` (an `ebur128` pass with
  `-vn -f null`) and `cleanUpFilter(rawPath, rawInfo, voice)`.
- `src/main/finalize.js`: `finalizeRecording({ ..., voice = 'off' }, { cleanUpFilter })`. It tidies
  with the filter, then plainly if that fails. The result gains `voiceCleanUp`:
  `'done' | 'skipped' | 'failed'`, left out when off.
- `src/shared/ffmpeg-args.js`: `chooseTidy(info, { cleanSound })` (AAC with sound to clean →
  `audio`); `tidyArgs(kind, input, output, audioFilter)` adds `-af` (never for `copy`).
- `src/main/recording-ipc.js` and `src/preload/preload.cjs`: `rec:finish(id, expectedSec, voice)`,
  `rec:recover(rawPath, voice)`.
- Page:
  - `src/renderer/app.js`: `liveTracks().voiceMode()`; recovery gets `loudness` or `off`.
  - `src/renderer/media/recorder.js`: `createRecorder({ voice })`.
  - `src/renderer/recording/controller.js`, `recovery-prompt.js` and `take-messages.js`:
    `showSaved(file, warning, voiceCleanUp)`, with the "Saved without voice clean-up" note.
  - `src/renderer/ui/device-panel.js`, `src/renderer/wiring/media-wiring.js` and `index.html`:
    `#voice-toggle` and `#voice-hint`.
- `src/shared/settings-schema.js`: setting `voiceCleanUp` (default `true`).
- Tests:
  - New: `tests/unit/voice-chain.test.js`, `tests/integration/voice-cleanup.node.test.js`,
    `tests/regression/LESSON-007-noise-filter-delay.test.js`,
    `tests/integration/voice.e2e.test.js`, and helper `tests/integration/helpers/audio.js`.
  - Updated: `tests/unit/ffmpeg-info.test.js`, `tests/unit/settings-schema.test.js`, and
    `tests/integration/packaged.e2e.test.js` (the take reports `voiceCleanUp: 'done'`).

### API
- IPC `rec:finish` and `rec:recover` take an optional last argument `voice`
  (`'voice' | 'loudness' | 'off'`). Leaving it out, or an unknown value, behaves like 0.5.0.

### Migration
- None needed. 0.5.x settings files gain `voiceCleanUp: true` when loaded.

## [0.5.0] - 2026-11-29

### Files
- New `src/main/start-mode.js`: `PROMPTER_ONLY_FLAG` (`--teleprompter`), `wantsPrompterOnly(argv)`.
- `src/main/main.js`: `openMainWindow()`; `start()` opens the recorder window or only the
  teleprompter; `second-instance` handler `onSecondStart(event, argv)` replaces
  `focusMainWindow`; `mainWindow` is reset to `null` on `closed`. The teleprompter's
  hidden-from-capture check is now `!mainWindow || capture.isHidden()`.
- `src/main/prompter-window.js`: `open({ focus })` (`show()` with focus, `showInactive()` without);
  `open` is now returned.
- New `build/installer.nsh` and `electron-builder.yml` `nsis.include`: "Take One
  Teleprompter.lnk" on the desktop and in the Start menu (`$appExe --teleprompter`, AUMI
  `${APP_ID}`), removed on uninstall.
- New `src/renderer/overlays/guide-grid.js`: `thirdsLines(w, h)`, `drawGrid(ctx, w, h, dpr)`.
- `src/renderer/overlays/selection-layer.js`: `render({ ..., grid })` draws the grid first.
- `src/renderer/wiring/overlay-wiring.js` passes `grid`; `src/renderer/index.html` and
  `src/renderer/ui/picture-panel.js`: `#grid-toggle`.
- `src/shared/settings-schema.js`: setting `grid` (default `true`).
- Tests: new `tests/unit/start-mode.test.js`, `tests/unit/guide-grid.test.js`,
  `tests/integration/prompter-only.e2e.test.js`, `tests/integration/grid.e2e.test.js`;
  `tests/unit/settings-schema.test.js`, `tests/integration/packaged.e2e.test.js` and
  `tests/integration/helpers/launch.js` (`launchPrompterOnly`, `runRawCopy` extra arguments)
  updated.

### API
- Command line: `--teleprompter` starts only the teleprompter.
- `createPrompter(...)` now also returns `open({ focus })`.

### Migration
- None needed. 0.4.x settings files gain `grid: true` when loaded. Installing 0.5.0 over 0.4.0 adds
  the two new shortcuts.

## [0.4.0] - 2026-10-17

### Files
- New `src/renderer/scene/follow.js`: `FOLLOW_STYLES`, `startFollow()`,
  `followStep(state, target, scale, dtSec, style)` (comfort zone, steadied aim, critically damped
  spring).
- `src/renderer/scene/auto-frame.js`: `panScale(src, out, zoom)`; `smoothToward()` removed.
- `src/renderer/media/auto-framer.js`: one `followStep` per camera frame with the chosen style;
  turning auto-frame off resets the follow state.
- `src/shared/settings-schema.js`: `AUTO_FRAME_FOLLOWS`, setting `autoFrameFollow` (default `calm`).
- `src/renderer/index.html`, `src/renderer/ui/picture-panel.js`: the Follow row (`#autoframe-follow`,
  `#follow-calm|normal|quick`).
- Tests: new `tests/unit/auto-frame-follow.test.js`, `tests/bugs/BUG-032-autoframe-moves-too-much.test.js`;
  `tests/unit/auto-frame.test.js`, `tests/unit/settings-schema.test.js` and
  `tests/integration/autoframe.e2e.test.js` updated.

### API
- None for the page or main process. `smoothToward()` is gone (it was only used by the auto-framer).

### Migration
- None needed. 0.3.x settings files gain `autoFrameFollow: 'calm'` when loaded.

## [0.3.0] - 2026-10-17

### Files
- **Main:**
  - new `src/main/screen-capture.js`: `screen:list-sources`, `screen:choose`,
    `app:hide-from-capture`, and a `setDisplayMediaRequestHandler` that answers with the chosen
    source plus `audio: 'loopback'` when computer sound is on
  - new `src/main/source-list.js`: `toSourceList()` (screens first, own windows dropped)
  - `main.js`: permission `display-capture`; registers screen capture
  - `prompter-window.js`: a new teleprompter window follows the content-protection state
  - `paths.js`: two fake cameras (`device-count=2`), `usesFakeScreen()`, `TAKEONE_REAL_SCREEN`
- **Preload:** `screen.list()`, `screen.choose(id, sound)`, `app.hideFromCapture(on)`.
- **Shared:** new `settings-source.js` (`SOURCES`, `SCREEN_BUBBLE_PLACES`, `defaultScreen`,
  `normalizeSource`, `normalizeScreen`); `settings-schema.js` adds `source`, `screen`,
  `screenBubblePlace`; `settings-look.js` `normalizePlace(v, default)`.
- **Renderer, media:**
  - new `screen-session.js`, `audio-mix.js`
  - `compositor.js` rewritten: `setCamera(track)` / `setScreen(track)`. Camera mode is paced by
    the camera; with a screen, a 30 fps `setInterval` draws the newest screen and camera frames
    (one of each is kept, older ones closed); otherwise a 15 fps idle preview.
  - `media-session.js`: `setCameraWanted(on)`; a camera picked while it's off is remembered only
  - `auto-framer.js` uses `bubbleLayout`
- **Renderer, scene:** new `bubble-layout.js`, `screen-painter.js`; `draw-scene.js` takes
  `{ camera, screen }` frames; `bubble.js` and `camera-painter.js` follow the source.
- **Renderer, UI and wiring:** new `ui/source-panel.js`, `ui/screen-picker.js`,
  `wiring/source-wiring.js`; `recording/controller.js` (preflight per source, screen-ended
  message, `chooseScreen`), `take-messages.js` (`showNoScreen`), `recording-wiring.js`,
  `media-wiring.js`, `overlays/actions.js`, `app.js` (`liveTracks`), `index.html`, `styles.css`.
- **Review fixes and the warm-up:**
  - new `src/renderer/recording/preflight.js` (`preflight`, `sourceReady`) and `track-watch.js`
    (`watchTracks`), moved out of `controller.js`
  - new `src/renderer/media/encoder-warmup.js`; `recorder.js` exports `recorderOptions(type)`
  - `src/shared/settings-source.js` `isScreenSource()`, used by `bubble-layout.js`,
    `draw-scene.js`, `source-panel.js`, `look-panel.js`, `app.js` and the record checks
  - `source-wiring.js` rewritten: newest request wins, a lock during takes, `settled()`
  - `look-panel.js` + `index.html`: bubble settings follow `bubbleLayout()`; `#bubble-around-rows`,
    `#bubble-shape-hint`
  - `audio-mix.js`: `set({ mic, computer })`, computer sound at `COMPUTER_LEVEL = 0.5`
  - `main/source-list.js`: `displayMediaAnswer()` (`null` means no); own windows dropped by id
  - `main/paths.js`: a real-screen check (`TAKEONE_REAL_SCREEN=1`) leaves out
    `use-fake-ui-for-media-stream`, so it reaches Take One's handler (LESSON-006)
- **Tests:** new `tests/unit/screen-layout.test.js`, `tests/unit/screen-sources.test.js`,
  `tests/unit/audio-mix.test.js`, `tests/integration/screen.e2e.test.js`,
  `tests/bugs/BUG-024`…`BUG-031`, `tests/regression/LESSON-004-recorder-ignores-frame-timestamps.e2e.test.js`,
  `tests/regression/LESSON-006-real-screen-check-is-real.test.js`;
  `tests/unit/draw-scene.test.js` updated. Helpers: `largestFrameGap()` and `frameTimes()` in
  `tests/integration/helpers/probe.js`; `startTake()` waits for the encoder warm-up.

### Fixed
- Before release, from the whole-branch review: BUG-024 (screen could change mid-take), BUG-025
  (quick source switches), BUG-026 (lost during the countdown), BUG-027 (same screen again),
  BUG-028 (bubble settings in the screen modes), BUG-029 (display-media handler never answered on
  error), BUG-030 (own windows matched by title).
- BUG-031 (since 0.1.0): the first take after start dropped about 0.7 s of frames while the H.264
  encoder started; a warm-up recording at startup takes that hit instead.

### API
- `window.takeOne.screen.list(options)` returns `[{ id, name, kind: 'screen' | 'window', thumbnail }]`
  (`{ thumbnails: false }` skips the thumbnails);
  `screen.choose(id, sound)`; `app.hideFromCapture(on)`.
- New IPC channels: `screen:list-sources`, `screen:choose`, `app:hide-from-capture`.
- Compositor: `start(track)` is replaced by `setCamera(track)` and `setScreen(track)`.
- `drawScene(ctx, frames, scene, painters, timeMs)` takes `frames = { camera, screen }`.

### Migration
- None needed. 0.2.x settings files gain `source: 'camera'`, `screen` and `screenBubblePlace`
  with defaults when loaded.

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
