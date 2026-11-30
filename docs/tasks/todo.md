# Take One 0.11.0 — Camera look (soft skin, face light, colour filters)

On 2026-12-01 Prince asked "can we add soft face? like the one i have on my samsung phone?", then
"brighten sounds good too, but maybe separate function? i also like the LUTs on my samsung phone",
and chose **built-in filters plus his own LUT files** ("dont stop until all done", so this plan
runs straight through without a separate OK). He asked for research on the S26 Ultra's filters.
Branch `change/camera-look`.

## What it is
A new **Camera look** section with three separate controls. All three change only the camera
picture (not the screen, not overlays), show in the preview and the video, and work offline.
- **Soft skin:** Off / Light / Medium / Strong. Smooths skin with an edge-keeping blur; eyes,
  hair, beard and the room stay sharp. Only skin-coloured parts near your face are smoothed.
- **Face light:** a slider (0 = off). Brightens your face like a small ring light in front of
  you; the rest of the picture stays as it is. Needs your face found (the auto-frame face finder).
- **Colour filter:** None, built-in looks, or your own `.cube` LUT files (**Add a LUT file…**),
  with a **Strength** slider. Applies to the whole camera picture.

Defaults: all off (an update must not change anyone's picture by surprise).

## Non-goals
- Changing face shape, eye size, make-up, or any "beauty" beyond smoothing and light.
- Filters on the screen recording or on overlays; filters for Take One Enhance (phone files).
- Shipping Samsung's own filter or LUT files (they're Samsung's); the built-ins are our own looks.
- 1D `.cube` LUTs and `.3dl` / `.look` files (only 3D `.cube`, the common kind).

## How it's built
- `src/shared/settings-camera-look.js`: defaults and repair of `settings.cameraLook`
  (`softSkin`, `faceLight`, `filter`, `filterStrength`, `luts: [{ id, name }]`).
- `src/shared/cube-lut.js`: reads `.cube` text (size, domain, data) with clear errors.
- `src/shared/builtin-looks.js`: each built-in look is a small colour recipe, baked to a 33³ LUT.
- `src/shared/camera-look-params.js`: settings → shader numbers (levels, face ellipse).
- `src/renderer/look-gl/`: one WebGL2 stage on the graphics card: upload the camera frame,
  2-pass edge-keeping blur, then a final pass (skin mask × face area → smooth; face light; 3D LUT
  with strength). When everything is off the frame passes through untouched (no GPU work).
- `camera-painter.js` gets the filtered picture instead of the raw frame; the rest (backgrounds,
  bubble, auto-frame, overlays) is unchanged. The face finder also runs when soft skin or face
  light is on.
- Main process: `luts:pick` (file dialog, check it parses, copy into `<data>\luts\<hash>.cube`)
  and `luts:read` (by id only).
- UI: `src/renderer/ui/camera-look-panel.js` + wiring; new section in `index.html`.

## Steps
- [x] Research the S26 Ultra's filters (names and moods) for the built-in list.
- [x] Settings + `.cube` reader + built-in looks + params, with unit tests.
- [x] WebGL stage (soft skin, face light, LUT) and the hook in the camera painter.
- [x] LUT import in the main process + preload.
- [x] Camera look panel + wiring (face finder shared with auto-frame).
- [x] End-to-end tests; manual check on the real camera.
- [x] README, requirements (§15, R77–R81), both changelogs, version 0.11.0, manual checklist.
- [ ] Review the diff, commit, PR, merge.

## Tests (where)
- `tests/unit/cube-lut.test.js`, `builtin-looks.test.js`, `settings-camera-look.test.js`,
  `camera-look-params.test.js`, `luts.test.js` (main-process import).
- `tests/integration/camera-look.e2e.test.js`: a mono filter makes the preview grey and records
  grey; an imported all-red LUT turns the preview red; soft skin and face light run with no error
  and frames keep flowing; settings survive a restart.

## Review
- **Research:** the S26 Ultra has 10 film-style photo filters and 4 Cine LUT styles. Samsung's own
  files can't be shipped (their terms forbid sharing them). Their Log LUTs only fit Samsung Log
  video. So the 14 built-ins are our own recipes in those moods.
- **Checked on a real face** (the brand avatar photo played as a fake camera):
  - Light, Medium and Strong get smoother step by step. Eyes, brows, stubble and teeth stay
    sharp at every level.
  - Face light brightens only the face.
  - The first try at *Warm film* looked washed-out, not warm, and *Vivid* made skin orange.
    Both were retuned and checked again.
- **Speed:** 30 fps in the preview with everything on, both at 720p and 1080p, the same as with
  it all off.
- **A test that could have lied:** the first face-light/soft-skin end-to-end test still passed
  with the effect switched off, because Chromium's fake camera picture moves. It now uses a
  still, grainy skin-coloured video (`TAKEONE_FAKE_VIDEO`). With the effect switched off, all 4
  camera-look tests now fail, as they should.
- **Tests:**
  - 438 unit/integration tests.
  - The end-to-end suite, including the new camera-look and packaged tests. The 8 packaged tests
    pass on the 0.11.0 build. Two of them had failed only because `dist/` still held an old
    0.8.0 build.
- **Still to check by hand:** manual checklist 33–34 on the real webcam (skin smoothing on real
  skin under real light, and a LUT from CapCut).
