# Lessons

## LESSON-001 — What Electron 44 can record (2026-10-17)
- **Guess:** Electron 44's MediaRecorder can write MP4 with H.264 + AAC directly, and the camera
  frame APIs (`MediaStreamTrackProcessor` / `MediaStreamTrackGenerator`) exist in the page.
- **Experiment:** `tests/integration/capabilities.e2e.test.js` asks Chromium inside the real app.
- **Result:** Chromium 152.0.7977.167. All three types are supported; the app picks
  `video/mp4;codecs=avc1.640028,mp4a.40.2`, so the Stop tidy-up is a fast copy (no re-encode).
  Both frame APIs exist. `FaceDetector` exists too (needs the `enable-experimental-web-platform-features`
  switch), which auto-frame uses.
- **Rule:** keep the capabilities test. If an Electron upgrade drops a type or API, it fails first.
- Test: guarded by `capabilities.e2e.test.js`.

## LESSON-002 — Electron's binary didn't download on first install (2026-10-17)
- **What went wrong:** `npm i -D electron@44.9.0` finished with exit code 0, but
  `node_modules/electron/dist/` was missing, so `electron .` couldn't start.
- **Fix:** run `node node_modules/electron/install.js` once. It downloads the binary.
- **Rule:** after a fresh install, check `npx electron --version`. The README says this too.
- No test: process rule.
