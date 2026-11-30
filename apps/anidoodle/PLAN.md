# Anidoodle

## Goal

Someone opens the gallery card and presses one button. A real anidoodle drawing then draws itself, frame by frame. They can switch among the 32 styles, and they can play Mechanical Lepidoptera in the self-contained HTML player anidoodle emits. Done means the page only plays files this repo already built with anidoodle. It does not author a new picture, and it says that in plain language.

## In scope

- Commit HTML players emitted by anidoodle 0.10.1 `node tools/build-page.mjs` at commit `4ae27d2c281fcfd01bce87ab13dc5ad4df81a795`.
- One player per style draw film named in `skills/anidoodle/engine/styles.gen.json` (32 films, including `balloonDraw`, `koiDraw`, `woodcut`, and the rest of that registry).
- One player for the shipped example film `mechanicalLepidoptera` (the running page reports 1,410 frames at 30 fps, 1080×1080, with a score). The example README calls this film Mechanical Lepidoptera.
- A poster of the last frame of each draw film, captured by opening that emitted player and seeking to its last frame. The last frame is the finished picture.
- One primary button, "Draw a picture". It loads the crayon player (`balloonDraw`, "Hot-air balloon · drawn on") and steps `FILM.seek` from frame 0 to the end, one frame at a time, so the drawing appears in order. The host loads the player with `?adapter=gallery`, which is the hook in anidoodle's page that leaves the built-in click-to-play idle so a host can drive `window.FILM`.
- A style switcher. Each control is the style's registry name plus its hero subject. Choosing one replays that style's player the same way.
- A film control, "Play the film". It shows the emitted Mechanical Lepidoptera player without the adapter query and starts that player's own click-to-play path (canvas click), which is what keeps time with the score. Arrow keys step a frame only after the player is focused, because that is what the player implements.
- Plain copy on the page: these are files anidoodle already built; this page plays them; it does not make a new drawing.
- Credit: Copyright 2026 Alex Greenshpun, Apache License 2.0, link to https://github.com/alexgreensh/anidoodle, plus the license text beside the emitted players.
- `tracking/seen-bookmarks.json`: add the three bookmarks named in the task. That file is the one allowed edit outside this app.

## Out of scope

- Authoring a new illustration, a new style, or a new score.
- Running the anidoodle engine in the visitor's browser as a generator. The emitted player redraws its own shipped recipe when a frame is sought. That is the player anidoodle ships. This page does not add a prompt box, a seed control, or an export.
- Rendering the 1,410-frame film to MP4 here. The deliverable is the HTML player `emit` / `build-page` writes. The upstream repo also ships an MP4; this demo does not re-encode it.
- The optional sound pack, launch-video kit, interactive mascots, lessons, or style-matching from a photo.
- A server, an API key, or any committed secret.
- Changes to root config, CI, the gallery generator, `AGENTS.md`, or `skills/`.

## Stack

- Bun. `apps/anidoodle/bunfig.toml` repeats `minimumReleaseAge = 259200` so an isolated install matches the repo root.
- Vite + TypeScript, no React. `base: './'` so `bun run build` writes `apps/anidoodle/dist` with relative asset URLs for `/tech-demos/anidoodle/`.
- `bun run build` is `tsc --noEmit && vite build`. It packages the committed players. It does not clone anidoodle or launch a browser. GitHub Pages stays offline.
- `bun run generate` rebuilds the players when `ANIDOODLE_ENGINE` points at a checkout of the engine. That script is how the committed files were made. It is not part of `build`.

## UX

- First screen: the title, one sentence that this page plays pre-generated output, and one button, "Draw a picture". The 32 styles are listed under it so a single press on a style starts that drawing instead.
- After the press: a square stage shows the player. A line under it names the style, the player's own title, and "frame N of M" from `FILM.meta`.
- Style press: the previous playback stops, the new player loads, and it draws from frame 0.
- Film press: the style stage hides, the film player is shown, and its own play path starts. Pressing the button again sends the player's canvas click, which toggles pause, because that is the player's control. A line says the film is 1,410 frames at 30 fps and that the player keeps time with the score.
- If a player file fails to load or throws, the stage says that file did not play. There is no substitute drawing.
- `prefers-reduced-motion`: seek to the last frame and do not step. The line says reduced motion is on, so the page shows the finished frame.

## File structure

- `apps/anidoodle/PLAN.md`
- `apps/anidoodle/demo.json`
- `apps/anidoodle/package.json`
- `apps/anidoodle/bunfig.toml`
- `apps/anidoodle/bun.lock`
- `apps/anidoodle/vite.config.ts`
- `apps/anidoodle/tsconfig.json`
- `apps/anidoodle/index.html`
- `apps/anidoodle/.gitignore`
- `apps/anidoodle/APACHE-2.0-LICENSE.txt` (upstream LICENSE, unchanged)
- `apps/anidoodle/NOTICE.md` (copyright, commit, and how the players were emitted)
- `apps/anidoodle/public/APACHE-2.0-LICENSE.txt` (same license, linked from the built page)
- `apps/anidoodle/public/NOTICE.md`
- `apps/anidoodle/scripts/generate.mjs`
- `apps/anidoodle/public/catalog.json`
- `apps/anidoodle/public/favicon.svg`
- `apps/anidoodle/public/players/*.html`
- `apps/anidoodle/public/posters/*.jpg`
- `apps/anidoodle/src/main.ts`
- `apps/anidoodle/src/style.css`
- `tracking/seen-bookmarks.json` (the three bookmark entries only)

## Tasks

1. Emit the players and posters.
   - What: run `build-page.mjs` for every registry draw film and for `mechanicalLepidoptera`. Open each player, seek the last frame, write a JPEG poster, and write `catalog.json` from the registry plus `FILM.meta`.
   - Acceptance: 32 style players and 1 film player exist; each style has a poster; catalog `durationFrames` matches the player; a player that throws fails the script.
   - Dependencies: none.

2. Build the one-button page.
   - What: Vite page that loads `catalog.json` and the players, with the button, the style switcher, the film control, the plain pre-generated sentence, and the license credit.
   - Acceptance: one press starts the crayon drawing and the frame counter advances; choosing another style starts that style from frame 0; "Play the film" starts Mechanical Lepidoptera; no request leaves the site origin; `bun run build` emits `dist/index.html` with relative URLs.
   - Dependencies: task 1.

3. Record the bookmarks.
   - What: add the woodxbt bookmark (approved, slug `anidoodle`, picked anidoodle / papercraft / mg-styles-15), NVIDIA Auto Ontology (skipped), and print3d (proposed).
   - Acceptance: `tracking/seen-bookmarks.json` is the only change outside `apps/anidoodle/`, and it keeps the existing `proposed` / `approved` / `skipped` arrays.
   - Dependencies: none.

## Risks

- Absolute asset paths would break the page under `/tech-demos/anidoodle/`. Mitigation: Vite `base: './'`, player iframe `src` relative to the page, catalog fetched as `./catalog.json`.
- `build` must not need the anidoodle checkout or a browser. Mitigation: commit the emitted HTML and posters; `generate` is separate.
- A style player can be slow because each frame is drawn in order. The host does not skip style frames. The film player may skip to stay with the score; the caption says it keeps time with the score.
- `file://` iframes are cross-origin, so `FILM` is only reachable over http(s). GitHub Pages and `vite preview` are http(s). The page does not promise `file://` playback of the iframes.
- Redistributing the emitted players redistributes anidoodle's engine. Mitigation: ship the Apache 2.0 license and the copyright notice next to them, and name both on the page.

## demo.json (draft)

- `title`: Anidoodle
- `description`: Hand-drawn pictures written as code, in 32 styles. Press one button to replay a drawing anidoodle already rendered, then play Mechanical Lepidoptera in the self-contained HTML player it emitted.
- `date`: 2026-11-30
- `sourceUrl`: https://github.com/alexgreensh/anidoodle
