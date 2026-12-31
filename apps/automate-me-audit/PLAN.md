# Automate-Me Audit

## Goal

For anyone who suspects a chunk of their week could be handed to an AI agent, and wants to pick the right chunk first. List your recurring tasks, see an open rubric score each one, drag anything the rubric got wrong, and leave with an agent blueprint per task and a "this week / this month / later" plan. Done in the gallery means: one card, one click, the example week loads in one more click, and every step works with no server, account or model call.

The method comes from Greg Isenberg's 10-image carousel, "how to automate your own job with ai agents before your company does": https://x.com/gregisenberg/status/2137555778240499999. This is an unofficial demo.

## What each slide says

All ten images were readable. Quotes are from the slides.

| Slide | What it says | Where it lands in the demo |
| --- | --- | --- |
| 1 | Title: "how to automate your own job before your company does". "a job is a list of tasks. whoever automates them gets the time back." | Framing of the first screen |
| 2 | Step 1: "write down everything you do this week, in 15-minute blocks". Shows a `my-week.txt` log. "one week is enough. most people have never seen theirs." | Tasks: hours step in 0.25 h |
| 3 | Step 2: "paste the week into an ai with this prompt". The prompt sorts tasks into three piles: "an agent could do this alone", "an agent could draft it, and I check", "only I can do this", with hours and a reason for each. "Be honest. Do not flatter me." | Scores: a fixed rubric does the sorting instead of a model, and shows the reason |
| 4 | Step 3: "you get your week back in three piles". Example 40-hour week: 11 h agent alone, 14 h agent drafts and you check, 15 h only you. | Map: the three piles, plus an "ignore" quadrant |
| 5 | Step 4: "start with the task in pile one that you repeat the most". "the most repeated task is the one an agent learns fastest." | Frequency raises both scores; Plan starts with one "automate now" task |
| 6 | Step 5: "let the agent interview you and write its own job". One question at a time, 10 at most, then `job.md`: mission, steps, reads, not allowed, needs my ok. | Agents: the blueprint fields and the opening of the agent prompt |
| 7 | Step 6: "give it three examples so it knows what good looks like". `good.md`: your best one, another good in a different way, a bad one and why. | Agents: `good.md` file |
| 8 | Step 7: "add a judge so you only see its best work". Scores 1 to 5 against `good.md`; 3 or less goes back with fixes, 4 or 5 reaches you. | Agents: `judge.md` file |
| 9 | Step 8: "run it beside your real work for a week, and fix it like this": wrong, why, rule, then add the rule to `lessons.md`. "by friday it makes each mistake once." | Agents: `lessons.md` file; Plan adds one agent per week |
| 10 | "the same 40-hour week, before and after": 40 hours, 15 of them only yours. "decide what the other 25 hours are for before someone else does." | Plan: before/after hour grid |

### What is ours, not the carousel's

The carousel has no numeric scoring, no "ignore" pile, no trigger field and no month plan. The rubric weights, thresholds, hours-saved estimate, blueprint templates and roadmap rule were made up for this demo, and the UI says so.

## In scope

1. **Task inventory.** Add, edit, delete tasks: name, hours/week, frequency, inputs, tools, judgment (1-5), rule-based (1-5). Quick-add templates. "Solutions Architect / Forward Deployed Engineer week" sample set, labeled as example data.
2. **Scoring.** Deterministic readiness and value scores, with the full rubric and every task's points on screen.
3. **Quadrant map.** Automate now / assist with AI / keep human / ignore. Drag to re-classify, with keyboard and dropdown equivalents, and a way back to the rubric's answer.
4. **Agent blueprint per task.** Trigger, inputs, steps, tools, not allowed, human checkpoint, and a copyable agent prompt, plus `judge.md`, `good.md` and `lessons.md`. Rule-based templates, no LLM calls.
5. **Roadmap.** This week / this month / later, ordered by value, with total hours/week reclaimable labeled as an estimate.
6. **Export and persistence.** Copy or download Markdown. State kept in `localStorage`.
7. **Footer.** Credit to Greg Isenberg's post; unofficial demo.
8. **Tests.** Scoring rubric, quadrant assignment, roadmap ordering, Markdown export (plus blueprints and storage).

## Out of scope

- Calling any model, running any agent, or connecting to any tool.
- Calendar or inbox import, accounts, sync, sharing links.
- Measured time savings. Every reclaimed hour is an estimate from the rubric.

## Rubric

Readiness, 0-100 points:

| Part | Max | Rule |
| --- | --- | --- |
| Follows rules | 45 | (rule-based - 1) / 4 x 45 |
| Needs little judgment | 35 | (5 - judgment) / 4 x 35 |
| Repeats often | 10 | daily 10, few times a week 8, weekly 6, every two weeks 4, on demand 3, monthly 2 |
| Inputs are named | 5 | 5 if filled in |
| Tools are named | 5 | 5 if filled in |

- Hours saved per week = hours/week x readiness %. Below 30 readiness it counts as 0, so a big judgment-heavy task can't look valuable to automate.
- Value = hours saved x frequency weight (daily 1.5, few times a week 1.25, weekly 1, on demand 0.9, every two weeks 0.8, monthly 0.6).

| | Readiness under 65 | Readiness 65 or more |
| --- | --- | --- |
| Value 1 or more | Assist with AI | Automate now |
| Value under 1 | Keep human | Ignore (for now) |

Roadmap: this week is the single highest-value "automate now" task (or the top "assist" task if there are none), because the carousel starts with one and runs it beside real work for a week. This month is the next three by value. Later is the rest by value. Keep human and ignore stay off the plan.

## Stack

- Bun, Vite, React, TypeScript, plain CSS. Same pinned versions as sibling demos. Fonts bundled from Fontsource, so nothing loads from a CDN.
- `bun run build` type-checks and runs `vite build` into `dist/` with `base: './'`. Views use hash links (`#map`), so refresh and deep links work under `/tech-demos/automate-me-audit/`.

## UX

- **First screen:** the add-a-task form beside an empty `my-week` list whose main action is "Load the example week".
- **Main interaction:** dragging a task across the map and seeing the blueprint and plan follow.
- **Look:** borrowed from the slides' vocabulary: white page, black rules, file tabs, and yellow reserved for the hours only you can do.
- **Empty states:** each later view says what is missing and links to Tasks.
- **Errors:** inline form messages; a notice when the browser blocks storage or the clipboard. Delete and clear can be undone.
- **Mobile:** five short tabs, stacked cards, numbered markers on the map with a named list below.

## File structure

```
apps/automate-me-audit/
  PLAN.md  demo.json  package.json  bun.lock  bunfig.toml
  index.html  tsconfig.json  vite.config.ts  .gitignore  public/favicon.svg
  src/main.tsx  src/App.tsx  src/styles.css
  src/views/{Tasks,Scores,QuadrantMap,Agents,Plan}.tsx
  src/components/ui.tsx
  src/lib/{types,data,rubric,blueprint,roadmap,markdown,storage}.ts
  src/lib/*.test.ts
```

## Tasks

1. **Core logic.** Types, rubric, quadrant, roadmap, blueprint, Markdown, storage. Accept: `bun test` passes. Depends on: none.
2. **Tasks view.** Accept: add, edit, delete, quick-add and sample work, and survive a reload. Depends on: 1.
3. **Scores view.** Accept: every point in a task's score can be traced to the rubric on the same screen. Depends on: 1, 2.
4. **Map view.** Accept: dragging a marker to another quadrant re-classifies it everywhere; reset restores it. Depends on: 1, 2.
5. **Agents view.** Accept: every task has a full blueprint and its prompt copies. Depends on: 1, 4.
6. **Plan view and export.** Accept: buckets follow the rule above; the downloaded Markdown matches the screen. Depends on: 1, 4, 5.
7. **Verification.** Accept: production build served from `/tech-demos/automate-me-audit/` at desktop and phone widths with no console errors; screenshots and video captured. Depends on: 2-6.

## Risks

- Absolute asset paths break Pages. Mitigation: `base: './'`, tested from the real subpath.
- Example data read as real. Mitigation: a tag on every example row, a banner, and a line in the export.
- Estimates read as promises. Mitigation: "estimate" next to every reclaimed-hours figure.
- Dragging blocks page scroll on touch. Mitigation: only the markers capture touch; dropdowns do the same job.

## demo.json (draft)

- `title`: Automate-Me Audit
- `description`: List your recurring tasks, score them with an open rubric, drag them across a map, and leave with agent blueprints and a week-by-week plan. Based on Greg Isenberg's carousel. No model is called.
- `date`: 2026-12-31
- `sourceUrl`: https://x.com/gregisenberg/status/2137555778240499999
