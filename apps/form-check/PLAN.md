# Form Check

## Goal

A gallery visitor opens Form Check and, within a minute, watches an overhead press with a live skeleton, a faint lockout ghost, and readable joint angles, reps, and tempo. It runs entirely in the browser with MediaPipe Pose Landmarker Heavy. Nothing is uploaded and no API key is required.

The idea comes from Marta Byczek's form-check post: a standing dumbbell overhead press read with Pose Landmarker Heavy, colored bones, a ghost of the target shape, and live angles, speed, and power. This demo is the browser version of that read, on one view at a time.

## In scope

- Load Pose Landmarker Heavy in the browser (WASM plus the official float16 task file). Inference stays on the device. Try the GPU delegate, then the CPU delegate.
- Play a bundled standing overhead-press clip on loop, with a visible license credit.
- Opt-in webcam, and a local video upload that never leaves the browser.
- Draw the pose skeleton over the video. Bone color follows illustrative joint quality: in range, close, or outside.
- Draw a faint ghost of the target lockout: overhead lines rising from the detected shoulders for the press, arms hanging for the squat, plus a light line from the hips to the shoulders.
- Show elbow, shoulder, and hip angles, plus knee angle in the squat mode.
- Count overhead-press reps with two depth targets (to the shoulders, or a deeper full range). Count squat reps from depth back to standing.
- Show a smoothed upward hand speed in m/s, a peak for the current rep, and an illustrative power figure from the external load the visitor types.
- State on the page that every threshold is illustrative and is not medical, physiotherapy, or coaching advice.
- Credit MediaPipe and link the source bookmark.
- Desktop layout first. The same screen stacks and stays usable on a phone.

## Out of scope

- A server, an account, or an API key.
- Front-and-side sync, a PDF report, lumbar-curve measurement, or fatigue charts from the original post.
- Medical diagnosis, coaching prescriptions, or calibrated lab instrumentation. Speed and power use an assumed body scale.
- Saving video. Uploads stay in memory for the session.
- Touching other apps, the gallery generator, or root config.

## Stack

- Bun, Vite, React, TypeScript. `@mediapipe/tasks-vision` 1.4.0.
- `bun run build` runs `scripts/prepare-assets.ts` (copies the package WASM into `public/wasm` and downloads `pose_landmarker_heavy.task` into `public/models` if it is not there), then `tsc --noEmit`, then Vite with `base: './'`.
- Static output is `apps/form-check/dist/`. Model and WASM are fetched from that same origin at runtime, so GitHub Pages does not need a second host for inference.
- The heavy task file is about 30 MB and is gitignored. The build downloads it from Google's MediaPipe model bucket. Inference itself does not call a vision API.

## UX

- First screen: the sample clip starts as soon as the landmarker is ready. A progress line covers the stage while the runtime and the heavy model load.
- The stage is the clip or camera. The clipboard beside it (below it on a narrow screen) holds the rep count, phase, angles, speed, power, a hand-path sparkline, height, load, and the depth target.
- Segmented controls switch Overhead press / Squat and Sample / Camera / Upload. Camera asks for permission and mirrors the preview. Upload accepts a local video file.
- Empty and error states: model-download failure with the message, camera denial, and "No pose in frame" when landmarks drop out. A play button appears if the browser blocks autoplay.
- Reset clears the rep count. Pausing the video keeps the last skeleton on screen.
- A line under the title, and a longer note on the clipboard, say the colors and numbers are illustrative thresholds, not advice.

## Sample clip

Standing full-body dumbbell clips with a clear license were either seated, cropped above the chest, or not reachable. The bundled clip is a standing barbell overhead press from behind, which still exercises the same rep logic (elbows, shoulders, wrists overhead, hips):

- Title: Shoulder press - exercise demonstration video
- Author: FitnessScape
- License: Creative Commons Attribution 3.0 (credit required; re-encoding is allowed)
- Wikimedia: https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm
- YouTube source named on the Commons page: https://www.youtube.com/watch?v=0I6q9NqK9tM
- This demo re-encodes it to H.264 at 1280×720, about 7 seconds, and loops it. The on-screen "SHOULDER PRESS" title is part of the source.

Webcam and upload are there for a visitor's own dumbbell press. The page says the bundled clip is a barbell press so it does not pretend to be the dumbbell take from the bookmark.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `.gitignore`, `index.html`, `vite.config.ts`, `tsconfig.json`
- `scripts/prepare-assets.ts`
- `public/favicon.svg`
- `public/samples/overhead-press.mp4`
- `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/vite-env.d.ts`
- `src/lib/geometry.ts`, `measure.ts`, `quality.ts`, `reps.ts`, `speed.ts`, `ghost.ts`, `draw.ts`, `landmarker.ts`
- `src/lib/form.test.ts`
- `public/wasm/` and `public/models/` are build products, gitignored

`tracking/seen-bookmarks.json` gains one approved entry for this bookmark. No other app changes.

## Tasks

1. Scaffold the Vite app, `demo.json`, and the asset script.
   - Acceptance: `bun run build` writes `dist/index.html` with relative asset URLs, and the heavy model file is present under `dist/models/`.
   - Depends on: none.

2. Implement angle, quality, rep, speed, and ghost math with unit tests.
   - Acceptance: `bun test` passes. A shoulders-depth press counts once per bottom-to-lockout cycle and not again while the lockout is held. Full range does not count a shallower rep. Squat counts once from depth to standing. Upward image motion yields a positive speed.
   - Depends on: task 1.

3. Wire the landmarker, canvas overlay, and clipboard UI.
   - Acceptance: on the sample clip, a colored skeleton and a faint lockout ghost track the lifter; elbow, shoulder, and hip readouts update; the rep count increases across a press; speed and power show numbers; the disclaimer and credits are visible. Camera is opt-in. Upload plays a local file.
   - Depends on: tasks 1 and 2.

4. Check the built demo and the phone-width layout.
   - Acceptance: the built `dist` plays from a static server. At a narrow viewport the stage stacks above the clipboard and the controls still fit.
   - Depends on: task 3.

## Risks

- The heavy model is large and the CPU delegate can be a few frames per second on a weak machine. The loop samples the latest frame and keeps the last skeleton up, so a slow machine still shows the read instead of freezing the UI thread forever. GPU is used when the delegate starts.
- `detectForVideo` requires increasing timestamps. The loop uses `performance.now()` and bumps the stamp by a millisecond if the clock does not move.
- Absolute asset paths would break `https://shneydor.github.io/tech-demos/form-check/`. Vite `base: './'` and `import.meta.env.BASE_URL` for the model, WASM, and sample clip avoid that.
- A rear-view barbell clip can hide a wrist behind the bar. Rep counting uses elbow angle plus "wrists above the shoulders," and a large angle jump (a loop or a seek) resets the phase without adding a rep.
- The download of the task file during build needs network access to `storage.googleapis.com`. If it fails, that app's build fails and the gallery workflow skips the slug rather than publishing a broken card.

## demo.json (draft)

- title: Form Check
- description: An on-device overhead-press form check. MediaPipe Pose Landmarker Heavy draws a colored skeleton, a lockout ghost, and live angles, reps, and tempo on a sample clip, your webcam, or a video you open locally.
- date: 2026-12-16
- sourceUrl: https://x.com/bynia_m/status/2128853260698017919
