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
| 8 | Auto-frame (Follow, 0.4.0) | Turn on Auto-frame and talk normally for 30 s, nodding and gesturing. On **Calm** the picture stays still. Then lean or shift well to one side: it glides over smoothly and stops. Try **Normal** and **Quick**: each follows smaller moves, sooner. The status says "Following your face". | | |
| 9 | Laser frame and overlays in the file | Add a laser frame, text and a shape, record 5 s. They're in the MP4; the blue selection box isn't. | | |
| 10 | Portrait take | Switch to 9:16, frame yourself with zoom and position (or auto-frame), record. The MP4 is 1080×1920. | | |
| 11 | Covered window | Record while reading a script in another window over Take One for 30 s. The video doesn't freeze. | | |
| 12 | Install / uninstall | Run the installer: desktop shortcut works. Uninstall from Settings → Apps; your videos stay. | | |
| 13 | Background cut-out in your room (0.2.0) | Try Blur, a Picture and Green screen while you talk and move your hands. Your outline (hair, shoulders, hands) is about as good as Teams, and nothing behind you shows through. | | |
| 14 | Green screen in CapCut | Record 10 s with Green screen. In CapCut, Cutout → Chroma key → pick the green: you're left with no green fringe worth worrying about. | | |
| 15 | Camera bubble | Choose Circle with a laser ring, drag and resize the bubble, record 10 s. The bubble and the ring are in the file, the blue selection box isn't. Try Auto-frame with the bubble. | | |
| 16 | Teleprompter under the webcam | Press F8, put the window right under your webcam, paste a script, press F9. It scrolls at a speed you can read; ↑/↓ adjust it; it stops when you stop. Your eyes look close to the lens in the video. | | |
| 17 | 1:1 and 4:5 takes | Record 5 s in each. The files are 1080×1080 and 1080×1350 and look right on your phone. | | |
| 18 | Record a whole screen (0.3.0) | Choose **Screen + camera** → your main screen. Record 30 s while you scroll a web page and move windows. The MP4 is 1920×1080 and smooth, the bubble is bottom-right, and Take One itself is not in the video. | | |
| 19 | Record one window | Choose a browser window instead. Record while another window partly covers it. Only that window is in the video. Then close it mid-take: "The screen or window you were recording went away", and the take is saved. | | |
| 20 | Computer sound + mic | With headphones on, play a YouTube video and talk over it. Both your voice and the video's sound are in the MP4 and in sync. Untick **Include computer sound** and record again: only your voice. | | |
| 21 | Teleprompter over the screen | In Screen + camera, press F8 and put the teleprompter over the screen you're recording. Record 10 s. The teleprompter is not in the video. | | |
| 22 | 9:16 screen layout | Switch to 9:16 in Screen + camera. The screen sits at the top and the bubble below it. Record 10 s: the file is 1080×1920. | | |
| 23 | Screen only | Choose **Screen only**: your webcam's light goes out. Record 10 s: no bubble, smooth picture. Switch back to Camera: the light comes back on. | | |
| 24 | Dim room | In a dim room, record 30 s in Screen + camera while scrolling. The screen part stays smooth even if your camera looks a bit slower. | | |
| 25 | Headphones plugged in mid-take | In Screen + camera with computer sound on, play music through your speakers and start recording. After 10 s plug in (or switch to) headphones. Is the music still in the video after the switch? If not, tell Claude. | | |
| 26 | First take after opening | Open Take One, wait 3 seconds, record 5 s while waving. Play it: no freeze near the start. | | |
| 27 | Unplug the camera in Screen + camera | Record in Screen + camera and pull the webcam's USB cable. The message says the screen is still recording; the take keeps going without the bubble. Plug it back in after Stop: the bubble returns. | | |
| 28 | Teleprompter on its own (0.5.0) | Open OBS (or the Windows Camera app) with your webcam. Then double-click **Take One Teleprompter** on the desktop. Only the teleprompter opens; OBS still shows your camera. Paste a script, press Space: it scrolls. Start a screen recording in OBS: the teleprompter is not in it. Press ✕: it closes. | | |
| 29 | Grid lines (0.5.0) | Open Take One: the 3×3 grid is on the preview. Record 5 s: the grid is **not** in the MP4. Untick **Grid lines (3×3)**, close and reopen Take One: it stays off. | | |
| 30 | Voice clean-up (0.6.0) | With the Fifine AM8, record 1 minute in Camera mode, talking normally with a few pauses. Play it next to a YouTube video you like: about as loud. Listen with headphones: no pumping, the pauses don't sound watery or robotic, and your lips match your voice (clap once at the start: the sound lands on the clap). **Clean up my voice** is ticked; untick it, record 10 s: it's as quiet as before. | | |
| 31 | Clean up a phone video (0.7.0) | Record 1 minute on your phone (talk normally, a few pauses, one clap at the start) and copy it to the PC. Right-click it → **Send to → Take One Clean-up**. `<name> (clean).mp4` appears next to it. Play both: the clean one is louder and clearer, no watery pauses, the clap lands on the clap, and the picture (and portrait) is unchanged. Try **Has music or other sound** once, drop a file on the desktop shortcut, and open the window from Take One's **Clean up a phone video or file…** link (0.8.0). | | |

| 32 | Pro mic on a phone video (0.9.0) | Right-click a phone video → **Send to → Take One Enhance** (or press **Enhance a phone video or file…** in Take One). The first time it says "Getting the AI voice model (one time only)…" (about 1 GB), then "Enhancing…". `<name> (enhanced).mp4` appears. Play it next to the original with headphones: it sounds like a good mic (no room echo or hiss, fuller), it's still **your** voice, every word is clear (listen for blurred words), the clap lands on the clap, and the picture is unchanged. Try it with Wi-Fi off after the first time: it still works. | | |
| 33 | Camera look on your real face (0.11.0) | In good light, try **Soft skin** Light, Medium and Strong: skin gets smoother, eyes, eyebrows and stubble stay sharp, no blotches on your neck or the wall. Turn your head and move around: the smooth area follows with no hard edge. Move **Face light** up: your face gets brighter, the room doesn't. Try a few **Colour filters** and **Strength**. Record 20 s with Medium + a little face light + Warm film: the MP4 looks like the preview. In the 0.11.0 build, recording still feels as smooth as before. | | |
| 34 | Your own LUT (0.11.0) | **Add a LUT file (.cube)…** and pick a `.cube` you use in CapCut. It shows under **My LUT files** and the preview changes. Close and reopen Take One: it's still picked. **Remove this LUT**: back to None. Try a `.png` renamed to `.cube`: a message says why it can't be used. | | |
