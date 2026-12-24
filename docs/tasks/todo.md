# Take One 0.18.0 — Drag your own picture inside the bubble

**Status: asked for 2026-12-25.** Branch: `change/bubble-spot`. The 0.17 plan is in `archive/0.17-plan.md`.

## What it is
- In Bubble, hold **Ctrl** and drag to choose which part of the camera shows, just like in Side by side.
- A plain drag keeps moving the bubble. Ctrl needs no extra mode that you could forget to leave mid-take.
- The bubble keeps its own spot. Just you and Side by side don't move, and scenes remember it.

## Non-goals
- A zoom per layout.

## Steps
- [x] 1. The bubble's spot in the settings and in scenes (`settings-look.js`, `camera-spot.js`).
- [x] 2. Ctrl+drag in the preview (`spot-drag.js`, `editor.js`), sliders, Reset and the hint.
- [x] 3. Tests: `camera-spot.test.js`, `bubble-spot.e2e.test.js`.
- [x] 4. Every test (687 unit, 118 app), PR, merge. The installer is built and tested after the merge.

## Next
- BUG-035: the short stutter at the very start of a take on a busy PC. Then captions (`archive/0.13-plan.md`).
