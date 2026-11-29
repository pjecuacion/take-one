# Take One 0.9.0 — Enhance: make a phone sound like a pro mic

On 2026-11-29 Prince said about the clean-up for phone videos: "not just clean-up. i want it
enhanced" and "i want it to sound like a professional mic. you know phone mics arent really the
best". He said yes to an overnight shoot-out of AI voice models and to building the winner in,
and set the goal "when i wake up tomorrow, i wanna see the finished / updated app". So this plan
was built straight away instead of waiting for an OK (his newer, more specific instruction wins
over the "OK before building" rule; said in the morning report). Branch `change/v0.9-enhance`.
The 0.7.0 / 0.8.0 plan is in `docs/tasks/archive/0.7-plan.md`.

## Approaches
1. **An AI speech-restoration model run inside Take One (chosen).** It rebuilds the voice, so
   noise, room echo and the thin phone sound go, which no EQ can do. Run as ONNX in Node, in its
   own process, so there's no Python to install and a crash can't take Take One down.
2. **A better ffmpeg recipe (EQ, de-esser, noise filter).** Cheap and safe, but it can only shape
   what the phone caught: echo and the missing bass and air stay. That's the 0.7 "Light clean-up".
3. **A Python helper with PyTorch.** Same quality as 1, but a 3–5 GB install and slower to start.
   Not chosen once ONNX in Node was shown to give the same sound (approach 1).

## Scope (requirements R67–R73, `docs/requirements.md` §12)
- A new first mode, **Pro mic (AI)**, in the window now called **Take One Enhance**. The AI copy
  is `<name> (enhanced)`. The two old modes stay: **Light clean-up** and **Has music**.
- The model downloads once, on first use, checked with SHA-256.
- An EQ after the model, toward Prince's AM8 tone, a gentle compressor, then −14 LUFS.

**Non-goals:** enhancing while recording or after Stop (0.6 stays); music or several speakers in
AI mode; choosing the model in the window; Mac or ARM Windows.

**Anti-goals** (a fail even if it runs): words changed, the voice no longer sounding like
Prince, lips out of time (> 5 ms), the picture re-encoded, the original touched, Take One
crashing when the graphics driver does.

## Steps
1. [x] Shoot-out in `E:\enhance-lab`: Sidon (PyTorch and ONNX), Resemble Enhance (full and
       denoise only), LavaSR and the 0.7 recipe, scored by `judge/judge.py` (UTMOS, DNSMOS, voice
       match, Whisper words, sync, tone gap to the AM8). Winner: Sidon (LESSON-012).
2. [x] Runtime: `src/main/enhance/worker/` (front-end in JS, 20 s pieces blended in the feature
       domain, vocoder in 10 s windows, the 9 ms delay taken out), own process, DirectML then CPU.
3. [x] Model download: pinned revision + SHA-256, `.part` then rename, progress, plain reasons,
       a retry and a 30 s no-data guard.
4. [x] `enhanceFile()`: decode (`first_pts=0`) → model → finish (EQ, compressor, −14 LUFS) →
       picture copied → checks → rename.
5. [x] Window and Take One's button: the new mode first, Enhance wording, download progress.
6. [x] Installer: "Take One Enhance" shortcuts and Send to; the old "Clean-up" ones removed;
       ONNX Runtime unpacked, other systems' copies left out.
7. [x] Tests, docs, version 0.9.0, build, release, board card.

## Tests
- Unit: `sidon-frontend` (matches the Python numbers), `sidon-pieces` (pieces and blending),
  `sidon-wav`, `studio-chain`, `enhance-plan`, `file-cleanup-plan`, `cleanup-queue`.
- Node integration: `enhance-file` (stand-in model: loudness, picture bit for bit, sync with late
  sound, names, nothing left on failure or stop), `model-download` (local server: sums, retry,
  stall, stop), `sidon-enhancer` (stand-in worker: crash → processor, stop), `sidon-real` (the
  real model; skipped without it).
- End-to-end: `cleanup-window` (stand-in model), `packaged` (`--clean-up`, and the real model from
  inside the installer build).
- Manual: checklist row 32 (Prince's own phone clip, listened to next to the original).

## Review (2026-11-30)
- **Shoot-out:** Sidon won clearly: phone-clip UTMOS 3.99 against 2.56 for the raw phone and
  2.26 for the 0.7 clean-up. Resemble garbled the echoey clip; LavaSR changed the voice.
- **Speed:** 28 s phone clip in about 6 s (download aside); 10 minutes in 16 s on the graphics
  card, 1.5 GB of memory. No level dip at the 33 joins of the 10-minute test.
- **Prince's phone clip** (−34.5 LUFS): the copy is −14.4 LUFS with peaks at −1.4 dB, lips in time
  (0 ms at start, middle and end), and the picture the same bit for bit (HDR HEVC kept).
- **First use in the installer build:** the model downloaded from Hugging Face and the clip was
  enhanced in 25 s. A first try sat at 0% with no connection; it worked on every retry, so a
  30 s no-data guard and one automatic retry were added (tested).
- **Found while building:** a WAV can't say when its sound starts (LESSON-011); Samsung videos
  carry a hidden second copy of the picture for "revert", which the copy leaves out (players
  never show it; the original keeps it).
- **Left for later:** a listening pass by Prince (checklist row 32); the AI can blur a word now
  and then on very noisy clips ("raced" heard as "raised" on the echo test), so Light clean-up
  stays one click away.
