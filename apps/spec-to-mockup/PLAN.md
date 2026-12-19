# Spec to Mockup

## Goal

A gallery visitor opens one card and, in a few minutes, plays Thariq Shihipar’s agent-build workflow on a fictional field-ops incident desk called Northline. They can run a one-shot from a short prompt and watch realistic UX and architecture failures, or walk the five stages: a spec interview that writes `SPEC.md`, clickable HTML mockups they iterate from a cluttered draft to a refined one, vertical slices with checks, and a drift detector that throws out a tangled branch and restarts with the constraints learned. Done means the page is obviously example data, no model is called, and the demo is static under `/tech-demos/spec-to-mockup/`.

## In scope

- One static page with a persistent label that every incident, file, and check is example data for a scripted replay. No model, no API key, no server.
- A mode switch: **One-shot from prompt** versus **Spec → Mockup workflow**.
- One-shot: a short prompt (“Build an incident triage dashboard”), a generate action, then a cluttered Northline board plus named failure modes (wrong first screen, invented copilot and billing, missing empty and radio-down states, one giant module, dead fallbacks).
- Stage 1, Spec interview: four concrete design questions. Each answer rewrites a live `SPEC.md` preview. Unanswered questions stay marked open.
- Stage 2, Interactive HTML mockups: a clickable canvas. Draft v1 is analytics-first and cluttered. Draft v2 is queue-first. The visitor can switch drafts and click Empty, Active, and Radio-down states. Buttons inside the mockup change the mockup’s own state.
- Stages 3–4, Piece-by-piece slices: four vertical slices. Building a slice runs a short progress beat, then shows a diff/check breakdown and verification badges. Later slices stay locked until the previous slice is verified. An iterate control lets the visitor re-run a slice after a mockup tweak.
- Stage 5, Diverge and clean restart: a drift detector. Accepting a side request (“add an AI copilot and keep the old analytics board”) tangles the branch. Keep patching raises drift. Throw out carries learned constraints into a v2 spec and mockup note and restarts cleanly from the refined mockup.
- Why one-shotting fails: a short panel, visible in both modes, quoting the failure the original post names (invented work, leftover fallbacks, no chance to feel the flow).
- Reset for the whole replay.
- `bun test` covers spec rendering from answers, slice unlock order, and drift score after patch versus restart.
- `tracking/seen-bookmarks.json` gains one approved entry for this bookmark.

## Out of scope

- A live model, an API key, a backend, or persistence beyond the page session.
- Real incident data, radio hardware, or a claim that this is Northline’s production tool.
- Other apps, gallery generator, CI, or root config besides the approved bookmark row.
- More than one fictional product.

## Stack

- Bun. `apps/spec-to-mockup/bunfig.toml` sets `minimumReleaseAge = 259200`, matching the repo root.
- Vite + React + TypeScript. No UI kit. One CSS file so the studio chrome and the Northline mockup can look like two different products.
- `bun run build` is `tsc -b && vite build`. Vite `base` is `'./'`. Output is static files in `apps/spec-to-mockup/dist` for `https://shneydor.github.io/tech-demos/spec-to-mockup/`.

## UX

- First screen: title, the source quote, the example-data banner, the mode switch, and the one-shot prompt already filled. The workflow stepper is visible when that mode is on, starting at Stage 1.
- Main interaction: answer interview questions and watch `SPEC.md` change; click through mockup drafts and states; build slices; trigger drift and choose throw-out versus keep-patching.
- Empty: interview answers start unset; `SPEC.md` shows open questions. The mockup Empty state is a designed quiet board, not a blank canvas. One-shot generate stays available; the broken board appears only after generate.
- Waiting: generate and slice-build show a short scripted beat. Controls for that beat stay disabled until it finishes.
- Errors: there is no network. Drift is the designed failure. A locked slice explains which earlier slice must be verified first.
- Narrow screens: the mode switch wraps, the interview and `SPEC.md` stack, the mockup canvas stays full width, type stays at least 16px.
- Motion: progress bars and card reveals. `prefers-reduced-motion` drops the easing; scripted beats still complete.

## File structure

- `apps/spec-to-mockup/PLAN.md`
- `apps/spec-to-mockup/demo.json`
- `apps/spec-to-mockup/package.json`
- `apps/spec-to-mockup/bunfig.toml`
- `apps/spec-to-mockup/bun.lock`
- `apps/spec-to-mockup/.gitignore`
- `apps/spec-to-mockup/index.html`
- `apps/spec-to-mockup/vite.config.ts`
- `apps/spec-to-mockup/tsconfig.json`
- `apps/spec-to-mockup/tsconfig.app.json`
- `apps/spec-to-mockup/tsconfig.node.json`
- `apps/spec-to-mockup/public/favicon.svg`
- `apps/spec-to-mockup/src/main.tsx`
- `apps/spec-to-mockup/src/App.tsx`
- `apps/spec-to-mockup/src/index.css`
- `apps/spec-to-mockup/src/vite-env.d.ts`
- `apps/spec-to-mockup/src/data/incidents.ts`
- `apps/spec-to-mockup/src/lib/spec.ts`
- `apps/spec-to-mockup/src/lib/spec.test.ts`
- `apps/spec-to-mockup/src/lib/workflow.ts`
- `apps/spec-to-mockup/src/lib/workflow.test.ts`
- `apps/spec-to-mockup/src/components/OneShot.tsx`
- `apps/spec-to-mockup/src/components/Interview.tsx`
- `apps/spec-to-mockup/src/components/MockupCanvas.tsx`
- `apps/spec-to-mockup/src/components/TriageMock.tsx`
- `apps/spec-to-mockup/src/components/Slices.tsx`
- `apps/spec-to-mockup/src/components/Drift.tsx`
- `tracking/seen-bookmarks.json` — the approved bookmark entry only

## Tasks

1. Write this plan, scaffold the Vite app, `demo.json`, and the relative `base` build.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Depends on: none.

2. Encode incidents, spec rendering, slice gates, and drift math, with tests.
   - Acceptance: `bun test` passes. An unanswered interview leaves open questions in `SPEC.md`. Slice 2 stays locked until slice 1 is verified. Keep-patching raises drift; throw-out resets the branch and records carried constraints.
   - Depends on: 1.

3. Build the mode switch, one-shot failure board, and the five workflow stages.
   - Acceptance: generate shows the cluttered board and named failure modes. Four interview answers update `SPEC.md`. Draft v1 and v2 switch, and Empty / Active / Radio-down are clickable. Each slice shows progress, checks, and a badge. Drift can tangle the branch; throw-out restarts with a v2 spec note.
   - Depends on: 2.

4. Style for desktop and a narrow viewport, including the example-data banner.
   - Acceptance: at a wide width the interview sits beside `SPEC.md`; at 390px they stack, text does not overflow, and the banner is still visible.
   - Depends on: 3.

5. Record the bookmark as approved.
   - Acceptance: `tracking/seen-bookmarks.json` lists id `2132202069406994826` with slug `spec-to-mockup` under `approved`.
   - Depends on: none.

## Risks

- Absolute asset paths would break GitHub Pages under `/tech-demos/spec-to-mockup/`. Mitigation: Vite `base: './'` and a production build check that `dist/index.html` has no root-absolute script or stylesheet URLs.
- A visitor could read the Northline board as a real ops tool. Mitigation: the banner, the mockup chrome, and `demo.json` say the incidents are example data and no model is called.
- A fast double-click could skip a slice beat or double-count drift. Mitigation: generate, slice build, and drift actions ignore input unless that phase is current.
- `minimumReleaseAge` could refuse a brand-new package. Mitigation: depend only on versions already used elsewhere in this repo.

## demo.json (draft)

- title: Spec to Mockup
- description: Play Thariq’s agent-build workflow on a fictional incident desk: one-shot a prompt and watch it fail, or interview a spec, click HTML mockups, ship vertical slices, and throw out a drifted branch. Example data only; no model is called.
- date: 2026-12-19
- sourceUrl: https://x.com/trq212/status/2132202069406994826
