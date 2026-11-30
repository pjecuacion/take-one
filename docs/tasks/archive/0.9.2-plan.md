# Take One 0.9.2 — free and open source

On 2026-11-30 Prince asked "let's make it free and open source. can you publish this on prince
apps too please" and picked the **MIT** licence and a **big landing page** (like Scene Runner).
Branch `change/open-source`. The 0.9.0 plan is in `docs/tasks/archive/0.9-plan.md`; the landing
page plan is in the princeapps repo (`docs/tasks/todo.md`).

## Checks done before going public
- Git history: no keys, passwords or tokens; no recordings of Prince's voice; the only private
  path (`E:/enhance-lab` in a test note) is tidied. Commit emails are already public on his other
  public repos.
- Bundled parts: ffmpeg is GPL-3.0 (run as a separate program; its licence ships with it, and the
  notices give its source), the rest MIT or Apache-2.0. The AI model (MIT) is downloaded, not
  bundled.

## Steps
- [x] `LICENSE` (MIT) and `THIRD-PARTY-NOTICES.md`; the installer puts both next to `Take One.exe`.
- [x] `package.json`: `license` MIT, `homepage`, `repository`, `bugs`.
- [x] README: free and open source, download link, build from source, licence; requirement R74.
- [x] Version 0.9.2 (the installer changes), both changelogs.
- [x] Tests, build, PR, merge, tag `v0.9.2`, release with the installer under its versioned name
      and a fixed name `Take-One-Setup.exe` (so `releases/latest/download/Take-One-Setup.exe`
      always gets the newest one).
- [x] Make `pjecuacion/take-one` public (it was PRIVATE), with homepage and topics.

Non-goals: code signing (the "Windows protected your PC" box stays for now), a Mac version,
contribution rules beyond a short README note.

## Tests
- `tests/unit/open-source-licence.test.js`: MIT licence and package fields; the notices name every
  runtime dependency and bundled model and ffmpeg's source; the installer ships both files.
- `npm test`; build the installer and check `LICENSE.txt` and `THIRD-PARTY-NOTICES.md` land in
  `dist/win-unpacked`; the packaged end-to-end tests.

## Review (before release)
- All checks pass on the build that ships: 384 unit/integration tests, 85 end-to-end tests
  (including the packaged app running the real AI model), `LICENSE.txt` and
  `THIRD-PARTY-NOTICES.md` are next to `Take One.exe` in `dist/win-unpacked`.
- Went wrong once: the first 0.9.2 build was made on a linked `node_modules` and left out
  `onnxruntime-common`, so Pro mic crashed in the installed app. The packaged real-model test
  caught it; rebuilt after `npm ci` (LESSON-013). Not released.
- Seen once, not reproduced: the real-model test took over 3 minutes in one full run (BUG-034,
  open). A no-progress guard for the AI step is proposed there.

## Review (after release)
- Released https://github.com/pjecuacion/take-one/releases/tag/v0.9.2 with both
  `Take-One-Setup-0.9.2.exe` and `Take-One-Setup.exe` (SHA-256 `66707612…7829`, in the notes).
- The repo is public (old setting: PRIVATE), with homepage https://takeone.princeapps.app and
  topics. Logged out, the repo page and `releases/latest/download/Take-One-Setup.exe` both work.
- PR #7 was merged before GitHub had started its secret check; the check then passed on that
  commit. Next time wait for the check to appear before merging.
