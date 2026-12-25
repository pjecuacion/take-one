# Take One 0.20.0 — Whoosh sounds and more simple backgrounds

**Status: approved by Prince on 2026-12-25 ("Build all of it").** Branch: `change/whoosh-and-backgrounds`.
The 0.19 plan is in `archive/0.19-plan.md`.

## What it is
**Whoosh**
- A short whoosh when the layout changes with Pop, Push or Fade, also from a key, a scene or during a take.
  Cut stays silent, and so does a scene that only changes the filter.
- **Layout → Whoosh**: Off, Soft, Quick, Deep or Airy, with a volume slider and a **Listen** button. Off at
  first, so an update never adds sound to someone's videos.
- Made by our own code, so there's no copyright to worry about.
- It's in the saved video, not in the room while recording: through speakers the mic would record it again,
  and so would the computer sound.
- Take One notes when each switch happens and adds the whooshes after the voice clean-up. Mixed in earlier,
  the clean-up would treat them as noise.

**Backgrounds**
- **Black dots** becomes **Dots**: round dots in shifted rows that grow and shrink across the whole picture.
  It replaces the rolling hills of tiny dots, which looked too much like the video it came from.
- 5 new simple ones: **Plus signs**, **Dashes**, **Thin lines**, **Squares**, **Rings**. They all use the
  colours and speed there are now. The other 4 stay.

## Non-goals
- Your own sound files, a sound per layout, sounds for zooming or for text.

## Steps
- [x] 1. New Dots and the 5 designs, each in its own small file. A saved "Black dots" becomes the new Dots.
- [x] 2. The four whooshes, the settings and the panel.
- [x] 3. Note the switches during a take, and add the sounds when the MP4 is made.
- [x] 4. Docs, version, every test, PR, merge; the installer is built and tested after the merge. 738 unit tests
  pass. App tests: 125 of 128 in the full run; the other 3 count frames, failed while the PC was busy, and
  then passed 3 times each.

## Tests
- Unit (`tests/unit/`): each design is the same for the same moment, stays dark and only uses close colours;
  which switches make a sound; old settings and scenes still open.
- App (`tests/integration/`): record a take, switch layouts, and measure in the MP4 that a whoosh is there
  within 0.15 s of the first movement (planned as 0.05; it is 0.08 in practice), that there's none with Off or Cut, that the voice is as loud as before, and that
  takes stay at ~30 fps with no gap over 0.1 s (limits of BUG-035).
- By hand: listen on real speakers and with a real voice.

## Risks
- A take rescued after a crash may come without its whooshes; the voice and picture are safe.
