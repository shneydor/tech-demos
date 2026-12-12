# ערב זוגי באייטיז

## Goal

A couple on one phone, tablet, or laptop can play a full Hebrew, RTL, 80s date-night evening: five rounds of original questions, trivia, missions, and confessions, or jump to any round and resume later. Done in the gallery means one click opens a static page at `/tech-demos/eighties-date-night/` with no server and no account.

## In scope

- Setup: two names (defaults כרית and אסימון if left blank) and a shoulder-pad avatar badge.
- Hub / evening map: play all five rounds in order or jump to any round, including the finale. Progress, scores, tokens, lights, and sticker placement persist in `localStorage`. A two-step reset clears the evening.
- Top bar: both scores, remaining אסימונים, an אורגן אורות toggle (soft pulsing party lights, respects reduced motion), and a playlist drawer of Israeli and international 80s tracks with Spotify and YouTube search links.
- Round 1 — בחן את עצמך: 8 magazine-style scenarios. Pass-the-phone or side-by-side answers, then an 80s match score and a Maariv LaNoar-style verdict.
- Round 2 — טריוויה: 12 checked questions on love and relationships in 80s music, TV, and film (Israeli and international). Each player starts with 3 Asimon tokens, spent on that player's questions for a 50/50 or a 45-second חבר טלפוני hint.
- Round 3 — משימות: 10 light couple challenges (Hanoch Rosen-style mime with a secret prompt, Mili & Nili-style lip-sync, shelter slow dance, pickup line, soap confession, popping-candy faces, shoulder-pad pose, and more) with a countdown and הצלחנו / דלג.
- Round 4 — מי מאיתנו?: 12 prompts, including who owned the dance floor and who pored over Encyclopedia Aviv. Cassette paddles, a hide, then a 3-2-1 שלוף קסטה reveal. Points when they match.
- Round 5 — וידויים: 12 confession cards, turn-taking flip, וידוי אמיץ, and reaction stickers.
- Finale: scoreboard, couple title, and an SVG sticker sheet the leader (or both, on a tie) can click or drag onto a closet door and rearrange. Placements persist.

## Out of scope

- A server, accounts, multiplayer across two devices, or a synced remote.
- Real audio playback inside the page (the playlist links out).
- API keys, a model, or committed secrets.
- Copyrighted lyrics or copied commercial card copy. Trivia uses short, sourced facts, not song lyrics.
- Changes outside `apps/eighties-date-night/`.

## Stack

- Bun, Vite 8, React 19, TypeScript. No UI kit.
- `bun run build` runs `tsc --noEmit && vite build`.
- Vite `base: './'` so assets resolve under `/tech-demos/eighties-date-night/`.
- Output directory: `apps/eighties-date-night/dist`.
- Client-only. Fonts: Heebo, Rubik, and Secular One.

## UX

- First screen: names, avatar badges, full-evening start, or the map. Resume if a game is already stored.
- Main loop: one card at a time, big tap targets, pass-the-phone covers so the other person does not read ahead.
- Empty evening: zero scores, three tokens each, no stickers on the door. Reset returns here.
- Errors: bad `localStorage` is ignored and a fresh evening starts. Lifelines do nothing when the player is out of tokens or the question is already answered.
- No API key.

## File structure

- `apps/eighties-date-night/PLAN.md`
- `apps/eighties-date-night/demo.json`
- `apps/eighties-date-night/package.json`
- `apps/eighties-date-night/bunfig.toml`
- `apps/eighties-date-night/bun.lock`
- `apps/eighties-date-night/vite.config.ts`
- `apps/eighties-date-night/tsconfig.json`
- `apps/eighties-date-night/index.html`
- `apps/eighties-date-night/public/favicon.svg`
- `apps/eighties-date-night/src/main.tsx`
- `apps/eighties-date-night/src/vite-env.d.ts`
- `apps/eighties-date-night/src/App.tsx`
- `apps/eighties-date-night/src/styles.css`
- `apps/eighties-date-night/src/content.ts`
- `apps/eighties-date-night/src/game.ts`
- `apps/eighties-date-night/src/components/` (shell, rounds, door, icons)

## Tasks

1. Scaffold the Vite app (`base: './'`, `demo.json`, Hebrew `index.html`).
   - Acceptance: `bun run build` emits `dist/index.html` with relative asset URLs.
   - Depends on: none.
2. Author original Hebrew content and pure scoring (`content.ts`, `game.ts`).
   - Acceptance: 8 quiz items, 12 trivia items with a cited fact note, 10 missions, 12 who-prompts, 12 confessions; scores and tokens derive from progress so they cannot double-count.
   - Depends on: task 1.
3. Build setup, hub, top bar, lights, and playlist.
   - Acceptance: names and badges save; map opens any round; lights toggle a background wash; playlist links open out; refresh restores state.
   - Depends on: task 2.
4. Build the five rounds and the sticker door.
   - Acceptance: a couple can finish each round on a 390px and a 1280px viewport; cassette reveal, timers, lifelines, confession flip, and drag-or-click stickers all work; reset clears the evening.
   - Depends on: task 3.

## Risks

- Absolute asset paths break GitHub Pages. Mitigation: Vite `base: './'` and a build check that `dist/index.html` has no root-absolute script/src.
- A trivia miss would ship a wrong fact. Mitigation: every answer is a checked public fact (Eurovision.com, album credits, contemporary reporting). Hints do not invent a second answer.
- Seizure-y lights. Mitigation: slow, low-contrast blobs, and no animation when `prefers-reduced-motion` is set.
- Shared-screen peeking. Mitigation: pass-the-phone covers and locked cassette flaps before the reveal.

## demo.json (draft)

- title: ערב זוגי באייטיז
- description: משחק זוגי בעברית לערב על הספה: שאלון בסגנון מעריב לנוער, טריוויה עם אסימוני חבר טלפוני, משימות, שלטי קסטות, וידויים ודלת ארון למדבקות.
- date: 2026-12-12
- sourceUrl: https://boxrocks.co.il/
