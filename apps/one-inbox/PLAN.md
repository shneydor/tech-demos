# One Inbox

## Goal

A visitor opens the gallery card and plays a fictional Thursday for Rowan Hale, principal solutions architect at Ashmere Cloud. Customer mail, the SA floor on Slack, a GitHub note, a Linear ticket, and a coding agent named Quarry sit in one list, already sorted, with a reply, a slide, or a tested fix drafted. In under a minute they can approve with the 1 key, edit with 2, talk to Quarry in plain words, hand a thread to a teammate, and see the desk learn. Done means the page is obviously a scripted replay of made-up people and companies, nothing is sent anywhere, and both a hands-free autoplay and manual keys work on a desktop and stay readable on a phone.

## In scope

- One static page. A list with source badges (Email, Slack, GitHub, Linear, Agent) and the groups Needs you, Worth seeing, and Sorted for later, each with a count. A separate Hidden, and why view where every hidden row states why it was hidden.
- A detail pane for the selected thread: the original message (and a short earlier line when the thread has one) plus the drafted work. 1 sends or approves. 2 edits the draft. J, K, and the arrow keys move the selection. Sending marks the item done and selects the next item that still needs Rowan. The draft text stays on the done item as a local record.
- Quarry's pull-request thread: a text field and two plain-words choices ("Merge it", "Leave it for Idris"). Either one plays a visible step log and a result. An unrecognized instruction gets a short reply and runs nothing.
- Hand-off of the Kite & Kiln slide (and the other open threads) to a named fictional teammate, with the draft and the full thread shown as attached. Confirming the hand-off marks it done locally.
- Learning: Elena Voss's memo shows the day 1 rewrite, the day 3 word change, and the day 5 send-as-drafted. Moving any open item into another group records a rule for that kind of note ("Floor chat now goes to Hidden").
- Autoplay with pause and restart, plus manual play from the first paint. Autoplay is a fixed beat list that calls the same state changes as the keys. The first key or click during autoplay pauses it.
- A persistent banner: scripted replay, no model, no connected accounts, fictional people, companies, and numbers.
- `bun test` covers counts, hidden reasons, send-and-advance, edited text, agent steps, unknown instructions, hand-off, the day-5 draft, move-to-learn, and the autoplay script.

## Out of scope

- A live model, an API key, OAuth, a backend, or any request that leaves the browser.
- Real customer names, real companies, or Dream's name, logo, or sentences. The three group labels are the interaction we were asked to show, in our own voice everywhere else.
- Sending mail, Slack, GitHub, or Linear. Done means marked done on this page.
- Editing the gallery, CI, root config, `skills/`, `tracking/`, or any other app.
- Accounts, persistence beyond the page session, or more than one scripted Thursday.

## Stack

- Bun, Vite, React, TypeScript. No UI kit. One CSS file, so the page can look like a paper desk rather than a component library.
- `bun run build` runs `tsc -b && vite build`. Vite `base` is `'./'`, so asset URLs are relative and the demo loads at `/tech-demos/one-inbox/`.
- Output is static files in `apps/one-inbox/dist`. No server is required to play it.
- The app's `bunfig.toml` repeats the repo's `minimumReleaseAge` so an install from this folder stays on the same constraint.

## UX

- First screen: the wordmark, Rowan Hale's Thursday, the fictional-replay banner, autoplay controls, the three groups with counts, and Mara Ellison's drafted reply already open. Manual play. Autoplay starts only from Play demo.
- Main interaction: move with J/K or the arrows, press 1 to send or approve, press 2 to edit. Editing saves a new draft and does not send. 1 is ignored while the cursor is in a field.
- Agent: the Merge button, the Merge it chip, and the typed instruction all start the same log. Steps tick on a timer (autoplay ticks them itself). The result stays on the thread.
- Hand-off: H or the button opens a sheet listing the teammate, the draft, and the thread. Hand it over confirms. Cancel or Esc closes the sheet.
- Move: a menu of Needs you, Worth seeing, Sorted for later, and Hidden. The learned rule appears in the rail and in a receipt line.
- Hidden view: the list is only the hidden items, and the reason is the preview line and a callout in the detail.
- Empty: Done starts empty ("Nothing is done yet"). A group you have cleared says the desk has nothing in that group.
- Waiting: Quarry's log shows the current step as running. There is no network, so there is no request error. An unknown instruction is the error state, and it does not mark the item done.
- Autoplay caption sits in a bar under the desk and narrates the beat. Pause freezes the beat timer and Quarry's steps. Restart plays from the first beat on a fresh desk. Reset desk returns to the manual Thursday without playing.
- Narrow screens: the list and the detail stack. Choosing a thread shows the detail and a way back to the list. Autoplay forces the detail. Buttons stay at least 44px tall. Type stays at least 16px.
- Motion: cards and steps ease in. `prefers-reduced-motion` drops the easing. Timers still advance, because the waits are the demo.

### Thursday desk (locked)

All of this is fiction. Ashmere Cloud, Vellum Transit, Kite & Kiln, Pellucid Materials, and Copperline Supplies are not real customers. Cells are named North, not after a cloud region.

Needs you:

- Mara Ellison, Vellum Transit, email. Keep booking writes in cell North for ten days. Draft reply in Rowan's words. Hand-off target: Wes Calder.
- Noah Briggs, Slack #sa-floor. Don't promise Kite & Kiln four weeks. Hand-off target: Leah Okonkwo.
- Quarry, coding agent, GitHub pull request 184 on ashmerelabs/booking-worker. Retry cap, thirty-six tests. Merge it / leave it for Idris Vale.
- Camille Duarte, Linear KIT-214. Slide 6, "Two ways in", in the deck's style. Hand-off target: Leah Okonkwo.
- Elena Voss, Kite & Kiln, email. Options memo. Day 1 / day 3 / day 5 learning. Day 5 text is the draft on the card.

Worth seeing:

- Leah Okonkwo, Slack. She can cover the Pellucid Materials call.
- Quarry. Diagram-linter bump, left in review. No step log on this one.
- Idris Vale, GitHub #176. Rename the customer note to cell North.

Sorted for later:

- Linear ASH-88, legend still says zone.
- People team, all-hands in the stone room, no SA prep.
- Slack #general, Friday bun sheet. Moving this one teaches "Floor chat".

Hidden, and why:

- GitHub CI on landing-zone modules. Build status, nobody asked.
- Slack #random, the whiteboard marker. No ask of you.
- Copperline Supplies receipt. A receipt moves no work.
- Linear ASH-91, diagram font. A chore with no customer impact this week.

Autoplay beats, in order: overview, Mara's draft, 1 sends it and the sent record stays in view, Noah's draft, Quarry's fix, the words "Merge it", three steps, the result, the hidden list, Elena's three days, move the bun note to Hidden, open the hand-off of the slide, confirm it, land back on the open desk. About half a minute.

## File structure

- `apps/one-inbox/PLAN.md`
- `apps/one-inbox/demo.json`
- `apps/one-inbox/package.json`
- `apps/one-inbox/bunfig.toml`
- `apps/one-inbox/tsconfig.json`
- `apps/one-inbox/tsconfig.app.json`
- `apps/one-inbox/tsconfig.node.json`
- `apps/one-inbox/vite.config.ts`
- `apps/one-inbox/index.html`
- `apps/one-inbox/public/favicon.svg`
- `apps/one-inbox/src/main.tsx`
- `apps/one-inbox/src/App.tsx`
- `apps/one-inbox/src/index.css`
- `apps/one-inbox/src/vite-env.d.ts`
- `apps/one-inbox/src/data/workday.ts`
- `apps/one-inbox/src/lib/inbox.ts`
- `apps/one-inbox/src/lib/inbox.test.ts`
- `apps/one-inbox/src/lib/autoplay.ts`
- `apps/one-inbox/src/components/Rail.tsx`
- `apps/one-inbox/src/components/Detail.tsx`

## Tasks

1. Scaffold the Vite app, `demo.json`, and the Bun build with `base: './'`.
   - Acceptance: `bun run build` writes `dist/index.html` and asset URLs are relative.
   - Depends on: none.

2. Encode the Thursday threads, the reducer (send, edit, move, agent, hand-off), and the autoplay beats, with tests.
   - Acceptance: `bun test` passes the cases in "In scope". Hidden rows all have a reason. Day 5 equals the memo draft. The beat list hits send, the agent log, hidden, learning, a move, and a hand-off.
   - Depends on: task 1.

3. Build the desk UI: banner, groups, detail, keys, hand-off sheet, learning strip, autoplay controls.
   - Acceptance: a person can play the Thursday with the keyboard and watch it hands-free. The banner is visible without scrolling on a desktop. A phone can reach the detail and get back to the list.
   - Depends on: task 2.

4. Check the built page in a browser, including 1, the agent log, hidden reasons, and autoplay.
   - Acceptance: the four states above are visible, and autoplay can be paused and restarted.
   - Depends on: task 3.

## Risks

- Absolute asset paths would break the page under `/tech-demos/one-inbox/`. Mitigation: Vite `base: './'` and a check that `dist/index.html` has no root-absolute script or stylesheet URL.
- A timer that keeps running after pause would spoil the hands-free demo. Mitigation: one beat index drives autoplay, and Quarry's manual timer does not run while the demo is playing or paused.
- Copy that repeats Dream's landing page would miss the brief. Mitigation: original sentences, original names, and a fictional banner. The group names are the interaction labels the brief asked for.
- GitHub Pages has no server. Mitigation: no fetch, no API key, fixtures only.

## demo.json (draft)

- title: One Inbox
- description: A scripted Thursday for a solutions architect: customer mail, the SA floor, a coding agent's pull request, and a proposal slide in one list, already sorted, with the work drafted. Fictional data. No model and no accounts.
- date: 2026-12-16
- sourceUrl: https://dreaminbox.ai/
