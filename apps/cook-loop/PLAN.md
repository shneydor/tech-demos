# Cook Loop

## Goal

A visitor opens the gallery card and, in one sitting, sees how the Cook skill actually runs: one intake, then build, stills, fresh-context critics, and a fix, repeated against a numeric bar. Done means they can scrub a real four-round teaching run, with the original reference beside each still, each critic's notes and scores, the measured color gap, and the stop check. The stretch bar stays unmet: the last light median is 99.5. The stills were not approved, and no final export was started. Nothing on the page pretends a check was run, and anything that is not a real critic is labeled.

## In scope

- The eight stages from `SKILL.md`, in order: Intake, Target, Bar, Rules, Time, Loop, Gate, Ship. Copy on the page follows the skill and its `references/` notes, including the stills rubric, the critic prompt, the median, the 10-point disagreement rule, calibration, measured versus eyeballed, and the stop check.
- One original still, drawn in code for this run (no third-party image). Frozen as `cook/refs/R01.png`. One shot, S01, in `cook/SHOTS.md`.
- A small web component that recreates that still. Four rounds. Each round is its own markup, captured as a still, compared with the skill's side-by-side script (reference left, render right), and checked with the skill's color script (resize adapted from 16:9 to 3:4).
- At least two fresh-context critics per round. They receive only the side-by-side image and the stills rubric from `references/loop-and-critics.md`. A second model is used when the tool allows it. If a dimension differs by more than 10 points, a third critic is added. The median per dimension is the score. The builder's own score is logged and does not decide.
- Calibration offset stays "none yet" unless a person gives an estimate during this build. There is no invented offset.
- The page scrubs rounds, shows reference beside the still, lists each critic, shows measured saturation and brightness deltas, and shows why the stop check does not pass.
- Links to the Cook repo, the Athenaion example, and the source bookmark.

## Out of scope

- An 8 hour floor, a 99.9 finish, or a final video of the harbor. This is a small job with a hard cap of 4 rounds. Capped jobs have no floor. The final export is not started, because the skill waits for a person to approve the stills.
- Motion scoring. The stills critic prompt has no motion line. Motion is not invented.
- A three.js world, external textures, or sound.
- Servers, accounts, API keys, and any committed secret.
- Changes outside `apps/cook-loop/` except the approved bookmark in `tracking/seen-bookmarks.json`.

## Stack

- Bun. `bunfig.toml` in this app sets `minimumReleaseAge = 259200`, matching the repo root.
- Vite, React, TypeScript. `bun run build` is `tsc -b && vite build`. Vite `base: './'` writes relative asset URLs into `apps/cook-loop/dist` for `https://shneydor.github.io/tech-demos/cook-loop/`.
- No UI kit. Layout is hand-written CSS so the page does not borrow the skill's banned look (purple gradients, beige fields, eyebrow labels, padded 01 counters).
- Critics run as fresh agents during the build. Their words and numbers are copied into `cook/ROUNDS.md` and `src/data/run.ts`. The shipped page does not call a model.

## UX

- First screen: what Cook is, the three source links, the eight stages as buttons, and the teaching-run compare (reference beside the selected round).
- Main interaction: choose a stage to read the rule, and scrub rounds (buttons, keyboard arrows, or play) to watch the still and the scores change. A "first and last" layout puts round 1 and the last round next to the reference.
- Critic notes sit with the selected round. Each card names the model, the five raw scores, and the three gaps. The median is labeled eyeballed. The builder's own score is behind a disclosure labeled as logged and not decisive.
- Measured color deltas are labeled measured. Anything not run is the words "not measured" or "not checked".
- Empty state: if the ledger has no rounds, the page says so and does not draw score bars.
- No error banner is required. The page has no network calls and no key field.
- Desktop is the primary layout. Below 980px the score column stacks under the stills, and the stage rail scrolls sideways. Stills keep a 3:4 frame and shrink to the column.

## File structure

- `PLAN.md`, `demo.json`, `bunfig.toml`, `package.json`, `bun.lock`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `.gitignore`
- `public/favicon.svg`, `public/stills/*.png` (the files the page shows)
- `scripts/side-by-side.mjs` (the skill's script, used to build compare images), `scripts/color_check.py`, `scripts/capture.mjs`
- `cook/BRIEF.md`, `cook/SHOTS.md`, `cook/ROUNDS.md`, `cook/refs/R01.png`, `cook/stills/rNN/S01.png`, `cook/compare/rNN/S01.jpg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/stills.css`, `src/stills.tsx`, `src/vite-env.d.ts`
- `src/data/stages.ts`, `src/data/run.ts`
- `src/lib/score.ts`, `src/lib/score.test.ts`

## Tasks

1. Scaffold the Vite React TS app with relative `base`, `demo.json`, and `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Depends on: none.

2. Write `cook/BRIEF.md` and `cook/SHOTS.md`. Draw the reference in `src/stills.tsx`, screenshot it, and freeze `cook/refs/R01.png`.
   - Acceptance: the reference PNG is an original 360 by 480 still with no text, and the shot list names camera, framing, and what to take from it.
   - Depends on: task 1.

3. Build round 1 of the component, capture `cook/stills/r01/S01.png`, run side-by-side and the color check, then score with at least two fresh critics.
   - Acceptance: `cook/ROUNDS.md` has round 1 with raw critic lines, a median, a calibration line of "none yet", measured color deltas, and the builder's own score marked as not decisive. Gaps quoted from the critics name the next focus.
   - Depends on: task 2.

4. Run rounds 2, 3, and 4. Each round changes the component to address the open focus, then repeats capture, compare, color check, and critics.
   - Acceptance: four stills exist, each later still is a response to the previous round's weakest dimension, and any dimension whose critics differ by more than 10 has a third critic. The stop check is logged and does not pass on the bar.
   - Depends on: task 3.

5. Build the explainer: stage buttons, round scrubber, side-by-side stills, critic notes, score chart, measured line, stop check.
   - Acceptance: a person can move from round 1 to round 4 and see the still, the median, and that critic's gaps change together. Stage copy matches the skill. The page states the hard cap and that the 99.9 bar was not met.
   - Depends on: task 4.

6. Add unit tests for the median, the calibration offset, the 10-point third-critic rule, and the stop check.
   - Acceptance: `bun test` passes, including a check that this run's logged medians match the critic numbers and that the stop check fails.
   - Depends on: task 4. Can land beside task 5.

7. Add the bookmark to `tracking/seen-bookmarks.json` as approved, then verify in a browser.
   - Acceptance: the entry uses id `2127832364164505688`, slug `cook-loop`, and the bookmark URL. Desktop and a narrow viewport both show the compare and the critic notes without clipped type. `bun run build` still emits relative URLs.
   - Depends on: task 5.

## Risks

- Absolute asset paths would break the page under `/tech-demos/cook-loop/`. Mitigation: Vite `base: './'` and `import.meta.env.BASE_URL` for stills.
- Critics that cannot see the image would tempt invented scores. Mitigation: if a reviewer cannot see the file, that voice is dropped or the round is marked self-scored. Numbers are copied from what the reviewer wrote.
- A near-copy of the reference could be presented as "99.9". Mitigation: the stop check uses the critic median against 99.9, and the page reports the cap, not a ship.
- The side-by-side script letterboxes into 16:9 by default. Mitigation: call it with `--aspect 3:4 --height 480` so the cells match the still.
- The color script's sample resize is 256 by 144. Mitigation: use 192 by 256 for this 3:4 still and say so next to the measured numbers.

## demo.json (draft)

- `title`: Cook Loop
- `description`: Scrub four rounds of a Cook run: each still beside the original reference, with the fresh critics' notes and the measured color gap. The 99.9 bar stays unmet because the run is capped.
- `date`: 2026-12-16
- `sourceUrl`: https://x.com/OhadZa/status/2127832364164505688
