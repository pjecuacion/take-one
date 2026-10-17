# Manual test checklist

These need real hardware, so the automated tests can't cover them. Do them on the PC you record on.
Write Pass/Fail and a note. Anything that fails becomes a bug in `docs/bugs/` with a test in `tests/bugs/`.

| # | Check | How | Pass/Fail | Note |
|---|---|---|---|---|
| 1 | Your webcam and mic show up | Open Take One. Both dropdowns show your real devices; the level bar moves when you talk. | | |
| 2 | Picture quality | Record 10 s. The MP4 is 1920×1080, sharp, and plays in Windows Media Player, CapCut and Premiere. | | |
| 3 | Sound stays in sync (10 minutes) | Clap at the start and at minute 10. In **both CapCut and Premiere**, the clap sound lines up with your hands both times. (The MP4 keeps the webcam's real frame timing, which some editors handle less well; if Premiere drifts, tell Claude: the fix is a constant-30-fps option at Stop.) | | |
| 4 | Unplug the camera mid-take | Record, pull the USB cable. Message "Your camera was unplugged…"; the take up to that point is saved. | | |
| 5 | Camera held by another app | Open OBS with your webcam, then start Take One. Message "Your camera is busy". Close OBS, press *Try again*. | | |
| 6 | Windows privacy switch | Settings → Privacy → Camera → turn off desktop apps. Message "Windows is blocking the camera"; *Open settings* opens the right page. | | |
| 7 | Crash recovery | Record 20 s, end Take One in Task Manager. Reopen: "We found an unfinished recording" → *Recover* gives a playable MP4. | | |
| 8 | Auto-frame | Turn on Auto-frame, move left and right. The status says "Following your face" and the picture glides after you, with no shaking when you sit still. | | |
| 9 | Laser frame and overlays in the file | Add a laser frame, text and a shape, record 5 s. They're in the MP4; the blue selection box isn't. | | |
| 10 | Portrait take | Switch to 9:16, frame yourself with zoom and position (or auto-frame), record. The MP4 is 1080×1920. | | |
| 11 | Covered window | Record while reading a script in another window over Take One for 30 s. The video doesn't freeze. | | |
| 12 | Install / uninstall | Run the installer: desktop shortcut works. Uninstall from Settings → Apps; your videos stay. | | |
| 13 | Background cut-out in your room (0.2.0) | Try Blur, a Picture and Green screen while you talk and move your hands. Your outline (hair, shoulders, hands) is about as good as Teams, and nothing behind you shows through. | | |
| 14 | Green screen in CapCut | Record 10 s with Green screen. In CapCut, Cutout → Chroma key → pick the green: you're left with no green fringe worth worrying about. | | |
| 15 | Camera bubble | Choose Circle with a laser ring, drag and resize the bubble, record 10 s. The bubble and the ring are in the file, the blue selection box isn't. Try Auto-frame with the bubble. | | |
| 16 | Teleprompter under the webcam | Press F8, put the window right under your webcam, paste a script, press F9. It scrolls at a speed you can read; ↑/↓ adjust it; it stops when you stop. Your eyes look close to the lens in the video. | | |
| 17 | 1:1 and 4:5 takes | Record 5 s in each. The files are 1080×1080 and 1080×1350 and look right on your phone. | | |
