# Take One 0.2.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Prince chose Native). Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** add 1:1 and 4:5 shapes, Teams-style backgrounds, a draggable round/rounded camera bubble
with fill and border, a circle laser frame, and a floating teleprompter.

**Architecture:**
- A camera painter replaces the plain camera draw: around-fill → backdrop → you (masked) → border.
- A MediaPipe selfie segmenter makes a person mask synchronously per frame.
- The bubble is a pseudo-item in the overlay editor.
- The teleprompter is a second window that the main window starts and stops through main.

**Tech stack:** as 0.1 (Electron 44, MediaPipe tasks-vision 1.0.1), plus
`assets/models/selfie_segmenter_landscape.tflite`.

**Spec:** `docs/requirements.md` §6 (R34–R40). The 0.1 plan and review are in `docs/tasks/archive/0.1-plan.md`.

**Status:** Prince approved the design and asked for a straight build (2026-10-17).
**Board:** "Take One 0.2.0: square + 4:5, background effects, camera bubble, teleprompter".
**Branch:** `change/v0.2-backgrounds-teleprompter`.

## Scope, non-goals, testing
- **Scope:** R34–R40.
- **Non-goals:** see-through files, a virtual camera, video backgrounds, the next-round extras
  (screen + camera, layouts, touch-up, captions).
- **Tests:**
  - **Unit:** new pure maths, in `tests/unit/`.
  - **End-to-end** (fake camera), in `tests/integration/`:
    - every new shape records at the right size
    - green screen and picture backgrounds colour the preview
    - the bubble draws its fill and moves when dragged
    - F8 opens the teleprompter, and it scrolls during a take
  - **One-off real-face check** of the cut-out (not committed; the photo stays out of the repo).
  - **Whole-branch review** at the end; bugs go to `docs/bugs/` with `tests/bugs/`.

## Global constraints (same as 0.1, plus)
- **Files:** each file has one job; aim for under 150 lines, never over 200.
- **Performance:**
  - Segmentation input is 256×144.
  - The mask is turned into alpha on a 256×144 canvas.
  - Scratch canvases are made once and reused.
- **Element ids:**
  - Shape buttons: `#format-square`, `#format-feed`
  - Background: `#bg-mode` (select: none/blur/picture/colour/green), `#bg-blur`, `#bg-colour`, `#bg-picture`
  - Bubble: `#bubble-shape` (select: full/circle/rounded), `#bubble-around` (select), `#bubble-around-colour`,
    `#bubble-around-picture`, `#bubble-border` (select), `#bubble-border-colour`, `#bubble-border-width`, `#bubble-laser-style`
  - Teleprompter: `#prompter-btn` (main window); in the teleprompter window `#script`, `#reader`, `#speed`, `#size`
- **Test hook additions:**
  - `__takeOneTest.segmenterReady()`
  - `__takeOneTest.bubble()`, the bubble's box in output pixels

## Tasks

### Task 1: 1:1 and 4:5 shapes (R34)
**Files:** `src/shared/settings-schema.js`, `src/renderer/scene/camera-fit.js` (`OUTPUT_SIZES`),
`src/renderer/ui/picture-panel.js`, `src/renderer/index.html`; tests `tests/unit/settings-schema.test.js`,
`tests/integration/formats.e2e.test.js`.
- [x] Unit tests:
  - `FORMATS` = landscape, portrait, square, feed
  - old settings with only landscape/portrait gain empty `square`/`feed` lists
  - `OUTPUT_SIZES.square` = 1080×1080 and `OUTPUT_SIZES.feed` = 1080×1350
- [x] Implement, adding 1:1 and 4:5 buttons to the shape row.
- [x] e2e: 1:1 → canvas 1080×1080 and a 2 s take probes 1080×1080; 4:5 → 1080×1350.
- [x] Commit `feat: 1:1 and 4:5 picture shapes`.

### Task 2: Person cut-out engine (R35, R39, R40)
**Files:**
- `src/renderer/media/mediapipe.js` (shared loader)
- `src/renderer/media/face-tracker.js` (now uses the loader)
- `src/renderer/media/segmenter.js`
- `src/renderer/scene/person-mask.js`
- `tests/unit/person-mask.test.js`

**Interfaces:**
- `loadVision(): Promise<{ vision, fileset }>` and `modelUrl(name)`.
- `maskToAlpha(confidence: Float32Array, previous: Float32Array|null, out: Uint8ClampedArray): Float32Array`
  - returns the blended confidence to keep for the next frame
  - alpha = 255 × smoothstep(0.3, 0.7, blended), with blended = 0.5 × new + 0.5 × previous
- `createSegmenter({ onUnavailable }) -> { process(frame): void, mask(): HTMLCanvasElement|null, ready(): boolean, close() }`
  - `process` draws the frame onto a 256×144 canvas, calls `segmentForVideo` synchronously and
    updates the 256×144 mask canvas
  - it does nothing until loaded; the first call starts the load

- [x] Unit tests for `maskToAlpha`:
  - 0 → 0, 1 → 255, 0.5 → 128
  - blending with the previous frame
  - it returns the blended values
- [x] Implement; the face tracker now uses `loadVision`.
- [x] Commit `feat: offline person cut-out engine`.

### Task 3: Backgrounds (R35, R39)
**Files:**
- `src/renderer/scene/camera-painter.js`, `src/renderer/scene/backdrop.js`
- `src/renderer/scene/draw-scene.js` (camera painting injected)
- `src/renderer/ui/look-panel.js`, `src/renderer/wiring/look-wiring.js`
- `src/renderer/index.html`, `src/renderer/app.js`
- tests `tests/unit/backdrop.test.js`, `tests/integration/background.e2e.test.js`

**Interfaces:**
- `createCameraPainter({ images, getMask }) -> paint(ctx, frame, scene, timeMs)`
- `scene` gains `background`, `bubble` and `place`
- `coverRect(srcW, srcH, boxW, boxH) -> {sx, sy, sw, sh}`, for pictures
- `blurPx(strength 0–1) -> 1…12` px, applied on a 1/8-size copy

- [x] Unit tests:
  - `coverRect` crops the centre of a too-wide and of a too-tall picture
  - `blurPx` gives 1 at 0 and 12 at 1
- [x] Implement the painter for shape Full (the bubble comes in Task 4), with the Background
  section in the sidebar. The cut-out runs only when Background ≠ None. Until the segmenter is
  ready, the plain camera is shown.
- [x] e2e (the fake camera has no person, so the backdrop fills the picture):
  - **green screen:** the centre pixel is ≈ #00FF00
  - **Colour #2244ff:** the centre pixel is ≈ that colour
  - **picture** (TAKEONE_TEST_IMAGE, red): the centre is red
  - **blur:** not green, and different from None
  - **record with green screen 2 s:** the frame at 1 s is green
  - no "couldn't start" message, and `segmenterReady()` becomes true
- [x] One-off real-face check (face video): with green screen, the face pixels aren't green and the corners are.
- [x] Commit `feat: Teams-style backgrounds with live person cut-out`.

### Task 4: Camera bubble (R36)
**Files:**
- `src/renderer/scene/bubble.js`
- `src/renderer/scene/camera-painter.js`, `src/renderer/scene/draw-laser.js` (path by shape)
- `src/renderer/overlays/actions.js` (pseudo-item `camera`)
- `src/renderer/wiring/overlay-wiring.js`, `src/renderer/ui/look-panel.js`
- tests `tests/unit/bubble.test.js`, `tests/unit/overlay-actions.test.js`, `tests/integration/bubble.e2e.test.js`

**Interfaces:**
- `bubbleBox(place, out) -> {x, y, w, h}`, a square with side `size × min(out.w, out.h)` centred on (cx·w, cy·h)
- `placeFromBox(box, out) -> {cx, cy, size}`, clamped so it stays on the canvas
- `bubbleItem(settings) -> { id: 'camera', type: 'bubble', x, y, w, h, visible: true } | null` (null when shape is Full)
- `actions.selected()` / `actions.update('camera', patch)` route to `bubblePlace[format]`
  (x/y/w/h) and `bubble` (look keys); no undo history for the bubble

- [x] Unit tests:
  - box ↔ place round trip
  - size clamps to 0.15–1
  - `bubbleItem` is null for Full
  - `update('camera', {x, y, w, h})` moves the place, not the overlays
- [x] Implement:
  - clip path for circle or rounded (radius 0.2 × side)
  - fill around: colour / picture / blurred camera
  - borders: line, or a laser ring through `drawLaser` with a circle or rounded path
  - the editor hit-tests the bubble behind all overlays, with corner handles keeping it square
- [x] e2e:
  - circle + Colour #2244ff around: the corner pixel ≈ #2244ff, the centre ≠ #2244ff
  - dragging the bubble 100 px right moves `bubble().x` by about 100 × scale
  - recording keeps the circle
- [x] Commit `feat: round or rounded camera bubble with fill and border`.

### Task 5: Circle laser frame (R37)
**Files:** `src/renderer/overlays/model.js` (laser `shape: 'rect'`), `geometry.js` (ring hit test),
`src/renderer/ui/prop-fields.js`; test `tests/unit/overlay-geometry.test.js`.
- [x] Unit tests: a circle laser is hit on its ring, not in the middle or the corners.
- [x] Implement, adding a Shape select (Rectangle/Circle) to the laser settings.
- [x] Commit `feat: circle option for the laser frame`.

### Task 6: Teleprompter (R38)
**Files:**
- main: `src/main/prompter-window.js`, `src/main/json-store.js`
- preload: `src/preload/prompter-preload.cjs`
- page: `src/renderer/prompter/{index.html,prompter.css,prompter.js,scroller.js,controls.js}`
- main window: record-bar button + F8 in `src/renderer/wiring/recording-wiring.js`, start/stop notify in `controller.js`
- tests `tests/unit/scroller.test.js`, `tests/unit/json-store.test.js`, `tests/integration/teleprompter.e2e.test.js`

**Interfaces:**
- `createJsonStore(file, normalize)` -> `{ load, save }`, written as temp file + rename
- `normalizePrompter(raw)`:
  - `{ script: '', speed: 3, fontSize: 48, mirror: false, opacity: 0.92 }`
  - speed clamps to 1–10, font size to 24–120, opacity to 0.4–1
- `pxPerSecond(speed, fontSize)` = speed × 0.15 × fontSize × 1.4
- `advance(pos, dtMs, pxps, max) -> next pos`, clamped to 0…max

- [x] Unit tests:
  - `pxPerSecond(3, 48)` ≈ 30.24
  - `advance` clamps at the end
  - `normalizePrompter` fills and clamps
  - the json store round-trips
- [x] Implement:
  - the window: frameless, always on top, bounds remembered, closes with the main window
  - the page: read and edit modes, keys, opening a file through main
  - the main window sends `start` when recording begins and `stop` when the take ends
- [x] e2e:
  - F8 opens a second window titled "Teleprompter"
  - typing a script saves it
  - starting a take makes the reader scroll (scrollTop grows); stopping holds its position
  - F8 again closes the window
- [x] Commit `feat: floating teleprompter that starts with Record`.

### Task 7: Release 0.2.0
- [x] Docs:
  - README features
  - manual checklist (real-face cut-out, bubble look, teleprompter under the webcam)
  - changelogs 0.2.0
  - spec file list
- [x] Bump `package.json` to 0.2.0, run every test, build the installer, upgrade the installed
  app, run the packaged tests against it.
- [x] Whole-branch review by a fresh reviewer; fix real findings with `tests/bugs/` tests.
- [x] Tag `v0.2.0` locally (no push). Board: the 0.2.0 card goes to Waiting / check. Fill in the Review below.

## Review (2026-10-17)

**Result:** all of R34–R40 is built and working.
- **Shapes:** 1:1 and 4:5 record at 1080×1080 and 1080×1350.
- **Background:** blur, picture, colour and green screen work.
- **Real-face check:** a clean cut-out, at a steady 30 fps with the cut-out running.
- **Camera bubble:** circle and rounded, with colour/picture/blur around it and a line or laser ring.
- **Laser frame:** has a circle option.
- **Teleprompter:** a floating window that starts and stops with the take and remembers its script.
- **Packaged build:** recording, green screen and auto-frame all work in the 0.2.0 installer build.
- **Tests:** 224 unit tests and 50 end-to-end tests.

**What changed from the plan:**
- I wrote `bubble.js` and `bubble-painter.js` in Task 3, because the camera painter needed them;
  they were planned for Task 4.
- Picking "Picture" (as background or around the bubble) now opens the file picker straight away.
  The first e2e test showed the "Choose picture" button was hidden until a picture mode was picked.
- The teleprompter's reading line now runs through the middle of the line being read.
- `settings-store.js` now uses the new shared `json-store.js`.

**Whole-branch review:** a fresh reviewer read every change since v0.1.1 and found 10 problems,
all fixed before release (BUG-014 to BUG-023). Each has a `tests/bugs/` test that fails on the
code before the fix:
- **The two serious ones:** every overlay added in 1:1 or 4:5 got the same id; F8/F9 stopped
  working once the teleprompter had the keyboard.
- **Smaller:**
  - auto-frame aimed wrong inside a bubble
  - a quick F9 double-tap left the teleprompter scrolling
  - the bubble jumped at its size limits
  - blur darkened the edges
  - bubble drags added an empty undo step
  - quick teleprompter edits were lost on close
  - old lasers showed a blank Shape box
  - "Open…" failed silently
- The missing `tests/unit/backdrop.test.js` was added.

**Open items:**
- Prince's real-hardware checks: rows 13–17 of `docs/manual-test-checklist.md`. They cover hair and
  hand edges in his room, green screen in CapCut, and the teleprompter under his webcam.
- R40 performance on his real 1080p camera (the fake camera and the test video both held 30 fps).
- Next round on the board: screen + camera, saved layouts, touch-up, auto-captions.
