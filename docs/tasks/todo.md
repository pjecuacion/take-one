# Take One 0.5.0 — teleprompter on its own + 3×3 grid

Prince asked on 2026-11-29 for "a standalone teleprompter mode" and "a toggle, the grid lines,
like a 3x3 guidance lines. I want that enabled." Agreed the same day:
- **One app, not two.** A second shortcut starts Take One as just the teleprompter, so there's one
  copy of the code and one installer. Prince: "just do whatever you think is best."
- **The grid is on by default.**

Board card "Take One 0.5.0: teleprompter on its own + 3×3 grid". Branch
`change/v0.5-prompter-only-grid`. Plans for earlier rounds are in `docs/tasks/archive/`.

## Why "on its own" needs work (checked in the code)
- The teleprompter opens only from inside Take One (F8 or the button).
- Take One's main window opens the camera and mic as soon as it starts. So reading a script while
  recording in another app (OBS, Zoom, YouTube Create) fails: Take One keeps hold of the camera.
- The teleprompter closes when the main window closes.

## Scope
- **R52 Teleprompter on its own**
  - The installer adds a **Take One Teleprompter** shortcut on the desktop and in the Start menu. It
    starts Take One with `--teleprompter`.
  - Only the teleprompter window opens. There's no recorder window, and the camera and mic are
    never opened.
  - It has the same script and settings as the teleprompter inside Take One.
  - It gets the keyboard right away, so Space plays and pauses.
  - It's hidden from screen recordings and screen sharing.
  - Closing it (✕ or F8) closes Take One.
  - If Take One is already open, the shortcut opens its teleprompter (or brings it to the front).
  - If only the teleprompter is open and you start Take One, the recorder window opens and the
    teleprompter works with it as usual (it scrolls with each take).
- **R53 Grid lines (3×3)**
  - A **Grid lines (3×3)** switch in the Picture panel. It's on by default, also for people
    upgrading, and it's remembered.
  - Two up-and-down lines and two across, at thirds of the picture, in every shape (16:9, 9:16,
    1:1, 4:5).
  - It shows only in the preview, never in the video. It stays visible while recording and can be
    switched while recording.
  - A thin white line with a faint dark edge, so it shows on both light and dark pictures.

## Non-goals
- A separate teleprompter app or installer.
- A taskbar jump-list entry.
- A timer or countdown in the teleprompter-only mode.
- Other guides (centre cross, Shorts safe area, golden ratio).
- Changes to how the teleprompter scrolls or looks.

## Design
- **New `src/main/start-mode.js`:** `PROMPTER_ONLY_FLAG = '--teleprompter'` and
  `wantsPrompterOnly(argv)`.
- **`src/main/main.js`:**
  - `start()` opens either the recorder window or only the teleprompter.
  - `second-instance`: with the flag, it opens the teleprompter; without it, it opens the recorder
    window (or focuses it).
  - `mainWindow` goes back to `null` when that window closes.
- **`src/main/prompter-window.js`:**
  - `open({ focus })`: on its own it uses `show()` (with the keyboard), not `showInactive()`.
  - It's hidden from capture whenever there's no recorder window.
- **New `build/installer.nsh`:** the `customInstall` and `customUnInstall` macros add and remove the
  two shortcuts, with the app's AUMI. `electron-builder.yml` gets `nsis.include`.
- **Grid:**
  - setting `grid: true` (repaired when not a true/false value)
  - new `src/renderer/overlays/guide-grid.js`: `thirdsLines(w, h)` and `drawGrid(ctx, w, h, dpr)`
  - `selection-layer.render({ …, grid })` draws it first, under the selection box
  - `overlay-wiring.js` passes `state.get().grid`
  - `#grid-toggle` in `index.html` and `ui/picture-panel.js`

## Tests
- **Unit:**
  - `tests/unit/start-mode.test.js`: the flag is found anywhere in the arguments, and nothing else
    counts.
  - `tests/unit/guide-grid.test.js`: four lines at thirds, for every shape.
  - `tests/unit/settings-schema.test.js`: the grid is on by default, stays off once turned off, and
    junk values are repaired.
- **End-to-end:**
  - `tests/integration/prompter-only.e2e.test.js`:
    - launching with `--teleprompter` opens one window, the teleprompter
    - no recorder page loads and no camera or mic is opened
    - Space scrolls the script
    - the window is hidden from capture
    - closing it ends the app
  - `tests/integration/grid.e2e.test.js`:
    - the grid's lines are on the see-through layer at the thirds, and not in the output picture
    - switching it off clears them
    - the choice is remembered after a restart
- **Packaged:**
  - `tests/integration/packaged.e2e.test.js` gets a teleprompter-only launch.
  - Install 0.5.0 over 0.4.0. Both new shortcuts exist and point at `Take One.exe --teleprompter`.
- **Manual:** rows 28 (teleprompter on its own) and 29 (grid) in `docs/manual-test-checklist.md`.

## Tasks
### Task 1: Grid lines (R53)
- [x] `settings-schema.js`: `grid: true`.
- [x] `overlays/guide-grid.js`, `selection-layer.js`, `overlay-wiring.js`.
- [x] `index.html` and `ui/picture-panel.js`: the switch.
- [x] Unit and end-to-end tests, then commit `feat: 3x3 grid lines in the preview`.

### Task 2: Teleprompter on its own (R52)
- [x] `start-mode.js`, `main.js`, `prompter-window.js`.
- [x] Unit and end-to-end tests, then commit `feat: teleprompter on its own (--teleprompter)`.

### Task 3: The shortcut
- [x] `build/installer.nsh` and `electron-builder.yml`.
- [x] Build the installer, then commit `feat: Take One Teleprompter shortcut`.

### Task 4: Release 0.5.0
- [x] Docs: requirements section 9, README, changelogs, checklist rows 28 and 29.
- [x] Version 0.5.0 and every test.
- [x] Installer: upgrade the installed app once Take One is closed, then the packaged checks.
- [x] Tag `v0.5.0`, push, PR, merge, push the tag. Board card. Review below.

## Review (2026-11-29)

**Result:** R52 and R53 are built, and the installed copy is now 0.5.0.
- **Teleprompter on its own:** the **Take One Teleprompter** shortcut (desktop and Start menu,
  `Take One.exe --teleprompter`) opens only the teleprompter:
  - the recorder page never loads, so the camera and mic stay free
  - it takes the keyboard and is hidden from capture
  - Space scrolls the script, and closing it ends the app
  - a second start opens whatever that start asks for, either way round
- **Grid lines (3×3):** on by default under Picture, drawn only on the see-through layer. A
  recorded take was checked pixel by pixel on the grid lines: no lines in the MP4. The choice is
  remembered.
- **Tests:** 269 unit tests and 76 end-to-end tests pass. The installed 0.5.0 passes the 5
  packaged checks, and both new shortcuts point at `Take One.exe --teleprompter`.

**What changed from the plan:**
- Once the recorder window opens next to a teleprompter that was started on its own, the
  teleprompter follows the recorder's rules: hidden from capture only in the screen modes, and
  closes with it. This keeps one set of rules and means the recorder opens at most once per run.

**Open items:**
- Prince's real checks: checklist rows 28 (OBS keeps the camera while the teleprompter is open)
  and 29 (grid).
