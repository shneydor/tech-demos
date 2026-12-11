# Office Hours Workshop

## Goal

A customer-facing workshop leader and a backstage collaborator run one gstack office-hours session on a single idea, live, from static GitHub Pages. The collaborator holds the question bank and pushes one step at a time. The whiteboard shows only what has been pushed, plus the answer post-its the room captures. Done means Nir can demo both roles side by side in one window, or open each role in its own tab, and the two stay in sync with no server and no API key. The Aetna Health, New York clinical-study-approval story is a one-click sample, not the only way to use the board.

## In scope

- Two roles. Collaborator (backstage) holds the full office-hours bank: Goal / Opening, mode (Startup / Intrapreneurship vs Builder), the six forcing questions (Demand Reality, Status Quo, Desperate Specificity, Narrowest Wedge, Observation & Surprise, Future-Fit), the builder questions, and Wrap-up / Premises / Summary. Each question shows coaching cues, anti-sycophancy pushback lines, and red flags. The collaborator pushes one question when the room is ready, in order or any question they pick, and composes post-its linked to the selected question.
- Whiteboard (workshop leader) starts empty. It never renders the unpushed bank. It shows pushed questions, highlights the active one, and shows that question's post-its. The leader can add a post-it, edit post-it text, and change the verdict color. Pushing Wrap-up clusters the notes into a one-page close.
- Verdict colors: green strong / specific, yellow needs a push, red red flag, with a legend.
- Quick-fill sample answers for the Aetna hour. Goal and Demand fills are the real session. Every fill from the Status Quo answer onward is stamped EXAMPLE DATA. A footer and a board banner say the live session stopped at the status-quo question and that later answers are not claims about Aetna.
- Startup / Intrapreneurship reframes Q4 as the smallest demo that gets the sponsor to greenlight, and Q6 as whether this survives a reorg. The toggle is on by default. Builder mode has its own generative questions; the other mode's questions stay pushable.
- Split-screen landing (`./` with no view param): collaborator and whiteboard side by side. Standalone views: `?view=collaborator` and `?view=whiteboard`, with Open Collaborator tab, Open Whiteboard tab, and Split screen links.
- Sync across tabs on the same browser with `BroadcastChannel`, writing the same state to `localStorage`, and applying other tabs' `storage` events when the channel is missing. One workshop per browser profile. Refresh keeps the session.
- Reset to clean workshop, and Load Aetna sample session (pushes Goal through Narrowest Wedge with the real notes and the example notes, leaves Observation, Future-Fit, and Wrap-up for a live push).
- Usable on a narrow viewport: split mode offers a Collaborator / Whiteboard switch. Motion respects `prefers-reduced-motion`.

## Out of scope

- A live model, an API key, an account, or a server. Nothing is committed as a secret.
- Sync across machines or browsers. This is one computer, any number of tabs.
- Editing the question bank's wording in the UI, beyond the intrapreneurship reframe already in the bank.
- Claims about Aetna beyond the real session: Automat-it, one customer, the approval / email / doctor-recruiting idea, 2–5 hours at $500 an hour, Aetna Health New York, the Chief Marketing MD as sponsor, a real person on their side, and funding held up by study delays. Office hours treats marketing as the wrong owner. The live session stopped when the status-quo question was asked.
- Changes outside `apps/office-hours-whiteboard/`. `tracking/seen-bookmarks.json` stays untouched.

## Stack

- Bun. Install from this app so Bun walks up to the repo `bunfig.toml` (`minimumReleaseAge = 259200`). The same constraint lives in `apps/office-hours-whiteboard/bunfig.toml`.
- Vite + React + TypeScript. No UI kit. Presentation styling is hand-written CSS.
- `bun run build` is `tsc --noEmit && vite build`. Vite `base: './'`. Output is `apps/office-hours-whiteboard/dist`.

## UX

- First screen is the split demo. Left is backstage: mode, reset, load sample, the bank, cues on the selected question, and a post-it composer. Right is a wood-framed board with an empty state. The footer rule about example data is on the backstage side from the start; the board shows the example banner only once an example note exists.
- Main interaction: Push to whiteboard on the next question (or Push on any other). The question becomes the live one on the board. A sample chip fills the composer; Push post-it pins it under that question. On the board, Add post-it, Edit, and the verdict buttons write the same note.
- Wrap-up, when it is the live step, replaces the open question with a clustered close. If the Aetna sample was loaded, the close is that hour's design page (problem, premises, approach A, one assignment), and example sections stay marked. Otherwise the close is built from the notes in the room plus the premise prompts.
- Empty board: "The board is clear." No error state and no key field.
- Narrow split: a two-way switch, one pane at a time, both still mounted so a draft is kept.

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
- `apps/office-hours-whiteboard/src/bank.ts` — question bank, cues, pushbacks, Aetna fills, sample close
- `apps/office-hours-whiteboard/src/model.ts` — state, reduce, sample session, summary copy selection
- `apps/office-hours-whiteboard/src/useWorkshop.ts` — BroadcastChannel + localStorage sync
- `apps/office-hours-whiteboard/src/App.tsx` — view routing and split shell
- `apps/office-hours-whiteboard/src/Collaborator.tsx` — backstage bank and composer
- `apps/office-hours-whiteboard/src/Whiteboard.tsx` — board, post-its, summary
- `apps/office-hours-whiteboard/src/VerdictPicker.tsx`
- `apps/office-hours-whiteboard/src/styles.css`

`src/session.ts` from the scripted interview is removed.

## Tasks

1. Replace the scripted beats with the question bank, workshop state, and sync hook.
   - Acceptance: a clean state has no pushed questions; loading the sample pushes Goal through Narrowest Wedge with session notes on Goal and Demand and EXAMPLE DATA notes from Status Quo on; reset returns to empty; two hook instances converge through the storage key.
   - Dependencies: none.

2. Build the split shell, collaborator bank, whiteboard, summary, and standalone view URLs.
   - Acceptance: the landing page shows both roles; `?view=collaborator` renders no board; `?view=whiteboard` renders no bank; pushing a question or post-it updates the board; the leader can add, edit, and recolor a post-it; Wrap-up shows the clustered close; narrow widths can switch panes.
   - Dependencies: task 1.

3. Keep `demo.json`, Vite `base: './'`, and `bun run build` emitting `dist/`.
   - Acceptance: `dist/index.html` references assets with relative URLs, and the built page plays with no server.
   - Dependencies: task 2.

## Risks

- Absolute asset paths would break the page under `/tech-demos/office-hours-whiteboard/`. Mitigation: Vite `base: './'`, and a check of built `index.html`.
- Example copy could be read as facts about Aetna. Mitigation: EXAMPLE DATA on each invented fill and note, a board banner, the status-quo callout in the bank, and the footer line.
- Two tabs can clobber each other if both write at once. Mitigation: last write wins by a monotonic timestamp; good enough for one room, one operator, one leader.
- `BroadcastChannel` missing. Mitigation: every write also goes to `localStorage`, and other tabs apply the `storage` event.
- A short viewport clips a pane. Mitigation: each pane scrolls inside the page, and narrow split shows one pane at a time.
- Fresh package versions can fail Bun's three-day release age. Mitigation: keep the pinned versions already in this app, and keep `minimumReleaseAge`.

## demo.json (draft)

- title: Office Hours Workshop
- description: A two-person gstack office hours. The collaborator pushes one question at a time; the whiteboard stays clear for the room, and both tabs stay in sync.
- date: 2026-12-11
- sourceUrl: https://github.com/garrytan/gstack/blob/main/office-hours/SKILL.md
