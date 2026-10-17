# Take One 0.4.0 — calmer auto-frame and a Follow setting

Prince tested 0.3.0 on 2026-10-17: "auto frame is moving a lot. are there sensitivity settings
for that?" There were none. Agreed the same day: calm by default plus a Follow setting
(Calm / Normal / Quick). Board card "Take One 0.4.0: calmer auto-frame + Follow setting".
Branch `change/v0.4-calm-autoframe`. Plans for earlier rounds are in `docs/tasks/archive/`.

## Why it moves so much (checked in the code)
- It starts moving when the aim is off by 0.03 "pan units". In 16:9 that is about 7 camera pixels
  (0.45% of the picture), so it follows every nod and gesture.
- The face-finder checks about 6 times a second on a 320-px-wide copy, and its guess wobbles by a
  few pixels each time. That wobble alone is bigger than the 7-pixel limit, so it never fully
  settles (BUG-032).
- The limit is in pan units, which mean very different things per shape: the same 0.03 is 0.45% of
  the picture in 16:9 but about 3% in 9:16.

## Scope
- **Comfort zone:** the aim stays still while your face is near its spot. It starts moving only
  when the face is clearly off (measured as a share of the picture, so it behaves the same in every
  shape). It then glides there and stops when close.
- **Steady face position:** the face-finder's guess is averaged over about a quarter of a second
  before use.
- **Smooth motion:** an ease-in/ease-out glide (a "critically damped spring"), with no jolt at the
  start and no overshoot.
- **Follow setting** under the Auto-frame switch, shown only when it's on:
  - Calm (default): moves when the face is 12% of the picture off; glides in about 0.9 s.
  - Normal: 7%; about 0.6 s.
  - Quick: 3%; about 0.3 s.
- **Not in scope:** auto-zoom changes, following several faces, a free sensitivity slider.

## Tests
- **Unit:** `tests/unit/auto-frame-follow.test.js`, with `followStep` driven by fake targets:
  - it stays still inside the zone
  - it glides and stops, with no overshoot and no jolt
  - Calm waits longer than Quick, and Quick arrives sooner
  - the zone means the same share of the picture in every shape
- **Bug:** `tests/bugs/BUG-032-autoframe-moves-too-much.test.js` goes through `createAutoFramer`
  with a fake tracker:
  - a wobbling face that sits still doesn't move the picture
  - a small head move doesn't move it in Calm
  - It must fail on the old code.
- **End-to-end:** `tests/integration/autoframe.e2e.test.js`. The Follow choice appears with
  Auto-frame, defaults to Calm, and is remembered.
- **Manual:** row 8 of `docs/manual-test-checklist.md` gets the three Follow choices.

## Tasks
### Task 1: Follow maths (R50)
- [x] `scene/auto-frame.js`: `panScale(src, out, zoom)`; `smoothToward` goes away.
- [x] New `scene/follow.js`: `FOLLOW_STYLES`, `startFollow()`,
  `followStep(state, target, scale, dtSec, style)`.
- [x] `media/auto-framer.js` uses them with the style from the settings.
- [x] Unit and bug tests (the bug test must fail first), then commit
  `fix: calm auto-frame with a comfort zone (BUG-032)`.

### Task 2: Follow setting (R51)
- [x] `settings-schema.js`: `autoFrameFollow: 'calm'` (`calm` / `normal` / `quick`, repaired when
  unknown).
- [x] `index.html` and `ui/picture-panel.js`: the Follow row with three buttons.
- [x] Unit test for the setting's repair, the end-to-end test, then commit
  `feat: Follow setting for auto-frame (Calm / Normal / Quick)`.

### Task 3: Release 0.4.0
- [x] Docs: requirements section 8, README, changelogs, BUG-032, checklist row 8.
- [x] Version 0.4.0, every test, installer. Upgrade the installed app once Take One is closed (Prince
  is testing it right now). Packaged checks.
- [x] Tag `v0.4.0` locally and merge into `main` locally. Ask before pushing. Board card. Review below.

## Review (2026-10-17)

**Result:** R50 and R51 are built.
- **Calmer by default:** auto-frame now ignores the face-finder's wobble and small moves. A clear
  move is still followed, and then the picture settles.
- **Follow choice:** Calm / Normal / Quick sits under the Auto-frame switch, shows only while
  auto-frame is on, and is remembered after a restart.
- **Measured with a 15% move in 16:9:**
  - Calm waits 0.6 s and is done at 2.5 s
  - Normal waits 0.23 s and is done at 1.7 s
  - Quick waits 0.1 s and is done at 1.1 s
  - all three end within 1.5–2% of the spot, with no jolt and no overshoot
- **Tests:** 256 unit tests and 71 end-to-end tests pass. The installed copy is 0.4.0 and passes the
  packaged checks.

**What changed from the plan:**
- Quick and Normal stop a little short of the exact spot (about 2%). That's inside their own
  comfort zone, so they re-centre on the next small move. The tests check that every style ends
  inside its zone, instead of exactly on the spot.
- Turning auto-frame off resets the follow state, so turning it back on centres your face
  precisely.

**Open items:**
- Prince's real-face check: checklist row 8, with Calm, Normal and Quick. If Calm still feels too
  busy, or too slow, the zone and glide numbers are in `FOLLOW_STYLES` (`scene/follow.js`).
- Pushing `main` and the tag `v0.4.0` waits for Prince's OK.
