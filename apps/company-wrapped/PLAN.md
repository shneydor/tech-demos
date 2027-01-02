# Company Wrapped

## Goal

A gallery visitor opens one card and, in under a minute, plays a Spotify-Wrapped-style year in review for a fictional company, then tweaks the name, brand color, and a few metrics and watches the same phone-shaped story update. Done means the page is a static GitHub Pages demo of Miriam Horovicz's open `company-wrapped` skill: 14 tap-through cards built from the skill's card catalog, English and Hebrew, a live editor, and an "Under the hood" inspector that explains how the Markdown skill turns read-only company exports into a branded recap.

## Research (checked 2026-12-19, not guessed)

Source bookmark: https://x.com/MHorovicz/status/2133639276961153190 (Hebrew post, 17 Dec 2026). Miriam Horovicz asked Claude to run on her company's system data and make a yearly recap in the company's design, then published the skill at https://github.com/Miriam2040/company-wrapped (MIT, commit `bd3f23732e36309439ed81d69c5428f2323a1dc0`).

The repo is Markdown only: `README.md`, `skills/company-wrapped/SKILL.md`, and five references (`interview.md`, `data-sources.md`, `card-catalog.md`, `kindness-and-privacy.md`, `design.md`). There is no HTML template, no JSON schema, and no sample company. The skill interviews the requester, pulls numbers read-only, picks 12 to 16 cards, writes one self-contained HTML page, and reviews it in small loops.

What every Wrapped needs, from `design.md`:

- Phone-shaped cards, about 420 by 860, rounded, centered on a laptop and full-screen under about 480px.
- Progress bars, tap right for next and left for back, swipe, arrow keys, Home and End, `page.html#5` opens card 5.
- Big numbers count up when the card opens. `?still` turns motion off.
- Each card: a small caps label, a big number or a title of five words or fewer, one line of about twelve words, at most three snippets, one visual drawn from the data.
- Brand colors with WCAG AA contrast, or one of three presets: Pop, Mono, Soft.
- Kindness: no bug stats, no shaming, no customer names, money as a daily rate of coffees.

The post's attached image is the opener card from the catalog: sage ground, small-caps "YEAR IN REVIEW", "Our Year," in dark green, italic "Wrapped", and "Tap to start."

The skill files are in English. The launch post is in Hebrew, so this demo ships both languages and an RTL layout for Hebrew.

## In scope

- A 14-card deck that follows `card-catalog.md`: opener, the big one, what customers got, AI teammate, busiest day, did you know, tokens, the year in one card, where we started, working anytime, chat year, two awards, that's a wrap.
- Default story: **Ashmere Cloud — 2026 Wrapped**, labeled fictional example data on the page.
- A second preset, **Lumen Harbor**, plus a live editor for company name, brand color, product updates, AI co-author share, coffees a day, headcount, and late-night messages. Edits rebuild the open story immediately.
- Story player: progress bars, tap/click zones, swipe, arrow keys, Home, End, previous/next buttons, auto-advance toggle, count-up numbers, hash `#N`, and `?still`.
- English and Hebrew, with `dir="rtl"` in Hebrew. Language choice is stored in `localStorage`.
- Design presets Pop, Mono, and Soft from `design.md`, plus a brand color that tints the signature ground. Text/ground pairs stay at WCAG AA.
- "Under the hood" inspector: the seven skill steps, the data-source traps, kindness rules, and links to the GitHub repo and the bookmark.
- `demo.json`, relative Vite build, Bun, `bun test` for deck length, fictional labeling, editor updates, and contrast.

## Out of scope

- Running Claude, reading Slack/GitHub/Linear, or uploading a real export. The numbers are a bundled fictional ledger.
- A server, accounts, publishing a private link, or screenshot/GIF/MP4 export of the cards.
- Copying Miriam's real company numbers. The post does not publish them, and this demo must not invent a recap of a real team.
- Changes outside `apps/company-wrapped/` and the approved bookmark in `tracking/seen-bookmarks.json`.

## Stack

- Bun. `apps/company-wrapped/bunfig.toml` sets `minimumReleaseAge = 259200`, matching the repo root.
- Vite + React + TypeScript. `bun run build` is `tsc --noEmit && vite build`. Vite `base: './'` writes relative asset URLs into `apps/company-wrapped/dist` for `https://shneydor.github.io/tech-demos/company-wrapped/`.
- No UI kit. One CSS file. Fonts from Google Fonts, as `design.md` allows: Fraunces and Nunito Sans for the Soft look that matches the post's opener, plus Heebo for Hebrew.
- Client-only. No API key.

## UX

- First screen: a short header (title, fictional-data banner, language, preset, inspector), then the phone card on the opener: "Our Year, Wrapped" / "Tap to start."
- Main interaction: tap, swipe, or arrow through the 14 cards. Auto-advance is off until the visitor turns it on. The editor sits beside the phone on a laptop and under it on a narrow screen. Changing a field updates the card that is open.
- Empty: the Ashmere Cloud ledger always loads, so the story is never blank. A blank company name falls back to the preset name.
- Errors: a brand color that fails contrast is darkened or lightened until the pair passes, and the editor says so. Bad `localStorage` is ignored.
- Narrow screens: the phone fills the viewport; header controls wrap; the editor and inspector stack below.
- Motion: count-up and gentle drawing motion on the open card only. `prefers-reduced-motion` and `?still` skip them.

## File structure

- `PLAN.md`, `demo.json`, `bunfig.toml`, `package.json`, `bun.lock`, `.gitignore`, `index.html`, `vite.config.ts`, `tsconfig.json`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/data/companies.ts` — Ashmere Cloud and Lumen Harbor fictional ledgers, including a monthly shape used when product updates change
- `src/lib/types.ts`, `src/lib/deck.ts`, `src/lib/theme.ts`, `src/lib/i18n.ts`, `src/lib/deck.test.ts`
- `src/components/StoryPlayer.tsx`, `src/components/CardView.tsx`, `src/components/Editor.tsx`, `src/components/Inspector.tsx`
- `tracking/seen-bookmarks.json` (approved entry for this bookmark)

## Tasks

1. Scaffold the Vite app, relative `base`, `demo.json`, and `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Depends on: none.
2. Encode the two fictional ledgers and build a 14-card deck from them, with tests.
   - Acceptance: `bun test` checks 14 cards, Ashmere Cloud's product-update total, that a metric edit changes the matching card, and that a low-contrast brand color is corrected.
   - Depends on: 1.
3. Build the story player and the card visuals from `design.md`.
   - Acceptance: tap, arrows, Home, End, hash, progress bars, count-up, and auto-advance all move or hold the deck; the opener matches the catalog copy.
   - Depends on: 2.
4. Add the live editor, the second preset, English/Hebrew, and the inspector.
   - Acceptance: switching to Lumen Harbor or editing Ashmere's name updates the opener; Hebrew sets `dir="rtl"`; the inspector names the seven skill steps and links to the upstream repo.
   - Depends on: 3.
5. Record the bookmark as approved.
   - Acceptance: `tracking/seen-bookmarks.json` lists id `2133639276961153190` with slug `company-wrapped` under `approved`.
   - Depends on: none.

## Risks

- Absolute asset paths would break under `/tech-demos/company-wrapped/`. Mitigation: Vite `base: './'` and a production-build check that `dist/index.html` has no root-absolute script or stylesheet URLs.
- A visitor could read the cards as a real company's year. Mitigation: the banner, the opener, and `demo.json` say the ledger is fictional example data.
- Hebrew layout could clip the phone card or reverse tap zones. Mitigation: RTL flips the chrome and the card text; tap zones stay left = back, right = next, matching the skill's physical directions.
- A custom brand color could fail WCAG AA. Mitigation: `theme.ts` adjusts the pair and the editor reports the correction.
- `minimumReleaseAge` could refuse a brand-new package. Mitigation: depend only on versions already used elsewhere in this repo.

## demo.json (draft)

- title: Company Wrapped
- description: Play a fictional 2026 Wrapped for Ashmere Cloud, built the way Miriam Horovicz's company-wrapped skill designs a year in review: phone-sized cards, tap-through story, live metric edits, English and Hebrew.
- date: 2026-12-19
- sourceUrl: https://x.com/MHorovicz/status/2133639276961153190
