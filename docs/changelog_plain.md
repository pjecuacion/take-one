# Changelog (plain English)

## [0.2.0] - 2026-10-17

### Added
- **Square (1:1) and 4:5** picture shapes, for square posts and the Instagram/X feed. Each shape
  keeps its own overlays.
- **Background, like Teams:**
  - Blur, Picture, Colour or Green screen. You're cut out of your room live, offline.
  - Green screen is pure green, so CapCut's Chroma key removes it in one click.
  - Picking "Picture" opens the file picker straight away.
- **Camera shape:**
  - Circle or Rounded square turns your camera into a bubble you can drag and resize.
  - Around the bubble: a colour, a picture or a blurred camera.
  - Border: a line or a glowing **laser ring**.
- **Laser frame overlay:** now also comes as a **circle**.
- **Teleprompter (F8):**
  - A floating window that stays on top, so you can put it right under your webcam.
  - It scrolls your script while you record and pauses when you stop.
  - Big text with a reading line, plus speed, text size, see-through and mirror.
  - It remembers your script and where you put it, and it's never in the video.

## [0.1.1] - 2026-10-17

### Added
- The "unfinished recording" message now has a **Set aside** button. It moves recordings that
  can't be recovered out of the way, so they stop showing up. Nothing is deleted.

### Fixed
- Adding a **picture overlay** no longer breaks recording (BUG-001).
- A camera or mic that is unplugged during a take is **reopened** once it's back, so the next
  take isn't silent or blank (BUG-002).
- The window can **always be closed**, even if saving your settings fails (BUG-003).
- Closing the window while a recovered take is being saved **no longer cuts the video short** (BUG-004).
- If recording breaks in the middle of a take, the app **stops and saves at once** and tells you,
  instead of pretending to record (BUG-005).
- Shortcuts (Ctrl+Z, Delete, Esc, arrows) keep working after you touch a slider or checkbox (BUG-006).
- Small fixes:
  - pressing Stop very quickly no longer leaves a hidden timer running (BUG-007)
  - fast camera switching no longer leaves a camera on in the background (BUG-008)
  - a good take is no longer shown as failed when antivirus briefly locks a file (BUG-009)
  - holding F9 down no longer starts and stops takes (BUG-010)
  - a failed start cleans up its empty file (BUG-012)
  - a small security tidy-up in how the app loads its own files (BUG-013)

## [0.1.0] - 2026-10-17

### Added
- First version of Take One: a small Windows app to record yourself on camera with live overlays.
- **Camera and mic:**
  - Pick them from dropdowns, with a live mic level bar.
  - The app remembers your choice. If a device is gone, it switches to another one and tells you.
- **Picture:**
  - 16:9 or 9:16, mirror (off by default, so writing behind you isn't flipped), zoom and position.
  - **Auto-frame:** the picture follows your face, fully offline.
- **Overlays:**
  - Text with a background bar.
  - Box, square, rounded square, circle, triangle, star, arrow, and images.
  - An animated **laser frame** like gamers use, in rainbow, neon pulse or light sweep.
  - Drag, resize, show/hide (even while recording), and undo/redo.
  - 16:9 and 9:16 each keep their own overlays.
- **Recording:**
  - Record/Stop button and F9, an optional 3-2-1 countdown and a timer.
  - Saves an MP4 that works in CapCut, Premiere and YouTube, with *Show in folder* and *Play*.
- **Never lose a take:**
  - Data is saved every second.
  - Recording keeps going when the window is minimised.
  - Closing the window or a crash still keeps your take, and the app offers to recover it next time.
- **Clear messages** for a busy camera, Windows privacy blocks, an unplugged camera or mic, a
  full disk, and a save folder that can't be used.
- **Windows installer** with desktop and Start-menu shortcuts.
