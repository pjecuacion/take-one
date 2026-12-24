# Take One 0.14.0 — Many more colour filters

**Status: approved 2026-12-24 ("Start the filters"), then: install it here and release the installer. Done: merged (PR 13), installed on Prince's PC and released as v0.14.0.** Branch `change/more-filters`. The 0.13 plan is in `archive/0.13-plan.md`.

On 2026-12-24 Prince asked for a lot more filters, most of all cinematic ones, in more groups, like
CapCut has.

## Order (one version each)
1. **0.14.0 More filters** (this plan)
2. **0.15.0 Zoom to the cursor** (notes in `archive/0.13-plan.md`)
3. **0.16.0 Captions** (same)

## What it is
48 new looks next to the 14 there now: 62 in 8 groups. All are our own recipes and names, not copies
of CapCut's files.

| Group | Looks (new ones in **bold**) |
|---|---|
| Cinematic (16) | Teal & orange, Pastel, Cosy, Gritty, **Blockbuster, Golden hour, Desert heat, Cold thriller, Neon night, Moonlight, Sickly green, Bleached, Dusty western, Deep space, Rose drama, Deep shadows** |
| Film (10) | Soft film, Warm film, **Sunny print, Cool print, Faded negative, Slide film, Old cinema, Expired film, Soft matte, Rich matte** |
| Retro (6) | **70s warm, 80s pop, 90s camcorder, Instant photo, Sepia, Worn tape** |
| Night and city (6) | **Street lamp, City blue, Purple haze, Cyber, Late train, Red room** |
| Portrait (6) | **Peach, Honey, Porcelain, Bronze, Fresh, Studio** |
| Nature and travel (6) | **Forest, Ocean, Autumn, Snow, Sunset, Tropical** |
| Everyday (6) | Muted, Clear, Vivid, Cool, Natural, Glow |
| Black and white (6) | Soft, Film, **Silver, Noir, Faded ink, Charcoal** |

- **Picking one:** a list of 62 names is hard to use. Small pictures of your own camera with each look
  on it, one group at a time, and a star to keep favourites at the top.
- Strength, "My LUT files" and looks already picked keep working.

## Non-goals
- Film grain, light leaks, dust and blurry glow. These filters only change colour. CapCut's film
  looks often add those on top; that would be its own update.
- Filters on the screen recording or on overlays.

## How it's built
- `builtin-looks.js` is split into one small file per group; ids of the 14 old looks don't change.
- `colour-ops.js`: new colour steps only if a look needs them.
- A new `ui/look-tiles.js` for the small pictures, drawn from one still frame and only for the open
  group, in a background worker (`look-worker.js`), so the preview and takes stay at 30 fps.

## Risks
- **Looks that are too alike:** a test compares every pair, and near-twins are changed or dropped.
- **Odd skin:** each look is checked on Prince's still. Strong ones (Neon night, Red room) may colour
  skin on purpose; Portrait ones may not.

## Steps
- [x] 1. Make the looks. Show Prince a sheet of all of them on their own picture; drop or change any.
- [x] 2. Tiles, groups and favourites.
- [x] 3. App tests: every look works in the preview and a take; no gap over 0.1 s with tiles open.
- [x] 4. README, requirements §18, changelogs, checklist, version 0.14.0, PR, merge.
- [x] 5. Installer: build, test, install on Prince's PC, release v0.14.0.

## Tests
- `tests/unit/builtin-looks.test.js`: every look stays inside the colour range, no banding, no two too alike.
- `tests/unit/filter-options.test.js`: groups, order, favourites, old settings still load.
- `tests/integration/look-tiles.e2e.test.js`: pick a tile, star it, restart, record.
