# Third-party notices

Take One's own code is MIT-licensed (see `LICENSE`). It ships with, or downloads, these parts,
each under its own licence. The installer puts this file and `LICENSE.txt` next to `Take One.exe`.

## Bundled in the installer

| Part | What Take One uses it for | Licence |
|---|---|---|
| [Electron](https://www.electronjs.org) (with Chromium and Node.js) | The app itself | MIT; Chromium's licences are in `LICENSES.chromium.html` and Electron's in `LICENSE.electron.txt`, both next to `Take One.exe` |
| `ffmpeg-static` (an [FFmpeg](https://ffmpeg.org) 6.1.1 "essentials" build from gyan.dev) | Making the MP4s and cleaning up sound | **GPL-3.0** (the build includes GPL libraries such as x264). Take One runs it as a separate program. Its full licence and build notes are in `resources\app.asar.unpacked\node_modules\ffmpeg-static\` (`ffmpeg.exe.LICENSE`, `ffmpeg.exe.README`). Source code: https://github.com/FFmpeg/FFmpeg (commit `e38092ef93`) and https://www.gyan.dev/ffmpeg/builds/ for the build |
| `onnxruntime-node` ([ONNX Runtime](https://onnxruntime.ai), with DirectML) | Running the AI voice model | MIT |
| `@mediapipe/tasks-vision` ([MediaPipe](https://developers.google.com/mediapipe)) | Finding your face (Auto-frame) and cutting you out (backgrounds) | Apache-2.0 |
| `blaze_face_short_range.tflite` (MediaPipe BlazeFace short-range model, in `assets/models/`) | Auto-frame | Apache-2.0 |
| `selfie_segmenter_landscape.tflite` (MediaPipe selfie segmenter, in `assets/models/`) | Backgrounds and the camera bubble cut-out | Apache-2.0 |

## Downloaded on first use (not in the installer)

| Part | What Take One uses it for | Licence |
|---|---|---|
| [Sidon](https://github.com/sarulab-speech/Sidon) v0.1 speech restoration model, as ONNX from [soniqo/Sidon-ONNX](https://huggingface.co/soniqo/Sidon-ONNX) (a fixed version, checked by SHA-256) | **Pro mic (AI)** in Take One Enhance | MIT |

## Only used to build and test (not shipped)
electron-builder, Vitest and `ffprobe-static` (MIT packages; the ffprobe program inside is an
FFmpeg build under its own licence) and Playwright (Apache-2.0).
