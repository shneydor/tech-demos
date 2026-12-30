# The Seat

An unofficial, browser-only recreation of the setup Matt Wood describes in [The Seat](https://mattwood.blog/the-seat/).

## Goal

For anyone who read the essay and wants to feel how it would work. In under a minute they hold one button (or type, or tap a sample), say what they want, give a yes, and watch the work move across a second window meant for a TV. Then they ask "Where were we?" and get a short answer built from plain text notes. Done means the gallery card opens the near view with an example day already in progress, and nothing needs a server, a key, or an account.

## Source notes (what the demo is grounded in)

Read from the main page and its seven sub-pages (version 1, 30 December 2026).

- The Seat manages intent, knowledge, agents, and attention.
- Near view: a tablet within reach, only what is in hand, blank when there is nothing. Far view: a large screen across the room, a board for what lasts: the goal, what is under way, what needs me.
- Roles: the voice, the coordinator, workers, the librarian, the watchdog. Agents report by finishing.
- Anything that changes something waits for a yes. The voice says what will happen and asks "OK?".
- A thread note has Intent, Where it stands (Reached, Settled, Assumed, Open, Delegated, Changed, Next), Knowledge, and activities. Knowledge has eight types, and each line has a source, date, and confidence. Replaced lines are struck through and kept.
- The event log is append-only JSON Lines. Only the librarian edits threads, sources, and the index. 14 quiet days makes a thread dormant.
- Four thresholds: worth keeping, worth understanding, worth telling me, worth interrupting me.
- The voice never says words like thread, file, tag, index, folder, or librarian.

## In scope

1. **Talk.** A large round control. Hold it, or hold Space, to talk. A quick tap also starts and stops. Uses the Web Speech API, with a live transcript.
2. **Fallbacks.** A typed field, and one-tap sample intents. The typed field opens by itself when the browser has no speech recognition or the microphone fails.
3. **Near view.** The one item in hand: a proposal, live work, a result, or a brief. Yes, choose, redirect, and set aside. A short ranked list of what else needs you.
4. **Far view.** A second window at `?view=far`, kept in step with BroadcastChannel. Goal, live words, ranked attention, agent grid, threads drawn as lines through time, recent events. Dark, scales to the screen.
5. **Intent.** A deterministic router sends each request to an existing thread or starts a new one, picks a worker, and shows why.
6. **Knowledge.** A plain text view of `index.md`, `me.md`, `threads/`, `sources/`, and the event log. Links work, backlinks are listed, and a note can be corrected by hand. The text files are the source of truth for threads.
7. **Agents.** Researcher, Writer, Builder, and Scheduler as workers, plus the Coordinator, Librarian, and Watchdog. Scripted steps on timers, no model and no network.
8. **Attention.** A scored queue that says why each item is there, with the four thresholds.
9. **"Where were we?"** Said or tapped. Reads the note files and returns open threads, recent decisions, what is waiting, and what changed.
10. **Example day.** Seeded and labeled as example data. State persists in `localStorage`. Reset puts the day back.
11. **How this maps to the essay.** A short panel, including what differs from the essay.
12. **Credit footer.** Matt Wood, a link, unofficial, simulated agents, no affiliation.
13. **Tests.** `bun test` covers the router, librarian filing, attention ranking, and the "Where were we?" builder.

## Out of scope

- A real model, real search, real calendars, or real code changes. Results for free-form requests are labeled as stand-ins.
- Sync between devices. BroadcastChannel joins windows in one browser on one machine, so the far view goes to a TV as an extended or mirrored display.
- Live and staging slots, research mode, and authoring.
- Any claim about Matt Wood's setup beyond what the pages say.

## Stack

- Bun, Vite, React, TypeScript, plain CSS. Fonts are bundled from Fontsource.
- `bun run build` runs `tsc --noEmit && vite build` with `base: './'` and writes `dist/`.
- One reducer, `step(state, action, now)`, with no clock or randomness inside, so tests and replays are exact.
- One window at a time runs the reducer. It holds a Web Lock. Other windows send actions over the channel and draw the state they get back. When the owner closes, the next window takes over from `localStorage`.

## UX

- **First screen:** the near view with a Writer result in hand (two essay openings to choose from), the talk button, and samples.
- **Main interaction:** say it, hear one sentence ending in "OK?", say yes, watch it work, act on the result.
- **Look:** near is pale and quiet like paper. Far is a dark room. Color is kept for what needs you, because attention is scarce.
- **Empty:** nothing in hand is a valid, calm state. An empty queue says so.
- **Errors:** microphone refused, no microphone, no speech service, and popup blocked each get one plain sentence and a way on.
- **Access:** keyboard operable, visible focus, live regions for replies, reduced motion respected.
- No API key is used.

## File structure

```
apps/the-seat/
  PLAN.md  demo.json  package.json  bun.lock  bunfig.toml
  index.html  tsconfig.json  vite.config.ts  .gitignore
  public/favicon.svg
  src/
    main.tsx  styles.css
    lib/
      types.ts      shared types
      text.ts       tokens, slugs, dates
      notes.ts      thread note parse and render
      router.ts     intent to thread
      librarian.ts  events to notes
      attention.ts  ranking and thresholds
      resume.ts     "Where were we?"
      playbooks.ts  scripted agent behavior
      seed.ts       the example day
      engine.ts     the reducer
      store.ts      lock, channel, localStorage
      speech.ts     Web Speech API
      *.test.ts
    components/
      NearView.tsx  InHand.tsx  Talk.tsx
      FarView.tsx  Knowledge.tsx  EssayMap.tsx  Drawing.tsx
```

## Tasks

1. **Notes, router, librarian, attention, resume.** Accept: `bun test` passes for each, including a struck-through line that survives, and a resume that changes when a note's text changes. Depends on nothing.
2. **Engine, playbooks, seed.** Accept: a test drives request, yes, work, result, and choice to a filed decision. The Seat's replies never use its banned words. Depends on 1.
3. **Store and sync.** Accept: two windows show the same state, and closing the owner leaves the other running. Depends on 2.
4. **Near view and talk.** Accept: every sample works by tap, the typed field works, and the layout holds at 390, 820, and 1440 px. Depends on 3.
5. **Far view.** Accept: readable at 1920x1080 with no scrolling, and it follows typed words as they arrive. Depends on 3.
6. **Knowledge view and essay panel.** Accept: links open notes, backlinks are right, and a hand correction shows up in "Where were we?". Depends on 3.
7. **Verify.** Accept: the build runs from `/tech-demos/the-seat/` with no console errors, and screenshots and a video are on the PR. Depends on 4, 5, 6.

## Risks

- **Absolute asset paths on Pages.** `base: './'`, and views use a query and a hash, so a refresh never needs a server route.
- **Speech support varies.** Feature check, clear errors, and typed and tap paths that reach every feature. Some browsers send audio to their own speech service, and the panel says so.
- **Two windows writing state.** The Web Lock allows one writer.
- **Background tabs slow their timers.** Other windows also send ticks, and progress is worked out from timestamps.
- **Example data taken as real.** A label stays on both views, and stand-in results say what they are.

## demo.json (draft)

- `title`: The Seat
- `description`: Talk to a grid of simulated agents from a lounge chair. A near view for what is in hand, a far view for the TV, and one question: "Where were we?" An unofficial recreation of Matt Wood's essay.
- `date`: 2026-12-30
- `sourceUrl`: https://mattwood.blog/the-seat/
