# Take One 0.15.0 — Zoom to the cursor

**Status: approved 2026-12-25 ("Start building").** Branch: `change/cursor-zoom`. The 0.14 plan is in
`archive/0.14-plan.md`.

## Order (one version each)
1. **0.15.0 Zoom to the cursor** (this plan)
2. **0.16.0 Captions** (notes in `archive/0.13-plan.md`)

## What it is
- **Ctrl+Alt+Z** zooms the recorded screen in on your mouse, from any app and during a take. Press it
  again to zoom out. (The key was free on Prince's PC on 2026-12-24.)
- **It follows you gently.** Small mouse moves do nothing. When the mouse nears the edge of the zoomed
  part, the picture glides over, and it never shows anything past the edge of the screen.
- **Zoom amount:** 1.5× (default), 2× or 2.5×, in the Screen panel, next to a **Zoom** button.
- It zooms in and out in about a third of a second, like the layout switches.
- It works in Bubble, in Side by side (only inside the screen's box) and in Screen only, in every video
  shape. Your camera and overlays don't move.
- Going to **Just you**, or choosing another screen, zooms back out.

**A key, not automatic:** a zoom that decides by itself often moves at the wrong moment, and it can't be
taken out of a finished video.

## How sharp it will be
The video is 1920×1080. Take One now takes in the screen at 1080p at most, so any full-size zoom would
be soft. This plan takes in up to 2560×1440.

| Recorded screen | 1.5× | 2× |
|---|---|---|
| Prince's main one (2560×1440), full size | a little soft | softer |
| Prince's main one, Side by side | sharp | nearly sharp |
| His three 1920×1080 ones, full size | soft | clearly soft |
| His three 1920×1080 ones, Side by side | nearly sharp | soft |

So **1.5× is the default**, and the main screen is the best one to record.

## Also in this version: when the PC runs out of graphics memory
On 2026-12-24 Windows refused new graphics work ("not enough memory") while other programs used the
graphics card. Enhance coped, but the filter pictures stayed blank (BUG-036), and a test outside Take
One couldn't capture the screen in 6 of 6 tries.
- Blank filter pictures try again by themselves, with a short message if they still can't be drawn.
- If the screen can't be captured for this reason, Take One says so plainly and offers **Try again**.

## Non-goals
- Zooming a single window: Windows doesn't tell Take One where another app's window is. The button is
  greyed out and says why.
- Automatic zoom, zoom on click, click rings, a bigger mouse pointer.
- Overlays that stick to something on the zoomed screen.
- Adding a zoom after recording.

## How it's built
- `src/main/source-list.js`: also passes on which monitor a screen is (`display_id`).
- New `src/main/cursor-watch.js`: about 30 times a second, and only while zoomed, sends where the mouse
  is on that monitor, as a share of its width and height. That keeps Windows' 125% and 150% sizes right.
- `src/main/layout-hotkeys.js`: the key joins J and K, but is held whenever a whole screen is chosen.
- New `src/renderer/scene/screen-zoom.js`: plain maths for which part of the screen to show. It reuses
  the glide in `follow.js`.
- `screen-painter.js` and `layout-painter.js` draw that part. The screen's box stays the same, so Pop,
  Push and Fade keep working.
- `screen-session.js`: the limit goes from 1920×1080 to 2560×1440.

## Risks
- **The bigger picture may cost speed** on a busy PC (BUG-035). Step 1 measures it first. If takes drop
  under 30 fps or pauses get worse, it stays at 1080p, and Prince decides if a softer zoom is worth it.
- **Mouse on another monitor:** the zoom stays where it was.
- **Motion sickness:** too much following is tiring to watch, so step 2 is a clip to judge.

## Steps
- [x] 1. Measure 1080p against 1440p capture on the main screen: speed, pauses, memory. Only counts and
      sizes; no picture is saved. Result: 1440p
      drew as fast as 1080p (0.5 ms a frame), no extra pauses, about 50 MB more memory.
- [x] 2. Build the zoom maths and send Prince a short clip on a made-up desktop. He picks the feel. Sent 2026-12-25;
      speed and follow are easy to change later (`REST`, `FOLLOW_SEC` in `screen-zoom.js`).
- [x] 3. Mouse position, key, button and amount.
- [x] 4. All layouts, video shapes and switches while zoomed.
- [x] 5. Graphics memory: BUG-036, and the screen message.
- [x] 6. App tests, README, requirements §19, changelogs, checklist, version 0.15.0, PR, merge.
- [ ] 7. Installer: build and test. Install and release only when Prince says so.

## Tests
- `tests/unit/screen-zoom.test.js`: stays inside the screen, small moves do nothing, no jump when the key
  is pressed halfway, same shape as the screen.
- `tests/unit/cursor-watch.test.js`: monitors at 100%, 125% and 150%, one left of the main one, mouse on
  another monitor; stops when not zoomed.
- `tests/unit/source-list.test.js`: the monitor is passed on; windows have none.
- `tests/integration/screen-zoom.e2e.test.js`: zoom in and out during a take in Bubble, Side by side and
  Screen only; the video shows the right part, about 30 fps, no gap over 0.1 s.
- `tests/bugs/BUG-036-blank-look-tiles.test.js`: a picture that fails is tried again; the message shows.
- By hand (checklist): the real mouse on two monitors, text easy to read at 1.5×, Ctrl+Alt+Z from a browser.
