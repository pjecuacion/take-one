# Take One — requirements and design

*Status: approved in chat 2026-10-17, written up for review · target version 0.1.0*

## 1. Why this exists

Prince records simple talking-head clips for the channels. Today that takes OBS (to record) plus
CapCut (to add shapes and text). Both are big tools for a small job. Take One does only this job:
open it → pick camera and mic → add overlays → record → get an MP4 that's ready to post or edit.

**Success looks like this:**
- Double-click to recording in under 10 seconds once the setup is remembered.
- The file plays and edits normally in CapCut and Premiere, and uploads to YouTube.
- No lost takes. A crash or a covered window never costs you the recording.

## 2. Scope for 0.1.0

### 2.1 Setup
- **R1** Camera and mic dropdowns list every connected device. They refresh when something is plugged in or out.
- **R2** Remembers the last camera and mic (by device id, falling back to the device name).
- **R3** Live mic level bar, with a red mark when the sound is too loud (clipping, peak above -1 dBFS).
- **R4** Mic sound is recorded without the browser's "video call" filters (echo cancellation, auto gain,
  noise suppression all off). One switch, **Reduce background noise**, turns noise suppression on.
- **R5** Format: **Landscape 16:9** (1920×1080) or **Portrait 9:16** (1080×1920).
- **R6** Camera picture: Mirror on/off; Zoom 1×–3×; move Left/Right and Up/Down inside the zoomed
  picture. The camera always fills the frame (extra is cropped, never black bars).

### 2.2 Overlays
- **R7** Types: Text, Box, Circle (ellipse), Arrow, Image (PNG, JPG, WebP).
- **R8** Text: content (can be several lines), font (Segoe UI, Arial Black, Impact, Georgia, Consolas,
  Comic Sans MS), colour, bold, outline on/off, background bar on/off with its own colour, opacity and
  rounded corners. Dragging a corner scales the text.
- **R9** Box and Circle: fill colour or no fill, outline colour and thickness, opacity. Box also has rounded corners.
- **R10** Arrow: colour and thickness. Drag either end to aim it; drag the middle to move it.
- **R11** Image: picked with a file dialog and copied into the app's own folder, so it still works if the
  original is moved. It keeps its shape when resized.
- **R12** Editing: click to select, drag to move, corner handles to resize (hold Shift to keep the shape
  of a Box or Circle). Arrow keys nudge 1 px (Shift = 10 px). **Delete** removes, **Ctrl+D** duplicates,
  **Ctrl+Z / Ctrl+Y** undo/redo. **Esc** cancels a running countdown; otherwise it deselects.
- **R13** Layers list: one row per overlay (top row = in front), with an eye (show/hide), up/down
  buttons, and click to select. The eye works while recording.
- **R14** Landscape and portrait each keep their own set of overlays, because a layout for one rarely fits the other.
- **R15** Selection boxes, handles and the countdown never appear in the recording.

### 2.3 Recording
- **R16** Record/Stop button and the **F9** key (works whatever is focused in the app).
- **R17** Optional 3-2-1 countdown (on by default, not recorded). Esc or Stop cancels it.
- **R18** Timer while recording. Camera, mic and format are locked while recording; overlays can still
  change. Pressing Record/Stop again while a take is being saved does nothing.
- **R19** Output is an MP4 (H.264 video, AAC audio, the camera's frame rate up to 30 fps), saved as
  `<folder>\YYYY-MM-DD HH-mm-ss.mp4`. It never overwrites; a clash gets " (2)", " (3)" and so on.
- **R20** Default folder `Videos\Take One`, with a **Change folder** button. After each take you get
  **Show in folder** and **Play**.
- **R21** Warns before starting if the disk has less than 2 GB free (more for bigger videos, R139).
- **R22** Remembers all settings and overlays between sessions.

### 2.4 Never lose a take
- **R23** Recording data goes to disk at least every second, into `<folder>\.unfinished\`.
- **R24** Recording keeps going if the window is covered, unfocused or minimised.
- **R25** At Stop, the bundled ffmpeg turns the raw file into a clean MP4. The raw file is deleted only
  after the MP4 passes a check: it has video and audio, and its length is within 2 s of the recorded time.
- **R26** If there are files in `.unfinished` at startup, the app offers to recover them (same tidy-up;
  the check is "has video and is longer than 0 s").
- **R27** Plain-English messages, each with the fix, for these problems:
  - no camera or mic found
  - camera in use by another app
  - Windows privacy settings blocking the camera or mic (a button opens the right Windows settings page)
  - camera or mic unplugged mid-take (stops and saves)
  - disk full or a write error (stops and keeps what was written)
  - the tidy-up failed (keeps the raw file and shows where it is)
  - the save folder is missing and can't be created, e.g. a drive was unplugged (asks you to pick
    another folder before recording starts)
- **R28** Closing the window while recording stops and saves the take before the app quits.
- **R29** Only one copy of the app runs. Opening it again brings the existing window to the front, so
  two copies never fight over the camera.

### 2.5 Added after the plan was approved (Prince's requests, 2026-10-17)
- **R30** More shapes: Square and Rounded square (outline boxes), Triangle and Star, alongside
  Box and Circle.
- **R31** Laser frame: the animated neon border gamers use around their webcam. Styles: Rainbow
  (RGB colours flowing round), Neon pulse, and Light sweep. Thickness, glow, speed, corners and
  colour can be changed. Only its border can be clicked, so overlays inside it stay easy to grab.
- **R32** Auto-frame ("follow my face"): the picture glides to keep your face centred, with room
  above your head, using MediaPipe's BlazeFace model bundled with the app (offline). Landscape
  zooms to at least 1.3× so there's room to follow you; the left/right and up/down sliders pause
  while it's on. If it can't start, the switch is disabled with a message.
- **R33** Mirror is off by default: the preview is the recording, so a mirrored default would flip
  any writing behind you.

### 2.6 Left out of 0.1.0 on purpose
Trimming/editing, a timeline or timed overlays, screen capture, more than one camera, scenes,
streaming, filters or green screen, pause, Mac/Linux builds, auto-update.
**Good later ideas:** named layouts per channel, fade in/out for overlays, pause, a hotkey that works
even when the app isn't in front.

## 3. Design

### 3.1 The big idea
One canvas at the output size is the single source of truth. For every camera frame, the compositor
draws the camera picture and the visible overlays onto it. That canvas is both the preview (scaled to
fit the window) and the video that gets recorded. The editing UI (selection box, handles, countdown)
sits on a separate see-through layer on top, so it can never get into the file.

```
camera ─► frame reader ─► draw camera + overlays on output canvas ─► video track ─┐
                              (the same canvas is the preview)                    ├─► MediaRecorder
mic ──────────────────────────────────────────────────────────────────────────────┘        │
                                                      chunks every 1 s ─► main process ─► .unfinished\raw
                                       Stop ─► ffmpeg tidy-up ─► check ─► final MP4 ─► raw deleted
```

### 3.2 Why frames come straight from the camera
Chromium slows down or pauses screen-paced drawing (`requestAnimationFrame`) when a window is hidden,
which would freeze the recording. So the compositor reads frames with `MediaStreamTrackProcessor`
(paced by the camera, not the screen) and writes the result through `MediaStreamTrackGenerator`.
The main process also turns off background throttling. **Fallback** if those APIs are missing: a
`<video>` element, a timer and `canvas.captureStream()`. Task 2 of the plan checks which path
Electron 44 supports, and the result goes in `docs/tasks/lessons.md`.

### 3.3 Recording format
At startup the app picks the first type MediaRecorder supports from this list:

| # | MediaRecorder type | Tidy-up at Stop |
|---|---|---|
| 1 | `video/webm;codecs=h264,opus` | copy video, convert audio to AAC (a few seconds) |
| 2 | `video/mp4;codecs=avc1.640028,mp4a.40.2` | copy streams, move the index to the front (instant) |
| 3 | `video/webm;codecs=vp9,opus` | convert video to H.264 and audio to AAC (slower) |

Video 12 Mbps, audio 192 kbps, one keyframe a second. Every path ends in the same kind of MP4
(H.264 + AAC). WebM comes first because it streams to disk every second; Chromium's MP4 recorder
held data back until Stop (LESSON-003).

### 3.4 Parts of the app
Electron, plain JavaScript ES modules, no bundler and no UI framework.
- **Main** (`src/main/`): window and app switches; a custom `app://` protocol that serves the UI and
  overlay images; IPC handlers; settings file; recording file writer; ffmpeg tidy-up and check; recovery scan.
- **Preload** (`src/preload/preload.cjs`): exposes a small `window.takeOne` API. Nothing else from Node reaches the page.
- **Renderer** (`src/renderer/`): UI, devices, mic meter, compositor, recorder, overlay editor.
- **Shared** (`src/shared/`): pure helpers used by both sides (file names, settings defaults, ffmpeg arguments and output parsing).

Each file has one job, aims for 50–150 lines, and is never over 200.

| File | Job |
|---|---|
| `main/main.js` | start the app, switches, create the window |
| `main/protocol.js` | serve `app://` (UI files and overlay images) |
| `main/ipc.js` | register settings/app IPC handlers and the close handshake |
| `main/recording-ipc.js` | register recording, folder and file IPC handlers |
| `main/paths.js` | data folder, default output folder, test overrides |
| `main/settings-store.js` | read and write settings.json safely |
| `main/recording-sink.js` | create raw file, append chunks, close |
| `main/ffmpeg.js` | find the bundled ffmpeg, run it, read file info |
| `main/finalize.js` | tidy-up, check, delete raw |
| `main/recovery.js` | list unfinished recordings |
| `main/images.js` | copy overlay images into the app folder |
| `main/disk.js` | free-space check |
| `preload/preload.cjs` | the `window.takeOne` API |
| `shared/file-names.js` | timestamp names, no-overwrite |
| `shared/settings-schema.js` | defaults, validate, fill in missing fields |
| `shared/ffmpeg-args.js` | ffmpeg arguments for each recording type |
| `shared/ffmpeg-info.js` | parse `ffmpeg -i` output (streams, duration) |
| `renderer/index.html`, `styles.css` | layout and dark theme |
| `renderer/app.js` | wire everything together |
| `renderer/state.js` | app state, change events, delayed save |
| `renderer/media/devices.js` | list and open camera and mic, plug events |
| `renderer/media/mic-meter.js` | level bar |
| `renderer/media/compositor.js` | frame loop (3.2) |
| `renderer/media/recorder.js` | MediaRecorder and chunk shipping |
| `renderer/media/formats.js` | pick the recording type (3.3) |
| `renderer/scene/camera-fit.js` | cover-fit, zoom, pan, mirror maths |
| `renderer/scene/draw-scene.js` | draw camera + overlays |
| `renderer/scene/draw-shapes.js` | box, circle, arrow, image |
| `renderer/scene/draw-text.js` | measure and draw text |
| `renderer/scene/image-cache.js` | load overlay images once, remember broken ones |
| `renderer/overlays/model.js` | create, update, remove, reorder, duplicate |
| `renderer/overlays/actions.js` | overlay commands on the current format's list, with undo |
| `renderer/overlays/history.js` | undo/redo |
| `renderer/overlays/geometry.js` | hit test, handles, resize, screen↔canvas |
| `renderer/overlays/keys.js` | keyboard shortcut → command |
| `renderer/overlays/editor.js` | mouse and keys → model changes |
| `renderer/overlays/selection-layer.js` | draw the selection box, handles and broken-image placeholders on the top layer |
| `renderer/recording/record-state.js` | idle → countdown → recording → saving |
| `renderer/recording/countdown.js` | 3-2-1 timer |
| `renderer/recording/controller.js` | run the record flow: checks, countdown, recorder, messages |
| `renderer/ui/device-panel.js` | camera, mic and noise controls |
| `renderer/ui/picture-panel.js` | format, mirror, zoom, pan |
| `renderer/ui/layers-panel.js` | layer list |
| `renderer/ui/properties-panel.js` | settings for the selected overlay |
| `renderer/ui/record-bar.js` | record button, timer, folder, countdown number over the preview |
| `renderer/ui/messages.js` | banners and the "saved" notice |

**Added while building** (each still one job, all under 150 lines):

| File | Job |
|---|---|
| `main/close-guard.js`, `main/finalize-jobs.js` | close handshake; never quit mid tidy-up |
| `main/image-ipc.js`, `main/safe-path.js` | image picker IPC; path checks for files the page names |
| `renderer/media/media-session.js` | keep the chosen camera/mic open, follow plug/unplug |
| `renderer/media/face-tracker.js`, `renderer/media/auto-framer.js` | find the face (MediaPipe); glide the framing toward it |
| `renderer/scene/auto-frame.js` | auto-frame maths (pan for a face, smoothing, zoom) |
| `renderer/scene/draw-laser.js`, `renderer/scene/draw-overlay.js` | laser frame; draw any overlay with its opacity |
| `renderer/overlays/drag.js` | what a mouse drag changes (move, resize, arrow ends) |
| `renderer/recording/take-messages.js`, `renderer/recording/recovery-prompt.js` | messages around a take; offer to recover at startup |
| `renderer/ui/prop-fields.js` | which settings each overlay type has, and their controls |
| `renderer/wiring/*.js` | connect media, recording, overlays and auto-frame to the UI |

**Added in 0.4.0 (calmer auto-frame, section 8):** `renderer/scene/follow.js` decides how the
auto-frame aim follows your face (comfort zone, steady face position, smooth glide).

**Added in 0.3.0 (screen + camera, section 7):**

| File | Job |
|---|---|
| `main/screen-capture.js` | list screens and windows; answer `getDisplayMedia()` with the chosen one (plus computer sound); hide Take One's windows from capture |
| `main/source-list.js` | turn capture sources into the picker list (screens first, Take One's own windows left out) |
| `shared/settings-source.js` | source and screen settings: defaults, repair, bubble places for the screen modes |
| `renderer/media/screen-session.js` | open and close the chosen screen; notice when it goes away |
| `renderer/media/audio-mix.js` | mix the mic and computer sound into one track |
| `renderer/scene/bubble-layout.js` | which bubble shape and position are in effect for the source |
| `renderer/scene/screen-painter.js` | fit the screen into the frame; draw it and the gap colour |
| `renderer/ui/source-panel.js`, `renderer/ui/screen-picker.js` | the Record panel; the "What do you want to record?" picker |
| `renderer/wiring/source-wiring.js` | connect the source, picker, screen session, camera and compositor |

### 3.5 What's saved between sessions
`settings.json` lives in the app's data folder:

```json
{
  "version": 1,
  "camera": { "id": "…", "label": "Logitech BRIO" },
  "mic": { "id": "…", "label": "Yeti" },
  "noiseReduction": false,
  "format": "landscape",
  "mirror": false,
  "autoFrame": false,
  "framing": { "zoom": 1, "panX": 0, "panY": 0 },
  "countdown": true,
  "outputFolder": "C:\\Users\\…\\Videos\\Take One",
  "overlays": { "landscape": [], "portrait": [] }
}
```

An overlay looks like this:
`{ "id": "ov_3", "type": "box", "visible": true, "x": 80, "y": 860, "w": 700, "h": 140, "fill": "#e11d48", "stroke": null, "strokeWidth": 0, "radius": 16, "opacity": 0.9 }`.
Positions are in output pixels. An arrow stores `x1, y1, x2, y2` instead of `x, y, w, h`.
Saving happens 0.5 s after the last change. The app writes a temp file and then renames it, so a
crash never leaves a half-written file. If the file is broken, it's kept as `settings.bad.json` and
the defaults are used.

### 3.6 Security
- contextIsolation on, nodeIntegration off, sandbox on.
- Strict Content-Security-Policy.
- Only camera and mic permissions are granted.
- No navigation, no new windows, no remote content.

### 3.7 Error handling
How each problem in R27 is spotted:

| What the code sees | What the app does |
|---|---|
| `NotReadableError` | camera busy message |
| `NotAllowedError` | privacy message plus a button for `ms-settings:privacy-webcam` / `privacy-microphone` |
| `NotFoundError` / `OverconstrainedError` | fall back to the default device and say so |
| a track's `ended` event while recording | stop and save |
| a write error in the file writer | stop and keep the file |
| tidy-up or check fails | keep the raw file and show it |
| save folder can't be created or written before Record | don't start; ask for another folder |
| window close while recording | main holds the close, renderer stops and saves, then the app quits |

### 3.8 Packaging
- electron-builder makes an NSIS per-user installer, `Take One Setup 0.1.0.exe`, with desktop and Start-menu shortcuts and a simple red-dot icon.
- ffmpeg is unpacked from the asar archive.
- The version lives only in `package.json`.

## 4. Testing
- **Unit tests** (Vitest, `tests/unit/`) cover every pure module: camera-fit, geometry, model, history,
  record-state, settings-schema, file-names, ffmpeg-args, ffmpeg-info, formats. The clock is mocked
  wherever time matters (countdown, delayed save).
- **Integration tests** (Playwright for Electron, `tests/integration/`) use Chromium's fake camera and
  mic, so they run on any PC with no hardware. Data and output folders go in a temp folder.
  1. **capabilities:** which recording types and frame APIs exist. This guards against Electron upgrades.
  2. **basic record:** 3 s → MP4 with H.264 + AAC, 1920×1080, length 3 ± 0.7 s.
  3. **overlay in, handles out:** a red box shows up at its spot in an extracted frame, and the handle colour doesn't.
  4. **minimised:** record 4 s with the window minimised → at least 85% of the expected frames.
  5. **portrait:** the output is 1080×1920.
  6. **crash recovery:** kill the app mid-take, relaunch, recover → an MP4 of at least 2 s.
  7. **remembers setup:** overlays and settings survive a restart.
  8. **close while recording:** closing the window mid-take still leaves a good MP4.
  9. **second copy:** opening the app twice leaves one window.
- **Manual checklist** (`docs/manual-test-checklist.md`) for things that need real hardware:
  - your webcam and mic
  - a 10-minute clap test for sound sync
  - unplugging the camera mid-take
  - OBS holding the camera
  - the Windows privacy switch turned off

Integration tests record in real time, so each takes a few seconds. Unit tests mock the clock.

## 5. Risks
- Electron's MediaRecorder may not support AAC. Types 2 and 3 in 3.3 cover that.
- `MediaStreamTrackProcessor` may be missing. The fallback in 3.2 covers that; Task 2 decides.
- The fake camera isn't a real camera. The manual checklist covers the gap.
- ffmpeg-static is a GPL build. That's fine for personal use; switch to an LGPL build before ever selling the app.

## 6. Version 0.2.0 — shapes, backgrounds, teleprompter (agreed 2026-10-17)

### 6.1 Requirements
- **R34** Two more picture shapes:
  - **1:1** (1080×1080)
  - **4:5** (1080×1350)

  Each shape keeps its own overlays and its own camera-bubble position.
- **R35** Background, like Teams: **None · Blur · Picture · Colour · Green screen**.
  - Any choice except None cuts you out of your room live, with MediaPipe's selfie segmenter
    bundled with the app (offline). Edges are about Teams quality.
  - Blur has a strength slider. Picture uses any PNG/JPG/WebP, copied into the app folder like
    overlay images. Green screen is pure #00FF00, for one-click Chroma key in CapCut.
- **R36** Camera shape: **Full · Circle · Rounded square**.
  - Circle or rounded makes the camera a bubble. It is dragged and resized on the preview like an
    overlay, always staying 1:1.
  - Around the bubble: **Colour · Picture · Blurred camera**.
  - Border: **None · Line** (colour, width) **· Laser ring** (rainbow / neon / sweep). The border
    moves with the bubble.
  - Background and shape combine: for example circle + Picture shows you cut out, in a circle, on
    the picture.
- **R37** The Laser frame overlay gets a **Rectangle / Circle** shape option.
- **R38** Teleprompter, in a floating always-on-top window:
  - **F8** or the Teleprompter button opens and closes it.
  - Paste the script, or open a .txt/.md file.
  - Big text with a reading line, plus speed 1–10, text size, see-through (40–100%) and mirror
    (for teleprompter glass).
  - Keys: **Space** play/pause, **↑/↓** speed, **Home** back to the start.
  - It **starts scrolling when a take starts** (after the 3-2-1) and pauses at Stop.
  - It remembers the script, its settings and the window position.
  - It is never in the recording, and it closes with the main window.
- **R39** If the person cut-out can't start, the app says so, sets Background back to None and
  disables the background options (like auto-frame).
- **R40** With a background effect on, the preview and recording keep up with a 1080p30 camera
  on a typical PC. The cut-out runs on a 256×144 copy of each frame.

**Not in 0.2.0:**
- see-through video files
- a virtual camera for other apps
- moving (video) backgrounds
- perfect hair edges

**Next round** (picked by Prince): screen + camera, saved layouts, touch-up, auto-captions.

### 6.2 Design
- **Camera painter** (`scene/camera-painter.js`). Each frame it draws in this order:
  1. the fill around the bubble (only when the shape isn't Full)
  2. inside the camera box: the backdrop (when Background isn't None), then you
  3. the border

  "You" is the camera crop masked by the person mask; with Background None it's the plain camera
  crop. Mirror flips the camera and blurred-camera layers only, never pictures or colours.
- **Person mask** (`scene/person-mask.js`, `media/segmenter.js`):
  - The segmenter runs synchronously on a 256×144 copy of each camera frame, before that frame is
    drawn, so the cut-out never lags behind the picture.
  - Confidence → alpha with smoothstep(0.3, 0.7), blended 50/50 with the previous frame to stop
    flicker.
  - The mask is drawn scaled up with smoothing, which gives soft edges.
- **MediaPipe** is loaded once (`media/mediapipe.js`), shared by auto-frame and the cut-out.
- **The camera bubble** is a pseudo-item with id `camera` in the editor:
  - Selecting, dragging, resizing and nudging go through the overlay actions.
  - Its position lives per format in `bubblePlace`, its look in `bubble`.
  - It is drawn behind every overlay.
- **Teleprompter:**
  - A second window: frameless, always on top, resizable. It has its own page
    (`renderer/prompter/`) and its own small preload.
  - The main window tells it when a take starts and stops, through main (`prompter:recording`).
  - Settings live in `prompter.json` (written by the page) and `prompter-window.json` (window
    position, written by main), so the two never race.
- **New settings:**
  - `format` also allows `square` and `feed`; `overlays` gets matching lists.
  - `background` = `{ mode, blur, picture, colour }`
  - `bubble` = `{ shape, around, aroundColour, aroundPicture, border, borderColour, borderWidth, laserStyle }`
  - `bubblePlace[format]` = `{ cx, cy, size }`, as fractions of the frame

## 7. Version 0.3.0 — screen + camera (agreed 2026-10-17)

### 7.1 Requirements
- **R41** Source, at the top of the sidebar: **Camera** (as before), **Screen + camera** or **Screen only**.
- **R42** A picker shows the screens and open windows, with thumbnails. One whole screen or one app
  window can be recorded. The choice is remembered by id, then by name. Take One's own windows
  aren't listed.
- **R43** Layout in the screen modes:
  - The screen fits inside the frame and is never cropped; a "gap colour" fills the rest. It is
    centred in 16:9 and 1:1, and sits in the upper part in 9:16 and 4:5, so the face can go below.
  - The camera is always the bubble (Full counts as Circle here), drag- and resizable, with its own
    position per shape. By default it sits bottom-right (bottom-centre in 9:16).
  - Background effects, border, auto-frame and all overlays still work.
- **R44** **Computer sound** (what you hear) is on by default in the screen modes and is mixed with
  the mic. A switch turns it off. The app suggests headphones, because speakers echo into the mic.
  Computer sound goes in at half level (−6 dB), so the voice stays on top and loud music or game
  sound doesn't clip. *(Added after the review; a volume slider can come later.)*
- **R45** In the screen modes, Take One's windows (main window and teleprompter) are hidden from
  screen capture. The preview never records itself, and the teleprompter can sit over the screen.
- **R46** A steady 30 fps in the screen modes, even when the screen doesn't change or the webcam
  slows down (many webcams drop to 15 fps in a dim room): a 30 fps clock sets the pace. In Camera
  mode the camera sets the pace, as before. *(Changed during the build: the first plan let the
  camera set the pace whenever it was on, which made screen takes choppy with a slow webcam.)*
- **R47** If the recorded screen or window goes away mid-take, the take stops and saves with a
  plain message. Source and picker are locked during a take (the picker closes when a take
  starts). If the screen goes away during the countdown, the take doesn't start. An unplugged
  camera in Screen + camera doesn't stop the take: the bubble goes, the screen keeps recording, and
  a message says so. *(Decided after the review: the screen is the main picture there, and
  stopping would lose everything said after the unplug.)*
- **R48** Screen recordings have the chosen video size (R135; 1080p at first). Bigger screens
  are scaled down to fit.
- **R49** "Screen only" turns the camera off (its light goes out). The camera comes back when you
  switch to a camera source.

**Not in 0.3.0:**
- auto-zoom on clicks
- cropping one part of the screen
- full-resolution (1440p/4K) output
- recording two screens at once
- choosing which app's sound is recorded

### 7.2 Design
- **Main process** (`main/screen-capture.js`):
  - `screen:list-sources` returns `{ id, name, kind, thumbnail }`, without Take One's own windows.
  - `screen:choose` remembers the chosen source id and whether to include computer sound.
  - A `setDisplayMediaRequestHandler` answers the page's `getDisplayMedia()` with that source,
    plus `audio: 'loopback'` when computer sound is on.
  - The permission handler also allows `display-capture`.
  - `app:hide-from-capture` sets `setContentProtection()` on every Take One window, including a
    teleprompter opened later. On Windows 10 2004+ this removes the windows from any capture.
- **Renderer:**
  - `media/screen-session.js` opens and closes the screen stream and watches it end.
  - `media/audio-mix.js` mixes mic + computer sound through Web Audio into one track. The mic
    alone is still used raw when computer sound is off.
  - `ui/source-panel.js` and `ui/screen-picker.js` are the UI; `wiring/source-wiring.js` connects them.
    It opens the screen one request at a time (the newest wins), not during a take, and its
    `settled()` lets Record wait for a screen that is still opening.
  - `recording/preflight.js`: Record's checks (folder, space, then the source, after `settled()`);
    the source check runs again when the countdown ends. `recording/track-watch.js` decides what an
    ended track does.
  - `media/encoder-warmup.js` (BUG-031): at startup, a throwaway MediaRecorder with the take's
    settings records the output until its first data, so the first take doesn't lose about 0.7 s.
- **Compositor:**
  - `setCamera(track)` and `setScreen(track)` replace `start(track)`.
  - The screen is read by its own frame reader that keeps only the latest frame (older ones are
    closed).
  - Pacing: in Camera mode, each camera frame as it arrives (as before). With a screen, a 30 fps
    timer (timestamps from `performance.now()`) draws the newest screen and camera frames; the
    newest camera frame is kept until the next one arrives. With neither, the idle preview loop
    (no recording frames).
- **Drawing:**
  - `drawScene(ctx, { camera, screen }, scene, painters, timeMs)`.
  - In the screen modes `scene/screen-painter.js` draws the gap colour and the screen (contain-fit)
    first. The camera painter then draws the bubble with no fill around it, because the screen is
    the fill.
  - `scene/bubble-layout.js` decides the shape in effect and which position key to use
    (`bubblePlace` or `screenBubblePlace`); the editor, actions and auto-frame all use it.
- **New settings:**
  - `source`
  - `screen` = `{ id, name, sound, fill }`
  - `screenBubblePlace[format]`
- **Tests:** in test mode the picker lists a "Test screen" served by Chromium's second fake camera
  (`device-count=2`). The real `getDisplayMedia` + loopback path gets a one-off check on this PC,
  with nothing saved, plus Prince's manual checklist.

## 8. Version 0.4.0 — calmer auto-frame (agreed 2026-10-17)
Prince, testing 0.3.0: "auto frame is moving a lot. are there sensitivity settings for that?"
There were none, and auto-frame reacted to about 7 camera pixels (BUG-032).

### 8.1 Requirements
- **R50** Auto-frame keeps the picture still while you sit still or move a little.
  - **Comfort zone:** it re-frames only when your face is clearly off its spot, measured as a share
    of the picture, so it behaves the same in every shape. It then glides there and stops when close.
  - **Steady face position:** the face-finder's own wobble never moves the picture.
  - **Smooth glide:** the motion starts gently and never overshoots.
  - **Turning it on:** the face is centred precisely.
- **R51** A **Follow** choice under the Auto-frame switch, shown only while it's on, and remembered:
  - **Calm** (default): re-frames when the face is 12% of the picture off; glides in about 0.9 s.
  - **Normal:** 7%; about 0.6 s.
  - **Quick:** 3%; about 0.3 s.

### 8.2 Design
- `scene/follow.js`: `FOLLOW_STYLES` and `followStep(state, target, scale, dtSec, style)`, a pure
  function. The steps are:
  1. The aim the face wants is averaged (0.25 s half-life).
  2. It starts moving when that aim is more than `startAt` of the picture away, and stops when
     within 1.5%.
  3. It moves with a critically damped spring (as in Unity's SmoothDamp).
- `scene/auto-frame.js` `panScale()` turns pan units into shares of the picture per axis.
- `media/auto-framer.js` runs one step per camera frame, using the chosen style. Turning auto-frame
  off resets it, so turning it back on centres the face again.
- New setting `autoFrameFollow` (`calm` / `normal` / `quick`; default `calm`).
- Measured with a 15% move in 16:9:

  | Style | Waits | Done at | Ends |
  |---|---|---|---|
  | Calm | 0.6 s | 2.5 s | 1.4% off |
  | Normal | 0.23 s | 1.7 s | 1.5% off |
  | Quick | 0.1 s | 1.1 s | 2.1% off |

## 9. Version 0.5.0 — teleprompter on its own, 3×3 grid (agreed 2026-11-29)
Prince asked for "a standalone teleprompter mode" and "a toggle, the grid lines, like a 3x3
guidance lines. I want that enabled." Agreed: one app with a second shortcut, not a separate app,
so there's one copy of the teleprompter code and one installer.

### 9.1 Requirements
- **R52** The teleprompter on its own:
  - The installer adds a **Take One Teleprompter** shortcut (desktop and Start menu) that starts
    Take One with `--teleprompter`.
  - Only the teleprompter window opens. The recorder window doesn't, so the camera and mic are
    never opened and stay free for other apps.
  - Same script and settings as the teleprompter inside Take One.
  - It gets the keyboard right away (Space plays and pauses) and is hidden from screen recordings
    and screen sharing.
  - Closing it closes Take One.
  - The shortcut while Take One is open opens Take One's teleprompter. Starting Take One while
    only the teleprompter is open adds the recorder window; from then on the teleprompter follows
    the recorder (scrolls with takes, hidden from capture only in the screen modes, and closes
    with it).
- **R53** **Grid lines (3×3)** switch in the Picture panel:
  - On by default, also for settings from older versions, and remembered.
  - Two up-and-down and two across lines at thirds of the picture, in every shape.
  - Only in the preview, never in the video. It shows while recording and can be switched then.

### 9.2 Design
- `src/main/start-mode.js`: `PROMPTER_ONLY_FLAG` and `wantsPrompterOnly(argv)`.
- `src/main/main.js`: `start()` opens either the recorder window (`openMainWindow()`) or only the
  teleprompter. `second-instance` opens what the second start asked for. `mainWindow` is `null`
  once that window closes.
- `src/main/prompter-window.js`: `open({ focus })`; with `focus` the window uses `show()` instead
  of `showInactive()`. It's hidden from capture whenever there's no recorder window.
- `build/installer.nsh` (`customInstall` / `customUnInstall`): the two shortcuts, with the app's
  AppUserModelID so they share Take One's taskbar button.
- Grid: setting `grid` (default `true`); `src/renderer/overlays/guide-grid.js` (`thirdsLines`,
  `drawGrid`), drawn by `selection-layer.js` on the see-through `#edit-layer` (never the output
  canvas), under the selection box.

## 10. Version 0.6.0 — voice clean-up after Stop (agreed 2026-11-29)
Prince asked whether Take One could make his Fifine AM8 sound better, "like the settings in OBS",
then said "You do it." His OBS mic had one filter, a 3-band EQ (low +3, mid −3, high +3). His
latest take measured −26.3 LUFS, about 12 dB quieter than YouTube's −14. Plan and measurements:
`docs/tasks/archive/0.6-plan.md` (`docs/tasks/todo.md` while it's being built).

### 10.1 Requirements
- **R54** A **Clean up my voice** switch in the Camera and mic panel, with a short hint under it.
  On by default, also for settings from older versions, and remembered. It's locked while
  recording; each take uses the setting it started with.
- **R55** A take with only your mic (Camera mode, or a screen mode with computer sound off) is
  cleaned up in the Stop tidy-up:
  1. rumble below 80 Hz is cut
  2. steady hiss and fan noise are reduced by about 10 dB, with the filter's 25 ms delay taken
     back out (LESSON-007)
  3. the OBS EQ: bass +3 dB (below ~800 Hz), middle −3 dB (around 2 kHz), treble +3 dB (above
     ~5 kHz)
  4. a gentle compressor evens out loud and soft parts
  5. the loudness is set to −14 LUFS, with peaks kept under −1 dB true peak in the saved file
     (since 0.9.1 the limiter works at 4× the sample rate at −2.5 dB, BUG-033)
- **R56** Takes with computer sound, and recovered takes, get only step 5. EQ and hiss reduction
  would change music or game sound, and Take One can't tell whether a recovered take had any.
- **R57** The boost is capped at −12…+24 dB, so a silent take isn't blown up into loud hiss. Safe
  peaks win over the loudness target: very spiky sound may end up quieter than −14 (LESSON-008).
- **R58** Never lose a take. If the clean-up fails, the take is saved without it, exactly as in
  0.5, and the Saved message says "Saved without voice clean-up".

### 10.2 Design
- `src/shared/voice-chain.js` (pure): `VOICE_MODES`, `voiceModeFor({ cleanUp, computerSound })`,
  `voiceFilters(mode)`, `loudnessGainDb(lufs)`, `measureFilter(mode)`, `finalFilter(mode, gainDb)`,
  `parseIntegratedLufs(stderr)`.
- `src/main/voice-cleanup.js`: a measuring pass (`ebur128`) on the raw file gives the gain.
  `cleanUpFilter(rawPath, rawInfo, voice)` returns the tidy-up's `-af` filter, or `null`.
- `src/main/finalize.js`: `finalizeRecording({ ..., voice })` tidies with the filter first, and
  plainly if that fails. The result's `voiceCleanUp` is `done`, `skipped` (no sound) or `failed`,
  and it's left out when the clean-up was off.
- `src/shared/ffmpeg-args.js`: `chooseTidy(info, { cleanSound })`; sound to clean up is
  re-encoded and the H.264 video is still copied. `tidyArgs(..., audioFilter)`.
- The page chooses the mode when a take starts (`liveTracks().voiceMode()`) and sends it with
  `finish(id, expectedSec, voice)`; recovery sends `recover(rawPath, voice)`. Unknown values are
  `off`.

### 10.3 Not in 0.6.0
- Live processing, or hearing yourself while recording.
- EQ sliders, presets for other mics, or a loudness other than −14.
- AI noise removal. Pick the NVIDIA Broadcast mic in the Mic list for that.
- Cleaning the voice separately from computer sound.
- Changing videos already recorded.

## 11. Version 0.7.0 — clean up the sound of a phone video or any file (agreed 2026-11-29)
Prince liked the 0.6.0 clean-up and said: "I was gonna record stuff on my phone and enhance the
audio using this app." It's a mode of Take One with its own shortcut, like the teleprompter (R52),
so the app, installer, ffmpeg and clean-up recipe are shared. Plan: `docs/tasks/archive/0.7-plan.md`
(`docs/tasks/todo.md` while it's being built).

### 11.1 Requirements
- **R59** A **Take One Clean-up** shortcut (desktop and Start menu) opens a small window with no
  camera and no mic. Files come in by:
  - dropping them on the window, or **Choose files…**
  - dropping them on the shortcut, or right-click → **Send to → Take One Clean-up**
  - If Take One is already open, they go to its clean-up window. A video dropped on the Take One
    shortcut opens the clean-up window too.
- **R60** It takes videos (MP4, MOV, M4V, MKV, WebM) and sound files (M4A, MP3, WAV, AAC). The
  cleaned copy goes next to the original as `<name> (clean).mp4` (sound files: `.m4a`). The
  original is never changed, and no file is ever overwritten (`(clean) (2)` and so on).
- **R61** Only the sound changes. The picture is copied bit for bit, with its rotation (portrait
  phone videos stay portrait). HEVC is tagged `hvc1` so Windows players and CapCut read it.
  Pictures an MP4 can't hold (e.g. VP9) go into an `.mkv`. An MP3's album art is left out.
- **R62** A remembered choice: **Just my voice** (the default, the full R55 clean-up) or **Has
  music or other sound** (loudness only, R56). Each file uses the choice set when it starts.
- **R63** One file at a time, each with a progress bar (measuring is the first half, cleaning
  the second), then **Show in folder** and **Play**.
- **R64** A file that can't be cleaned (other kinds, no sound, broken) is listed with the reason,
  and nothing is written. Closing the window stops the file being cleaned and removes its
  half-made copy. Only the first sound track is cleaned (phones record one).
- **R65** (follow-up) Tune the recipe on a real phone clip; if the AM8 EQ doesn't suit a phone
  mic, files get a phone version.
- **R66** (0.8.0) Take One's window has a **Clean up a phone video or file…** link under the
  *Clean up my voice* switch. It opens the clean-up window (or brings it forward). Prince asked
  for it on 2026-11-29: "so I can't open it from my Take One app UI?"

### 11.2 Design
- `src/shared/file-cleanup-plan.js` (pure): `VIDEO_EXTS`, `SOUND_EXTS`, `accepts(file)`,
  `cleanBase(file)`, `planCleanUp(file, info)`, `cleanArgs(plan, input, output, filter)`,
  `checkCleaned(plan, original, cleaned)`, `progressSeconds(text)`, `normalizeCleanUpSettings`.
- `src/main/file-cleanup.js`: `cleanUpFile(input, { mode, onProgress, signal })`. Probe → plan →
  measure (`measureGainDb`) → clean into `<name> (clean).<ext>.part` → check → rename.
- `src/main/ffmpeg.js`: `runFfmpeg(args, { onProgress, signal })` adds `-progress pipe:1` and can be
  stopped; when stopped it waits for ffmpeg to exit, so the .part file can be deleted.
- `src/main/cleanup-window.js` (window + `cleanup:*` IPC, setting in `cleanup.json`),
  `src/preload/cleanup-preload.cjs` (`window.cleanUp`, dropped files via `webUtils`),
  `src/renderer/cleanup/` (`cleanup.js`, `queue.js`, `row-view.js`, page and styles).
- `src/main/start-mode.js`: `CLEAN_UP_FLAG` (`--clean-up`), `filesToCleanUp(argv, appPath)`,
  `wantsCleanUp(argv, appPath)`. Positions don't matter (LESSON-009).
- `build/installer.nsh`: the shortcut on the desktop, in the Start menu and in Send to; all three
  are removed on uninstall.
- R66: `#cleanup-btn` in `index.html`, wired in `media-wiring.js` to `window.takeOne.cleanUp.open()`
  (IPC `cleanup:open`).

### 11.3 Not in 0.7.0
- Trimming or any change to the picture.
- Getting files off the phone, or watching a folder.
- EQ sliders or presets; choosing which sound track to clean.

## 12. Version 0.9.0 — Enhance: make a phone sound like a pro mic (built 2026-11-30)
Prince: "not just clean-up. i want it enhanced" and "i want it to sound like a professional mic.
you know phone mics arent really the best". An overnight shoot-out of AI voice models
(`E:\enhance-lab`, LESSON-012) picked Sidon. Plan: `docs/tasks/todo.md`.

### 12.1 Requirements
- **R67** The clean-up window is now **Take One Enhance** (window, shortcuts, Send to and Take
  One's **Enhance a phone video or file…** link). Its first, default mode is **Pro mic (AI)**; the
  old modes stay as **Light clean-up** (R62's voice recipe) and **Has music or other sound**. The
  AI copy is `<name> (enhanced).mp4` (sound files `.m4a`), never overwriting (R60).
- **R68** Pro mic keeps everything else R60–R64 promise: the picture bit for bit, the original
  untouched, lips in time within 5 ms (also when the phone's sound starts late, LESSON-011), and a
  stop or failure leaves nothing behind.
- **R69** The voice is rebuilt by Sidon v0.1 (MIT) as ONNX (soniqo/Sidon-ONNX, full precision),
  run by ONNX Runtime inside Take One: no Python. Long files go in 20 s pieces blended in the
  feature domain; the model's 9 ms delay is taken out.
- **R70** The model (about 1 GB) downloads once, on first use, from one pinned revision; every
  file must match its SHA-256 before it's used. The row shows "Getting the AI voice model (one
  time only)… N%". No internet, a damaged file or a download that stalls for 30 s (after one
  retry) gives a plain reason; whole files already downloaded are kept.
- **R71** After the model: an EQ toward Prince's AM8 tone (more bass and air, less boxy), a
  gentle compressor (2:1), then YouTube loudness (−14 LUFS) and peaks under −1 dB after AAC.
- **R72** The model runs in its own process for each file, on the graphics card (DirectML),
  tried twice, then on the processor. A crash there never closes Take One, and a freeze (nothing
  for 1 minute on the graphics card, 5 on the processor) counts as a failed try (0.14.1); the row says "Not
  enhanced: The AI voice model stopped: …". Tests use a stand-in (`TAKEONE_FAKE_ENHANCER=1`).
- **R73** Windows x64 only. The installer carries ONNX Runtime for Windows x64 only (unpacked
  from the asar); the model is not in the installer.

### 12.2 Design
- `src/shared/enhance-plan.js`: `ENHANCE_RATE`, `STAGES` (decode, model, level, measure, save),
  `stageFraction`, `decodeArgs` (mono 48 kHz float, `aresample=async=1:first_pts=0`), `enhancedArgs`.
- `src/shared/studio-chain.js`: `STUDIO_STEPS`, `preGainDb` (to −26 LUFS first), the measure and
  final filters (R71).
- `src/main/enhance/`: `enhance-file.js` (`enhanceFile`), `index.js` (`createEnhancer`),
  `sidon-enhancer.js` (`runWorker`, `runWithFallback`, `TRIES`), `model-files.js` (`MODEL`,
  `isModelReady`), `download.js` (`downloadModel`), `fake-enhancer.js`.
- `src/main/enhance/worker/`: `sidon-worker.js` (the process), `sidon-model.js` (sessions, pieces,
  blending, vocoder windows), `frontend.js` + `fft.js` (the speech features), `wav.js`.
- The model lives in `<data folder>\models\sidon-onnx-fp32-a6dce24\` with a `checked.json`.

### 12.3 Not in 0.9.0
- Enhancing while recording, or Take One's own takes after Stop (0.6.0 stays).
- Music, several speakers or singing in Pro mic (use **Has music**).
- Choosing the model or its strength; Mac and ARM Windows.

## 13. Version 0.9.2 — free and open source (agreed 2026-11-30)
- **R74** Take One is free and open source under the MIT licence, in a public GitHub repo. The
  installer puts `LICENSE.txt` and `THIRD-PARTY-NOTICES.md` next to `Take One.exe`; the notices
  name every bundled part and model with its licence, and where to get FFmpeg's source (GPL-3.0).
- **R75** Every release has the installer under its versioned name and as `Take-One-Setup.exe`,
  so `https://github.com/pjecuacion/take-one/releases/latest/download/Take-One-Setup.exe` always
  gets the newest version (the Prince Apps page links to it).

## 14. Version 0.10.0 — eye contact tip (agreed 2026-12-01)
Prince asked to "add eye contact". He tried NVIDIA Broadcast's Eye Contact effect through Take
One's Camera list and it looked good, so Take One points to it instead of redrawing eyes itself.

- **R76** When the Camera list has NVIDIA Broadcast's camera, a tip under the list says how to get
  eye contact: switch on Eye Contact in NVIDIA Broadcast and pick that camera. Once it's picked,
  the tip only says to switch the effect on. PCs without that camera see no tip.
  (`src/renderer/ui/eye-contact-tip.js`, shown by `device-panel.js`.)

**Not in 0.10.0:** Take One's own eye fix (an AI model that redraws the eyes); it would be a big
task that starts with a model shoot-out (LESSON-012).

## 15. Version 0.11.0 — Camera look (agreed 2026-12-01)
Prince asked for the "soft face" from his Samsung phone, then a separate brighten control and the
phone's LUTs, and picked built-in filters plus his own LUT files. Research on the Galaxy S26
Ultra: 10 film-style photo filters (soft, muted, clear, intense, cold, natural, warm/amber,
radiant, two black-and-whites) and 4 Cine LUT styles (blockbuster teal & orange, coming-of-age
pastel, romance warm, thriller gritty). Samsung's own files aren't ours to ship, so the built-ins
are our own recipes in those moods.

- **R77** **Soft skin** (Off / Light / Medium / Strong) smooths skin-coloured parts around the face
  with an edge-keeping blur; eyes, brows, hair and edges stay sharp. Without a face found it
  smooths skin colours anywhere. (`camera-look-params.js` `SOFT_SKIN`, `look-gl/shaders.js`.)
- **R78** **Face light** (0…1) brightens an area around the face (screen-style, never clips);
  nothing changes until a face is found, and the panel says "Looking for your face…". The face
  finder is shared with auto-frame and runs while soft skin or face light is on.
- **R79** **Colour filter**: None, 14 built-in looks (Everyday and Cinema groups) baked to 33³
  LUTs, and a **Strength** slider (0…1).
- **R80** **Your own LUTs**: **Add a LUT file (.cube)…** checks a 3D `.cube` (size 2–65,
  DOMAIN_MIN/MAX, at most 20 MB), copies it to `<data>\luts\<hash>.cube`, names it from its
  TITLE or file name, lists it under "My LUT files" (at most 40), and selects it. **Remove this
  LUT** takes it off the list. A file that can't be used says why.
- **R81** All of it is off by default, changes only the camera picture (preview and video, not the
  screen or overlays), runs on the graphics card (WebGL2), and passes frames through untouched
  when off. On a PC without WebGL2 the controls are disabled with the reason.

**Not in 0.11.0:** face shape or eye changes, make-up, film grain, filters for the screen or for
Take One Enhance, 1D LUTs and `.3dl` files.

## 16. Version 0.12.0 — Side by side (agreed 2026-12-24)
Prince described a YouTuber's layout (screen left, a tall 9:16 camera right, motion graphics behind),
approved the wireframe, then asked for a near-black dotted background, a bigger screen and
backgrounds in any colour.

- **R82** Screen + camera has a **Layout**: **Bubble** (the default, as before) or **Side by side**.
  Side by side needs 16:9; other shapes keep the bubble and the panel says why.
- **R83** Side by side at 1920×1080: the camera is 432×768 and the screen fits uncropped in 1366×768,
  40 px from the edges with a 42 px gap. **Swap sides** mirrors it. The camera keeps its look,
  background, border and auto-frame, and can't be dragged. (`side-by-side.js`.)
- **R84** **Behind** both boxes: a moving background, a picture or a plain colour.
- **R85** 5 moving backgrounds (Black dots is the default), in 7 ready-made colours or any other, with
  a speed (0 stands still). The colours used stay close to the one picked. Takes stay at ~30 fps.
- **R86** **Ctrl+Alt+K** switches between the two layouts from any app and during a take, as a clean
  cut. It's held only in Screen + camera at 16:9. If another app has it, a message says so and the
  buttons still work. (Planned as Ctrl+Alt+L, which another app on Prince's PC already uses.)

**Not in 0.12.0:** animated change between layouts, side by side in tall or square videos, moving or
resizing the boxes, your own video as a background.

## 17. Version 0.13.0 — Animated switches (agreed 2026-12-24)
Prince asked for "cool animations" from full screen to the screen share, "like popping up", with a
fade only as an option. They approved the clip of Pop, then asked for it to be snappier.

- **R87** A third layout, **Just you**: the camera fills the picture and the screen stays connected.
  The screen never shows in it, not even when the camera is gone. Like Side by side, it needs 16:9.
- **R88** **Ctrl+Alt+J** goes to Just you and back to the layout before it (Side by side if there was
  none), from any app and during a take. Held like Ctrl+Alt+K (R86); if another app has either key,
  the message names it and the other key still works.
- **R89** **Switch** sets how every change of layout moves, both ways: **Pop** (the default; you move
  aside and the screen springs up), **Push** (the screen slides in), **Fade** or **Cut**. Pop and Push
  take 0.34 s, Fade 0.24 s. Your face never jumps or stretches, a popping screen never covers it, and
  a key pressed halfway carries on from there (Pop and Push). Takes stay at ~30 fps with no gap over
  0.1 s. This replaces "as a clean cut" in R86.

**Not in 0.13.0:** sound effects on a switch, your own speeds, a style per key, animation in tall or
square videos, Swing and Stripes from the demo.

## 18. Version 0.14.0 — Many more colour filters (agreed 2026-12-24)
Prince asked for a lot more filters, most of all cinematic ones, in more groups, like CapCut has.
All looks are our own recipes and names.

- **R90** 62 built-in looks in 8 groups: Cinematic 16, Film 10, Retro 6, Night & city 6, Portrait 6,
  Nature & travel 6, Everyday 6, Black & white 6. The ids of the first 14 never change. No new look is
  nearly the same as another, and Portrait looks keep skin a natural colour. (`src/shared/looks/`.)
- **R91** The **Colour filter** button opens the picker: one group at a time, with a small picture of
  your camera with each look on it. It opens at the group your look is in and takes a new picture
  each time it's opened. This replaces the list in R79; "My LUT files" (R80) is the group **My LUTs**.
- **R92** A star puts a look under **Favourites**, the first group. Saved with the settings. Removing a
  LUT file takes it out of Favourites.
- **R93** Baking looks and drawing the small pictures happens off the main thread, so opening and
  picking looks during a take leaves no gap over 0.1 s. On a PC that other programs keep at 90-100%,
  a short pause can still slip in (BUG-035). (`look-worker.js`.)

**Not in 0.14.0:** film grain, light leaks, dust and blurry glow (these filters only change colour);
filters on the screen recording or on overlays.

## 19. Version 0.15.0 — Zoom to the mouse (agreed 2026-12-25)
Prince liked the idea of a cursor zoom on 2026-12-24 and approved the plan the next day.

- **R94** **Ctrl+Alt+Z**, or **Zoom in** under Record, zooms the recorded screen in on the mouse and out
  again in about a third of a second, from any app and during a take. 1.5× (the default), 2× or 2.5×.
  The amount is saved; being zoomed in isn't.
- **R95** It follows the mouse gently: nothing moves while the mouse stays in the middle part of the
  view, and it never shows anything past the edge of the screen. While the mouse is on another monitor
  it stays where it was. (`screen-zoom.js`, `cursor-watch.js`.)
- **R96** Only the screen zooms, in Bubble, Side by side and Screen only, in every video shape. Going to
  Just you, or choosing another screen, zooms out. A single window can't be zoomed; the panel says why.
  The key is held only while a whole screen is open; if another app has it, a message says so.
- **R97** The screen is taken in at up to 2560×1440 (was 1920×1080), so a zoom is sharper. Takes stay at
  ~30 fps with no gap over 0.1 s, with the limits of BUG-035.
- **R98** When Windows refuses to capture the screen, Take One says so and offers **Try again**. Filter
  pictures that can't be drawn are tried again, with a note under them (BUG-036).

**Not in 0.15.0:** zooming a window, automatic zoom, click rings, a bigger pointer, overlays that stick to
the zoomed screen, adding a zoom after recording.

## 20. Version 0.16.0 — Scenes with your own keys (agreed 2026-12-25)
Prince asked for OBS-style scenes with shortcuts and approved the plan the same day.

- **R99** A scene is a saved setup with a name and a key, at most 9. It remembers the layout (with side,
  what's behind and the switch), the bubble and its place, the camera background, the filter, soft skin and
  face light, the gap colour and the zoom amount. It never changes the camera, mic, sound, recorded screen,
  video shape, layers, LUT files or favourites. (`settings-scenes.js`.)
- **R100** A scene changes only with **Update**; a dot shows when things differ from it. Scenes can be
  renamed, moved and deleted (with **Undo**).
- **R101** A switch waits until the scene's filter and camera background are ready, so your real room never
  shows and nothing pops in late. What scenes use is started when Take One opens. The first switch to
  a camera background may hold the picture for up to 0.1 s on a PC that's flat out (measured 0.08-0.095 s;
  0.12-0.17 s without this).
- **R102** A new layout moves with the scene's own switch. With the same layout, the picture fades (0.24 s),
  or just changes with **Cut**. Outside Screen + camera at 16:9 a scene changes only the look.
- **R103** Every key that works from any app can be changed: scenes (Ctrl+Alt+1 to 9 at first), layouts
  and zoom. A key needs Ctrl or Alt, or is an F key. F8, F9, F12 alone, Alt+F4 and
  keys already in use are refused with a reason. A key other apps often use gets a warning.
- **R104** The version is in the window's title bar, always in sight (asked for on 2026-12-25). It was only at
  the bottom of the side panel.
- **R105** Each layout has its own key: **Ctrl+1** Just you, **Ctrl+2** Side by side, **Ctrl+3** Bubble, and
  **Ctrl+Alt+K** goes round all three. Prince asked for these on 2026-12-25. They're held only in Screen +
  camera at 16:9, because they stop Ctrl+1 to 3 from changing tabs in a browser; the panel says so. This
  replaces Ctrl+Alt+J (R88) and what Ctrl+Alt+K did (R86).

**Not in 0.16.0:** different layers per scene, different cameras or screens per scene, scene folders per
channel, sharing scenes, switching by itself.

## 21. Version 0.17.0 — Drag your own picture in Side by side (agreed 2026-12-25)
Prince films off-centre, and the tall box showed the middle of the camera.

- **R106** In Side by side, dragging your picture in the tall box chooses which part of the camera shows, also
  during a take. It follows the mouse and stops at the edge of the camera picture (no black bars). Text and
  pictures on top are dragged first. With Auto-frame on it's refused, with the reason. (`spot-drag.js`.)
  This replaces "can't be dragged" in R83.
- **R107** Side by side has its own spot (`layout.spot`). Until you choose one it follows the Picture sliders;
  the sliders and **Reset picture** then move that spot while you're in Side by side. (Zoom was shared until R112.)
- **R108** Just you and Bubble never move with it, and each scene remembers its own spot.

## 22. Version 0.18.0 — Drag your own picture inside the bubble (asked 2026-12-25)
- **R109** Holding **Ctrl** and dragging in the bubble chooses which part of the camera shows, also during a
  take, with the same edges and Auto-frame rule as R106. A plain drag still moves the bubble, and a drag on a
  corner still resizes it.
- **R110** The bubble has its own spot (`bubble.spot`), used wherever the camera is a bubble, in every picture
  shape. Until you choose one it follows the Picture sliders; the sliders and **Reset picture** then move that
  spot while you're in Bubble. (Zoom was shared until R112.)
- **R111** Just you and Side by side never move with it, and each scene remembers it.

## 23. Version 0.19.0 — A zoom for each layout (asked 2026-12-25)
- **R112** Side by side and Bubble each keep their own zoom with their spot (`spot.zoom`). The Zoom slider and
  **Reset picture** change only the layout you're in. Until you zoom or move the picture there, a layout
  follows Just you.
- **R113** Zoom and position are saved, come back after a restart, and each scene remembers them.
- **R114** Spots saved before 0.19 keep the zoom they were seen with. Auto-frame uses the layout's own zoom.
- **R115** Holding **Ctrl** and scrolling over your picture zooms it, 0.1 a step from 1× to 3×, in Side by side
  and Bubble, also during a take and with Auto-frame on. Not in Just you: the Zoom slider does that.

## 24. Version 0.20.0 — Whoosh sounds and simple backgrounds (agreed 2026-12-25)
Prince asked for whooshes on a change of layout, and for dots that don't look copied from the video they saw.

- **R116** **Dots** (saved as `black`) is round dots in shifted rows that grow and shrink over the whole
  picture. It replaces the rolling hills of tiny dots of R85. (`simple-patterns.js`.)
- **R117** 5 more simple backgrounds: **Plus signs, Dashes, Thin lines, Squares, Rings**. Near-black, one shape,
  one colour, with the colours and speed of R85. Takes stay at ~30 fps.
- **R118** A **whoosh** in the saved video each time the layout moves (Pop, Push, Fade), from a button, a key or
  a scene: **Soft, Quick, Deep, Airy** or **Off** (the default), with a volume. None with Cut, or when a scene
  only changes the look. Made by our own code. (`whoosh.js`.)
- **R119** It isn't played while you record, as the mic or the computer sound would record it again. **Listen**
  plays it, but not during a take.
- **R120** It's mixed in after the voice clean-up, within 0.15 s of the first movement. The voice stays as loud
  and in time, and peaks stay under -1 dB. A take without a mic gets it too. (`whoosh-mix.js`.)
- **R121** If it can't be added, the take is saved without it and the message says so. A take rescued after a
  crash has no whooshes.

## 25. Version 0.21.0 — Strength of the moving backgrounds (asked 2026-12-25)
- **R122** A **Strength** slider sets how clearly the shapes of a moving background show over the dark base: left
  hides them, the middle (the default) is the look as designed, right is twice as solid. It works for all 10
  designs, also during a take, is saved, and each scene remembers it.

## 26. Version 0.22.0 — Smaller shapes and a deep swoosh (asked 2026-12-25)
- **R123** The shapes of all 10 moving backgrounds are about a third smaller than in 0.21.0, with more of them, so
  the picture is still filled. (`simple-patterns.js`, `motion-background.js`.)
- **R124** A 5th whoosh, **Deep swoosh** (saved as `swoosh`): 0.85 s, very low, with a rumble. Prince picked it from
  3 samples. The other four sounds are unchanged. (`whoosh.js`.)

## 27. Version 0.23.0 — Scrolling ticker (agreed 2026-12-25)
- **R125** A **ticker**: a bar across the whole width with your messages scrolling from right to left, one after
  another with a dot between them, without end. Off and empty at first. (`ticker.js`, `settings-ticker.js`.)
  While it's on without a message, the preview shows a sample so its look can be judged. The sample goes away when
  a take starts (also in the countdown) and never gets into a video (BUG-038).
- **R126** You set the messages (one per line), an optional **label** that stays at the left, top or bottom, speed,
  text size, bar colour and strength, and text colour, also during a take. All of it is remembered.
- **R127** A key (**Ctrl+Alt+T** at first) shows or hides it from any app. It's only held while there's a message,
  and an update never takes a key you already use.
- **R128** It's drawn on top of everything and a change of layout never moves it. Each time it's switched on it
  starts at the first message.
- **R129** In 9:16 it keeps clear of the top 10% and bottom 20%, where apps put buttons and titles.
- **R130** Scenes don't change it. (Like overlays, it isn't part of a scene.)

## Smooth takes on a busy PC (0.23.1)
- **R131** While a take is recorded, Take One goes before ordinary programs, so it keeps 30 frames a second when they fill
  the processor. When the take ends it goes back to how it was.

## 28. Version 0.24.0 — The camera's 4K picture (asked 2026-12-26)
- **R132** A switch, **Use the camera's 4K picture** (off at first, remembered), asks the camera for 3840 × 2160
  instead of 1920 × 1080. The size of the saved video is R135. It can't be changed during a take. (`devices.js`.)
- **R133** 4K only counts at 24 frames a second or more. A camera that can't do that is opened at its normal size.
- **R134** A line under the switch says what size the camera really sends, and where to look if it isn't 4K.
  (`camera-size-note.js`.)

## 29. Version 0.25.0 — Save videos in 1440p or 4K (asked 2026-12-26)
- **R135** **Picture → Video size**: 1080p (at first), 1440p or 4K, in every shape. 4K is 3840 × 2160 in 16:9 and
  2160 × 3840 in 9:16. Remembered, and locked during a take. (`video-size.js`, `video-size-panel.js`.)
- **R136** Everything stays in the same place at every size. The picture is laid out on the 1080p grid and drawn 1.33
  or 2 times bigger, helper pictures and shadows too. (`compositor.js`, `pixel-scale.js`.)
- **R137** Choosing 1440p or 4K also turns on the camera's 4K picture (R132). It can be turned off again.
- **R138** A bigger video gets more data: at most 12, 20 or 40 Mbps. A line under the choice says how many MB a minute
  that is at most (90, 150, 300).
- **R139** The question about free space comes under 2, 4 or 7 GB. (`preflight.js`.)
- **R140** The video encoder is started again after a change of size, so the first take in it doesn't freeze (BUG-031).
- Not in it: 60 frames a second, and capturing a screen above 2560 × 1440.
