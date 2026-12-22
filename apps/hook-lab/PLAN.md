# Hook Lab

## Goal

Someone with a flat first line opens the gallery card, pastes it, and gets three to five rewritten openers built from William Salim's (@WillStrategist) "500 Timeless Hooks" templates. Each one shows what changed, which template it came from, and whether it still sounds like an executive wrote it. They can also browse the 19 styles and fill any template by hand. Done means the whole thing plays from the gallery with no model, no server and no key, and never adds a fact the writer did not type.

## In scope

- One page, three views, linkable by hash: `#rewrite`, `#styles`, `#playground`. A credit to William Salim with the source post link stays visible on every view.
- **Rewriter.** Draft textarea, optional real detail, audience (VP R&D, CTO, C-level, General), style chips, "Executive voice guard" switch (on by default), sample drafts. Output is 3 to 5 openers, each with a before/after word diff, template `#n`, style name, a one-line "why it works", a voice-guard badge, and Copy.
- **Styles.** All 19 style cards with fit badge, hook range and "why it works". Opening a card lists its templates. Search covers all 114 bundled templates. A switch hides low-fit (engagement-bait) styles.
- **Playground.** Pick any template; each `[placeholder]` is an inline input feeding a live preview. The voice guard runs on the preview. Copy, and Send to Rewriter.
- `bun test` covers the catalog, template filling, draft parsing, rewriting, the diff and the voice guard.
- Record the bookmark as approved in `tracking/seen-bookmarks.json` (asked for explicitly).

## Out of scope

- A language model, an API key, a backend, accounts, or saved history.
- The other 386 hooks. Only the 114 verified ones ship, and none are invented to fill gaps.
- Grammar repair beyond the verb forms a template needs. The Playground is where a person fixes wording.

## Stack

- Bun, Vite, React, TypeScript, one CSS file, and the Archivo variable font bundled through Fontsource.
- `bun run build` runs `tsc -b && vite build` with `base: './'`, writing static files to `apps/hook-lab/dist` that load under `/tech-demos/hook-lab/`.

## UX

- First screen: the Rewriter with an empty draft, the guard on, and three sample drafts.
- Main interaction: paste or pick a sample, press Rewrite, compare, copy. Audience, chips and the guard re-rank the results at once.
- Every result can open in the Playground with its blanks already filled where known.
- Empty and error states: Rewrite is disabled on a blank draft; a draft with no recognisable topic says so and keeps the brackets; a search with no matches offers to clear it; a blocked clipboard says the copy failed.
- Narrow screens stack the form over the results. Text stays readable at 390px with no sideways scroll.

### How rewriting works (locked)

There is no model. A small parser reads the draft and detail for a topic, an action ("tried X", "trying X", "try X"), a stated opinion, a lesson, a cost and a from/to pair. A hand-written slot map says which of those facts may fill which placeholder of each template.

- Nothing invented: a placeholder with no matching fact stays visible as `[placeholder]`. The template's own example values are placeholders too, never results.
- A negated draft ("we never tried X") gives a topic but no action, so no hook can claim the opposite.
- A real detail that no placeholder used is added, in the writer's words, as a closing sentence when the hook ends in a full stop or a question mark.
- Ranking: with the guard on, high fit comes before medium and low is hidden, along with any template whose own wording trips the guard (#188, #449). With the guard off, at least one low-fit hook is shown for contrast unless a style filter rules it out. Within a fit level, more filled blanks wins, then audience preference. One hook per style until the chosen styles run out.
- The hook's own wording can still make a claim ("One conversation changed..."). The catalog's fit note is shown with each result so the writer can check that it is true for them.

### "Why it works"

The supplied catalog has `why_it_works: null` for all 19 styles. `hooks.json` stays verbatim. The one-line explanations live in `styleNotes.ts` and are labelled in the page as Hook Lab's, not William Salim's.

### Voice guard

Warns on em dashes and `--`, the listed buzzwords and their inflections, bait phrases, and low-fit styles. Bait phrases are the four requested plus ones the catalog's own fit notes name, such as "let me explain" and "like a pro".

## File structure

- `apps/hook-lab/`: `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `public/favicon.svg`
- `src/hooks.json`: the supplied catalog
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/lib/`: `catalog.ts`, `styleNotes.ts`, `template.ts`, `facts.ts`, `slots.ts`, `rewrite.ts`, `diff.ts`, `voiceGuard.ts`, `hookLab.test.ts`
- `src/components/`: `Rewriter.tsx`, `StyleBrowser.tsx`, `Playground.tsx`, `shared.tsx`
- `tracking/seen-bookmarks.json`: one approved entry

## Tasks

1. Scaffold the app and catalog.
   - Acceptance: `bun run build` writes `dist/index.html` with only `./` asset URLs; tests confirm 19 styles, 114 templates, and every `n` inside its style's range.
   - Depends on: none.
2. Write the parser, slot map, rewriter, diff and voice guard with tests.
   - Acceptance: the sample draft yields 3 to 5 hooks; no word in a hook comes from outside the template, the draft or the detail; the guard flags every listed term.
   - Depends on: 1.
3. Build the three views.
   - Acceptance: each view does what "In scope" lists, and state passes between Rewriter and Playground both ways.
   - Depends on: 2.
4. Style, and check desktop and phone widths in a browser.
   - Acceptance: no console errors, no horizontal overflow at 390px, keyboard focus visible.
   - Depends on: 3.

## Risks

- Absolute asset paths would break GitHub Pages. Mitigation: `base: './'` and a check on the built HTML and CSS.
- A rule-based parser will misread some drafts. Mitigation: it leaves brackets when unsure, and any result opens in the Playground for editing.
- Readers could take our explanations as William Salim's. Mitigation: they are labelled where they appear.
- A too-new package could be refused by `minimumReleaseAge`. Mitigation: use versions already in this repo, plus one font package older than the limit.

## demo.json (draft)

- title: Hook Lab
- description: Paste a flat opener and get rewrites built from William Salim's hook templates, with a before/after diff and an executive voice guard. Browse 19 styles or fill in any of 114 templates. No model is called.
- date: 2026-12-22
- sourceUrl: https://x.com/WillStrategist/status/2135004993975697502
