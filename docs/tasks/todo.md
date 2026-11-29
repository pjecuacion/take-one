# Take One 0.6.0 — voice clean-up after Stop

Prince asked on 2026-11-29 whether Take One could make his mic sound better, "like the settings in
OBS". He said "You do it", so the approach below is agreed. Board card "Take One 0.6.0: voice
clean-up after Stop (louder, clearer mic)". Branch `change/v0.6-voice-cleanup`. Plans for earlier
rounds are in `docs/tasks/archive/`.

## What we found (2026-11-29)
- **Mic:** Fifine AM8 ("Microphone (fifine Microphone)"), already Take One's saved mic.
- **OBS:** the mic had one filter, a 3-band EQ named "fifine AM8": low +3 dB, mid −3 dB, high +3 dB.
  There was no noise removal, compressor or gain.
- **Latest Take One take** (21 Nov, 3 min): −26.3 LUFS, peak −6.4 dBFS, noise floor −58.8 dB.
  YouTube aims for −14 LUFS, so the voice is about 12 dB too quiet.
- **Trial on a copy of that take:**
  - Steps: rumble cut, hiss reduction, the OBS EQ, gentle compressor, gain to −14, limiter.
  - Result: −14.1 LUFS, peak −1.3 dBFS, noise floor −47 dB (about 6 dB less hiss than a plain
    volume boost would give).
  - Cost: about 2–3 s extra per 3 minutes (AAC encoding is the slow part, and it already happens
    today).
- **Lip sync:** the hiss filter (`afftdn`) delays the sound by 25 ms. Shifting its timestamps back
  by 25 ms makes it exact, also when the audio starts later than the video (LESSON-007).

## Scope
- **R54** A **Clean up my voice** switch in the Camera and mic panel. It's on by default, also for
  people upgrading, and it's remembered. A hint says what it does.
- **R55** For a take with only your mic (Camera mode, or a screen mode with computer sound off),
  after Stop:
  1. cut rumble below 80 Hz
  2. reduce steady hiss and fan noise (about 10 dB), with its 25 ms delay taken back out
  3. your OBS EQ: bass +3 dB (below ~800 Hz), middle −3 dB, treble +3 dB (above ~5 kHz)
  4. a gentle compressor that evens out loud and soft parts
  5. loudness set to −14 LUFS (YouTube), with peaks kept under −2 dB (under −1 dB after AAC)
- **R56** Some takes get only step 5:
  - **Takes with computer sound:** EQ and hiss reduction would change the music or game sound.
  - **Recovered takes:** Take One can't tell whether they had computer sound.
- **R57** The boost is capped at +24 dB, so a silent take isn't blown up into loud hiss.
- **R58** Never lose a take: if the clean-up fails, the take is saved without it (as today), and the
  Saved message says "Saved without voice clean-up".

## Non-goals
- Live processing, or hearing yourself while recording.
- EQ sliders, presets for other mics, or a loudness choice other than −14.
- AI noise removal. NVIDIA Broadcast's mic can be picked in the Mic list for that.
- Cleaning the voice separately from computer sound in screen recordings.
- Changing videos that are already recorded.

## Design
- **New `src/shared/voice-chain.js`** (pure):
  - `VOICE_MODES = ['voice', 'loudness', 'off']`
  - `NOISE_DELAY_SEC = 0.025`
  - `voiceFilters(mode)`: the steps before the gain
  - `loudnessGainDb(lufs)`: target −14, capped at −12…+24, `null` if unknown
  - `finalFilters(mode, gainDb)`
  - `parseIntegratedLufs(stderr)`
- **New `src/main/voice-cleanup.js`:** `measureGainDb(rawPath, mode)` runs the measuring pass
  (`ebur128`).
- **`src/shared/ffmpeg-args.js`:** `tidyArgs(..., audioFilter)` adds `-af`. A filtered take can't
  use the instant copy, so `copy` becomes `audio` (the video is still copied).
- **`src/main/finalize.js`:** `voice` option (default `off`). It measures, then tidies with the
  filters. On any failure it tidies plainly and returns `voiceCleanUp: 'failed'`.
- **IPC:** `rec:finish(id, expectedSec, voice)` and `rec:recover(rawPath, voice)`. Unknown values
  are treated as `off`.
- **Page:**
  - `app.js` `liveTracks().voiceMode()`, chosen at the start of a take from the settings and
    whether computer sound is really in it
  - `createRecorder({ voice })` passes it to `finish`
  - the recovery prompt passes `loudness` or `off`
- **Settings and UI:** setting `voiceCleanUp: true`; `#voice-toggle` and a hint in
  `ui/device-panel.js` and `index.html`; `take-messages.js` gets the "Saved without voice clean-up"
  note.

## Tests
- **Unit:**
  - `tests/unit/voice-chain.test.js`: filters per mode, the gain maths and its caps, and reading
    the loudness from ffmpeg's output
  - `tests/unit/ffmpeg-args.test.js`: where `-af` goes, and copy → audio
  - `tests/unit/settings-schema.test.js`: the new setting
- **Integration (real ffmpeg, generated clips, no network):**
  `tests/integration/voice-cleanup.node.test.js`:
  - a quiet take comes out at −14 ±1 LUFS with true peak ≤ −1 dBFS
  - loudness-only gives the same loudness
  - off leaves the level as it was
  - a silent take is capped and still saved
  - a failed clean-up still saves the take
- **Regression:** `tests/regression/LESSON-007-noise-filter-delay.test.js`. A beep's start time
  stays within 5 ms of the raw file's, also when the audio starts late.
- **End-to-end:** the switch is on by default and remembered. A recorded take measures about −14
  LUFS with it on, and stays at the raw level with it off.
- **Manual:** checklist row 30. Talk normally for 1 minute with the AM8, then check:
  - it's as loud as other YouTube videos
  - it doesn't pump, and the pauses don't sound watery or robotic
  - the lip sync is right

## Tasks
### Task 1: The clean-up (R55–R58)
- [x] `voice-chain.js`, `voice-cleanup.js`, `ffmpeg-args.js`, `finalize.js`, `recording-ipc.js`.
- [x] Unit, integration and LESSON-007 tests, then commit `feat: voice clean-up in the Stop tidy-up`.

### Task 2: The switch and the page (R54, R56)
- [x] Settings, device panel, `app.js`, recorder, controller, recovery prompt, preload, Saved message.
- [x] End-to-end test, then commit `feat: Clean up my voice switch`.

### Task 3: Release 0.6.0
- [x] Docs: requirements section 10, README, changelogs, checklist row 30.
- [x] Version 0.6.0 and every test.
- [x] Installer: upgrade the installed app (if Take One is closed), then the packaged checks.
- [x] Tag, push, PR, merge, push the tag. Board card. Review below.

## Review (2026-11-29)

**Result:** R54–R58 are built, and the installed copy is now 0.6.0.
- **Clean up my voice:** on by default in the Camera and mic panel.
- **Prince's real 3-minute AM8 take**, through the real save step:
  - it went from −26.3 to **−14.2 LUFS**, with true peak −1.7 dBFS
  - the save took 10.3 s, most of it the AAC encoding that every take already needs
  - the original file was not touched
- **Lip sync:** a beep keeps its place within 5 ms, also when the sound starts late. Without the
  25 ms fix the test fails (checked by setting the fix to 0).
- **Never lose a take:** a broken filter still saves the take plainly and says so.
- **Tests:**
  - 296 unit and integration tests and 77 end-to-end tests pass.
  - The build and the installed copy pass the 5 packaged checks, which now also check that the
    clean-up really ran.
  - Both teleprompter shortcuts survived the upgrade.

**What changed from the plan:**
- **Peak limit −2 dB instead of −1.5 dB.** At −1.5 the saved file's true peak was exactly −1.0
  dBFS, because AAC adds a little. It costs about 0.2 dB of loudness (LESSON-008).
- **The end-to-end test checks safe peaks, not −14.** Chromium's fake mic only beeps, which is too
  spiky to reach −14 safely.
  - I also tried bringing every take to −26 LUFS before the compressor. It changed nothing (beep
    −21.9, real take −14.1 both ways), so I didn't add it.
  - The −14 itself is tested with a steady sound, and with a real voice on checklist row 30.
- **The clean-up choice is in `voiceModeFor` (`voice-chain.js`)** instead of a separate
  `voice-mode.js`, so R56 has a unit test without an extra file.

**Open items:**
- Prince's real check: checklist row 30 (loudness next to a YouTube video, no pumping or watery
  pauses, lip sync on a clap).
- Very spiky sound (claps, loud laughs) can come out a little quieter than −14. That's on purpose:
  safe peaks win over the loudness target.
