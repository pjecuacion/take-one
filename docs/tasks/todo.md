# Take One 0.3.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Prince chose Native). Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** record your screen (a whole screen or one window), with or without your camera as a
bubble, plus computer sound, in a steady 30 fps 1080p MP4.

**Architecture:**
- The main process lists capture sources and answers `getDisplayMedia()` with the chosen one
  (plus loopback audio).
- The page keeps the screen stream in a screen session and mixes mic + computer sound with Web Audio.
- The compositor reads screen frames into a "latest frame" slot. It's paced by the camera, or by a
  30 fps timer in Screen only.
- Drawing puts the screen first (contain-fit), then the camera bubble, then the overlays.

**Tech stack:** as 0.2 (Electron 44 `desktopCapturer`, `setDisplayMediaRequestHandler`, `setContentProtection`).

**Spec:** `docs/requirements.md` §7 (R41–R49). Earlier plans are in `docs/tasks/archive/`.

**Status:** Prince approved the design and asked for a straight build (2026-10-17).
**Board:** "Take One 0.3.0: screen + camera".
**Branch:** `change/v0.3-screen-camera`.

## Scope, non-goals, testing
- **Scope:** R41–R49.
- **Non-goals:** auto-zoom on clicks, screen cropping, 1440p/4K output, two screens at once, per-app sound.
- **Tests:**
  - **Unit:** layout maths, bubble layout, source list.
  - **End-to-end** (fake media, `device-count=2`):
    - pick the "Test screen" and record with camera and with computer sound → MP4 with video and audio
    - Screen only turns the camera off
    - the screen ending mid-take saves the take
    - windows are hidden from capture in the screen modes
  - **One-off real check:** `getDisplayMedia` + loopback on this PC, with nothing saved.
  - **Whole-branch review**, with bugs logged to `docs/bugs/` and `tests/bugs/`.

## Global constraints (as before, plus)
- **Element ids:**
  - Source buttons: `#source-camera`, `#source-screen-camera`, `#source-screen`
  - Source panel: `#screen-choose`, `#screen-name`, `#screen-sound`, `#screen-fill`
  - Picker: `#screen-picker` (cards `.source-card`, each with `data-id`), `#picker-cancel`
- **Test env:** with `TAKEONE_FAKE_MEDIA=1`, the fake device switch gets `device-count=2`, and
  `screen:list-sources` returns `[{ id: 'test:screen', name: 'Test screen', kind: 'screen' }]`.
- **Test hooks:** `__takeOneTest.screenTrack()` and `__takeOneTest.cameraOn()`.

## Tasks

### Task 1: Settings and layout maths (R41, R43, R48)
**Files:**
- `src/shared/settings-source.js` (new)
- `src/shared/settings-schema.js`
- `src/renderer/scene/bubble-layout.js` (new)
- `src/renderer/scene/screen-painter.js` (new, maths part)
- tests `tests/unit/settings-source.test.js`, `tests/unit/screen-layout.test.js`

**Interfaces:**
- `SOURCES = ['camera', 'screen+camera', 'screen']`
- `defaultScreen() = { id: null, name: null, sound: true, fill: '#0f1115' }`
- default screen-mode bubble places:
  - landscape: cx 0.86, cy 0.78, size 0.3
  - portrait: cx 0.5, cy 0.8, size 0.45
  - square: cx 0.8, cy 0.8, size 0.32
  - feed: cx 0.8, cy 0.82, size 0.34
- `bubbleLayout(settings) -> { shape, place, key }`:
  - in the screen modes, shape Full becomes Circle and the key is `screenBubblePlace`
  - in Camera mode, the key is `bubblePlace`
- `screenRect(src, out, format) -> {x, y, w, h}`: contain-fit, vertically centred in
  landscape/square and at 25% of the spare height in portrait/feed

- [x] Unit tests:
  - defaults and repair
  - `bubbleLayout` for each source
  - `screenRect` for 16:9 into 16:9 (fills), 16:9 into 9:16 (upper part) and 21:9 into 16:9
    (bars top and bottom)
- [x] Implement; `bubbleItem`, `actions`, `camera-painter` and `auto-framer` use `bubbleLayout`.
- [x] Commit `feat: screen source settings and layout maths`.

### Task 2: Main-process capture (R42, R44, R45)
**Files:**
- `src/main/screen-capture.js` (new), `src/main/main.js` (permission `display-capture`, register),
  `src/main/prompter-window.js` (hide from capture)
- preload `screen.list()`, `screen.choose(id, sound)`, `app.hideFromCapture(on)`
- `src/main/paths.js` (`device-count=2`)
- test `tests/unit/screen-sources.test.js`

**Interfaces:**
- `toSourceList(sources, ownTitles) -> [{ id, name, kind, thumbnail }]`: kind from the id prefix;
  Take One's windows dropped; screens first
- `registerScreenCapture({ getWindows, isTest })`

- [x] Unit tests: mapping, dropping own windows, ordering.
- [x] Implement, then do the one-off real check: list sources; `getDisplayMedia` returns a video
  track and, with sound, an audio track; frames arrive; nothing is written.
- [x] Commit `feat: list screens and windows and capture them with computer sound`.

### Task 3: Screen session, sound mix and the Source UI (R41, R42, R44, R49)
**Files:**
- `src/renderer/media/screen-session.js`, `src/renderer/media/audio-mix.js`
- `src/renderer/ui/source-panel.js`, `src/renderer/ui/screen-picker.js`
- `src/renderer/wiring/source-wiring.js`
- `src/renderer/media/media-session.js` (`setCameraWanted`)
- `src/renderer/index.html`, `styles.css`

**Interfaces:**
- `createScreenSession({ onEnded })` -> `{ open(source, sound) -> Promise<MediaStream>, close(), videoTrack(), audioTrack() }`.
  In test mode, `test:screen` uses the second fake camera.
- `createAudioMix()` -> `{ set(tracks), track(), close() }`.

- [x] Implement:
  - the panel shows the three sources, the chosen screen's name (click it to change), the computer sound
    switch with its headphones tip, and the gap colour
  - the picker lists screens, then windows, with thumbnails
  - choosing reopens the screen
  - Screen only turns the camera off
- [x] Commit `feat: choose a screen or window, with computer sound`.

### Task 4: Compositor and drawing (R43, R46, R48)
**Files:**
- `src/renderer/media/compositor.js` (`setCamera`, `setScreen`, pacing)
- `src/renderer/scene/draw-scene.js` (frames object), `screen-painter.js`, `camera-painter.js`
- wiring
- tests `tests/unit/draw-scene.test.js`, `tests/integration/screen.e2e.test.js`

- [x] Implement:
  - the latest screen frame is kept in a slot (the old one is closed)
  - pacing: Camera mode from the camera; with a screen, a 30 fps timer that draws the newest
    camera picture (changed during the build so a slow webcam can't make screen takes choppy, see R46)
  - the screen is drawn first in the screen modes, then the bubble (no fill around it)
- [x] e2e:
  - Screen + camera: the preview shows the test screen with the bubble
  - recording 2 s gives an MP4 of 1920×1080 with audio
  - Screen only: the camera is off (`cameraOn()` false) and recording still gives about 30 fps
  - added during the build: Screen + camera stays at 30 fps with a 15 fps camera; a screen take
    keeps its frames while minimised; picking a camera in Screen only leaves it off
- [x] Commit `feat: draw and record the screen with the camera bubble`.

### Task 5: Recording rules (R44, R45, R47)
**Files:**
- `src/renderer/recording/controller.js` (screen ended, preflight per source)
- `src/renderer/wiring/recording-wiring.js` (audio track choice, locks)
- e2e `tests/integration/screen.e2e.test.js`

- [x] Implement:
  - preflight: the screen modes need a chosen screen, and the camera is optional; Camera mode as before
  - the take's audio is the mix when computer sound is on, otherwise the raw mic
  - the screen ending stops and saves the take
  - source and picker are locked during a take
- [x] e2e:
  - a screen ending mid-take saves and says so
  - main window `isContentProtected()` is true in the screen modes and false in Camera mode
- [x] Commit `feat: screen recording rules (sound, locks, hiding, ended screen)`.

### Task 6: Release 0.3.0
- [x] Docs: README, manual checklist rows, changelogs, spec file list.
- [x] Version 0.3.0, every test, installer, upgrade the installed app, packaged checks.
- [x] Whole-branch review; fix real findings with `tests/bugs/` tests. Findings kept (all
  checked against the code):
  - [x] BUG-024 (high): the screen could still be changed during a take: the picker left open, an
    old "Choose…" message, or a pick still opening when Record was pressed. The take then lost
    computer sound and the "window went away → stop and save" rule.
  - [x] BUG-025: quick source switches could leave the screen captured in Camera mode; switching
    between the two screen modes restarted the capture.
  - [x] BUG-026: a screen (or camera) lost during the countdown still started a take with nothing
    to record.
  - [x] BUG-027: choosing the same screen again did nothing, so you were stuck after it went away.
  - [x] BUG-028: the bubble's border settings were hidden in the screen modes with the default
    shape; "Around it" showed where it does nothing.
  - [x] BUG-029: the main process could leave `getDisplayMedia()` waiting forever if listing
    sources failed.
  - [x] BUG-030: Take One's own windows were left out of the picker by title, which also hid other
    apps' windows called "Take One" or "Teleprompter".
  - [x] BUG-031 (found while checking these fixes; there since 0.1.0): the first take after
    opening froze for about 0.7 s while the video encoder started. A warm-up recording at startup
    takes that hit instead. LESSON-004 and LESSON-005 written.
  - [x] Changed: computer sound is mixed at half level (−6 dB), so your voice stays on top and
    loud sound doesn't clip.
  - [x] Changed: in Screen + camera, an unplugged camera no longer stops the take; the bubble goes
    and the screen keeps recording (the screen is the main picture there).
  - [x] Tidy: one `isScreenSource()` helper; the Record checks move to `recording/preflight.js`
    (the controller was 155 lines); looking up a saved screen skips the thumbnails.
  - Not changed, with reasons: frames switching between the camera's clock and the 30 fps clock
    (MediaRecorder stamps frames by arrival, see LESSON-004); a "who's asking" check on screen
    requests (navigation and new windows are blocked, so no other page can ask); factory functions
    over 40 lines (treated like classes, max 200, as elsewhere in the app).
- [x] Tag `v0.3.0` locally and merge into `main` locally. Ask before pushing. Board card to
  Waiting / check. Fill in the Review below.

## Review (2026-10-17)

**Result:** R41–R49 are built and working.
- **Record panel:** Camera, Screen + camera or Screen only. The picker lists screens, then windows,
  with previews.
- **Real-screen check** (in memory, nothing saved):
  - 26 screens and windows listed, and Take One isn't one of them
  - the real screen came in at 1920×1080 and 30.5 fps, with a real computer-sound track
  - an unknown window was refused
- **Screen + camera:** a 1920×1080 MP4 with sound. It stays at 30 fps with the camera slowed to
  15 fps, and keeps its frames while Take One is minimised.
- **Screen only:** the camera turns off, and the picture is steady.
- **Packaged build:** recording, Screen + camera, green screen and auto-frame work in the 0.3.0
  build and in the installed copy.
- **Tests:** 244 unit tests and 70 end-to-end tests, all passing.

**What changed from the plan:**
- **Pacing (R46):** with a screen, a steady 30 fps clock always sets the pace and draws the newest
  camera picture. The plan let the camera set the pace whenever it was on. A test with the camera
  slowed to 15 fps showed the screen dropping to about 14 fps.
- **Screen only:** a camera picked from the list meanwhile stays off (the first build turned it on).
- **After the review:** computer sound is mixed at half level (R44). An unplugged camera in
  Screen + camera keeps the take going without the bubble (R47).
- **Code tidy-up:** the Record checks and the track watch moved out of `controller.js`, which went
  from 155 to 142 lines.
- **Picker:** it says so when no screens are found, and it has dialog labels for screen readers.

**Whole-branch review:** a fresh reviewer read every change since v0.2.0. Seven real problems
were fixed before release (BUG-024 to BUG-030), each with a `tests/bugs/` test that failed before
the fix.
- **The serious one:** the screen could still be changed during a take, through the picker left
  open, an old message, or a screen still opening. That silenced computer sound and turned off the
  "went away → stop and save" rule.
- **Medium:**
  - quick source switches could leave the screen captured in Camera mode
  - a screen lost during the countdown still started a take
  - choosing the same screen again did nothing
  - the bubble's border settings were hidden in Screen + camera
- **Small:** a failed screen list left the page waiting; Take One's own windows were matched by
  title.
- What wasn't changed, and why, is listed under Task 6.

**Found along the way:**
- **BUG-031 (there since 0.1.0):** the first take after opening froze for about 0.7 s, in every
  mode. A warm-up recording at startup fixes it. The old tests hid it behind a 75% frame-count
  rule (LESSON-005).
- **LESSON-004:** the recorder ignores the timestamps on our frames, so switching clocks mid-take
  is harmless.
- **LESSON-006:** my first "real" screen checks went through Chromium's fake picker. That's fixed,
  and the checks were redone.

**Open items:**
- Prince's real-hardware checks: rows 18–27 of `docs/manual-test-checklist.md`. They cover a real
  screen and window, computer sound with headphones, the teleprompter over the screen, 9:16,
  Screen only, a dim room, headphones plugged in mid-take, the first take, and unplugging the camera.
- Pushing `main` and the tags `v0.1.0`–`v0.3.0` waits for Prince's OK.
- Next round (board card "Take One next round"): saved layouts, touch-up, auto-captions, and
  perhaps a volume slider for computer sound.
