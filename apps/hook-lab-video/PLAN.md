# Hook Lab Video

## Goal

For anyone who writes LinkedIn posts and wonders whether an AI can tell them which opener works. They see one post idea turned into three short vertical videos, each with a different opening hook, play them, watch the predicted attention line move with the video, and then read why two Higgsfield tools disagree on the best one. Done means one gallery card opens a static page where all three videos play and both verdicts are shown side by side with no single winner.

It is a companion to Hook Lab (`apps/hook-lab`), but shares no code with it and does not link to it.

## In scope

- Hero with the post idea and "3 hooks, 2 AI judges, 1 split verdict".
- Three 9:16 videos composed from the supplied Higgsfield clips and voiceovers, committed as MP4 (under 3 MB each) with a poster JPG each.
- Three phone-frame players, side by side on desktop and stacked on mobile, with hook text, style, template number, play and mute controls.
- A Virality Predictor panel per video: overall, hook, viral potential, brain engagement and sustain.
- A per-second attention sparkline per video, synced to the playhead, with the caption for that second. Click, drag or arrow keys seek the video.
- Brain region bars per video, with "lower is better" on Default Mode.
- Verdict section: Virality Predictor scores C highest, video analysis picks B. The video analysis text is shown verbatim in a collapsible block. Higgsfield's disclaimer is shown.
- "How it was made": models, steps, credits used (38.85) and the issues list.
- Footer: credits to William Salim and Higgsfield, the synthetic voice note, and the note that scores are not LinkedIn results.
- `bun test` coverage for data shape, ranking per metric and sparkline-to-time mapping.

## Out of scope

- Calling Higgsfield or any other API from the page. No key, no server.
- Letting visitors write their own hooks or upload videos.
- A combined score or an overall winner.
- Real LinkedIn performance data. None exists for these videos.
- Changes to `apps/hook-lab`, `tracking/`, CI or root config.

## Stack

- Bun, Vite, React and TypeScript. Plain CSS. Archivo (OFL) from Fontsource, bundled, no font CDN.
- `marked` renders the verbatim markdown answer, which is a static string from the repo.
- `bun run build` type-checks and emits `dist/` with Vite `base: './'`. Video and poster URLs are built from `import.meta.env.BASE_URL`, so they stay relative.
- `scripts/compose.sh` rebuilds the MP4s and posters with ffmpeg. It is run by hand, not in CI.

## UX

- First screen: headline, post idea, and each judge's answer in one line, with the players starting below.
- Main interaction: press play on a video and watch the attention cursor, score and caption follow. Starting one video pauses the others.
- Colour carries one meaning: blue is the Virality Predictor, orange is video analysis.
- All three sparklines use the same vertical scale (0.30 to 0.50), labelled, so they can be compared.
- For A and B, the stretch where the clip holds its last frame is marked on the sparkline.
- Nothing autoplays. Posters show before play. If a video fails to load, its card says so and the scores remain readable.

## File structure

```
apps/hook-lab-video/
  PLAN.md
  demo.json
  package.json, bun.lock, bunfig.toml, tsconfig.json, vite.config.ts
  index.html
  public/favicon.svg
  public/videos/{a,b,c}.mp4
  public/posters/{a,b,c}.jpg
  scripts/compose.sh
  src/data/hook-lab-video.json   supplied data, verbatim
  src/lib/data.ts                types, validation, loading
  src/lib/media.ts               file URLs, video lengths, held-frame start
  src/lib/ranking.ts             ranking per metric and region
  src/lib/sparkline.ts           time, frame and x mapping
  src/components/*.tsx
  src/App.tsx, src/main.tsx, src/index.css
  tests/*.test.ts
```

## Tasks

1. **Compose the videos.** Depends on: nothing.
   - Accept: three 1080x1920, 24 fps, H.264 yuv420p + AAC, faststart MP4s, each under 3 MB. Length is max(clip, voice + 0.3 s). Hook text uses the specified line breaks and is readable. One poster each, taken at 1.5 s.
2. **Data and logic.** Depends on: nothing.
   - Accept: the supplied JSON is stored verbatim and rejected if its shape is wrong. Ranking and time mapping are pure functions with passing tests.
3. **Players and predictor panels.** Depends on: 1, 2.
   - Accept: each video plays, pauses and mutes. The sparkline cursor and caption follow the playhead, and seeking from the sparkline moves the video.
4. **Hero, verdict, how it was made, footer.** Depends on: 2.
   - Accept: both verdicts have equal weight. The verbatim answer opens and closes. Disclaimer, credits, issues and voice note are present.
5. **Verify and ship.** Depends on: 3, 4.
   - Accept: the build served from `/tech-demos/hook-lab-video/` plays all three videos with no console errors at desktop and mobile widths. The PR has the before and after screenshots and a video.

## Risks

- **Absolute asset paths break GitHub Pages.** Relative base, checked by serving the build from the real subpath.
- **Large MP4s in git.** Capped at 3 MB each and enforced by a test.
- **Autoplay policy.** Videos only start from a user action, so sound is allowed.
- **Scores read as fact.** The disclaimer sits with the verdict, and the footer repeats that these are predictions.
- **Sample times and video length differ.** Scores are one per second and stop at 5 s or 6 s, while the videos run slightly longer. The line stops at the last sample and the mapping is tested past the end.
- **The videos here are not the scored files.** They are rebuilt from the same clips and voiceovers, so font and compression can differ. The page says so.

## demo.json (draft)

- `title`: Hook Lab Video
- `description`: One LinkedIn post idea, three opening hooks, three short AI videos. Play them and see why two Higgsfield tools disagree on which hook works best.
- `date`: 2026-12-30
- `sourceUrl`: https://x.com/WillStrategist/status/2135004993975697502
