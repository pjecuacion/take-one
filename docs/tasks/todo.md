# Take One 0.23.0 — Scrolling ticker

**Status: approved by Prince on 2026-12-25 ("I like your recommendations"), after a working mock-up.** Branch:
`change/news-ticker`. The 0.20 plan is in `archive/0.20-plan.md`.

## What it is
- A bar across the top or bottom of the video with your own messages scrolling by, like on a live stream.
- **Ticker** panel: on/off, messages (one per line, a dot between them), an optional label that stays at the
  left, top or bottom, speed, text size, bar colour, bar strength, text colour. Off and empty at first.
- A key (**Ctrl+Alt+T**, can be changed) shows or hides it from any app, also during a take.
- It stays in place when the layout changes, and everything is remembered after a restart.
- In 9:16 it sits a little away from the edges, where Shorts, TikTok and Reels put their buttons and titles.

## Non-goals
- Live text from the web (news, chat, prices), a different ticker per scene, timed messages, pictures or logos.

## Steps
- [x] 1. Settings and the drawing.
- [x] 2. The panel and the key.
- [x] 3. Docs, version, every test, PR, merge; the installer is built and tested after the merge. 789 unit tests
  pass. App tests: 124 of 133 in the full run. 6 of the 9 lacked the AI files in the test copy, 2 were an old test
  that expected every key to be held, 1 counts frames. After fixing the copy and the test, all 9 pass in a rerun
  of their whole files, and the frame count passed 5 more times.

## Tests
- Unit (`tests/unit/ticker.test.js`, `settings-scenes.test.js`): repair of settings, an endless row without
  jumps, position in each shape, drawn last, the new key never takes one you already use.
- App (`tests/integration/ticker.e2e.test.js`): the panel, a restart, the key in a take, and in the MP4: the
  bar is there, the text moves, and Pop, Push and Fade never move the bar.
- By hand: checklist row 52.

## Risks
- Moving text pulls eyes away from the face, so it's meant for short moments (the key makes that easy).
