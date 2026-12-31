# Presence Coach

## Goal

For anyone about to face a board question or a pitch. A visitor picks a hard question, answers it in about 60 seconds by speaking or typing, and gets eight plain pass/fix checks, each tied to a named lesson from the source article. Then they try again and see which checks moved. Done means the gallery card opens straight into the rehearsal, a sample answer can be scored in two clicks, and nothing needs a server, an account, or a key.

Source: Michael Barrick's X article "10 Harvard and Stanford Lessons on Executive Presence, And How to Use Each One". Only its lessons and the research it cites are used. The product it promotes is left out.

## In scope

1. **Prompt picker.** "Why did you miss the number?", "What happens next on X?" (X is editable), "The question you hope nobody asks" (the visitor can write it down), and a custom prompt.
2. **Record.** A 60-second dial. Live transcript through the Web Speech API where the browser has it. The answer box always accepts typed or pasted text. Two labeled sample answers per prompt (rough and stronger). Without speech recognition the dial still works as a clock.
3. **Camera (optional).** Webcam preview with a hide-self-view toggle (lesson 7). Nothing is recorded.
4. **Analysis.** Deterministic rules in plain TypeScript. No model and no network call. Eight checks:
   - Straight answer: evasion and stacked hedges (lesson 9)
   - Point first: no wind-up, point not buried (lesson 4)
   - What? So What? Now What? in order (lesson 8)
   - Big number made concrete (lesson 5)
   - Clear sentence endings (lesson 6)
   - Filler words (lesson 6)
   - Pace in words per minute (lesson 6)
   - Quiet seconds, from speech timing (lesson 6)
5. **Scorecard.** Pass, fix, or not scored for each check, with the evidence, one short tip, and a citation that opens the lesson. A marked-up transcript shows where each finding came from. Labeled as heuristic demo scoring, not validated measurement.
6. **Lessons drawer.** All 10 lessons in one or two sentences with the person or institution the article credits. Lesson 2 says the power pose did not replicate. Two timed drills: "I am excited" (lesson 1) and the silent half minute (lesson 3, with optional silent filming held in memory).
7. **Retry flow.** The last 5 attempts live in `localStorage`. A grid shows each check across attempts and what changed since the previous one. The visitor can clear it.
8. **Footer.** Credits the article and says this is an unofficial demo.
9. **Tests.** `bun test` for filler counting, WPM, structure detection, scoring determinism, and the other rules.

## Out of scope

- A server, an account, an API key, or any LLM.
- Judging voice, face, posture, or emotion.
- Audio recording or playback. Languages other than English.
- Claims of accuracy. Thresholds are this demo's own settings.
- Any mention of the product promoted in the article.
- Changes outside `apps/presence-coach/`.

## Stack

- Bun, Vite, React, TypeScript, hand-written CSS. Fonts are bundled from Fontsource, so the page makes no third-party request of its own.
- `bun run build` runs `tsc --noEmit` and then `vite build` with `base: './'`, writing static files to `dist/`.

## UX

- **First screen.** Prompt choices on top. Below, a dark stage with the question, the dial, and the answer box, next to a scorecard that lists the eight checks before anything is scored.
- **Main interaction.** Record (or type, or load a sample), fix up the transcript if needed, press "Score my answer", read the first thing to fix, press "Try again".
- **Empty state.** The scorecard lists what will be checked. Scoring needs at least 8 words, and the page says so.
- **Error states.** Mic blocked, speech service unreachable, no speech recognition, camera blocked. Each says what happened and points at typing.
- **Not scored.** Pace needs a duration. Quiet seconds needs a recording. The number check needs a big number. These show as "Not scored" and stay out of the total.
- **Narrow screens.** One column: prompts, stage, scorecard, progress.
- **Honest notes in the UI.** Some browsers send mic audio to their own speech service. Browser transcripts often drop "um" and "uh" and leave out punctuation, so each phrase break is treated as a period and the text can be edited before scoring.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `index.html`, `tsconfig.json`, `vite.config.ts`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/vite-env.d.ts`
- `src/components/`: `PromptPicker`, `Stage`, `Dial`, `CameraPreview`, `Scorecard`, `MarkedTranscript`, `Progress`, `LessonsDrawer`, `Drills`
- `src/hooks/`: `useRehearsal.ts` (clock and speech recognition), `useCamera.ts`
- `src/lib/`: `text.ts`, `analyze.ts`, `lessons.ts`, `prompts.ts`, `attempts.ts`, `transcript.ts`, and their tests

## Tasks

1. **Scaffold** the app, `demo.json`, and config.
   - Acceptance: `bun run build` writes `dist/index.html` with relative asset URLs.
   - Depends on: none.
2. **Analysis rules and tests.**
   - Acceptance: `bun test` passes. "I would like" is not a filler and "it was, like, hard" is. The article's own "Sales are down 8 percent" example passes the structure check. The same input always gives the same result. Every rough sample has fixes and every stronger sample passes.
   - Depends on: 1.
3. **Rehearsal stage**: prompts, dial, recording, typing, samples, camera.
   - Acceptance: a sample can be loaded and scored in two clicks. With speech recognition, words appear live and can be edited after stopping. Without it, the page says so and the clock still works.
   - Depends on: 1.
4. **Scorecard and marked-up transcript.**
   - Acceptance: every check shows a status, evidence, one tip, and a lesson citation. The heuristic label is visible next to the score.
   - Depends on: 2, 3.
5. **Lessons drawer and drills.**
   - Acceptance: 10 lessons with credits. Citations open the matching lesson. Both drills count down and finish.
   - Depends on: 1.
6. **Attempts and progress.**
   - Acceptance: a sixth attempt pushes out the oldest. The grid survives a reload. Changes since the previous attempt are named for each check.
   - Depends on: 2, 4.
7. **Verify the built site** from `/tech-demos/presence-coach/` at desktop and phone widths.
   - Acceptance: no console errors, no failed requests, no sideways scroll, and screenshots plus a video for the PR.
   - Depends on: all.

## Risks

- **Absolute asset paths** would break the Pages subpath. `base: './'`, bundled fonts, and no client-side routes avoid that.
- **Speech recognition varies by browser.** Typing and samples never depend on it. Sessions that end early restart until the visitor stops.
- **Rules misread language.** Each check shows its evidence, and the page says the scoring is heuristic.
- **Pause timing is approximate.** It comes from when words arrive, not from audio. The check says so and stays "Not scored" when there is too little timing.
- **Stored attempts could be malformed.** They are validated on load and dropped if they do not fit.

## demo.json (draft)

- title: Presence Coach
- description: Rehearse a 60-second answer to a hard question. Speak or type it, get eight rule-based checks tied to ten Harvard and Stanford lessons on executive presence, then try again and see what improved. Heuristic demo scoring, all in your browser.
- date: 2026-12-31
- sourceUrl: https://x.com/RealMikeBarrick/status/2138349420202918205
