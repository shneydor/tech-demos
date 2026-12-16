# Outcome desk

## Goal

A visitor opens the gallery card and, in one sitting, plays the same fictional Thursday customer meeting two ways. On the left they are stuck in today's chat: every next piece waits for another prompt, and each prompt costs illustrative attention. On the right they hand off one outcome — the example is "Prep me for Thursday's customer meeting." — and a scripted desk keeps producing a brief, questions, risks, and a follow-up, stopping only for approve / change / reject. A meter puts both sides against Charles Lamanna's yardstick of about 10 hours of work for every 10 minutes of human time. Done means the page is obviously a scripted replay, the hours are labeled illustrative, and both sides are readable on a phone and on a desktop.

## In scope

- One static page, two columns (stacked on a narrow screen), plus a meter that is always in view.
- Left, "Today's chat": an empty thread, a text field, and one suggested next line the visitor can place in the field. Sending a prompt shows it, waits, then reveals the next scripted reply. Nothing arrives until they send again. The panel counts prompts and illustrative attention minutes.
- Right, "Outcome desk": a textarea prefilled with "Prep me for Thursday's customer meeting.", editable before handoff. After handoff, artifacts stream on a timer with no further prompt: brief, questions, risks, draft follow-up, then a short "still holding the outcome" watch note. The stream pauses for three judgment calls (lead with the late sailings, mark the renewal, queue or hold the follow-up). Each call offers Approve, Change, and Reject. Change asks for one line and uses it in the later cards. Reject and Approve change the later card copy. Human minutes on this side accrue only for the handoff and for those judgments, not while artifacts are being produced.
- Meter: human minutes, illustrative work hours, and hours of work per 10 minutes of attention, with a tick at 10. The all-approve desk path lands on 10.0. Six chat prompts land on 1.0. A rewrite drops the desk rate under 10 because it costs more attention for the same scripted work.
- A persistent label that this is a scripted replay, that no model is called, and that the minutes and hours are illustrative, not measured productivity.
- Fictional account throughout (Harborline Freight, Priya Shah, Savannah sailings). The visitor's outcome sentence is quoted on the brief; the dossier stays the Harborline script.
- Reset on each side.
- `bun test` covers the yardstick math, the chat totals, the desk totals for approve and change, and that judgment copy actually changes.

## Out of scope

- A live model, an API key, a backend, accounts, or persistence beyond the page session.
- Real customer data, real email sending, or a claim that Copilot hits this rate today.
- Editing the gallery, CI, or `tracking/`.
- More than one scripted meeting.

## Stack

- Bun, Vite, React, TypeScript. No UI kit. Styles are one CSS file so the page can look like a paper desk rather than a component library.
- `bun run build` runs `tsc -b && vite build`. Vite `base` is `'./'`, so assets are relative and the demo loads at `/tech-demos/outcome-desk/`.
- Output is static files in `apps/outcome-desk/dist`. No server is required to play it.

## UX

- First screen: the quote, the replay banner, an empty meter with the yardstick tick already drawn, an empty chat, and the prefilled outcome.
- Main interaction: send prompts on the left; hand off once on the right and answer the three interruptions.
- Empty: Send is disabled until the chat field has text. Hand off is disabled until the outcome has text. Change cannot be confirmed on a blank line.
- Waiting: the chat shows "Writing a reply…" and will not accept another send until the reply lands. The desk shows a working line ("Your attention is not running.") and a stepper. A judgment replaces that line with the call and three actions.
- Errors: there is no network, so there is no request failure. The only blocks are empty fields.
- Narrow screens: the meter stacks, then the chat, then the desk. Judgment actions stack under 480px. Type stays at least 16px.
- Motion: cards ease in. `prefers-reduced-motion` drops the easing. Timers still advance the script, because the waits are the product.

### Illustrative accounting (locked)

Attention and work are script constants, not a stopwatch and not a measurement of a model.

- Chat: each send, including sends after the six scripted replies, costs 2 minutes. The six replies are 6, 17, 11, 13, 18, and 7 minutes of illustrative work (72 minutes, 1.2 hours). Six prompts → 12 minutes of attention → 1.0 hour of work per 10 minutes.
- Desk handoff: 1.5 minutes. Approve or reject: 0.5 minutes. Change: 1.0 minute.
- Desk work, in minutes: brief 48, questions 30, risks 42, follow-up 36, watch 24 (180 minutes, 3.0 hours). These hours are added when the card appears, including after a reject or a change. The choice changes the words, not the work total.
- All approve: 1.5 + 0.5 × 3 = 3.0 minutes and 3.0 hours → 10.0 on the yardstick.
- One change and two straight calls: 3.5 minutes and 3.0 hours → 8.6, under the tick.
- The meter rounds both inputs to one decimal before dividing, so the label matches the numbers on screen. Zero attention yields no rate.

## File structure

- `apps/outcome-desk/PLAN.md`
- `apps/outcome-desk/demo.json`
- `apps/outcome-desk/package.json`
- `apps/outcome-desk/bunfig.toml`
- `apps/outcome-desk/tsconfig.json`
- `apps/outcome-desk/tsconfig.app.json`
- `apps/outcome-desk/tsconfig.node.json`
- `apps/outcome-desk/vite.config.ts`
- `apps/outcome-desk/index.html`
- `apps/outcome-desk/public/favicon.svg`
- `apps/outcome-desk/src/main.tsx`
- `apps/outcome-desk/src/App.tsx`
- `apps/outcome-desk/src/index.css`
- `apps/outcome-desk/src/vite-env.d.ts`
- `apps/outcome-desk/src/lib/replay.ts`
- `apps/outcome-desk/src/lib/replay.test.ts`
- `apps/outcome-desk/src/components/Meter.tsx`
- `apps/outcome-desk/src/components/ChatPane.tsx`
- `apps/outcome-desk/src/components/DeskPane.tsx`

## Tasks

1. Scaffold the Vite app, `demo.json`, and the Bun build with `base: './'`.
   - Acceptance: `bun run build` writes `dist/index.html` and asset URLs are relative.
   - Depends on: none.

2. Encode the chat script, the desk script, and the yardstick math in `replay.ts`, with tests.
   - Acceptance: `bun test` passes the totals in "Illustrative accounting" and checks that a rejected lead changes the risk copy.
   - Depends on: 1.

3. Build the two panes, the judgment flow, and the meter.
   - Acceptance: a prompt does not produce a second reply by itself; the desk produces the next artifact during a working beat with human minutes unchanged; a judgment pauses the stream until Approve, Change, or Reject; the meter shows 1.0 and 10.0 on the scripted paths above.
   - Depends on: 2.

4. Style for desktop and a narrow viewport, including the replay banner.
   - Acceptance: at a wide width the panes sit side by side; at 390px they stack, text does not overflow, and the banner is still visible.
   - Depends on: 3.

## Risks

- Absolute asset paths would break GitHub Pages under `/tech-demos/outcome-desk/`. Mitigation: Vite `base: './'` and a production build check that `dist/index.html` has no root-absolute script or stylesheet URLs.
- A visitor could read the hour counts as a Copilot benchmark. Mitigation: the banner, the meter legend, and each card say the figures are illustrative and from the script.
- A fast double-click could skip a judgment or double-count minutes. Mitigation: the desk ignores handoff and judgment actions unless that phase is current; the chat ignores sends while a reply is in flight.
- `minimumReleaseAge` could refuse a brand-new package. Mitigation: depend only on versions already used elsewhere in this repo.

## demo.json (draft)

- title: Outcome desk
- description: A scripted replay of one Thursday meeting two ways: prompt for every piece on the left, hand off a single outcome on the right, and compare illustrative minutes with Charles Lamanna's 10-hours-per-10-minutes yardstick. No model is called.
- date: 2026-12-16
- sourceUrl: https://www.windowslatest.com/2026/12/15/well-laugh-at-the-idea-of-prompts-a-top-microsoft-exec-wants-ai-to-do-10-hours-of-work-for-every-10-minutes-you-spend-with-it/
