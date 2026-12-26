# Golden Hour Skate Park

## Goal

A gallery visitor opens the page, presses one button, and is skating a sunset plaza within a few seconds. In under a minute they can roll off a launch ramp, land a kickflip, lock onto a rail, and see the combo bank into a score. It works with a keyboard or with on-screen buttons on a phone. "Done" is one card in the gallery that opens a complete two-minute score run with no install, account, or key.

The idea comes from Higgsfield's post about a skateboarding game made with Claude Opus 5.6 and Higgsfield MCP (Three.js and WebGPU). This is an original game that uses seven assets generated through the same MCP.

## In scope

- All seven Higgsfield assets in the 3D scene: rider, skateboard, boombox, concrete, graffiti, sunset sky, and deck art.
- A plaza with 2 launch ramps, a central funbox with a hubba ledge, a flat rail, a down rail beside a stair set, quarter pipes at both ends, and 6 floating Golden Decks. Two low ledges at the sides also grind, and one holds the boombox.
- Fixed-step arcade physics: push, brake, carve, powerslide, slope launches, gravity, quarter-pipe air that returns to the ramp, and automatic rail snap with sparks.
- Tricks: ollie, kickflip, heelflip, 360 shuvit, melon grab, spins in steps of 180, grinds, boardslides, and manuals.
- Combos: points times the number of different links. The combo banks when its timer runs out after a clean landing, and a bail drops it.
- Two modes: a 2-minute score run and free skate. The best score for each is kept in `localStorage`.
- Procedural Web Audio for wheels, pop, landing, grind, chimes, and a lo-fi beat. It starts on the first press, and sound and beat can each be switched off.
- HUD with score, best, combo, trick callout, speed, timer, balance meter, controls sheet, sound buttons, and a credit linking to the bookmark.
- Touch buttons on phones and tablets.

## Out of scope

- A server, an account, online leaderboards, or an API key.
- WebGPU. `WebGLRenderer` covers every browser that opens the gallery, including headless Chromium, and nothing in the scene needs compute.
- A real character rig, ragdoll, or arm animation. The rider model has both hands in his pockets, so the melon grab is shown as a tuck.
- Level editor, multiplayer, or character selection.

## Stack

- Bun, Vite, TypeScript, and Three.js. Fonts are bundled from Fontsource. There is no UI framework, because the HUD is a handful of nodes updated from the game loop.
- `bun run build` runs `tsc --noEmit` and then Vite with `base: './'`, and writes static files to `dist/`.
- Files in `public/assets/` are fetched through `./assets/...`, so they resolve under `/tech-demos/skate-park/`.

## Asset handling

- The three GLBs ship untouched and are measured with `Box3` at load. The rider is scaled to 1.75 units tall including the board.
- The rider stands side-on, and the board under him sits about 14 degrees off axis. Loading straightens the board to the direction of travel.
- The board, trucks, and wheels are separate mesh islands inside `skater.glb`. Loading splits them from the rider, so the board can flip under his feet.
- The rider has no rig. Loading adds nine bones weighted by height, and two-bone IK keeps the feet on the board while the knees bend.
- The four PNGs (29 MB) become WebP, under 1 MB in total. The deck art is cropped to the deck itself.

## UX

- First screen: the camera circles the park behind the title, a mode choice, the start button, and a card with the deck art and a spinning board.
- Main interaction: skate, pop, trick, land. A trick key pressed on the ground pops a small ollie first, so one press is enough.
- Loading shows progress. A failed download shows the reason and a retry button. Hiding the tab pauses the game.
- On touch the skater keeps rolling by himself, so the left thumb only has to steer.

## File structure

```
apps/skate-park/
  PLAN.md  demo.json  package.json  bun.lock  bunfig.toml
  index.html  vite.config.ts  tsconfig.json  .gitignore
  public/favicon.svg
  public/assets/       three GLBs and four WebP textures
  src/main.ts          boot, fixed-step loop, screen flow
  src/styles.css
  src/game/park.ts     layout data and ground sampling
  src/game/rails.ts    rail snap math
  src/game/tricks.ts   trick table and combo scoring
  src/game/physics.ts  skater simulation, no rendering
  src/game/session.ts  score, best, timer, modes
  src/game/*.test.ts
  src/render/          asset loading, world, sky, rider rig and poses, effects, camera
  src/audio.ts  src/input.ts  src/hud.ts
```

`tracking/seen-bookmarks.json` gains the bookmark `2136478641848463818` under `approved`, as the task asks.

## Tasks

1. **Assets.** Download, optimize, and commit. Accept when the four textures total under 1.5 MB and the GLBs are byte-identical to the source. No dependencies.
2. **Simulation.** Park data, physics, rails, tricks, combo, and session. Accept when `bun test` covers launches, landings, bails, rail snap, combo banking, and the timer. No dependencies.
3. **Scene.** Park meshes, sky, light, rider, and collectibles. Accept when all seven assets are visible and the rider stands on the ground facing his direction of travel. Depends on 1 and 2.
4. **Playable loop.** Input, camera, HUD, modes, and touch. Accept when a full run can be started, scored, finished, and restarted. Depends on 3.
5. **Sound and effects.** Accept when audio starts only after a press, mutes, and sparks follow the grind. Depends on 4.
6. **Verification.** Accept when the built app runs from a `/tech-demos/skate-park/` subpath with no console errors, loads all seven assets, and scores from real key presses. Depends on 5.

## Risks

- Absolute asset paths would break on Pages. Paths are relative, and the build is tested from the subpath.
- The GLBs are 9.4 MB together. The loading bar covers that wait.
- Slow GPUs: pixel ratio is capped and steps down when frames run long.
- The generated `skateboard.glb` has wheels on both faces. It is only used as a spinning pickup, where this is hard to notice.

## demo.json

- `title`: Golden Hour Skate Park
- `description`: A playable 3D skateboarding game in the browser. Ollie, flip, and grind around a sunset plaza, chain tricks into combos, and chase a two-minute high score. Models and textures were made with Higgsfield MCP.
- `date`: 2026-12-26
- `sourceUrl`: https://x.com/higgsfield_ai/status/2136478641848463818
