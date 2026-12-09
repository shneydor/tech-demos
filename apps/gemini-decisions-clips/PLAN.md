# Decisions clip tagger

## Goal

A visitor opens the gallery card and, in one sitting, tags a small library of openly licensed stills with yes/no checks. Done means: they can paste a Gemini API key that stays in the browser, tick or write checks such as "people on stage", and see a P(yes) bar on each still after Google answers. The grid sorts by the average of those probabilities. With no key, the page explains the flow and does not invent scores.

## In scope

- Ten Wikimedia Commons stills, resized for the bundle. Each card and this plan name the author, license, and file page.
- Yes/no checks only (`type: "noul"`). Six presets plus custom phrases, up to eight selected at once.
- One Decisions API request per still. The body matches the published REST shape: `model`, `input` (an image block with inline base64, `mime_type`, `resolution: "low"`), and `questions`.
- Probability bars from `answers[<id>].noul`, with `confidence` shown beside them. Match score is the mean of P(yes) across the checks that are on. Highest mean first.
- Bring-your-own-key. Default store is `sessionStorage`. A checkbox moves the key to `localStorage`. Clear wipes both. The key is sent only as the `x-goog-api-key` header to `https://generativelanguage.googleapis.com/v1beta/decisions`.
- Empty-state walkthrough. A separate diagram uses the visible label "example data, not real API output". Clip cards stay number-free until a real response arrives.
- Errors for a missing key, a missing check, HTTP errors, and a failed browser read (network or CORS). A fatal error stops the rest of the run. No placeholder probabilities.

## Out of scope

- A replay file. No Gemini API key was available in the build environment, so nothing was precomputed.
- Video, audio, and PDF inputs. The library is still photographs. The request path sends image blocks only.
- Choice questions, score rubrics, and the Files API.
- A server, a proxy, or any committed secret.
- Changes outside `apps/gemini-decisions-clips/` and the approved bookmark in `tracking/seen-bookmarks.json`.

## Stack

- Bun. `bunfig.toml` in this app sets `minimumReleaseAge = 259200`, matching the repo root.
- Vite + React + TypeScript. `bun run build` is `tsc -b && vite build`. Vite `base: './'` writes relative asset URLs into `apps/gemini-decisions-clips/dist` for `https://shneydor.github.io/tech-demos/gemini-decisions-clips/`.
- Tailwind CSS 4 for the base reset and tokens. Layout is custom CSS on top.

API (from the Decisions API docs, not guessed):

- `POST https://generativelanguage.googleapis.com/v1beta/decisions`
- Header `x-goog-api-key`
- Model `gemini-decision-1`
- Yes/no answer shape: `{ "type": "noul", "noul": <0.01–0.99>, "confidence": <0–1> }`
- `usage.total_output_tokens` is 0 on a successful call. The page shows token counts only when that usage object is present.

A CORS preflight from `Origin: https://shneydor.github.io` returned `access-control-allow-origin` for that origin and allowed `POST` with `content-type` and `x-goog-api-key`. The same preflight succeeded for `http://127.0.0.1:4173`. The UI still treats a failed browser read as a hard stop.

## UX

- First screen: title, key field, check chips, the ten stills in library order, and a three-step walkthrough. The example diagram is visually separate from the cards and carries the label "example data, not real API output".
- Main interaction: tick presets or add a phrase, then Score. Cards show a waiting line per check (no bar). Bars appear only from parsed `noul` values. The grid reorders as means become available.
- Key: password field, show/hide, "Keep this key on this device", Clear. Copy on the page states where the key is stored and that scoring talks only to Google's endpoint.
- Empty: no key and no checks both explain what to do before any request is sent.
- Error: the API message is shown on the card and, when the failure is fatal or every still fails, in a banner. CORS/network failures use a fixed explanation. Scores from an earlier successful check remain if a later run is aborted; a failed run does not fabricate bars.
- Unticking a check recomputes the mean from answers already in memory. A new check needs another Score press.

## Clip licenses

Resized copies of Wikimedia Commons files. The card links to the file page, which is the license source. Share-alike licenses travel with these copies.

| File | UI title | Author | License | Source |
| --- | --- | --- | --- | --- |
| `concert-recording.jpg` | Concert recording | veeterzy | CC0 1.0 | https://commons.wikimedia.org/wiki/File:Recording_a_concert_(Unsplash).jpg |
| `stage-finale.jpg` | Stage finale | Matthias Muehlbradt | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Deine_Stimme_Gegen_Armut_P8_concert_Concert_stage_during_show_finale_(535303439).jpg |
| `glastonbury-picnic.jpg` | Glastonbury picnic | Datamgmt | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Glastonbury_Extravaganza_2019_showing_stage_and_people_picnicking.jpg |
| `darkroom-lauritsala.jpg` | Photo lab, Lauritsala | Tatu Kosonen | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Professional_Dark_Room_in_Lauritsala,_Finland.jpg |
| `empty-apartment.jpg` | Empty apartment | aismallard | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Empty_apartment_room_with_corner_windows.jpg |
| `kitchen-mazunte.jpg` | Cooking in Mazunte | Adam Jones | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Woman_Cooking_in_Kitchen_-_Mazunte_-_Oaxaca_-_Mexico_(15408626509).jpg |
| `ocean-beach.jpg` | Ocean beach | Brocken Inaglory | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Ocean_beach_at_low_tide_against_the_sun.jpg |
| `red-fox.jpg` | Red foxes | Ken Billington | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Red_Fox_(Vulpes_vulpes)_(4).jpg |
| `snow-lake.jpg` | Chola Valley snow | Vyacheslav Argenberg | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Mountains_in_snow,_Mountain_lake,_Chola_Valley,_Nepal,_Himalayas.jpg |
| `quebec-night.jpg` | Quebec street at night | Wilfredo Rodríguez | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Rue_du_Cul-de-Sac_at_night_in_Quebec_City.jpg |

`stage-finale.jpg` is the original 800px JPEG. The others are 960px Commons thumbnails. The Lauritsala file is titled "Professional Dark Room" on Commons; the photograph shows a lit photo lab, so the UI title says so.

## File structure

- `PLAN.md`, `demo.json`, `bunfig.toml`, `package.json`, `bun.lock`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `.gitignore`
- `public/favicon.svg`, `public/clips/*.jpg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/lib/clips.ts`, `src/lib/questions.ts`, `src/lib/rank.ts`, `src/lib/decisions.ts`, `src/lib/key-store.ts`, `src/lib/decisions.test.ts`
- `src/components/KeyPanel.tsx`, `src/components/CheckPanel.tsx`, `src/components/ClipCard.tsx`, `src/components/Walkthrough.tsx`

## Tasks

1. Scaffold the Vite React TS app with relative `base`, `demo.json`, and `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Dependencies: none.
2. Add the ten stills and the clip manifest with author, license, and source URL.
   - Acceptance: each card shows the title, author, and a link to the Commons file page; images load from the built site under a subpath.
   - Dependencies: task 1.
3. Decisions client: build the documented JSON body, parse `noul` answers, and classify fatal HTTP / network errors.
   - Acceptance: a unit test accepts a documented `noul` payload and rejects a payload without `noul`. The request URL, model, and image-block fields match the docs. No test invents a displayed score.
   - Dependencies: task 1.
4. Key storage and the scoring run (pool of three, abort on fatal errors and on Stop).
   - Acceptance: with an empty key, Score makes no network call and shows the empty-key message. Clear removes the key from both stores. An HTTP or CORS failure leaves cards without invented probabilities.
   - Dependencies: tasks 2 and 3.
5. Checks, bars, and sort.
   - Acceptance: selected checks render a waiting row on each card; a parsed `noul` renders a bar; the grid orders by mean P(yes). Unticking recomputes the mean from stored answers.
   - Dependencies: task 4.
6. Walkthrough, example diagram, and limits copy.
   - Acceptance: before a successful answer, the walkthrough is visible and the example diagram shows the exact label "example data, not real API output". Clip cards do not show that diagram's numbers.
   - Dependencies: task 5.

## Risks

- Absolute asset paths 404 under `/tech-demos/gemini-decisions-clips/`. Mitigation: Vite `base: './'` and `import.meta.env.BASE_URL` for stills.
- The browser blocks the Google call. Mitigation: preflight was checked for the Pages origin; the UI stops and explains a failed read, and it does not fill bars.
- A visitor's key could be committed by accident. Mitigation: no `.env`, the field is the only input, storage is browser-only, and error text is scrubbed of the key string.
- Treating the Lauritsala lab photo as a dark scene would mislead. Mitigation: the UI title describes the lit lab.
- Showing illustrative numbers as if Gemini returned them. Mitigation: no replay file; example numbers live only in the labeled diagram; the parser is the only writer of card bars.

## demo.json (draft)

- `title`: Decisions clip tagger
- `description`: Tick yes/no checks and rank ten openly licensed stills with Gemini Decision 1. Paste your own API key; the page keeps it in the browser and draws a probability bar per check.
- `date`: 2026-12-09
- `sourceUrl`: https://x.com/timourxyz/status/2130049568788427189
