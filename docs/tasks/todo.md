# Take One 0.25.0 — Save videos in 1440p or 4K

**Status: built.** Asked on 2026-12-26 ("yes. 4k even"), OK the same day ("Start building"). Branch: `feat/video-size`.
The 0.23 plan is in `archive/0.23-plan.md`.

## What it is
- **Picture → Video size**: **1080p** (as now, the default), **1440p** or **4K**. Remembered, and locked during a take.
- It works for every shape: 4K is 3840 × 2160 in 16:9 and 2160 × 3840 in 9:16.
- Everything stays where it is: text, bubble, ticker, scenes and saved spots. Only the sharpness changes.
- Choosing 1440p or 4K also turns on **Use the camera's 4K picture**. It can be turned off again.
- A line under the choice says about how big a minute of video gets.

## Why it helps (screen of 2560 × 1440)
| Video size | Screen detail kept, Screen full size | Screen detail kept, Side by side | MB per minute (made-up picture) |
|---|---|---|---|
| 1080p | 75% | 53% | about 48 |
| 1440p | 100% | 71% | about 60 |
| 4K | 100% | 100% | about 107 |

(Kept in each direction. The box in side by side is 1365 × 768 on the 1080p grid, so 2731 × 1536 in 4K.)

## Can this PC do it? (experiment, 2026-12-26)
- Guess: 4K would bring choppy takes back. **Wrong.** A throwaway version recorded 14 takes of 7 s, with a 4K
  camera, soft skin, face light, a filter, a blurred room and auto-frame on. Every size kept 30 frames a second with no
  gap over 0.1 s, also with the processor completely full (5 of the 14).
- Not tested: the real YoloCam and screen, long takes, and a take while ComfyUI fills the graphics card.

## Non-goals
- 60 frames a second, capturing a screen above 2560 × 1440, a different size per scene, making old videos bigger.

## Steps
- [x] 1. Setting `videoSize` (`1080p`, `1440p`, `4k`), with repair of bad values.
- [x] 2. Draw the same 1080p grid 1.33 or 2 times bigger (`compositor.js`), and the helper pictures too: your
  cut-out, the moving backgrounds and the fade.
- [x] 3. More data per second for bigger sizes, and warm the encoder up again after a change of size (BUG-031).
- [x] 4. The choice in the Picture panel, the line with the file size, and the link with the 4K camera switch.
- [x] 5. Docs, version 0.25.0, every test, PR, merge, build and test the installer.

## Tests
- Unit (`tests/unit/`): the setting and its repair; sizes for all 4 shapes; data per second.
- App (`tests/integration/`): MP4s in 1440p and 4K have the right size, 30 frames a second and no gaps, in 16:9
  and 9:16; a bubble, text and the ticker sit in the same place in each size; thin lines on the screen survive in 4K;
  the choice is locked in a take and remembered; the first take after a change of size doesn't freeze.
- By hand: a new checklist row, 5 minutes in 4K with the real YoloCam and screen 3.

## Risks
- Slower PCs may not keep up, so 1080p stays the default.
- 4K files are about twice as big, and editors and uploads take longer.

## Review
- **The MB per minute above were too low** (LESSON-017). Prince's real 1080p takes are about 90 MB a minute. The app now
  gives the most it can be: 90, 150 and 300 MB (12, 20 and 40 Mbps).
- With a noisy 4K camera, every heavy effect and the processor at 99%: 4K kept 29.5 and 29.7 frames a second (25 s
  each), 1440p 29.3 and 1080p 29.9 (12 s each). The longest gap was 0.10 s.
- Found while building: the laser's glow doesn't follow the drawing's scale, so it would have been thinner in 4K.
- Added: the free space question comes sooner for bigger videos (R139).
- Still by hand: checklist row 55 (real YoloCam and screen, 5 minutes, ComfyUI busy).
