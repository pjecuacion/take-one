# Take One 0.13.0 — Animated switches (plus what comes after)

**Status: approved 2026-12-24 ("Start building"). Steps 1-3 built. Prince said Pop feels right, then asked for it to be snappier: 0.34 s, was 0.52 s.** Branch `change/transitions`. The 0.12 plan is in `archive/0.12-plan.md`.

On 2026-12-24 Prince asked for "cool animations from full screen to doing that screen share, like
popping up", not a "lame fade" (but a fade can be an option). Later that day he liked all four of
these ideas: a countdown, a teleprompter near the lens, burned-in captions and a cursor zoom.

## Already in Take One
- **Countdown:** the 3-2-1 tick box next to Record (since 0.1).
- **Teleprompter near the lens:** F8. It floats over everything and opens at the top centre of the main
  screen. It's never in a screen recording.

## Order (one version each, so each can be tried and undone alone)
1. **0.13.0 Animated switches** (this plan)
2. **0.14.0 Zoom to the cursor**
3. **0.15.0 Captions**

## 0.13.0: what it is
- A third layout in Screen + camera, 16:9: **Just you**, your camera filling the picture. The screen
  stays connected behind it, so you can switch while recording.
- **Ctrl+Alt+J:** Just you ↔ the layout you had before. **Ctrl+Alt+K** stays Side by side ↔ Bubble.
  (Both keys were free on Prince's PC on 2026-12-24.)
- **Switch style:**
  - **Pop** (default): you shrink into your box and the screen springs up beside you.
  - **Push:** the screen slides in while you move over.
  - **Fade**, and **Cut** (what 0.12 does).
- Every switch takes about a third of a second and works between all three layouts, both ways.
- Swing and Stripes were in the demo. Left out unless Prince asks: they get tiring in a long video.

## Non-goals
- Sound effects on a switch, custom speeds, a different style per key.
- Switches in 9:16, 1:1 and 4:5, or from Camera mode to Screen + camera during a take.

## How it's built
- `settings-layout.js`: mode `camera`, and `transition` (`pop`, `push`, `fade`, `cut`).
- `scene/transition.js` (new): plain maths from (style, from, to, progress) to where each box is, its
  corner size and how visible it is. Time only, so tests can check any moment.
- `scene/transition-clock.js` (new): notices a layout change and gives the progress. A press halfway
  through starts from where things are now, so nothing jumps.
- `side-by-side.js`, `bubble.js`, `camera-painter.js`, `layout-painter.js`: take a box from the
  transition instead of always the final one.
- `auto-framer.js`: today it jumps to the new aim at a switch. It has to glide with the box, or your
  face jumps sideways while the box shrinks.
- `layout-hotkey.js`: two keys instead of one.

## Risks
- **Face jumps during the shrink** (see auto-framer above). The hardest part; built and tested first.
- **Dropped frames:** both layouts are partly drawn at once. Largest gap must stay under 0.1 s.
- **Screen text shimmers while it springs:** kept short, and it ends exactly on the final size.

## Steps
- [x] 1. Transition maths and the Just you layout, with unit tests.
- [x] 2. Your camera box and your face glide together. Show Prince a clip of Pop, Push and Fade.
- [x] 3. Panel (three layouts, switch style) and Ctrl+Alt+J.
- [x] 4. End-to-end tests. The take with Prince's real webcam is checklist rows 37-38 (still to do).
- [x] 5. README, requirements §17, changelogs, checklist, version 0.13.0, PR, merge.

## Tests
- `tests/unit/transition.test.js`: starts and ends exactly on the two layouts, boxes stay sensible all
  the way, a press halfway doesn't jump, Cut is instant.
- `tests/unit/auto-frame-transition.test.js`: a face off to one side moves smoothly, never backwards.
- `tests/integration/layout-panel.e2e.test.js`: switching in a take with each style: no freeze, frames
  halfway really are in between, both keys work.
- By hand: does Pop feel snappy or annoying after ten switches?

## Next: 0.14.0 Zoom to the cursor (own plan when 0.13 is done)
- A key zooms the screen in on the mouse and follows it gently; press again to zoom out. **A key, not
  fully automatic:** a zoom that decides by itself often moves at the wrong moment, and a take can't
  be un-zoomed later.
- Works on whole screens first; a single window needs extra maths for where it is on the desktop.
- Must check: the screen is recorded at up to 1080p, so zooming would look soft. On a bigger monitor
  Take One would need to take in the full-size picture.

## Next: 0.15.0 Captions (own plan when 0.14 is done)
- After Stop, on your own PC. Makes a separate captioned copy plus an `.srt`; the clean take is kept, so a
  misheard word never ruins it.
- Biggest unknown: which speech model to ship. It needs a one-time download, and it has to run on PCs
  without a big graphics card. Starts with a small test on real takes (as in LESSON-012).
- You need to be able to fix words before they're burned in.

## Review
(Filled in when done.)
