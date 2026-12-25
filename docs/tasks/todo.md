# Take One 0.19.0 — Side by side and Bubble each keep their own zoom

**Status: asked for 2026-12-25.** Branch: `change/zoom-per-layout`. The 0.18 plan is in `archive/0.18-plan.md`.

## What it is
- Prince asked that Side by side and Bubble keep their settings, as their positions may differ. The positions
  already did; the zoom was shared, so changing it (or **Reset picture**) in one changed the other.
- Zoom is now kept with the spot (`spot.zoom`). Old spots keep the zoom they were seen with.

- Asked for the same day: **Ctrl + scroll** over your picture zooms it, in Side by side and Bubble.

## Non-goals
- A filter, camera background or Auto-frame per layout: scenes do the first two.

## Steps
- [x] 1. Zoom in the spot, for settings, scenes, sliders, Reset and Auto-frame.
- [x] 2. Tests: `layout-zoom.test.js`, `layout-zoom.e2e.test.js`.
- [x] 3. Ctrl + scroll (`spot-drag.js`, `editor.js`), with `spot-zoom.test.js`.
- [x] 4. Every test (699 unit, 120 app), PR, merge. The installer is built and tested after the merge.

## Next
- BUG-035: the short stutter at the very start of a take on a busy PC. Then captions (`archive/0.13-plan.md`).
