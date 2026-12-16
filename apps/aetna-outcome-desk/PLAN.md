# Aetna outcome desk

## Goal

A visitor opens the gallery card and plays one Automat-it solutions-architecture request two ways. The request is the Aetna Health clinical-study approval work from a real session. On the left, the architect prompts for each piece of a proposal and nothing starts until the next prompt. On the right, they hand off one outcome — prefilled with "Turn the Aetna Health clinical-study approval request into a solution proposal I can take to review." — and a scripted desk produces a problem restatement, an example approval-flow sketch, risks and open questions, and a proposal outline, pausing only for approve / change / reject. The end state on the desk is a review packet with example sections labeled. A meter compares both sides with Charles Lamanna's illustrative yardstick of 10 hours of work for every 10 minutes of attention. Done means the page is obviously a scripted replay, session facts stay separate from example data, and both sides are readable on a phone and on a desktop.

## In scope

- One static page. A header, a replay banner, a fact legend, a yardstick meter, then two columns (stacked on a narrow screen).
- Left, "Today's chat": empty thread, a text field, and one suggested next line. Four scripted prompts, in order: restate the problem, sketch the flow, list the risks, draft the outline. Each send waits, then reveals that piece only. Further sends get a finished-script reply and add attention with no more work.
- Right, "Outcome desk": the outcome textarea is prefilled and editable until handoff. After one handoff the desk produces, with no further prompts: problem restatement, architecture sketch, risks and open questions, proposal outline, then a review packet. The stream pauses for three judgments: who owns the workflow (Chief Marketing MD versus clinical operations or medical affairs), whether the narrowest first slice is the approval check plus the verification email, and whether the packet goes to review while the status-quo questions are still open. Approve, Change, and Reject. Change asks for one line and later cards quote it. Reject and Approve change later card copy. Human minutes accrue only for the handoff and the judgments.
- Session facts, shown as such: Automat-it customer solution; automate clinical study approvals by reading study documents, confirming every city and state has approved, sending tailored verification emails, and profiling and recruiting more than 100 in-network doctors; each manual step is 2 to 5 hours at $500 an hour; customer is Aetna Health, New York; the sponsor who agreed is the Chief Marketing MD; office hours pushed back that clinical operations or medical affairs usually own this; a real person on their side will work with Automat-it; why now is that governance and clinical study delays are holding up funding for new projects; the session stopped at who does the work today, cost per unit, and studies per year.
- Example data, labeled on the page: the flow sequence, the first-slice recommendation, proposal wording, and any architecture choice. No invented city counts, study volumes, timelines, counterpart names, or annual savings presented as Aetna facts.
- Meter: human minutes, illustrative work hours, and hours of work per 10 minutes, with a tick at 10. Four chat prompts land on 1.0. All-approve desk path lands on 10.0. A rewrite drops the desk under 10. Zero attention has no rate.
- Persistent label: scripted replay, no model is called, minutes and hours are illustrative.
- Reset on each side.
- `bun test` covers the yardstick math, chat totals, desk totals for approve and change, judgment copy, the outcome quote, example-data labeling, and that the packet does not invent a studies-per-year figure.

## Out of scope

- A live model, an API key, a backend, accounts, or persistence beyond the page session.
- Editing `apps/outcome-desk/`, `apps/office-hours-whiteboard/`, the gallery, CI, root config, or `tracking/`.
- Sending email, recruiting doctors, or claiming the yardstick was measured.
- A second customer script.

## Stack

- Bun, Vite, React, TypeScript. No UI kit. One CSS file, so the page can look like a review packet rather than a component library.
- `bun run build` runs `tsc -b && vite build`. Vite `base` is `'./'`, so assets are relative and the demo loads at `/tech-demos/aetna-outcome-desk/`.
- Output is static files in `apps/aetna-outcome-desk/dist`. No server is required to play it.
- Dependency versions match `apps/outcome-desk` so `minimumReleaseAge` accepts them. The app carries its own `bunfig.toml` with the same three-day floor.

## UX

- First screen: title, the Lamanna quote with its citation, the replay banner, a two-badge legend (From the session / Example data), an empty meter with the 10h tick, an empty chat with the first suggested prompt, and the prefilled outcome.
- Main interaction: send the four prompts on the left; hand off once on the right and answer the three interruptions. The desk keeps working between judgments.
- Empty: Send is disabled until the chat field has text. Hand off is disabled until the outcome has text. Change cannot be confirmed on a blank line.
- Waiting: the chat shows "Writing a reply…" and will not accept another send until the reply lands. The desk shows a working line ("Your attention is not running.") and a stepper. A judgment replaces that line until Approve, Change, or Reject. The judgment scrolls into view.
- Errors: there is no network. The only blocks are empty fields.
- Narrow screens: meter, then chat, then desk. Judgment actions stack under 720px. Type stays at least 16px. Text wraps inside cards.
- Wide screens: panes sit side by side. The meter sticks to the top so the yardstick stays visible while the packet is on screen.
- Motion: a small pulse on the working line. `prefers-reduced-motion` drops the pulse. Timers still advance the script. Judgment scroll uses auto when reduced motion is requested.
- End: after the last work step, a closing line. Approve marks the packet review-ready. Reject holds it and says it is not marked review-ready. Change quotes the architect's line. Example sections stay labeled on every path. Status-quo numbers stay blank on every path.

### Illustrative accounting (locked)

Attention and work are script constants, not a stopwatch and not a measurement of a model.

- Chat: each send, including sends after the four scripted replies, costs 2 minutes. The four replies are 12, 14, 10, and 12 minutes of illustrative work (48 minutes, 0.8 hours). Four prompts → 8 minutes of attention → 1.0 hour of work per 10 minutes.
- Desk handoff: 1.5 minutes. Approve or reject: 0.5 minutes. Change: 1.0 minute.
- Desk work, in minutes: problem 48, flow 30, risks 42, outline 36, packet 24 (180 minutes, 3.0 hours). Hours are added when the card appears. The choice changes the words, not the work total.
- All approve: 1.5 + 0.5 × 3 = 3.0 minutes and 3.0 hours → 10.0 on the yardstick.
- One change and two straight calls: 3.5 minutes and 3.0 hours → 8.6, under the tick.
- The meter rounds both inputs to one decimal before dividing, so the label matches the numbers on screen. Zero attention yields no rate.

### Desk script (locked)

1. Work, Problem. Restate session facts only. Quote the outcome the visitor handed off.
2. Work, Flow. Example sequence: study documents, city and state approval check, tailored verification email drafted for a person to send, then profiling and recruiting more than 100 in-network doctors. No counts or timelines.
3. Judgment, Owner. "Name the Chief Marketing MD as the workflow owner?" Approve names them owner and keeps the office-hours pushback. Reject leaves ownership with clinical operations or medical affairs and keeps the Chief Marketing MD as the sponsor who agreed. Change quotes the architect.
4. Work, Risks. Open questions from the session, plus example risks. Wording follows the owner call.
5. Judgment, Slice. "Make the first slice the approval check plus the verification email?" Approve parks doctor recruiting on a later slice. Reject keeps recruiting in the first slice. Change quotes the architect. The slice is example data either way.
6. Work, Outline. Nine-part outline for internal review. Session lines and example lines are both visible. First slice and owner follow the calls.
7. Judgment, Review. "Take this to review with the status-quo questions still open?" Approve marks it review-ready and leaves who-does-the-work, cost per unit, and studies per year blank. Reject holds the draft. Change quotes the architect. No path fills those blanks with numbers.
8. Work, Packet. Cover sheet for the review. Repeats the calls, labels example sections, and states the review status.

## File structure

- `apps/aetna-outcome-desk/PLAN.md`
- `apps/aetna-outcome-desk/demo.json`
- `apps/aetna-outcome-desk/package.json`
- `apps/aetna-outcome-desk/bunfig.toml`
- `apps/aetna-outcome-desk/tsconfig.json`
- `apps/aetna-outcome-desk/tsconfig.app.json`
- `apps/aetna-outcome-desk/tsconfig.node.json`
- `apps/aetna-outcome-desk/vite.config.ts`
- `apps/aetna-outcome-desk/index.html`
- `apps/aetna-outcome-desk/public/favicon.svg`
- `apps/aetna-outcome-desk/src/main.tsx`
- `apps/aetna-outcome-desk/src/App.tsx`
- `apps/aetna-outcome-desk/src/index.css`
- `apps/aetna-outcome-desk/src/vite-env.d.ts`
- `apps/aetna-outcome-desk/src/lib/replay.ts`
- `apps/aetna-outcome-desk/src/lib/replay.test.ts`
- `apps/aetna-outcome-desk/src/components/Meter.tsx`
- `apps/aetna-outcome-desk/src/components/ChatPane.tsx`
- `apps/aetna-outcome-desk/src/components/DeskPane.tsx`

## Tasks

1. Scaffold the Vite app, `demo.json`, and the Bun build with `base: './'`.
   - Acceptance: `bun run build` writes `dist/index.html` and asset URLs are relative (`./assets/...`), with no root-absolute script or stylesheet URLs.
   - Depends on: none.

2. Encode the chat script, the desk script, the session-versus-example badges, and the yardstick math in `replay.ts`, with tests.
   - Acceptance: `bun test` passes the totals in "Illustrative accounting", checks that an owner rejection changes the risk copy, checks that a changed line is quoted, checks that the flow card is marked example data, and checks that the packet leaves studies per year unanswered.
   - Depends on: 1.

3. Build the two panes, the judgment flow, the legend, and the meter.
   - Acceptance: a prompt does not produce a second reply by itself; the desk produces the next artifact during a working beat with human minutes unchanged; a judgment pauses the stream until Approve, Change, or Reject; the meter shows 1.0 and 10.0 on the scripted paths above; the prefilled outcome is the Aetna review sentence.
   - Depends on: 2.

4. Style for desktop and a narrow viewport.
   - Acceptance: at a wide width the panes sit side by side and the meter stays on screen while the packet is in view; at 390px the sections stack, text does not overflow, the banner and the example-data legend are still visible, and judgment actions stack.
   - Depends on: 3.

## Risks

- Absolute asset paths would break GitHub Pages under `/tech-demos/aetna-outcome-desk/`. Mitigation: Vite `base: './'` and a production build check that `dist/index.html` has no root-absolute script or stylesheet URLs.
- A visitor could read example architecture or the hour counts as Aetna facts or as a measured benchmark. Mitigation: the banner, the legend, the meter, and each card say what is from the session and what is example data. The packet never fills studies per year, cost per unit, or who does the work today.
- A fast double-click could skip a judgment or double-count minutes. Mitigation: the desk ignores handoff and judgment actions unless that phase is current; the chat ignores sends while a reply is in flight.
- `minimumReleaseAge` could refuse a brand-new package. Mitigation: depend only on versions already used by `apps/outcome-desk`.
- Copying the Harborline script would miss the brief. Mitigation: this app's script is the Aetna session only. The other app is not modified and is not imported.

## demo.json (draft)

- title: Aetna outcome desk
- description: A scripted replay of an Automat-it solutions-architecture request for Aetna Health. Prompt for each piece of the proposal, or hand off one outcome and step in only to judge. Session facts stay separate from example data. No model is called.
- date: 2026-12-16
- sourceUrl: https://www.windowslatest.com/2026/12/15/well-laugh-at-the-idea-of-prompts-a-top-microsoft-exec-wants-ai-to-do-10-hours-of-work-for-every-10-minutes-you-spend-with-it/
