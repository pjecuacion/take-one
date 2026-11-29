# Take One 0.7.0 — clean up the sound of a phone video (or any file)

On 2026-11-29 Prince liked the 0.6.0 voice clean-up and asked whether Take One could also clean up
files. The reason: "I was gonna record stuff on my phone and enhance the audio using this app."
Branch `change/v0.7-file-cleanup`. The 0.6.0 plan is in `docs/tasks/archive/0.6-plan.md`.

**Status:** Prince OK'd the plan on 2026-11-29 ("ok go ahead, i'll record the clip tomorrow").
Steps 2–8 ship as 0.7.0 with the 0.6.0 (AM8) recipe. Step 1 waits for his phone clip and
becomes 0.7.1 if the recipe needs a phone version. Board card "Take One 0.7.0: clean up the
sound of phone videos".

## Approaches
1. **A clean-up mode of Take One, with its own shortcut (chosen).** This works like the
   teleprompter on its own (R52): the same app, installer, sound tool (ffmpeg) and clean-up recipe,
   and no camera. Tuning the sound later changes recordings and files together.
2. **A separate program.** It needs a second copy of ffmpeg (about 80 MB) and a second installer,
   and the clean-up recipe would be kept in two places that slowly drift apart. Not chosen.
3. **A button in the recorder window.** Opening the recorder grabs the camera and mic, which
   clashes with OBS or other apps. Not chosen on its own (see the non-goals).

## What we checked (2026-11-29)
- A rotated (portrait) phone video keeps its rotation when only the sound is redone, and an HEVC
  (H.265) video can be copied into MP4 too. It needs the `hvc1` tag so Windows players and CapCut
  read it.
- Not checked yet: does the AM8 recipe (the OBS EQ) suit a phone mic? Phones already clean up
  their own sound, so the EQ might sound boomy and the hiss filter might sound watery. That needs
  one real phone clip (step 1 below).

## Scope (requirements R59–R65, added to `docs/requirements.md` §11 when built)
- **R59** A **Take One Clean-up** shortcut (desktop and Start menu) opens a small window with no
  camera and no mic. Ways in:
  - drop files on the window, or press **Choose files…**
  - drop files on the desktop shortcut
  - right-click files in File Explorer → **Send to → Take One Clean-up**
  - If Take One is already open, the files go to its clean-up window.
- **R60** It takes videos (MP4, MOV, MKV, WebM) and sound files (M4A, MP3, WAV, AAC). Each file is
  saved next to the original as `<name> (clean).mp4` (sound files: `<name> (clean).m4a`). The
  original is never changed, and an existing file is never overwritten.
- **R61** Only the sound changes. The picture is copied exactly as it was: no quality loss, the
  same rotation and frame rate, and it's fast. Videos whose picture can't go into an MP4 keep
  their own kind of file (for example `.mkv`).
- **R62** A choice, remembered:
  - **Just my voice** (the default): the full 0.6.0 clean-up (R55).
  - **Has music or other sound**: loudness only (R56).
- **R63** One file at a time, each with a progress bar, then **Show in folder** and **Play**.
  An hour of video takes about 3–4 minutes.
- **R64** If a file can't be cleaned (broken, no sound, unknown kind), no half-made file is left
  behind and the window says why in plain words. The other files still go ahead.
- **R65** The phone sound is tuned on a real phone clip. If the AM8 EQ doesn't suit it, Take One
  uses a phone version of the recipe for files (the decision and the measurements go in the
  next lesson, LESSON-011).

## Non-goals
- Trimming, cutting or any change to the picture.
- Getting files off the phone (use Quick Share, USB, Google Photos, etc.), or watching a folder.
- A clean-up button inside the recorder window (it can come later if wanted).
- EQ sliders or presets. Only the first sound track of a file is cleaned (phones record one).

## Steps
- [ ] 1. **(Follow-up, waiting for the clip.) Tune on a real phone clip.** Prince records one minute on the phone: talking normally,
      with a few pauses and one clap at the start. Measure the loudness, hiss and EQ balance, try
      the AM8 recipe and a phone version side by side, and note the result in LESSON-011.
- [x] 2. `src/shared/file-cleanup-plan.js` (pure): which files are accepted, the output name and
      kind, and the ffmpeg arguments (copy the picture, `hvc1` for HEVC, `-progress`). Plus the
      `--clean-up` start flag and file list in `src/main/start-mode.js`.
- [x] 3. `src/main/file-cleanup.js`: probe → measure (reuses `measureGainDb`) → clean into a temp
      name → check (length, picture, sound) → rename. It reports progress.
- [x] 4. The window: `src/main/cleanup-window.js`, `src/renderer/cleanup/` (page, queue, progress),
      IPC + preload (dropped files via `webUtils.getPathForFile`), and the remembered choice in
      settings.
- [x] 5. Start-up: `--clean-up <files>` opens only this window. A second start adds the files.
- [x] 6. Installer: the shortcuts and the Send to entry in `build/installer.nsh`, removed again on
      uninstall.
- [x] 7. Docs: requirements §11, README, changelogs, checklist row 31, version 0.7.0.
- [ ] 8. Build the installer, install it, run the packaged checks, release v0.7.0.

## How it will be tested
- **Unit** (`tests/unit/file-cleanup-plan.test.js`): accepted kinds, output names (incl. `(2)`),
  arguments per kind (H.264, HEVC, VP9 in MKV, sound only), and the start flag with file paths.
- **Node integration** (`tests/integration/file-cleanup.node.test.js`), with made-up test files
  (portrait H.264, HEVC, MKV, M4A, WAV, no sound, broken):
  - The output reaches −14 LUFS (steady sound) and its true peak stays ≤ −1 dB.
  - The picture is bit-for-bit the same (packet checksums), and the rotation is kept.
  - The original's checksum doesn't change. Lip sync is within 5 ms (as LESSON-007).
  - A failed file leaves nothing behind.
- **End-to-end** (`tests/integration/cleanup-window.e2e.test.js`):
  - Starting with `--clean-up <file>` opens only the clean-up window, and the camera is never
    asked for.
  - The file is saved, and a second start with another file adds it to the list.
  - The choice is remembered.
- **Packaged:** a `--clean-up` case in `packaged.e2e.test.js`.
- **Manual (row 31):** right-click → Send to on a real phone video, then play it next to the
  original: louder and clearer, still in sync, and the picture unchanged.

## Review (2026-11-29)
- **Shipped as 0.7.0** (steps 2–8). Step 1 (tuning on Prince's phone clip) is still open and
  becomes 0.7.1 if a phone version of the recipe is needed.
- **Tests:** 330 unit and Node integration tests (34 new) and 83 end-to-end tests (6 new,
  including the packaged app) pass. The 6 packaged checks also pass on the installed copy.
- **Installed copy (0.7.0):**
  - "Take One Clean-up" is on the desktop, in the Start menu and in Send to.
  - The real Send to shortcut on a portrait test video gave `My phone video (clean).mp4` in about
    a second: −33.8 → −14.0 LUFS, still portrait, the same picture bit for bit. Closing the
    window ended the app.
- **Found while building:**
  - A second start gets its arguments reordered (LESSON-009).
  - A stopped ffmpeg holds its output file until it exits (LESSON-010).
  - Files Send to can't clean are now listed with the reason instead of being dropped silently.
- **Left for later:** choosing the sound track.

## 0.8.0 (2026-11-29)
Prince asked "so I can't open it from my Take One app UI?", so the non-goal "a clean-up button
inside the recorder window" was dropped: R66 adds a **Clean up a phone video or file…** link
under *Clean up my voice*. It only opens the window; the camera is already Take One's, so
there's no clash. Test: `cleanup-window.e2e.test.js` (the button opens one window).
