# Office Hours Whiteboard

## Goal

A customer-facing visitor opens the gallery card and, in about a minute, watches gstack office hours interview Automat-it about one idea: automating clinical study approvals for Aetna Health in New York. Done means they can step through the script with Next answer (and Back, Restart, and the right arrow), see one question at a time with direct pushback, watch a post-it land on the whiteboard after every answer, and at the end see those notes cluster into a one-page design: problem, premises, recommended approach, and one concrete next step. No model is called. The live session's facts stay facts. Everything after the status-quo question is labeled example data.

## In scope

- A scripted Startup-mode office hours (intrapreneurship). Questions follow the skill: goal, then one forcing question at a time, with pushback before the next question. Q4 is the smallest demo that gets the sponsor to greenlight. Q6 is whether this survives a reorg.
- Real session content, and only this: Automat-it wants a solution for one customer. The idea reads study documents, confirms every city and state has approved, sends tailored verification emails, and profiles and recruits more than 100 in-network doctors. Each manual step is 2 to 5 hours at $500 an hour. The customer is Aetna Health, New York. The sponsor who agreed is the Chief Marketing MD. The agreement is a real person on their side. Why now: governance and clinical study delays are holding up funding for new projects. Office hours pushes back that clinical operations or medical affairs usually own this, not marketing. The live session stops when the status-quo question is asked (who does the work today, cost per study, how many studies a year).
- Invented, plausible continuation after that question: status quo, who exactly, narrowest wedge, observation, future fit, premise agreement, and the choice of approach. Each of those customer messages and its note carries an EXAMPLE DATA badge. A banner note appears on the board once that stretch starts. The footer always reads: "Mockup. Answers after the status-quo question are example data."
- Verdict colors on every note: green strong and specific, yellow needs more pushing, red red flag. A legend sits on the board. Themes: Goal, Demand, Status quo, Who exactly, Narrowest wedge, Observation, Future fit, Premises, Approach.
- After the last answer, Assemble summary clusters the notes and shows a compact Phase 3 / 4 / 5 page: problem, premises, approaches with A recommended, and one assignment.
- Desktop layout is the presentation view. The same page stays readable as a single column on a narrow screen.
- Keyboard: Right arrow runs the primary action (next answer, then assemble). Left arrow goes back.

## Out of scope

- A live model, an API key, a server, or any committed secret.
- Builder mode, free-text answers, or editing the script in the UI.
- Claims about Aetna beyond the session facts above. Example answers are marked and are not stated as Aetna facts.
- Changes outside `apps/office-hours-whiteboard/`. `tracking/seen-bookmarks.json` stays untouched. This demo is not a bookmark pick.

## Stack

- Bun. Install from this app so Bun walks up to the repo `bunfig.toml` (`minimumReleaseAge = 259200`). The same constraint is copied into `apps/office-hours-whiteboard/bunfig.toml` so an isolated install honors it too.
- Vite + React + TypeScript. No UI kit. Presentation styling is hand-written CSS.
- `bun run build` is `tsc --noEmit && vite build`. Vite `base: './'` so assets are relative and the demo works at `https://shneydor.github.io/tech-demos/office-hours-whiteboard/`. Output is `apps/office-hours-whiteboard/dist`.

## UX

- First screen: office hours asks the goal question. The whiteboard is empty except the legend and a short prompt. Footer disclaimer is already visible.
- Main interaction: Next answer reveals the customer's next reply, flies a post-it onto the board, then shows the partner's pushback and the single next question. Back removes the latest beat. Restart returns to the opening question. The last primary action is Assemble summary.
- Mid-script, a rule in the transcript marks where the live session stopped. From the next answer on, messages and notes are stamped EXAMPLE DATA, and the board shows a banner note.
- Summary: notes ease into a pile and a one-page sheet covers them. Back from the sheet returns to the full board. Restart clears it.
- Empty board is the opening state. There is no error state and no key field: nothing is fetched.
- Motion respects `prefers-reduced-motion`.

## File structure

- `apps/office-hours-whiteboard/PLAN.md`
- `apps/office-hours-whiteboard/demo.json`
- `apps/office-hours-whiteboard/package.json`
- `apps/office-hours-whiteboard/bunfig.toml`
- `apps/office-hours-whiteboard/tsconfig.json`
- `apps/office-hours-whiteboard/vite.config.ts`
- `apps/office-hours-whiteboard/index.html`
- `apps/office-hours-whiteboard/public/favicon.svg`
- `apps/office-hours-whiteboard/src/main.tsx`
- `apps/office-hours-whiteboard/src/vite-env.d.ts`
- `apps/office-hours-whiteboard/src/session.ts` — the script, notes, and summary copy
- `apps/office-hours-whiteboard/src/App.tsx` — transcript, board, summary, controls
- `apps/office-hours-whiteboard/src/styles.css`

## Tasks

1. Author the script and note verdicts in `session.ts`.
   - Acceptance: a reader can step the beats and see real content only through the status-quo question, example flags on every later customer answer and note, one partner question per beat, and summary fields for problem, premises, approach, and assignment.
   - Dependencies: none.

2. Build the two-pane UI, note animation, legend, badges, banner, footer, and summary cluster.
   - Acceptance: Next answer, Back, Restart, and the right arrow drive the script; each answer adds one note in the verdict color; Assemble summary shows the one-page design; the footer disclaimer is visible throughout; narrow viewports stack the panes and remain readable.
   - Dependencies: task 1.

3. Add `demo.json`, Vite `base: './'`, and `bun run build` emitting `dist/`.
   - Acceptance: `dist/index.html` references assets with relative URLs, and the built page plays with no server.
   - Dependencies: task 2.

## Risks

- Absolute asset paths would break the page under `/tech-demos/office-hours-whiteboard/`. Mitigation: Vite `base: './'`, and a check of built `index.html`.
- Example copy could be read as facts about Aetna. Mitigation: badge on each example message and note, a board banner, a transcript rule at the stop point, and the footer line.
- A short laptop viewport could clip the board or the summary. Mitigation: each pane scrolls inside the page, and the summary sheet scrolls inside the board.
- Fresh package versions can fail Bun's three-day release age. Mitigation: pin versions already used by another app in this repo, and keep `minimumReleaseAge`.

## demo.json (draft)

- title: Office Hours Whiteboard
- description: A scripted gstack office-hours interview about automating clinical study approvals. One question at a time, pushback included, and each answer sticks to a whiteboard that closes into a one-page design.
- date: 2026-12-09
- sourceUrl: https://github.com/garrytan/gstack/blob/main/office-hours/SKILL.md
