# Superglass

## Goal

A gallery visitor opens one card and, in a minute, sees Roy Osherove’s Superglass editor drawing an AI software factory: the same diagram flat and as stacked 3D layers, stepped as a presentation, run as a load simulation, and changed live by a scripted sequence of agent edits with the JSON patch beside the picture. Done means the page plays from GitHub Pages with no server, credits Superglass and the bookmark, and labels the edits as a replay.

## Research (checked 2026-12-16, not guessed)

Source bookmark: https://x.com/RoyOsherove/status/2133273257134436530. Product: https://superglass.dev/. Code: https://github.com/royosherove/superglass (MIT, `LICENSE`). This demo pins commit `7944c3e7f90f4c391664efc86ce65f9c30d088dc` (package version 0.5.0).

Superglass is a Vite + React app plus a local Node server (Node 22.12+). The browser editor does not need that server: `startRemoteSync` does nothing on plain static hosting, and `boot()` reads `?sample=`, `?mode=2d|3d`, `?ui=0`, `?app=factory`, `?view=`, and `?present=1` before the first paint. Diagrams are JSON. The agent vocabulary is `applyOps` in `src/api/ops.ts` (the same operations the CLI, MCP server, and HTTP API send). The built-in example `ai-software-factory` (`src/samples/softwareFactory.ts`) is four layers — People and channels, Agents, Models and context, Delivery — with the scenario “A chat message becomes a release” (`s_release`).

The npm package `@inceptionstack/superglass` ships the built app and the server, not an importable component library. This demo depends on the git repo and imports the client source (`boot`, `App`, `SceneCanvas` via `App`, `applyOps`, `loadSample`, the factory run store, presentation, and the camera). The server, CLI, and MCP trees are never started and are not part of the page.

## In scope

- Open on the real “AI software factory” sample, chrome of the host app hidden (`?ui=0`), classic shell, dark theme, 2D.
- Buttons: 2D, stacked 3D (iso, then zoom to fit), presentation (story view, scenario `s_release`, `startPresenting`, next and previous step), load simulation (simulate view, part `load`, play and pause), scripted replay, reset.
- Scripted replay reloads the sample, then applies four real `applyOps` batches: add an Oversight layer, add a “Release owner” (`human-in-the-loop`), connect the pull request to that person, connect that person to production. The patch JSON is shown beside the canvas. A banner says it is a scripted replay, not a live agent.
- At rest the side panel shows a short JSON summary of the open document (name, layers, counts) and says a diagram is one `.superglass.json` file.
- Credits and links: https://superglass.dev/, https://github.com/royosherove/superglass, and the bookmark.
- Desktop layout first. On a narrow window the JSON panel stacks under the stage and the buttons wrap.

## Out of scope

- The local server, CLI, MCP server, chat with a coding agent, export (SVG, PPTX, PDF, video, glTF), shape packs installed at runtime, and voice.
- A live model call. The edits are a fixed script.
- Any other app, and root config other than `tracking/seen-bookmarks.json` (the task asks for that file).

## Stack

- Bun. `apps/superglass/bunfig.toml` sets `minimumReleaseAge = 259200`, matching the repo root. `bun install` is run from this app so Bun walks up to the root config as well.
- Vite + React + TypeScript. The Superglass client is the git dependency `superglass` at the pinned commit. Vite aliases `@sg` to `node_modules/superglass/src` and defines `__APP_VERSION__`. `optimizeDeps.exclude` keeps `import.meta.glob` of `builtin/` (shape packs and icon sets) as source, which is how the real app loads artwork with no server.
- `bun run build` is `tsc --noEmit && vite build`. Vite `base: './'`. Output is `apps/superglass/dist` for `https://shneydor.github.io/tech-demos/superglass/`.

## UX

- First screen: the factory in 2D, fitted, with the title, credits, a status line, and the JSON summary.
- Main interactions are the buttons above. Empty: the sample always loads, so there is no blank diagram. If a patch is refused, the replay stops and the panel shows the error from `applyOps`. If the stage camera is not up yet, fit is skipped until it is.
- No API key.

## File structure

- `PLAN.md`, `demo.json`, `bunfig.toml`, `package.json`, `bun.lock`, `.gitignore`, `index.html`, `vite.config.ts`, `tsconfig.json`, `public/favicon.svg`
- `src/main.tsx`, `src/prepare.ts`, `src/App.tsx`, `src/styles.css`, `src/sg.d.ts`, `src/vite-env.d.ts`
- `src/lib/replay.ts`, `src/lib/documentJson.ts`, `src/lib/stageActions.ts`
- `tracking/seen-bookmarks.json` (approved entry for this bookmark)

## Tasks

1. Scaffold the Vite app, git dependency, relative `base`, and `demo.json`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Depends on: none.
2. Boot the real editor on `ai-software-factory` with the host chrome hidden, and frame it with this demo’s header, status, and JSON panel.
   - Acceptance: the canvas shows the factory’s layers and shapes; the panel names the document and lists the four layers.
   - Depends on: 1.
3. Wire 2D, 3D, presentation steps, and load simulation to the real stores and commands.
   - Acceptance: 2D and 3D change `viewMode`; Present steps the release story; Simulate plays a load run; Pause stops it.
   - Depends on: 2.
4. Play the four JSON patches through `applyOps` and label the sequence as a scripted replay.
   - Acceptance: each step changes the diagram and shows that step’s patch; the banner says it is not a live agent; Reset returns to the sample.
   - Depends on: 2.
5. Record the bookmark as approved.
   - Acceptance: `tracking/seen-bookmarks.json` lists id `2133273257134436530` with slug `superglass` under `approved`.
   - Depends on: none.

## Risks

- Absolute asset paths would break under `/tech-demos/superglass/`. Mitigation: Vite `base: './'`.
- A fetch to the local Superglass server would fail on Pages. Mitigation: do not set `?doc=`, and do not start the server. The client already no-ops remote sync in that case.
- `import.meta.glob` of artwork must be compiled by Vite, not prebundled. Mitigation: alias the source and exclude it from `optimizeDeps`.
- `applyOps` refuses a bad id or a second replay that reuses ids. Mitigation: every replay reloads the sample first; a refusal is shown and the sequence stops.
- Presentation asks the browser for fullscreen. If the browser refuses, the steps still run in the window (Superglass already does this).
- The client bundle includes the shipped icon sets. That is the real editor’s artwork, and the build allows a large chunk.

## demo.json (draft)

- title: Superglass
- description: An AI software factory in Roy Osherove’s Superglass editor: flip the same diagram from a flat plan to stacked 3D layers, step the story, simulate load, and watch a scripted replay of agent edits land as JSON patches.
- date: 2026-12-16
- sourceUrl: https://x.com/RoyOsherove/status/2133273257134436530
