# 15 Motion Styles

## Goal

Nir opens `https://shneydor.github.io/tech-demos/mg-styles-15/` and presses one button. That plays a 10-second motion-design film drawn live in the browser by the vendored page’s `window.renderAt(t)`. He can pick any of the fifteen styles, scrub the timeline to any frame, and read that film’s prompt and source beside the picture. No install, no server, no API key.

The films, prompts, and picture code come from [Vincentwei1021/mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) (MIT). They are vendored into this app. The page does not iframe `vincentwei1021.github.io`.

## In scope

- A gallery of the 15 styles in the upstream showcase order. One primary **Play** button starts the first film immediately. Each card does the same for that style.
- A player: the film scaled into a stage, play/pause, and a timeline scrubber. Live films run in a same-origin iframe. The scrubber quantizes time to frames and calls `renderAt(t)`, and also seeks CSS/WAAPI animations to that time, the same way `harness/preview.html` does.
- A side panel with the film’s full prompt and a source browser (the vendored HTML/JS/Python/JSON/Markdown for that film).
- Vendored picture code, cues, textures, and the images each live film fetches. Root-absolute `/demos/`, `/assets/`, and `/node_modules/` URLs are rewritten to relative paths so the films load under `/tech-demos/mg-styles-15/`.
- Browser builds of the libraries the films import (`three@0.186.1`, `d3@7.9.0`, `topojson-client@3.1.0`, `simplex-noise@4.0.3`, `opentype.js@2.0.0`), copied under the vendored tree.
- OFL fonts the films parse or name. Families whose files are not in the upstream repo and cannot be redistributed (HarmonyOS Sans, Alibaba PuHuiTi, Alimama ShuHeiTi, Douyin Sans, Resource Han Rounded, Fusion Pixel) are pointed at OFL stand-ins (Noto Sans SC, Noto Serif SC, Press Start 2P) and labeled as stand-ins in `NOTICE.md`. Letterforms will not match the original films.
- The isometric film is opened with `?spp=1`. Its source still defaults to 16 samples per frame; one sample keeps playback interactive.
- The 3D film (`04-3d-render` / style 05, “soft. — Soft Landing”) is labeled **Pre-rendered**. Its picture is the published `videos/04-3d-render.mp4`. The scrubber sets `video.currentTime`. Prompt and source (including the Blender scripts) still show in the panel. Blender frame sequences and glyph meshes are not in the upstream repo’s runnable web path (frames are gitignored; meshes are only inputs to Blender), so they are not copied.
- MIT credit and the upstream license, plus a note for CC0 textures, photos, and the BSD-3-Clause highlight script we do not ship.

## Out of scope

- Soundtracks for the fourteen live films. Each `audio.py` is shown as source, but `lib/audio` samples and rendered `audio.wav` files are not bundled, so those films are silent. The published 3D mp4 keeps the soundtrack already inside that file.
- Iframing or restyling the official showcase (`site/`).
- Re-running Blender, ffmpeg, or the headless frame renderer.
- Collage sound-effect wavs, the shared HDRI (no live film fetches it), and WeChat images.
- A server, an account, or an API key.
- Changes outside `apps/mg-styles-15/`. `tracking/seen-bookmarks.json` stays untouched.

## Stack

- Bun, Vite 6, vanilla JS. No React.
- `bun run build` runs `vite build`. `vite.config.js` sets `base: './'`. Static files land in `apps/mg-styles-15/dist/`.
- Vendored films live in `public/mg/` and are copied into `dist/mg/` as static files. The app shell is the only bundled JS.
- `bunfig.toml` repeats the root `minimumReleaseAge = 259200`.
- Client-only. Playback is an iframe plus a local video file.

## UX

- First screen: title, one sentence, a single **Play** button, then the 15 style cards (number, style, film title, engine, Live or Pre-rendered). Card colors are each film’s own palette.
- **Play** opens style 01 (Frame-by-Frame / HAND MADE) and starts playback as soon as `window.__ready` is true. A card opens that film the same way.
- Player: stage with a loading state, then the picture. Transport: play/pause, previous/next style, a range scrubber, and `t` plus frame index. Scrubbing pauses on that frame. Space toggles play. The hash is `#<demo-id>` so refresh reopens the same film; clearing the hash returns to the gallery.
- Side panel: **Prompt** (full prompt file, with Copy) and **Source** (file list; text loads on click; files over 200 KB ask before loading).
- Pre-rendered film: a badge on the card and on the stage, “Pre-rendered · Blender”, and the published video.
- If a live film does not set `__ready` within 60 seconds, the stage shows an error and the scrubber stays disabled. An empty gallery cannot happen; the catalog is static.
- No API key.

## File structure

- `apps/mg-styles-15/PLAN.md`
- `apps/mg-styles-15/demo.json`
- `apps/mg-styles-15/package.json`
- `apps/mg-styles-15/bunfig.toml`
- `apps/mg-styles-15/vite.config.js`
- `apps/mg-styles-15/index.html`
- `apps/mg-styles-15/.gitignore`
- `apps/mg-styles-15/src/main.js`
- `apps/mg-styles-15/src/styles.css`
- `apps/mg-styles-15/public/favicon.svg`
- `apps/mg-styles-15/public/mg/NOTICE.md` — credit, MIT, path rewrite, font stand-ins, what was omitted
- `apps/mg-styles-15/public/mg/LICENSE` — upstream MIT license
- `apps/mg-styles-15/public/mg/catalog.json` — the 15 films, modes, dimensions, prompt path, source list
- `apps/mg-styles-15/public/mg/prompts/` — upstream prompt markdown
- `apps/mg-styles-15/public/mg/demos/` — film source and render assets, paths rewritten
- `apps/mg-styles-15/public/mg/assets/` — shared textures and fonts
- `apps/mg-styles-15/public/mg/vendor/` — three, d3, topojson-client, simplex-noise, opentype.js browser builds
- `apps/mg-styles-15/public/mg/videos/04-3d-render.mp4` — published 3D film

## Tasks

1. **Vendor the films**
   - Copy prompts, demo source, shared textures the pages fetch, and `LICENSE`. Skip wav, ply, hdr, WeChat images, and `lib/audio` samples.
   - Download the published `videos/04-3d-render.mp4`.
   - Install the five runtime libraries at the upstream versions and copy their browser builds into `public/mg/vendor/`.
   - Download OFL fonts required by `opentype.parse` (Unbounded 800, Mr Dafoe, LXGW Marker Gothic) and the other OFL families the pages name. Point non-redistributable family names at Noto stand-ins.
   - Rewrite root-absolute `/demos/`, `/assets/`, and `/node_modules/` URLs once. `import` specifiers stay relative to the module file. `fetch`, image, and CSS URLs are relative to the film HTML document, including fetches inside nested `js/` modules.
   - Write `catalog.json` and `NOTICE.md`.
   - Acceptance: every live film’s entry HTML, cues, and fetched assets exist on disk; no remaining root-absolute `/demos/`, `/assets/`, or `/node_modules/` URL in those files; the mp4 exists; `catalog.json` lists 15 films and exactly one `prerender`.
   - Depends on: nothing.

2. **App shell**
   - Vite app with `base: './'`, gallery, player, scrubber, and prompt/source panel driven by `catalog.json`.
   - Acceptance: `bun run build` writes `dist/index.html` and `dist/mg/`; built asset URLs are relative (`./`); opening the built app shows the gallery and the Play button without a network call except its own static files.
   - Depends on: task 1.

3. **Playback check**
   - Serve `dist/` and, for each live film, wait for `__ready`, call `renderAt` at two times, and confirm the document produced pixels. For the 3D film, confirm the video element can seek.
   - Acceptance: 14 live films reach `__ready` and draw a non-blank frame; the pre-rendered film exposes a seekable video; the gallery Play control is present.
   - Depends on: task 2.

## Risks

- GitHub Pages serves the demo from a subpath. Root-absolute film URLs would 404. Mitigation: rewrite to relative URLs and verify the built `index.html` uses `./`.
- `04-3d-render` only composites Blender frames that are not published as source. Mitigation: play the published mp4 and label it pre-rendered. Do not pretend `renderAt` is drawing the 3D picture.
- Isometric warmup renders two full frames at 16 spp and can look hung. Mitigation: the player adds `?spp=1` and shows a loading state until `__ready`.
- `font-display: block` on a missing font file can stall `document.fonts.ready`. Mitigation: drop `@font-face` rules whose files we do not ship, and only declare faces that resolve.
- WebGL films need a real canvas, not `display: none`. Mitigation: keep the iframe laid out at film size and scale it with a transform; cover it with a loading overlay until ready.
- Vendored images plus the 3D mp4 are large. Mitigation: omit audio samples, wav sfx, ply meshes, and the unused HDRI. The mp4 loads only when that film is opened.
- opentype.js throws on a failed font fetch and the film never sets `__ready`. Mitigation: vendor the three fonts those calls fetch before marking the task done.

## demo.json (draft)

- title: `15 Motion Styles`
- description: `Fifteen 10-second motion-design films drawn by code. Press play, scrub any frame, and read the prompt and source beside the picture. The 3D film is the published Blender render.`
- date: `2026-11-30`
- sourceUrl: `https://github.com/Vincentwei1021/mg-styles-15`
