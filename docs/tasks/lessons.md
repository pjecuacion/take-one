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

## LESSON-004 — The recorder ignores the timestamps on our frames (2026-10-17)
- **Guess (from the 0.3.0 review):** when a screen ends mid-take, the compositor's frames switch
  from the 30 fps clock's timestamps to the camera's, which run on another clock. That might break
  the file.
- **Experiment:** a throwaway test compared the clocks. A camera frame said 103,048,660 ms (time
  since Windows started) while `performance.now()` said 520 ms. It then recorded generator frames
  whose timestamps jump back 5 s halfway. In the file the frames stayed evenly spaced, about 33 ms
  apart, straight across the jump.
- **Rule:** Chromium's MediaRecorder times generator frames by when they arrive. Mixed clocks don't
  hurt the recording; only code that reads `VideoFrame.timestamp` itself (like the laser animation)
  sees them.
- Test: `tests/regression/LESSON-004-recorder-ignores-frame-timestamps.e2e.test.js` (fails first if
  an Electron upgrade changes this).

## LESSON-005 — Average frame counts hid a freeze (2026-10-17)
- **What went wrong:** the end-to-end tests only checked that a take had at least 75% of its
  frames, and a comment blamed the fake camera for takes landing at 80–90%. The real cause was a
  0.7 s freeze early in every first take (BUG-031), there since 0.1.0.
- **Rule:** when a test checks a take's frames, also check the largest gap between frames
  (`largestFrameGap`). When a threshold is "explained" by the test setup, confirm it with one
  experiment.
- Test: `tests/bugs/BUG-031-first-take-freezes.e2e.test.js`.

## LESSON-006 — A "real" check went through the fake picker (2026-10-17)
- **What went wrong:** the real-screen checks (`TAKEONE_REAL_SCREEN=1`) kept the
  `use-fake-ui-for-media-stream` switch. That switch answers `getDisplayMedia()` with Chromium's
  fake screen (`screen:-3:0`) and the fake mic before Take One's handler is asked. The list of
  screens was real, but the capture wasn't. It showed up when "no" (`null`) still "opened" a screen.
- **Fix:** a real-screen check leaves that switch out. The fake camera and mic stay, and Take One's
  permission handler approves them. Re-checked: the real screen at 1920×1080 and 30.5 fps, a real
  computer-sound track, and an unknown window refused with `AbortError`.
- **Rule:** a "real" check must print something only the real path gives (here: the video track
  isn't `screen:-3:0` and the sound isn't "Fake audio").
- Test: `tests/regression/LESSON-006-real-screen-check-is-real.test.js`.

## LESSON-007 — ffmpeg's hiss filter delays the sound by 25 ms (2026-11-29)
- **Guess:** the voice clean-up filters (high-pass, `afftdn`, EQ, compressor, limiter) keep the
  sound in time with the picture.
- **Experiment:** a beep at exactly 1.000 s, run through each filter alone, then timed with
  `silencedetect`.
  - Every filter kept the beep at 1.0027 s except `afftdn` (1.0277 s, so 25 ms late).
  - `alimiter` was 5 ms late too, but only without `latency=1`.
  - Other noise filters: `anlmdn` was 8 ms late and 15 times slower; `agate` was on time, but it
    only quiets the gaps between words.
- **Fix:** right after `afftdn`, `asetpts=PTS-0.025/TB,atrim=start=0` puts the sound back.
  - The beep then lands at 1.0027 s again.
  - It also works when the audio starts 0.04 s after the video: 1.0437 s in the raw file, the plain
    tidy and the cleaned file.
- **Rule:** any new audio filter in the Stop tidy-up gets a timing check against the raw file
  before it ships. The delay depends on the filter and the ffmpeg version, so the test stays.
- Test: `tests/regression/LESSON-007-noise-filter-delay.test.js`.

## LESSON-008 — very spiky sound can't reach −14 LUFS safely (2026-11-29)
- **Guess:** a take recorded with Chromium's fake mic would come out at −14 LUFS like a voice.
- **Result:** it came out at −22 LUFS, quieter than without the clean-up (−16.1, but clipping at
  +0.8 dBFS). The fake mic only beeps, and its peaks sit 17 dB above its loudness. Speech after the
  compressor sits about 12 dB above, and −14 LUFS with peaks under −2 dB needs 12 dB or less. So
  the limiter has to pull the beeps down.
- **Experiment:** bringing every take to −26 LUFS before the compressor (the level the settings
  were tuned on) made no difference: the beep take came out at −21.9, and Prince's real take at
  −14.1 both ways. So the compressor's fixed −30 dB threshold isn't the cause, and the extra
  measuring pass wasn't added.
- **Rule:** safe peaks win over the loudness target. Tests that use the fake mic check the peaks
  and "never louder than −14"; the −14 itself is tested with a steady sound
  (`voice-cleanup.node.test.js`), and with a real voice on the manual checklist.
- **Also found:** with the limiter at −1.5 dB, the saved file's true peak was exactly −1.0 dBFS,
  because AAC adds a little. The limit is now −2 dB, which keeps it under YouTube's −1.
- Test: `tests/integration/voice.e2e.test.js` (peaks on the fake mic).

## LESSON-009 — a second start gets its arguments reordered (2026-11-29)
- **Guess:** files sent to Take One while it's open arrive after `--clean-up`, in the order given.
- **Result:** in the `second-instance` event, Chromium puts the switches first: run from source,
  `electron . --clean-up a.mp4` arrived as `[electron.exe, --clean-up, …switches, E:\Git\take-one,
  a.mp4]`, so the app folder showed up as a file it "couldn't clean".
- **Rule:** never read start arguments by position. `filesToCleanUp(argv, appPath)` skips
  `argv[0]`, switches and the app folder (`app.getAppPath()`), wherever they are.
- Test: `tests/unit/start-mode.test.js` ("works whatever the order") and
  `tests/integration/cleanup-window.e2e.test.js` (Send to while open).

## LESSON-010 — a stopped ffmpeg still holds its output file for a moment (2026-11-29)
- **Guess:** after stopping ffmpeg with an AbortSignal, the half-made file can be deleted at once.
- **Result:** Node reports the stop (`error`) before ffmpeg has exited, and Windows keeps the file
  locked until it has, so the delete failed quietly and a `.part` file was left behind.
- **Rule:** `runFfmpeg` rejects a stopped run only on `close`, after ffmpeg has exited.
- Test: `tests/integration/file-cleanup.node.test.js` ("stopping halfway leaves nothing behind").

## LESSON-011 — a WAV can't say when its sound starts (2026-11-30)
- **Guess:** taking a phone video's sound out as a WAV for the AI model, then putting the model's
  WAV back with the picture, keeps lips and voice in time.
- **Experiment:** a test video whose sound starts 0.25 s after the picture
  (`tests/integration/enhance-file.node.test.js`, "keeps lips and voice in time").
- **Result:** without help, the voice came back 0.228 s early: the WAV starts at its first sound,
  and the put-back WAV starts at the video's 0 s. With `aresample=async=1:first_pts=0` when reading
  the sound (silence before late sound, gaps filled), it's within 5 ms.
- **Rule:** any sound that leaves the video and comes back (model, WAV, raw PCM) is read with
  `first_pts=0`, and the sync test always includes sound that starts late.
- Test: `tests/integration/enhance-file.node.test.js` (fails with the filter taken out: checked).

## LESSON-012 — picking the AI voice model by a shoot-out, not by its demo page (2026-11-30)
- **Guess:** any of the well-known speech-restoration models (Resemble Enhance, LavaSR, Sidon)
  makes a phone sound like a studio mic, so pick the easiest to run.
- **Experiment:** `E:\enhance-lab`: Prince's real phone clip plus his AM8 take made to sound like
  a phone (near and in a room), through every model and the 0.7 recipe. `judge/judge.py` scores
  UTMOS and DNSMOS (quality), voice match, Whisper words, sync and drift, and the tone gap to
  the real AM8; spectrograms were looked at too.
- **Result:** only Sidon was good on every clip (phone UTMOS 3.99, raw 2.56, 0.7 recipe 2.26).
  Resemble garbled the room clip (119% of words changed, 140 ms late); LavaSR changed the voice
  (match 0.56) and stayed dull. Sidon as ONNX in Node sounded the same as PyTorch, needs no
  Python and runs 10 minutes in 16 s on DirectML. Its own tone is boxy and dull, so an EQ after it
  halves the tone gap to the AM8 (4.0 → 1.9 dB). A gentle 2:1 compressor costs about 0.05 UTMOS
  and evens out phrases (LRA 10.7 → 8.4 LU), like the 0.6 recipe Prince likes, so it stays.
- **Also:** Whisper's word score on a 28 s clip is noise (the same Sidon sound with only a
  different EQ went from 6% to 12%); compare the actual words instead. On the noisy room clip
  Sidon did blur a few word sounds ("raced" → "raised", "clip" → "click"), so Light clean-up
  stays one click away and the README says to listen once.
- **Also:** in the installer build a first model download once sat at 0% with no connection; it
  worked on every retry. A download with no data for 30 s is now dropped and tried once more.
- **Rule:** pick models by scores on our own clips (real and made-up) plus a look at the words
  and spectrograms; run anything that touches the graphics driver in its own process.
- Tests: `tests/unit/sidon-frontend.test.js` (matches the Python numbers),
  `tests/integration/sidon-real.node.test.js`, `tests/integration/model-download.node.test.js`
  (stall and retry: both fail with the retry taken out, checked).

## LESSON-013 — never build the installer on borrowed node_modules (2026-11-30)
- **What went wrong:** to save time, the `change/open-source` work copy (a git worktree) used a
  folder link (`mklink /J node_modules`) to the main checkout's packages. Tests from source
  passed, but the 0.9.2 installer built from it left out `onnxruntime-common`, so Pro mic
  crashed at once ("The AI voice model stopped: Node.js v24.22.0").
- **Why:** npm follows the link to its real folder outside the project and calls the packages
  there "extraneous" (`npm ls onnxruntime-common`). electron-builder uses npm's tree to pick what
  goes into `app.asar`, so it silently dropped them. Running from source still worked because
  Node's own module loading follows the link.
- **Rule:** any copy that runs `npm run dist` gets its own `npm ci`. A linked `node_modules` is
  fine for running tests from source, never for building the installer.
- **Right way:** `git worktree add ...`, then `npm ci` in it before `npm run dist`; check
  `npm ls onnxruntime-common` shows it under `onnxruntime-node`.
- Test: the packaged real-model test (`tests/integration/packaged.e2e.test.js`, "the packaged app
  runs the real AI voice model") caught it before release; it must pass on the exact build that
  ships.

## LESSON-014 — a filtered test run must still stop the commit (2026-12-24)
- **What went wrong:** `playwright test | grep ... && git commit` committed after a test had failed, and
  the pull request said all 8 tests passed when it was 7.
- **Why:** `&&` looks at `grep`, which "succeeds" when it finds the word "failed". The pull request
  text was also written before the result was known.
- **Rule:** use `set -o pipefail`, or run the tests, read the result, and only then commit. Write test
  counts after the run.
- **Right way:** `set -o pipefail; npx playwright test x | grep ... && git commit ...`
- No test: process rule.

## LESSON-015 — a picture Prince likes shows a feeling, not a design to rebuild (2026-12-25)
- **What went wrong:** Black dots was built very close to the video in Prince's screenshot. Prince: "it feels
  like I blatantly copied it".
- **Why:** "I like that" was read as "make that".
- **Rule:** take what makes a reference work (dark, simple, one colour, slow) and design something of our own.
  Change the shape, the layout and the movement, and show samples before building.
- No test: process rule.

## LESSON-016 — the video file starts before the recorder says it started (2026-12-25)
- **What went wrong:** the first whooshes were 0.30-0.37 s too early.
- **Why:** their times were counted from MediaRecorder's `start` event. The file's time runs from the call to
  `start()`, about 0.25 s earlier (8 takes measured).
- **Rule:** anything that has to line up with the file counts from the call to `start()`.
- Test: `tests/integration/whoosh.e2e.test.js` ("just as the picture starts to move").

## LESSON-017 — measure file sizes with a picture that looks real (2026-12-26)
- **What went wrong:** the 0.25.0 plan said 48 MB a minute in 1080p and 107 in 4K. Prince's own 1080p takes are 90.
- **Why:** the made-up camera picture was clean and easy to pack. A real camera has noise in every frame.
- **Rule:** before giving sizes or speeds, compare the made-up picture with a real take, or give the most it can be
  (the data rate).
- Test: `tests/unit/video-size.test.js` (the line in the app gives the most it can be).
