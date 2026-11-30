# Papercraft

## Goal

Nir opens the gallery card, lands on `/tech-demos/papercraft/`, and presses one button. The published Papercraft countryside — hinged cardstock, a tilt-shift macro lens, soft paper motion — folds up out of the printed ground. He can tilt the lens, scrub the light from a dawn blend through night, and turn the paper sound on (it starts muted). No install, no key, no server.

## In scope

- Ship Papercraft’s real kit and the upstream 3D template scene: `paperkit-2d.js`, `paperkit-3d.js`, `paper-motion.js`, `paper-life.js`, `paper-sound.js`, `paper-music.js` (present, unused by this scene), `examples/countryside.js`, `examples/built-ground.js`, `templates/popup-3d/harness.js`, and `templates/popup-3d/scene.js` from [xikhar/papercraft](https://github.com/xikhar/papercraft) (MIT, © 2026 Shikhar), pinned to three.js r187 the way the skill’s import map is.
- One page that says this world is that upstream countryside worked example, not a scene authored for this demo.
- The world loads flat (`autoOpen: false`). One Play control calls the harness `setOpen(true)` so the cards rise on their hinges, nearest first, with the kit’s flap spring. The same control folds them flat again.
- Drag on the picture, plus tilt buttons, move the harness camera inside the limits it already ships (yaw about ±12°, pitch 40–55°). That is a tilt of the macro lens, not a free orbit. The example fills the ground for that look, and a wider orbit would show the page edge.
- A time slider from dawn to night. It calls the harness `mixMood` across the published moods only: dawn is `night` lifted toward `day` (the kit has no separate dawn preset), then day, golden, dusk, and night. The example’s `life.setNight` follows the same scrub (butterflies, birds, smoke). The slider starts on day, the light the example was built for.
- Sound uses the harness `PaperSound` (paper flaps, and footsteps if he walks). It starts muted. A toggle calls `setMuted`. Turning it on before Play is what makes the rise audible.
- Arrow keys / WASD still walk the example’s gardener, because that is part of the upstream scene (`play: true`). The page says so. It is not required to see the fold.
- MIT credit and a copy of the upstream license notice in the app.

## Out of scope

- A new world designed with the skill. The skill tells an agent to replace the countryside scene; this demo plays the published one and labels it.
- Felt-piano music (`paper-music.js` is in the kit and is not started).
- A 360° orbit, a hero editor, image generation, `capture.py`, or any server.
- Edits outside `apps/papercraft/`, including `tracking/seen-bookmarks.json`.

## Stack

- Bun runs the scripts. No runtime npm dependencies: three.js r187 is vendored as `vendor/three.module.js` (the single ESM build the skill loads from the CDN) so `bun install` has nothing to age-gate and the page does not call a CDN.
- `bun run build` copies the static page into `apps/papercraft/dist/`. Every script and the import map use relative URLs (`./vendor/three.module.js`, `./src/...`), which is the `base: './'` equivalent for a page with no bundler. GitHub Pages serves `dist/` at `/tech-demos/papercraft/`.
- `bun run dev` and `bun run preview` serve the source tree or `dist/` with `Bun.serve` on `0.0.0.0`.

## UX

- First paint is a paper-coloured loading line (“Printing the cards…”) while the example builds its prints. On failure, that line becomes the error. There is no key field.
- When the module is ready the ground is visible and the cards are flat. One centered Play button is the only thing he has to press. Sound sits beside it, off.
- Play dismisses the center card immediately so the rise is unobstructed, and leaves a bottom strip: Play / Fold flat, the time slider with the current stop name (Dawn, Day, Golden hour, Dusk, Night), Sound, and tilt buttons. A short line says to drag the picture to tilt, and that arrows walk the gardener.
- A credit stays in the corner: upstream countryside example, Shikhar, MIT, and that dawn is a blend of the kit’s night and day lights.
- Empty state does not apply. The world is the content.

## File structure

- `apps/papercraft/PLAN.md` — this plan.
- `apps/papercraft/demo.json`
- `apps/papercraft/package.json`, `bunfig.toml` (same `minimumReleaseAge` as the repo root)
- `apps/papercraft/papercraft-LICENSE.txt` — upstream MIT notice
- `apps/papercraft/index.html` — page, import map, loading shell
- `apps/papercraft/src/boot.js` — paints loading, then imports the scene
- `apps/papercraft/src/ui.js` — play, tilt, time scrub, mute
- `apps/papercraft/src/scene.js` — upstream scene; `autoOpen: false`; exposes `H` and `H.life`
- `apps/papercraft/src/harness.js` — upstream harness; exposes `H.sound` and starts it muted
- `apps/papercraft/src/papercraft/lib/*` — upstream kit, unchanged
- `apps/papercraft/src/papercraft/examples/countryside.js`, `built-ground.js` — unchanged
- `apps/papercraft/vendor/three.module.js` — three r187
- `apps/papercraft/scripts/build.js`, `scripts/serve.js`

## Tasks

1. Vendor the kit, the example scene, the harness, three r187, and the MIT notice.
   - Acceptance: the files match upstream except the two shell edits below. `papercraft-LICENSE.txt` contains the copyright and permission notice.
   - Dependencies: none.

2. Shell edits so the page can drive the example without rewriting it.
   - What: `createHarness({ ..., autoOpen: false })`, `export { H }`, `H.life = life`, and in the harness `sound.setMuted(true); H.sound = sound` after `new PaperSound`.
   - Acceptance: on load the cards stay flat; `H.setOpen(true)` raises them; `H.mixMood` and `H.sound.setMuted` exist after `H.start()`.
   - Dependencies: task 1.

3. Page and controls.
   - What: loading line, one Play button, tilt (drag already in the harness, plus buttons within yaw ±12° and pitch 40–55°), time slider, sound toggle defaulting off, credit copy that names the upstream example and the dawn blend.
   - Acceptance: one press of Play starts the rise; the slider moves light from the dawn blend to night; sound stays silent until the toggle is on; the page does not say this world was authored here, and does not claim a free orbit or a dawn preset.
   - Dependencies: task 2.

4. Bun build to `dist/` with relative URLs.
   - Acceptance: `bun install` and `bun run build` create `dist/index.html` and the same relative modules. Opening `dist/` needs no server-side routing and no absolute `/assets` paths.
   - Dependencies: task 3.

5. Play it in a browser: load, Play, watch the rise, tilt, scrub to night, toggle sound, and confirm a refresh starts muted and flat again.
   - Acceptance: the fold, the light change, and the mute state are visible. Screenshot and video of that running built page go on the PR.
   - Dependencies: task 4.

## Risks

- The example prints a dense world on the main thread before the first frame. The loading line covers that wait. If WebGL is missing, the boot catch shows the error instead of a blank page.
- An absolute script URL would break under `/tech-demos/papercraft/`. The import map and every script src stay relative.
- `unlock()` sets the audio gain without looking at `muted`. Flaps still check `this.muted`, so starting muted keeps the rise silent even after a drag unlocks the context. The toggle calls `unlock()` inside the click, then `setMuted(false)`, so a rise after that is audible.
- Calling `mixMood` marks the light as mixed. Folding flat uses `setOpen`, not `restart`, so a scrubbed time of day stays put.
- A wider camera than the harness clamps would show unfilled ground and edge-on crosses. The buttons use the same clamps as the drag handler.

## demo.json (draft)

- title: Papercraft
- description: Press play and the countryside pop-up folds up out of the ground. Tilt the lens, scrub the light from dawn to night, and turn on the paper sound.
- date: 2026-11-30
- sourceUrl: https://github.com/xikhar/papercraft
