# Take One 0.12.0 — Side by side (screen left, you right, moving background)

**Status: approved ("Start building") and built 2026-12-24.** Branch `change/side-by-side`.

On 2026-12-24 Prince described a YouTuber's layout: her screen on the left, herself in a tall 9:16
box on the right, motion graphics behind both. He saw the wireframe and said "That's exactly what
I want for Take One."

## What it is
A new **Layout** choice in **Screen + camera**, for 16:9 videos:
- **Bubble:** what Take One does today. Stays the default, so an update changes nobody's picture.
- **Side by side:** the screen on one side, a tall 9:16 camera on the other, nothing overlapping.

With Side by side on:
- **Swap sides** puts you on the left and the screen on the right.
- **Behind** picks what fills the space around both: **Moving** (5 built-in calm backgrounds; Prince asked for
  **Black dots** on 2026-12-24 after seeing it on YouTube),
  **Picture** (your own) or **Colour**.
- Every moving background works in any colour: 7 ready-made ones (Grey, Blue, Teal, Green, Orange,
  Red, Purple) or your own, plus a **Speed** slider (0 = still). Black dots in Grey is the default.
  (Prince, 2026-12-24: the first samples "were all purple".)
- Your camera keeps everything it has now: soft skin, face light, colour filter, background blur,
  border, mirror, zoom and auto-frame.

**Switch while recording:** Ctrl+Alt+K (planned as Ctrl+Alt+L, but another app on Prince's PC has
that key) flips between **Side by side** and **Screen big** (the
normal bubble layout), so small text can fill the frame when it matters. It works while you're in
another app; today's F8 and F9 only work inside Take One's windows.

## Sizes (1920×1080)
| Part | Size | Place |
|---|---|---|
| Camera | 432 × 768 (9:16) | right, centred top to bottom, 40 px from the edge |
| Screen | fits in 1366 × 768, never cropped | left, 40 px from the edge, centred in its space |
| Gap between | 42 px | |

A 16:9 screen comes out at 1365 × 768, 71% of full width and exactly as tall as the camera. (It was
65% with a taller camera; Prince asked for a bigger screen and smaller face on 2026-12-24.) A 1080p webcam still has enough
detail for the tall box (it uses a 607 × 1080 slice of the picture).

## Non-goals
- 9:16, 1:1 and 4:5 videos: they keep the bubble, because there's no room for two boxes.
- Dragging or resizing the two boxes; more than two layouts; saving layouts by name.
- Animated change between layouts: it's a clean cut.
- Your own video loops as a background (a good next step if the built-in ones aren't enough).
- A virtual camera for Zoom or streams (use OBS Virtual Camera for that).

## How it's built
- `src/shared/settings-layout.js` (new): defaults and repair of `settings.layout`
  (`mode`, `cameraSide`, `behind`, `motion`, `colour`, `speed`, `picture`).
- `src/renderer/scene/side-by-side.js` (new): the sizes above as plain maths; says when the layout
  is in effect (Screen + camera, 16:9, mode on).
- `src/renderer/scene/motion-background.js` (new): the 4 backgrounds, drawn from the time only, so
  the same moment always looks the same and tests can check it.
- `src/renderer/scene/layout-painter.js` (new): background, then the screen box with round corners.
- `src/renderer/ui/layout-panel.js` (new) and a section in `index.html`.
- `src/main/layout-hotkey.js` (new): the Ctrl+Alt+K key, on only in Screen + camera at 16:9.
- Changed: `bubble-layout.js` (new shape `tall`), `draw-scene.js`, `screen-painter.js`,
  `camera-painter.js`, `bubble-painter.js` (tall box, clip and border), `auto-framer.js` (aims for
  a 9:16 crop, not a square), `bubble.js` (the tall box can't be dragged), `settings-schema.js`.

## What YouTubers use (checked 2026-12-24)
Three still frames from each of 72 videos (8 tutorial searches: Claude Code, AI tools, Notion,
ChatGPT, n8n, productivity, AI agents, Gemini). Only a few put the face in its own box beside the
content; most use a small bubble over a full screen. Behind the boxes:
- near-black with faint dots: Jeff Su, "AI Agents, Clearly Explained"
- dark navy with faint angular shapes: Futurepedia, "From Zero to Your First AI Agent"
- a bright orange, pink and blue gradient: Paul J Lipsky, "Gemini Has A New AI Super App"
- plain black, or one flat or gradient panel: Website Learners, George Vlasyev, Patrisha Dictado

## Risks
- **Dropped frames:** a moving background is redrawn 30 times a second. Kept cheap by drawing it
  small and scaling it up. Proof needed: largest gap between frames in a real take (LESSON-005).
- **Auto-frame aiming wrong** in a new box shape (this was BUG-016). Gets its own test.
- **Hotkey already taken** by another app: Take One says so, and the button still works.
- **Busy background distracts:** all 4 are slow and low contrast. Prince judges them by eye.

## Steps
- [x] 1. Settings and size maths, with unit tests.
- [x] 2. Draw it: screen box, tall camera, plain colour behind. Auto-frame aims at the tall box.
- [x] 3. The 4 moving backgrounds, plus Picture. Shown to Prince, who added Black dots and colours.
- [x] 4. The Layout panel: Bubble / Side by side, Swap sides, Behind, colour, speed.
- [x] 5. Ctrl+Alt+K, and switching during a take.
- [x] 6. End-to-end tests, then a real take on the real screen. The real webcam was unplugged, so
  Prince's face in the tall box is still to check (manual checklist 35).
- [x] 7. README, requirements (§16, from R82), both changelogs, manual checklist, version 0.12.0.
- [x] 8. Review the diff, commit, PR, merge.

## Tests (what, how, where)
- `tests/unit/side-by-side.test.js`: boxes stay inside the frame and never overlap, swap mirrors
  them, tall and wide screens fit uncropped, other shapes and sources fall back to the bubble.
- `tests/unit/settings-layout.test.js`: defaults, bad values repaired, old settings load as Bubble.
- `tests/unit/motion-background.test.js`: same time gives the same picture; speed 0 stands still.
- `tests/unit/auto-frame-tall.test.js`: a face off to one side ends up centred in the tall box.
- `tests/integration/side-by-side.e2e.test.js`: preview and saved video show the screen, camera and
  background in the right places; switching mid-take keeps recording with no large frame gap;
  settings survive a restart.
- By hand: text readable at 71%, the hotkey from another app, and the 4 backgrounds by eye.

## Review
- Built as planned, plus two changes Prince asked for: Black dots, and colours for every background.
- Real screen take: 1920×1080, 30.3 fps, largest gap 0.041 s.
- Changed from the plan: the key is Ctrl+Alt+K, because Ctrl+Alt+L was already taken on this PC.
- Not checked: a real face in the tall box, and pressing the key from another app during a take
  (tests check that the key is held and what it does, not the physical press).
- Next idea from Prince (2026-12-24): animated switches from full-screen camera to side by side.
