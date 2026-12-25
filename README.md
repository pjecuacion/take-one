# Take One

A small Windows app for recording yourself on camera, without OBS and CapCut.
Open it, pick your camera and mic, add a few overlays, press **Record** (or **F9**), and get an
MP4 that's ready to post or edit. **Take One Enhance** makes a phone video sound like it was
recorded on a good microphone, with an AI voice model that runs on your own PC.

Free and open source (MIT). Website: https://takeone.princeapps.app

## What it does
- **Camera and mic:** pick them from dropdowns. A live level bar shows your mic is working.
  Sound is natural while you record (no "video call" filters); there's a *Reduce background
  noise* switch.
- **Clean up my voice** (on by default): after Stop, the take is made as loud as other YouTube
  videos (−14 LUFS, no clipping), with less rumble and hiss, the same EQ as the OBS mic setup
  (a bit more bass and treble, a bit less middle) and a gentle compressor. Your voice stays in time
  with your lips. Takes with computer sound only get the loudness. It adds about 2–3 seconds to the
  save per 3 minutes of video.
- **Record your screen too:** choose **Camera**, **Screen + camera** or **Screen only** at the top.
  - Pick a whole screen or one window from a list with little previews.
  - **Computer sound** (what you hear) is recorded together with your mic, at half level so your
    voice stays on top. Untick it if you don't want it. Wear headphones, or your mic also picks up
    the speakers.
  - Your camera becomes a bubble you drag and resize. Backgrounds, the laser ring and all overlays
    still work. In 9:16 the screen sits at the top so your face fits below.
  - Take One hides its own windows from the recording, so the teleprompter can sit over the screen.
  - Screen recordings are a steady 30 fps.
- **Scenes:** set up your layout, background, bubble, filter and camera blur, then press **Save as scene**.
  Switch between up to 9 scenes with **Ctrl+Alt+1** to **9** from any app, even while recording, or click one.
  - A dot means things have changed since you saved the scene. Press **Update** to keep the change.
  - Your camera, mic, recorded screen, video shape, text and pictures stay the same in every scene.
- **Your own keys:** click any key in Take One, then press the one you want. Backspace means no key.
- **Side by side** (Screen + camera, 16:9): your screen on one side, you in a tall 9:16 box on the
  other, with something behind both. Pick it under **Layout**.
  - **Behind:** a moving background (Black dots, Soft glow, Waves, Floating lights or Ribbons) in any
    colour and speed, your own picture, or a plain colour. **Swap sides** puts you on the left.
  - **Not in the middle?** Drag your picture in the tall box to show the part you're in. Just you and Bubble
    don't move. (Auto-frame places you by itself, so it has to be off.)
- **Just you** (Screen + camera, 16:9): your camera fills the picture while the screen stays ready
  behind it.
- **Layout keys** (Screen + camera, 16:9): **Ctrl+1** is Just you, **Ctrl+2** is Side by side and **Ctrl+3**
  is Bubble. **Ctrl+Alt+K** goes to the next one. They work from any app, also while you record. In your
  browser, Ctrl+1 to 3 normally change tabs; while Take One uses them, they don't.
- **Zoom to the mouse** (when you record a whole screen): press **Ctrl+Alt+Z** in any app, even while you
  record, to zoom the screen in on your mouse. It follows you gently. Press it again to zoom out. Choose
  1.5× (the sharpest), 2× or 2.5× under **Record**. It can't zoom a single window.
- **Animated switches:** changing layout moves you and the screen into place in about a third of a
  second. Choose **Pop**, **Push**, **Fade** or **Cut** (no animation) under **Layout → Switch**.
- **Picture:** 16:9 (YouTube), 9:16 (Shorts/TikTok/Reels), 1:1 (square posts) or 4:5 (Instagram/X
  feed), plus mirror, zoom and position.
- **Video size:** 1080p, 1440p or 4K, under Picture. Pick 4K when people must read small text on your screen,
  most of all in Side by side. Nothing moves, it only gets sharper. Files get bigger: up to about 90, 150 or 300 MB
  a minute.
- **Grid lines (3×3):** guide lines at the thirds of the picture to help you line yourself up.
  They're on by default, show only in the preview (never in the video), and switch off under
  Picture.
- **Auto-frame:** the picture follows your face (works offline). It stays still while you sit
  still or move a little, and glides over when you clearly move. **Follow** sets how eagerly:
  Calm (the default), Normal or Quick.
- **Camera look** (all off until you switch them on; works offline):
  - **Soft skin:** Off, Light, Medium or Strong. Smooths the skin on and around your face, like a
    phone's beauty mode. Eyes, eyebrows, stubble, teeth and the room stay sharp. Light keeps
    freckles and pores; Strong can look airbrushed on a big screen.
  - **Face light:** a slider that brightens your face like a small ring light in front of you.
    The rest of the picture stays as it is.
  - **Colour filter:** 62 built-in looks in 8 groups: Cinematic (Blockbuster, Golden hour, Cold
    thriller, Neon night and 12 more), Film, Retro, Night & city, Portrait, Nature & travel,
    Everyday, and Black & white. You see yourself with each look before you pick it. The star keeps
    a look under **Favourites**, and **Strength** turns it up or down.
  - **Your own LUT files:** **Add a LUT file (.cube)…** uses colour filters from CapCut, Premiere,
    DaVinci Resolve or a LUT pack, so your recordings can match your edits. Take One keeps its own
    copy. 3D `.cube` files only.
  - The looks are Take One's own recipes, not Samsung's or CapCut's files. The first 14 follow the
    moods of the Galaxy S26 Ultra's camera filters and Cine LUTs. Samsung's free *Samsung Log* LUTs are
    made for Samsung Log video only; on a webcam they look far too strong.
  - It all runs on your graphics card. It changes only the camera, not the screen or overlays.
- **Background, like Teams:**
  - Your room, Blur, Picture, Colour or Green screen. Anything but "Your room" cuts you out live
    (works offline).
  - Green screen gives a pure green background that CapCut's *Chroma key* removes in one click.
- **Camera shape:** Full, Circle or Rounded square.
  - A round camera becomes a bubble you drag and resize on the picture.
  - The bubble can have a colour, picture or blurred camera around it, and a line or **laser ring**
    border.
- **Teleprompter (F8):** a floating window you put right under your webcam.
  - It scrolls your script while you record and stops when you stop. It's never in the video.
  - Space plays and pauses, ↑/↓ change the speed, Home goes back to the start.
  - **Eye contact while you read:** if you have an NVIDIA RTX graphics card, install NVIDIA's free
    **NVIDIA Broadcast** app, switch on its **Eye Contact** effect and pick **Camera (NVIDIA Broadcast)** in Take One's Camera
    list. Your eyes then look at the lens while you read. Take One shows this tip under the
    Camera list when it finds that camera.
  - **On its own:** the **Take One Teleprompter** shortcut opens just the teleprompter, without
    the recorder. Your camera and mic stay free for OBS, Zoom, YouTube Create or any other app.
    It uses the same script, and it's hidden from screen recordings and screen sharing.
- **Enhance a phone video (or any file):** right-click a video or sound file → **Send to → Take
  One Enhance**, drop it on the **Take One Enhance** shortcut, or press **Enhance a phone video or
  file…** under *Clean up my voice* in Take One.
  - **Pro mic (AI)** (the default, for talking): an AI voice model (Sidon) rebuilds your voice so
    a phone sounds like a good microphone: no background noise or room echo, fuller and clearer.
    Then it's set to YouTube loudness. You get `<name> (enhanced).mp4` next to the original.
  - The first time, Take One downloads the AI voice model once (about 1 GB). After that it works
    offline. A 1-minute clip takes a few seconds on the graphics card (longer without one).
  - **Light clean-up** is the older recipe, and **Has music or other sound** only sets the
    loudness; both make `<name> (clean).mp4`.
  - Your original isn't changed, and the picture is copied exactly (portrait stays portrait).
    It doesn't use the camera or mic, so OBS can keep them.
  - Listen once before you upload: on a very noisy or echoey clip the AI can blur a word now and
    then. If it does, use **Light clean-up** for that clip.
- **Overlays, drawn live on the picture:**
  - text (with a background bar and outline)
  - box, square, rounded square, circle, triangle, star, arrow
  - images (PNG/JPG/WebP)
  - an animated **laser frame**, rectangle or circle: rainbow RGB, neon pulse or light sweep

  Drag to move, pull a corner to resize, and use the eye to show/hide (even while recording).
  Ctrl+Z / Ctrl+Y undo and redo.
- **Recording:**
  - 3-2-1 countdown (optional), timer, and Stop.
  - Takes are saved as `Videos\Take One\YYYY-MM-DD HH-mm-ss.mp4` (H.264 + AAC).
  - **Show in folder** and **Play** after each take.
- **Never lose a take:**
  - Recording data goes to disk every second.
  - It keeps recording when the window is minimised or covered.
  - A crash or closed window still leaves your take; the app offers to recover it next time.

## Install
Download **[Take-One-Setup.exe](https://github.com/pjecuacion/take-one/releases/latest/download/Take-One-Setup.exe)**
(the newest version; every version is on the [releases page](https://github.com/pjecuacion/take-one/releases))
and run it. Windows 10 or 11, 64-bit. It installs just for you (no admin) and adds desktop and Start-menu shortcuts for **Take One**, **Take One
Teleprompter** and **Take One Enhance**, plus **Send to → Take One Enhance** (the old
"Take One Clean-up" shortcuts are removed). Windows may show a blue "Windows protected your PC" box because the app
isn't signed: click **More info → Run anyway**.

## Develop
```
git clone https://github.com/pjecuacion/take-one.git
cd take-one
npm install
npx electron --version      # if this fails, run: node node_modules/electron/install.js
npm start                   # run the app
npm start -- --teleprompter # just the teleprompter (what the second shortcut does)
npm start -- --clean-up     # just the Enhance window (add file paths to enhance them)
npm test                    # unit + Node integration tests (Vitest)
npm run test:e2e            # end-to-end tests (Playwright drives the real app with a fake camera)
npm run dist                # build the installer into dist/ (Take One Setup <version>.exe)
node scripts/make-icon.js   # redraw build/icon.png
```

- **Docs:** `docs/requirements.md` (what it must do and how it's built), `docs/tasks/todo.md` (build
  plan and review), `docs/tasks/lessons.md`, and `docs/manual-test-checklist.md`.
- **Code layout:** `src/main` (Electron main process), `src/preload`, `src/renderer` (the window),
  and `src/shared` (code used by both sides).

## If something goes wrong
- **"Your camera is busy":** another app (OBS, Zoom, Teams) has it. Close that app and press *Try again*.
- **"Windows is blocking the camera/microphone":** press *Open settings* and allow desktop apps.
- **A take couldn't be finished:** the raw recording is kept in `<save folder>\.unfinished\`.
  The app offers to recover it at the next start.
- **"Saved without voice clean-up":** the take is safe, with its sound as recorded. If it keeps
  happening, untick *Clean up my voice* and tell us.
- **A file says "Not enhanced" or "Not cleaned":** the reason is next to it. Take One needs a
  video or sound file with sound in it; your original is never changed.
- **"Couldn't download the AI voice model":** check the internet and try again; files already
  downloaded are kept. **Light clean-up** works without the model.
- **"The AI voice model stopped":** it's tried on the graphics card twice, then on the processor.
  If even that fails, use **Light clean-up** and tell us.
- **"The screen or window you were recording went away":** the window was closed (or the screen
  unplugged). Your take is saved; choose what to record again.
- **The window I'm recording froze or went black in the video:** it was probably minimised.
  Windows can't capture a minimised window, so keep it open, or record the whole screen instead.
- **"Ctrl+Alt+Z (or another key) is used by another app":** click the key in Take One and choose another
  one, or use the buttons.
- **"Windows couldn't capture the screen":** another program is probably using too much graphics memory.
  Close heavy ones (games, AI picture tools), then press **Try again**.
- **A window shows up black:** some apps (often video players) block capture. Record the whole
  screen instead.

Found a bug or have an idea? Open an [issue](https://github.com/pjecuacion/take-one/issues).
Pull requests are welcome: keep them small, with a test, and run `npm test` first.

## Licence
Take One is free and open source under the [MIT licence](LICENSE). It ships with parts under
their own licences (FFmpeg is GPL-3.0); see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Credits
- Video tidy-up: [FFmpeg](https://ffmpeg.org) via `ffmpeg-static` (GPL-3.0 build, run as a separate
  program; see the notices for its source).
- AI voice model: [Sidon](https://github.com/sarulab-speech/Sidon) v0.1 (MIT) as ONNX
  ([soniqo/Sidon-ONNX](https://huggingface.co/soniqo/Sidon-ONNX), MIT), run with
  [ONNX Runtime](https://onnxruntime.ai) (MIT). Downloaded on first use, not bundled.
- Face finding and the person cut-out: [MediaPipe](https://developers.google.com/mediapipe) Tasks
  Vision with the BlazeFace short-range and selfie segmenter models (Apache-2.0), bundled in
  `assets/models/`.
