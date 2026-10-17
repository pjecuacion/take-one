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

## LESSON-003 — MP4 recordings only reached disk at the end (2026-10-17)
- **What went wrong:** the crash test found the raw file was 36 bytes after 3 s of recording.
  Chromium's MP4 MediaRecorder only hands over data at keyframes, and by default it hardly makes
  any. So "data on disk every second" (R23) wasn't true, and long takes would sit in memory.
- **Experiment:** a throwaway test logged chunk sizes per second. MP4 by default gave
  `36, 1222, 406692` (everything at the end). MP4 with `videoKeyFrameIntervalDuration: 1000` gave
  `1258, 212527, 122756, 174495`. WebM (H.264 or VP9 + Opus) streamed every second either way.
- **Second experiment:** with the keyframe option, the regression test still found only the
  1.2 KB MP4 header on disk after 3 s in 5 of 5 runs (recording the app's composed track).
  `video/webm;codecs=h264,opus` passed 5 of 5.
- **Fix:** WebM + H.264 + Opus is now the first choice. At Stop the H.264 video is copied as-is and
  only the sound is converted to AAC (seconds, even for long takes). MP4 is the second choice.
  We still ask for a keyframe every second (`KEYFRAME_INTERVAL_MS`) so the final MP4 scrubs well.
- **Rule:** a recording's raw file must grow while recording, not just at Stop.
- Test: `tests/regression/LESSON-003-chunks-reach-disk.e2e.test.js`.

## LESSON-002 — Electron's binary didn't download on first install (2026-10-17)
- **What went wrong:** `npm i -D electron@44.9.0` finished with exit code 0, but
  `node_modules/electron/dist/` was missing, so `electron .` couldn't start.
- **Fix:** run `node node_modules/electron/install.js` once. It downloads the binary.
- **Rule:** after a fresh install, check `npx electron --version`. The README says this too.
- No test: process rule.
