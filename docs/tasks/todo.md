# Take One 0.16.0 — Scenes with your own keys

**Status: approved 2026-12-25 ("Start building").** Branch: `change/scenes`. Asked for on 2026-12-25 ("in OBS I can assign shortcuts to scenes").
The 0.15 plan is in `archive/0.15-plan.md`.

## Order (one version each)
1. **0.16.0 Scenes** (this plan)
2. **0.17.0 Captions** (notes in `archive/0.13-plan.md`)

## What it is
- **A scene is a saved setup with a name and a key.** Set things up how you like, press **Save as scene**,
  and name it. Example: "Intro" is Just you with a cinematic filter; "Demo" is Side by side with Black dots.
- **Up to 9 scenes.** New ones get **Ctrl+Alt+1** to **Ctrl+Alt+9**. The keys work from any app and during
  a take. Clicking a scene does the same.
- **Your own keys:** click a key, then press the one you want. This also works for the three keys we have
  now (Ctrl+Alt+J, K and Z).
- **Added while building (2026-12-25):** Ctrl+1, 2 and 3 for Just you, Side by side and Bubble, and
  Ctrl+Alt+K goes round them, instead of Ctrl+Alt+J and K. The version shows in the title bar.
- **A scene only changes when you say so.** If you change something after choosing a scene, a dot shows it
  and **Update** saves it. In OBS every change is saved into the scene at once, which is easy to do by
  accident while recording.
- Scenes can be renamed, moved, updated and deleted (with **Undo**).

## What a scene remembers
| Saved in the scene | Stays the same in every scene |
|---|---|
| Layout, camera side, what's behind, and the switch (Pop, Push…) | Camera, microphone and sound settings |
| Bubble: shape, size, border and place | Which screen is recorded |
| Filter, its strength, soft skin and face light | Video shape (16:9, 9:16…) |
| Camera background (blur, picture…) | Text, pictures and other layers |
| Zoom amount | Your LUT files and favourites |

The right side can't change safely in the middle of a take, or would surprise you if it did. Being zoomed
in isn't saved either: that stays on Ctrl+Alt+Z.

## Switching
- A new layout moves with the scene's own switch, as now.
- Same layout but a different filter or background: a quick fade, or nothing with **Cut**.
- Layouts need Screen + camera at 16:9. Anywhere else, a scene changes only the look, and the panel says so.

## Rules for keys
- A key needs Ctrl or Alt plus another key, or is F1 to F12 alone. Plain letters and numbers would stop
  you typing in every app.
- F8 and F9 are taken by Take One. A key can't be used twice; Take One says which scene has it.
- Ctrl+1 is allowed, with a warning: it would stop working in your browser while Take One is open.
- If another app has a key, Take One names it, and the button still works.
- Keys are given back when Take One closes.

## Non-goals
- Different text or pictures per scene (a good next step once this works).
- Different cameras or screens per scene, and scene folders per channel. Name them "PDAI intro" for now.
- Sharing scenes between PCs, and changing scenes by themselves on a timer.

## How it's built
- New `src/shared/settings-scenes.js`: the shape of a scene, taking one from the settings, putting one
  back, and repair of a damaged file. Old settings simply have no scenes.
- New `src/shared/key-names.js`: which keys are allowed, and how they're written.
- `src/main/layout-hotkeys.js`: takes any list of keys, not just the fixed ones.
- New `src/renderer/ui/scenes-panel.js`, `src/renderer/ui/key-field.js` and
  `src/renderer/wiring/scenes-wiring.js`.
- `transition-clock.js`: also fades when only the look changed.

## Risks
- **A filter may load a moment late** on a switch. Scenes' filters are loaded beforehand; step 1 measures it.
- **Camera background (blur) may need a moment to start.** If step 1 shows a flash of your real room, the
  switch waits until it's ready.
- **Pauses on a busy PC** (BUG-035): the same 0.1 s limit is tested.

## Steps
- [x] 1. Measure a switch that changes layout, filter and camera background at once, during a take.
- [x] 2. Scenes in the settings: save, apply, update, repair.
- [x] 3. The panel, and a picture of it for Prince to judge.
- [x] 4. Scene keys, then changing any key.
- [x] 5. Fade when only the look changes.
- [x] 6. App tests, README, requirements §20, changelogs, checklist, version 0.16.0, PR, merge.
- [ ] 7. Installer: build and test. Install and release only when Prince says so.

## Tests
- `tests/unit/settings-scenes.test.js`: save and apply give the same setup back; the right side of the
  table never changes; damaged scenes are repaired; a deleted LUT or picture falls back safely.
- `tests/unit/key-names.test.js`: allowed and refused keys, doubles, F8 and F9.
- `tests/integration/scenes.e2e.test.js`: make, rename, update, delete and undo; still there after a
  restart; switching three scenes during a take, each in the video, about 30 fps, no gap over 0.1 s;
  a changed key works and the old one is given back.
- By hand (checklist): switching from a browser during a real take, and a key another app has.

## Review (2026-12-25)
- Built as planned, plus a key for each layout and the version in the title bar, both asked for on the day.
- 676 unit tests and 113 app tests pass.
- Measured: a switch shows 0.01-0.2 s after the key on a busy PC; the real room never showed. The first
  switch to a camera background holds the picture for 0.08-0.095 s at 98% graphics load (R101).
- Not fixed here: a short pause at the very start of a take on a busy PC (BUG-035).
