# Take One 0.17.0 — Drag your own picture in Side by side

**Status: approved 2026-12-25 ("Yes, build it").** Branch: `change/side-spot`. Prince films off-centre, and
the tall box always showed the middle of the camera. The 0.16 plan is in `archive/0.16-plan.md`.

## What it is
- In Side by side, hold and drag your picture in the tall box to choose which part of the camera shows.
- It stops at the edge of the camera picture, so there are never black bars. It works during a take; viewers
  then see the picture slide.
- Side by side keeps its own spot. Just you and Bubble don't move, and each scene remembers its own.
- Until you drag, it follows the Picture sliders, as before. In Side by side the sliders move the same spot.
- With Auto-frame on you can't drag, and Take One says why.

## Non-goals
- Moving or resizing the boxes themselves, dragging the picture inside a bubble, a zoom per layout.

## Steps
- [x] 1. The spot in the settings and in scenes (`settings-layout.js`, `side-spot.js`).
- [x] 2. Dragging in the preview (`spot-drag.js`, `editor.js`), sliders and Reset.
- [x] 3. Tests: `side-spot.test.js`, `side-spot.e2e.test.js` (the video shows the part you dragged to).
- [x] 4. Every test (685 unit, 116 app), docs, version 0.17.0, PR, merge. The installer is built and tested after the merge.

## Next
- BUG-035: the short stutter at the very start of a take on a busy PC. Then captions (`archive/0.13-plan.md`).
