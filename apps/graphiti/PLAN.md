# Graphiti

## Goal

Nir opens the gallery card for Graphiti and presses one button, Play the story. Episodes about a fictional kitchen company, Halden Goods, arrive one by one. Facts are edges with validity windows. When a later episode contradicts an old fact, that edge turns grey and keeps an end date; it is not deleted. A time slider shows what was true on any date, and preset questions answer as of now or as of the slider date, listing the valid facts and the invalidated ones that were filtered out. Done means the built page plays at `/tech-demos/graphiti/` with no server and no API key.

## In scope

- A client-only replay of six authored episodes: founding, a price change, a role change, a shipping policy with a stated end date, a discontinued product, and a second price change.
- Graphiti's edge model, labeled on the page as a recreation. Each fact is an `EntityEdge`: `name`, `fact`, `source_node_uuid`, `target_node_uuid`, `episodes`, `valid_at`, `invalid_at`, `created_at`, `expired_at`, `reference_time`, `group_id`. Entities are `EntityNode`s. Episodes are `EpisodicNode`s (`source: text`, `content`, `valid_at`, `created_at`).
- Contradiction rule copied from Graphiti's `resolve_edge_contradictions`: when a new fact contradicts an older one and starts later, the old edge's `invalid_at` becomes the new edge's `valid_at`, and `expired_at` becomes the ingestion time of the episode that taught the graph about the change. The old edge stays.
- A stated end date (free shipping ends 31 Dec 2024) is `invalid_at` on the old fact. The replacement (flat $8) uses the effective date as `valid_at`, so it is not yet true on the day the note is read. This matches Graphiti's distinction between an explicit end and a soft plan.
- Event-time query: a fact is valid at T when `valid_at <= T` and (`invalid_at` is null or `invalid_at > T`). The page only applies an `invalid_at` after the episode that set it has been played, so the graph's knowledge grows with the story.
- Preset questions: who is CEO, what the Kettle No. 1 costs, what shipping costs, which kettles Halden sells. Each answer splits into valid facts and invalidated facts filtered out, plus a not-yet-true row when a fact's window has not opened.
- Clicking a fact shows both timelines and the source episode. Clicking an episode highlights the edges it produced.
- A visible banner that this is a recreation: episodes were not passed through Graphiti's `add_episode`, because this environment has no LLM API key and no graph database.

## Out of scope

- Running Graphiti, an LLM, FalkorDB, Neo4j, or Relate on GitHub Pages or in the browser.
- A live extraction pipeline, embeddings, hybrid search, or a free-text question box that pretends to call a model.
- A server, an API key field, or any committed secret.
- Edits outside `apps/graphiti/`. Root config, CI, the gallery generator, `AGENTS.md`, `skills/`, and `tracking/` stay untouched.

## Why this is a recreation

Checked before planning: the VM has Python 3.12 and no `OPENAI_API_KEY` (or Anthropic, Gemini, or Groq key), and no Docker. Graphiti's README requires an LLM with structured output plus Neo4j, FalkorDB, Neptune, or embedded Relate. `add_episode` cannot extract entities or decide contradictions without that LLM. Smaller local models are called out by the project as a source of bad schemas. The page therefore does not claim to show Graphiti output. The timestamps follow the published edge fields and the contradiction function in `graphiti_core/utils/maintenance/edge_operations.py`.

## Stack

- Bun. `apps/graphiti/bunfig.toml` sets `[install] minimumReleaseAge = 259200`, matching the repo root. Install from `apps/graphiti` so Bun walks up to the root config as well.
- Vite + React + TypeScript. `base: './'` so `bun run build` writes `apps/graphiti/dist` with relative asset URLs for `/tech-demos/graphiti/`.
- Tailwind CSS 4 and a small shadcn-style set: button, card, badge.
- No graph library. Six entities have a fixed layout and the edges are SVG curves, so the story reads the same way every time.

`bun run build` is `tsc -b && vite build`. The story is a TypeScript module the client imports. Playing the demo does not run Python.

## UX

- First screen: the company name, the recreation banner, an empty graph, and one primary button, "Play the story". The query panel says there are no facts yet. No API key and no setup.
- Play reveals the six episodes about 2.6 seconds apart. The slider jumps to each episode's document date. New edges draw in. Superseded edges turn grey, dashed, and show an end date. A fact whose window has not opened yet is drawn dotted.
- After the last episode, the slider moves to now (30 Nov 2026). The default question, "What does the Kettle No. 1 cost?", then shows no valid fact and two invalidated prices that were filtered out.
- The slider can be dragged at any time. Dragging pauses playback. "As of now" returns the slider to 30 Nov 2026. "Replay the story" clears the graph and plays again.
- Query chips switch the question. Results use the slider date: "as of now" or "as of <date>".
- Empty answer after the story has started: a sentence that nothing valid matches, with the filtered facts still listed. A missing story field cannot happen; the data is compiled in.
- Footer links to the Graphiti repository and names the Apache-2.0 license.

## File structure

- `PLAN.md`, `demo.json`, `bunfig.toml`, `package.json`, `bun.lock`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `components.json`, `.gitignore`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/data/story.ts` — episodes, entities, edges, and preset questions
- `src/lib/utils.ts`, `src/lib/temporal.ts`, `src/lib/format.ts`
- `src/components/ui/{button,card,badge}.tsx`
- `src/components/{FactGraph,EpisodeFeed,QueryPanel,TimeSlider,FactDetail}.tsx`

## Tasks

1. Write the Halden Goods story in Graphiti's edge shape, including contradiction timestamps.
   - Acceptance: each superseded fact has `invalid_at` equal to the replacement's `valid_at` (or the stated end, for shipping and the discontinuation), a non-null `expired_at`, and a non-empty `episodes` list. The founding edge has `invalid_at: null`.
   - Dependencies: none.
2. Scaffold the Vite React TS app with relative `base`, `demo.json`, and `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative (`./`).
   - Dependencies: none. Can proceed once this plan file exists.
3. Playback, graph, slider, query, and fact detail.
   - Acceptance: before play, the graph has no edges and the button reads "Play the story". After the price episode is revealed at 20 May 2024, the $89 edge is grey with that end date and the $110 edge is valid. As of now, the Kettle No. 1 price question lists no valid fact and lists both prices as filtered out. Clicking a fact shows its source episode.
   - Dependencies: tasks 1 and 2.
4. Play the built files under a `/tech-demos/graphiti/` subpath, including a full story run and a slider scrub.
   - Acceptance: assets load from the subpath; replay returns to an empty graph; scrubbing to 1 Apr 2024 shows Maya as CEO and the $89 price as valid.
   - Dependencies: task 3.

## Risks

- A visitor could think the page ran Graphiti. Mitigation: a persistent banner says it is a recreation and why.
- Absolute asset paths would 404 under `/tech-demos/graphiti/`. Mitigation: Vite `base: './'`.
- Treating `invalid_at` as inclusive would leave a gap or a double answer on the change date. Mitigation: valid means `invalid_at > T`, so on the change instant the old fact is already over and the new one counts.
- Showing a future `invalid_at` before the episode that stated it would spoil the story. Mitigation: playback hides an end date until that episode has arrived.
- Crowded edge labels. Mitigation: short labels on the curves, and a row under the picture for every fact with its end date in HTML so it stays readable when the drawing is small. Adjust positions after a browser pass.

## demo.json (draft)

- `title`: Graphiti
- `description`: Facts about a fictional company expire instead of disappearing. Press Play the story, then ask what was true on any date.
- `date`: 2026-11-30
- `sourceUrl`: https://github.com/getzep/graphiti
