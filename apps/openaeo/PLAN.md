# OpenAEO audit walkthrough

## Goal

A visitor opens the gallery card and, in one sitting, walks one OpenAEO audit for a fictional product. Done means they can step or autoplay through the product and its buyers, the buyer questions, example engine answers, a score computed with OpenAEO's own mention / citation / recommendation rules, and a ranked fix list, then switch to a second fictional product and see those numbers change. The page says the products are fictional and that the answers are example data, not output from a live engine. It links the repo and the bookmark and shows the install lines for running the real skill.

## In scope

- Two fictional products, Quillkeep (studio bookkeeping) and Sable Relay (on-call paging). Domains are under `.example`. `devtool` is false on both, so the real skill would skip Step 7.
- Six labeled stages: Step 0 product and buyers, Step 1 buyer questions, Step 2 example answers, Step 3 score, Step 8 ranked fixes, and how to run the skill. Steps 4, 5, 6, 7, 9, 10, and 11 are named on the last stage as part of the full skill. This page does not invent site-check results or agent-install tests.
- A short prompt set: 8 discovery prompts plus 2 branded prompts. A full audit writes 20 to 25 discovery prompts and 5 branded ones. The short set still follows `references/prompts.md`: every type is present (`best`, `persona`, `alternatives`, `vs`, `price`, `howto`), at least two prompts use category words, branded prompts never enter the score, and no discovery prompt names the brand.
- Example answers for ChatGPT and Perplexity, one sample each. The page says "one sample per prompt" next to the scores. Two engines, so the numbers are not labeled "one engine, directional only". They are still one day and one sample.
- A scorer that follows `skills/openaeo/scripts/score_answers.py`: strip URLs and inline citation labels before name matching, skip a brand mention in a sentence that contains a `not_confused_with` term, treat a competitor as recommended only when the hand-filled list says so (an "alternatives to X" answer does not recommend X), and compute mention rate, citation rate, recommended rate, first place, and share of voice on discovery prompts only. Share of voice uses the script's one-decimal percent.
- Hand-filled `recommended` lists, which the skill requires a person to write because the script cannot tell a recommendation from a warning. `wrongClaim` is the same kind of hand label, for Step 4.
- Loss labels from `references/scoring.md`, one per discovery answer that does not recommend the brand, in this order: empty recommended list → open ground; else a hand-marked wrong claim → wrong facts; else own site cited → cited, not picked; else the brand is named → named, not picked; else not in the running. The reference asks for exactly one label and does not spell a priority; this order is the walkthrough's reading of that table, and the page says so.
- Citation visibility from `knowledge/method/scoring.md`: rank quality 1.0 at source position 1, minus 0.1 per step down to 0.1 at position 10, then 0.05, summed over discovery answers and divided by the answer count. The headline-rank gates on that page are shown as pass or fail. Sixteen answers fail the "at least 30 eligible answers" gate, so the page says "too few answers to rank" and shows raw counts.
- Position is the brand's place in the hand-filled recommended list ("2 of 3"). The script's separate first-mention index is labeled as named position, not as the recommendation position.
- Fixes from Step 8 and `knowledge/method/deciding-what-to-fix.md`. Each action names a page or source, cites counts taken from the scored answers, and covers lost answers without giving the same answer to two actions. Rank key, in order: number of distinct prompts whose type is `alternatives`, `vs`, or `price`; then number of other discovery prompts; then whether the action's loss label is one of the most common labels; then how many lost answers it covers; then the order of the labels in the scoring reference table; then prompt id. The numeric weights are not in the repo. The page says the buying-prompt priority is the skill's ranking sentence, and that the later keys only break ties.
- A name-gate box on the score stage that runs the same matcher. It does not change the audit.
- Install text from the README: Claude Code plugin commands, the terminal equivalents, and "clone the repo and point an agent at `skills/openaeo/SKILL.md`". Python 3 only. No API key field.
- Links: https://github.com/wespreadjam/openaeo and https://x.com/spreadjam/status/2127504549909078019
- Bookmark row in `tracking/seen-bookmarks.json` with id `2127504549909078019`, date `2026-11-30`, slug `openaeo`, status approved. That file is in scope because the task asks for it.

## Out of scope

- Live calls to ChatGPT, Claude, Gemini, Perplexity, Copilot, Google AI Mode, or any other engine. No API keys, no paste-pack the visitor has to run.
- Steps that need a real site or a coding agent: `site_check.py`, devtools install tests, drafted pages in `aeo/fixes/`, GA4 or PostHog measurement, a rerun.
- Jam's end-of-report advertisement. The run stage says the real report has one labeled ad and does not print it. Jam's published citation counts may appear once, labeled as Jam's, off the scoreboard.
- A server, accounts, or committed secrets.
- Edits outside `apps/openaeo/` and the one bookmark row.

## Stack

- Bun. `bunfig.toml` in this app sets `minimumReleaseAge = 259200`, matching the repo root.
- Vite + React + TypeScript. `bun run build` is `tsc -b && vite build`. Vite `base: './'` writes relative asset URLs into `apps/openaeo/dist` for `https://shneydor.github.io/tech-demos/openaeo/`.
- Custom CSS. No UI kit. Client-only static files.

Scoring rules copied into `src/lib/score.ts` come from:

- `skills/openaeo/scripts/score_answers.py` (name matching, citation detection, rates, share of voice)
- `skills/openaeo/references/scoring.md` (mention vs recommendation vs citation, position, loss labels, one sample per prompt)
- `skills/openaeo/references/prompts.md` (prompt types, words tags, branded prompts kept out)
- `knowledge/method/scoring.md` (citation visibility score, when a rank is worth a headline)
- `skills/openaeo/SKILL.md` Step 8 and `knowledge/method/deciding-what-to-fix.md` (evidence on every fix, buying prompts weighted above general ones)
- README install lines and `.claude-plugin/marketplace.json` (marketplace name `jam`, plugin `openaeo`)

## UX

- First screen: the fictional-product banner, both product switches, the stage rail on Step 0, and the brand card (what it sells, buyers, audiences, competitors, a same-name product to ignore, the price the accuracy check treats as truth).
- Main interaction: Back, Next, and Play. Play advances a stage about every 8 seconds and can be paused. Choosing a stage, a product, or Back/Next pauses playback. Arrow keys move stages when focus is not in a field. The second product can be selected on any stage; the stage index stays put so the scoreboard can be compared.
- Answers stage: pick a prompt and an engine. Every card says "Example data · not real engine output". Under the text, the scorer's row: names in first-mention order, whether the own site is cited, searched vs from memory, the hand-filled recommended list, and the loss label or "recommended".
- Score stage: recommended, mentioned, and own-site-cited as counts with denominators; first place; recommended position; share of voice; category words beside buyer words; loss-label counts; the visibility score and the four headline gates. "One sample per prompt" sits on the scoreboard.
- Fixes stage: the ranked list. Each row has the action, the loss label, the prompts, and a count sentence produced from the scored rows.
- Run stage: the three ways to start the skill, the `aeo/` files the skill writes, and the steps this walkthrough does not play.
- Empty and error: both products ship with a full example audit, so there is no empty score. The name gate explains a sentence it cannot match. There is no network request to fail.
- Desktop first. Below 860px the stage rail becomes a horizontal control and the prompt list becomes a select. Body text stays at 16px.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `.gitignore`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/lib/score.ts`, `src/lib/audit.ts`, `src/lib/audit.test.ts`
- `src/data/products.ts`
- `src/components/StageProduct.tsx`, `src/components/StageQuestions.tsx`, `src/components/StageAnswers.tsx`, `src/components/StageScore.tsx`, `src/components/StageFixes.tsx`, `src/components/StageRun.tsx`, `src/components/NameGate.tsx`

## Tasks

1. Scaffold the Vite React TS app with relative `base`, `demo.json`, and `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Depends on: none.

2. Encode both fictional audits and the scorer.
   - Acceptance: tests show Quillkeep recommended in 3 of 16 discovery answers and in 0 of 10 buyer-word answers; Sable Relay recommended in 1 of 16; branded ids are absent from those denominators; a URL and a parenthetical domain do not count as naming the brand; a `not_confused_with` sentence is skipped; each lost answer is on exactly one fix; fix order follows the rank key.
   - Depends on: task 1.

3. Build the six-stage walkthrough, product switch, and autoplay.
   - Acceptance: a visitor can reach every stage with Next and by clicking the rail, Play moves the stage, both products render a score and a fix list, and the example-data label is on every answer.
   - Depends on: task 2.

4. Add the approved bookmark row.
   - Acceptance: `tracking/seen-bookmarks.json` lists this bookmark under `approved` and still parses as JSON. No other app directory changes.
   - Depends on: none.

5. Verify in the browser, then attach a screenshot of each stage and a short video of the walkthrough.
   - Acceptance: the PR body includes those files. A one-line PLAN.md check is in the PR body.
   - Depends on: tasks 3 and 4.

## Risks

- Absolute asset paths would break GitHub Pages under `/tech-demos/openaeo/`. Mitigation: Vite `base: './'` and a build check that `dist/index.html` has no root-absolute script or stylesheet URL.
- Hand-written percentages could drift from the rubric. Mitigation: the UI renders counts from `score.ts`, and tests lock the narrative totals.
- A visitor could read the example answers as live engine output. Mitigation: a persistent fictional-product banner, and "Example data · not real engine output" on every answer card.
- The loss-label priority and the fix tie-break are readings of the docs, not functions in `score_answers.py`. Mitigation: both are stated on the page in those words.

## demo.json (draft)

- title: OpenAEO audit
- description: Walk one fictional OpenAEO audit: buyers, questions, example answers, the mention / citation / recommendation score, and a ranked fix list. Switch products. Answers are example data, not live engine output.
- date: 2026-12-16
- sourceUrl: https://github.com/wespreadjam/openaeo
