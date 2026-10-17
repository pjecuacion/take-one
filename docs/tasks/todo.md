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
- [ ] `scene/auto-frame.js`: `panScale(src, out, zoom)`; `smoothToward` goes away.
- [ ] New `scene/follow.js`: `FOLLOW_STYLES`, `startFollow()`,
  `followStep(state, target, scale, dtSec, style)`.
- [ ] `media/auto-framer.js` uses them with the style from the settings.
- [ ] Unit and bug tests (the bug test must fail first), then commit
  `fix: calm auto-frame with a comfort zone (BUG-032)`.

### Task 2: Follow setting (R51)
- [ ] `settings-schema.js`: `autoFrameFollow: 'calm'` (`calm` / `normal` / `quick`, repaired when
  unknown).
- [ ] `index.html` and `ui/picture-panel.js`: the Follow row with three buttons.
- [ ] Unit test for the setting's repair, the end-to-end test, then commit
  `feat: Follow setting for auto-frame (Calm / Normal / Quick)`.

### Task 3: Release 0.4.0
- [ ] Docs: requirements section 8, README, changelogs, BUG-032, checklist row 8.
- [ ] Version 0.4.0, every test, installer. Upgrade the installed app once Take One is closed (Prince
  is testing it right now). Packaged checks.
- [ ] Tag `v0.4.0` locally and merge into `main` locally. Ask before pushing. Board card. Review below.

## Review
*(Filled in when done.)*
