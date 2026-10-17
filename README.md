# Take One

A small Windows app for recording yourself on camera, without OBS and CapCut.
Open it, pick your camera and mic, add a few overlays, press **Record** (or **F9**), and get an
MP4 that's ready to post or edit.

## What it does
- **Camera and mic:** pick them from dropdowns. A live level bar shows your mic is working.
  Sound is natural (no "video call" filters); there's a *Reduce background noise* switch.
- **Picture:** 16:9 (YouTube) or 9:16 (Shorts/TikTok/X), mirror, zoom and position.
- **Auto-frame:** the picture follows your face (works offline).
- **Overlays, drawn live on the picture:**
  - text (with a background bar and outline)
  - box, square, rounded square, circle, triangle, star, arrow
  - images (PNG/JPG/WebP)
  - an animated **laser frame**: rainbow RGB, neon pulse or light sweep

  Drag to move, pull a corner to resize, and use the eye to show/hide (even while recording).
  Ctrl+Z / Ctrl+Y undo and redo.
- **Recording:**
  - 3-2-1 countdown (optional), timer, and Stop.
  - Takes are saved as `Videos\Take One\YYYY-MM-DD HH-mm-ss.mp4` (H.264 + AAC).
  - **Show in folder** and **Play** after each take.
- **Never lose a take:**
  - Recording data goes to disk every second.
  - It keeps recording when the window is minimised or covered.
  - A crash or closed window still leaves your take; the app offers to recover it next time.

## Install
Run `dist\Take One Setup <version>.exe` (for example `Take One Setup 0.1.1.exe`). It installs just for you (no admin) and adds a desktop and
Start-menu shortcut. Windows may show a blue "Windows protected your PC" box because the app
isn't signed: click **More info → Run anyway**.

## Develop
```
npm install
npx electron --version      # if this fails, run: node node_modules/electron/install.js
npm start                   # run the app
npm test                    # unit + Node integration tests (Vitest)
npm run test:e2e            # end-to-end tests (Playwright drives the real app with a fake camera)
npm run dist                # build the installer into dist/
node scripts/make-icon.js   # redraw build/icon.png
```

- **Docs:** `docs/requirements.md` (what it must do and how it's built), `docs/tasks/todo.md` (build
  plan and review), `docs/tasks/lessons.md`, and `docs/manual-test-checklist.md`.
- **Code layout:** `src/main` (Electron main process), `src/preload`, `src/renderer` (the window),
  and `src/shared` (code used by both sides).

## If something goes wrong
- **"Your camera is busy":** another app (OBS, Zoom, Teams) has it. Close that app and press *Try again*.
- **"Windows is blocking the camera/microphone":** press *Open settings* and allow desktop apps.
- **A take couldn't be finished:** the raw recording is kept in `<save folder>\.unfinished\`.
  The app offers to recover it at the next start.

## Credits
- Video tidy-up: [FFmpeg](https://ffmpeg.org) via `ffmpeg-static` (GPL build; fine for personal use).
- Face finding: [MediaPipe](https://developers.google.com/mediapipe) Tasks Vision and the
  BlazeFace short-range model (Apache-2.0), bundled in `assets/models/`.
