# Social radar

## Goal

A visitor opens the gallery card and, in one sitting, types a topic or two names and sees Reddit, TikTok, and YouTube side by side: posts, opening lines, and creator metrics. Done means the numbers on screen are either a labeled replay of responses this demo recorded from Monid's Free Social API, or an explicit empty state. The page also says, in plain language, where the "free" and "open source" claims hold and where they do not.

## Research (checked 2026-12-09, not guessed)

`freeapi.so` is not its own API. `curl -sI https://freeapi.so` returned `301` to `https://monid.ai/lp/free-social-api?utm_source=freeapi.so`. The product is Monid's hosted provider **Simple Free Tools**, slug `sft`.

### What the launch post claims, and what the docs say

Launch post: https://x.com/shengkunye/status/2130008191815864408 (the task quotes it: an agent can read Reddit, TikTok, and YouTube "100% free", open source, no subscriptions, three uses including creators scored by @typesafeai Jev).

- **Free, with a ceiling.** The public catalog marks each social endpoint `price.amount.value: 0`, `PER_CALL`. The same card's `offer.limits` (fetched from `GET https://api.monid.ai/public/v1/providers/sft/endpoints/free/reddit/search` and the sibling endpoints) says: "50/hour, 200/day shared by the instagram, youtube, tiktok, x, reddit and linkedin tools; 300/day shared by every sft endpoint. Per workspace." The landing page adds that the counter resets at 00:00 UTC, empty results that cost Monid nothing do not count, and paid endpoints are what you get past the cap: https://monid.ai/lp/free-social-api. It is not an unlimited keyless firehose. The cap is also shared with Instagram, X, and LinkedIn free tools, which the landing table does not list.
- **A Monid account and API key are required.** `POST https://api.monid.ai/v1/run` and `POST /v1/inspect` without a key returned `401` `UNAUTHENTICATED`. Docs: https://monid.ai/docs/api/overview and https://monid.ai/docs/guide/quickstart-api. Header: `Authorization: Bearer <Monid API key>`. Keys are created at https://app.monid.ai/access/api-keys. The key's workspace is bound to the key; no `x-workspace-id` header for API keys.
- **Not browser-callable.** On 2026-12-09, `OPTIONS` and `POST` to `https://api.monid.ai/v1/run` with `Origin: https://shneydor.github.io`, `Origin: http://localhost:5173`, and `Origin: https://example.com`, requesting `authorization` and `content-type`, returned no `Access-Control-Allow-Origin`. The public catalog `GET` also sent no `Access-Control-Allow-Origin` for `https://shneydor.github.io`. A static page cannot call the run API. Mode for this demo is **replay**, not bring-your-own-key in the browser.
- **Open source is the connector, not the social data.** https://github.com/monid-ai/monid is MIT (https://github.com/monid-ai/monid/blob/main/LICENSE, Copyright 2026 Monid Inc). The README says "This repo is the connector layer." A directory listing of `connectors/` on `main` has no `sft` provider, and GitHub code search for `/free/reddit/search` in `monid-ai/monid` returned zero files. The CLI is a separate MIT repo: https://github.com/monid-ai/cli. Cloning either repo does not serve Reddit, TikTok, or YouTube. The free endpoints run on Monid's hosted API.
- **No subscriptions** matches the published billing: $0 inside the cap, pay per call after that, no monthly plan stated on the landing page. New workspaces still sign up. Paid tools on the same key are a different product.
- **Jev scores are not in the free payload.** The landing page's "find trending posts, let Jev score them" is a second step. The public summaries for `/free/tiktok/profile`, `/free/reddit/user`, and `/free/youtube/channel` list followers, karma, views, and similar account fields. They do not list a Jev score. A secondary write-up prices TypeSafe Jev at $0.042 / 1M input tokens: https://cldnavi.com/en/blog/free-social-api-monid-guide-2026/. Creator cards in this demo show only fields the free endpoints return, and the page says Jev is a paid add-on.

### How a call is made

Base URL `https://api.monid.ai`. OpenAPI: https://monid.ai/openapi.json.

```http
POST /v1/run
Authorization: Bearer <key>
Content-Type: application/json

{
  "provider": "sft",
  "endpoint": "/free/reddit/search",
  "maxCost": 0,
  "input": { "body": { } }
}
```

`RunRequest.input` is a composite object (`body`, `queryParams`, `pathParams`) with `additionalProperties: false` (OpenAPI `RunRequest`). The CLI examples in https://monid.ai/blog/guides/find-reddit-user pass a flat object (`{"query":"NASA","limit":3}`, `{"handle":"NASA"}`); the CLI may wrap that into `body`. This demo's recorder will `POST /v1/inspect` first and send fields in the location inspect names. `maxCost: 0` refuses anything that is not a free run.

Sync providers return the finished run. Read `status` (`COMPLETED`) and `providerResponse.httpStatus`. Output is `output` (may be null). A miss is often HTTP 404, per the public summaries. Async runs return 202; these social cards list `method: POST` and the summaries describe an immediate result, so the recorder treats 202 as "poll `GET /v1/runs/:runId`" using the documented run API: https://monid.ai/docs/api/run.

Inspect (needs the same Bearer key) returns the input schema: https://monid.ai/docs/api/inspect.

### Endpoints this demo uses

Public cards, all `provider: sft`, price $0, `method: POST`. Summaries below are quoted from those cards on 2026-12-09.

| Endpoint | What the public summary says it returns | Inputs named in the summary or in Monid's own guide |
| --- | --- | --- |
| `/free/reddit/search` | Up to 10 posts: `id`, `url`, `title`, `subreddit`, `author` (`handle`), `text` (often null), `likes` (score), `comments`, `postedAt`, `thumbnailUrl`. Every word of the query must match. No match is 404. | Body: `query` (required), `limit` 1–10 (default 10), `postedWithin` enum `yesterday`, `this-week`, `this-month`, `this-year`, `all-time` (omit = past month). Inspected 2026-12-09. |
| `/free/reddit/user` | `handle`, `displayName`, `bio`, `followers` (total karma, not a follower count), `postKarma`, `commentKarma`, `posts`, `verified`, `avatarUrl`, `url`, `joinedAt` | Body: `handle` (required) |
| `/free/tiktok/search` | Up to 20 videos in `videos`: `id`, `url`, `author`, `text`, `likes`, `comments`, `shares`, `views`, `durationSeconds`, `postedAt`, `thumbnailUrl`. | Body: `query` (required), `limit` 1–20 (default 10), `postedWithin` enum `yesterday`, `this-week`, `this-month`, `last-3-months`, `last-6-months`, `sortBy` enum `relevance`, `most-liked`, `date-posted` |
| `/free/tiktok/profile` | `handle`, `displayName`, `bio`, `followers`, `following`, `posts`, `likes`, `verified`, `private`, `avatarUrl`, `url` | Body: `handle` (required) |
| `/free/youtube/search` | Up to 10 videos in `videos`: `id`, `url`, `title`, `channel`, `author`, `views`, `durationSeconds`, `thumbnailUrl`, plus `text`, `likes`, `comments`, `postedAt` when present. | Body: `query` (required), `limit` 1–10 (default 10) |
| `/free/youtube/transcript` | `videoId`, `language`, full `text`, timed `segments`. No captions is 404. | Body: `video` (required), `language` two-letter code |
| `/free/youtube/channel` | `handle`, `displayName`, `bio`, `followers` (subscribers), `posts` (videos), `verified`, `avatarUrl`, `url`, `channelId` | Body: `channel` (required): handle, URL, or `UC…` id |

`POST /v1/inspect` on 2026-12-09 put every one of these fields in `input.body` (`bodyType: json`). The run call sends them as `input.body`, with `maxCost: 0`.

### Recorded queries (2026-12-09)

Captured with a workspace key that is not in the repo. `replay.json` stores `output` from those runs.

- Radar `nasa`: Reddit search (`this-week`, limit 5), TikTok search (`most-liked`, `this-month`, limit 5), YouTube search (limit 5), Reddit user `nasa`, TikTok profile `space5600` (author of the top recorded TikTok), YouTube channel `@NASA`, YouTube transcript of video `sdqmf-ZuWJ4` (`language: en`). Transcript `segments` after the first two were omitted from the file; `text` is the transcript the API returned.
- Radar `claude code`: the three searches only, same windows and limits as above.
- Radar `automat-it` (added 2026-12-09, same recording day): the AWS partner at automat-it.com. Spellings tried: `automat-it`, `automat it`, `automatit`. `automat-it` is the one kept. YouTube search (limit 5) returned five videos that name the company, including the channel `@Automat-it`. `automat it` on YouTube was also the company, with a slightly different set. `automatit` on YouTube was songs titled Automatic. TikTok search (`most-liked`, `this-month`, limit 5) for every spelling returned posts about automation, automaticity, or the word automatic, not the company. Those five `automat-it` posts are in the replay unfiltered. Reddit `this-week` for `automat-it` timed out twice (a completed run with provider HTTP 504 "provider request timed out", then a gateway 504). The bundled Reddit run is `postedWithin: all-time`, limit 5, which returned four posts about automation and IT jobs, not the company. Those are unfiltered too. Creator card is YouTube channel `@Automat-it` (the handle on the company videos). Transcript is video `8AVSKSwM9WY` (`language: en`), the Pelago Health / Automat-it AWS film. Transcript `segments` after the first two were omitted; `text` is the transcript the API returned. The page note under that radar states the query and that Reddit and TikTok are not the company.
- Mentions `notion` vs `obsidian`: one search per name per platform, limit 5. The count is the length of that page, not every mention on the network.
- Mentions `automat-it` vs `doit international` (added 2026-12-09, same recording day and the same windows as notion vs obsidian: Reddit `this-week`, TikTok `relevance` + `this-month`, YouTube limit 5). Automat-it reuses the radar spelling; it was not probed again. DoiT spellings tried: `doit international`, `doit cloud`, `DoiT`. `doit international` is kept. Its YouTube page is the cloud consultancy (DoiT Cloud Intelligence, CAST AI and DoiT International, PerfectScale by DoiT, Women of DoiT). `doit cloud` on YouTube was also the company. `DoiT` on YouTube was songs named Do It. Reddit for `DoiT` returned two hiring posts at Doit and two French posts that use the verb. TikTok for `automat-it` is automation content. TikTok for `doit international` does not name the company. Those TikTok pages are unfiltered. Reddit this week is HTTP 404 for both kept names: no post contained every keyword. The mentions chip and the note under the comparison say which queries were used. Counts stay the page size, at most 5.

The landing page lists 17 Reddit/TikTok/YouTube routes. The catalog also has Instagram and LinkedIn free tools under the same cap. This demo does not call those, and it does not call comments or channel-video lists, so one radar stays inside a handful of the 50/hour budget.

There is no dedicated "mentions" endpoint. Comparing two names is two keyword searches per platform. Reddit only matches posts that contain every word. That is a keyword count, not a platform mention graph. The mentions view says so.

Catalog index used to find these: `GET https://api.monid.ai/public/v1/endpoints` (paged). Provider blurb: "Monid's own free tools… Each tool has one simple, stable schema and costs nothing, with a low daily limit per workspace." https://monid.ai/tools/sft

## In scope

- One page, two views: **Radar** (one topic across Reddit, TikTok, YouTube) and **Mentions** (two names, same three platforms).
- Radar shows trending posts sorted by the metric that endpoint actually returned (Reddit `likes`, TikTok `views`, YouTube `views`), hook lines taken from `text` or from the first sentence of a recorded transcript, and creator cards from the profile endpoints when a recording includes them.
- A banner on every result: `Recorded from Free Social API on <date>`. Queries that were not recorded show an empty state and do not invent posts.
- A chip for `automat-it`. That radar's note says which spelling was kept, that Reddit used all-time after the this-week call timed out, and that the Reddit and TikTok pages are unrelated keyword hits left unfiltered.
- Mentions chips for each recorded pair, including `automat-it` vs `doit international`. That pair's note names the queries, the spellings that were not kept, the platforms that returned unrelated posts, and that a count is the page size.
- A short claims panel: free within the published cap, sign-up required, open source is the MIT connector and not these endpoints, Jev scores are not in this data, the browser cannot call `POST /v1/run`.
- `demo.json`, relative Vite build, Bun.

## Out of scope

- A live browser call or a bring-your-own-key field. CORS blocks it, so a key field would only fail.
- A server, proxy, or committed API key. The recorder key stays outside the repo.
- Jev scoring, comments threads, Instagram, LinkedIn, X, and paid endpoints.
- Editing anything outside `apps/free-social-api/` and the one approved bookmark in `tracking/seen-bookmarks.json`.

## Stack

- Bun. `apps/free-social-api/bunfig.toml` sets `minimumReleaseAge = 259200`, matching the repo root.
- Vite + React + TypeScript. `bun run build` is `tsc -b && vite build`. Vite `base: './'` writes relative asset URLs into `apps/free-social-api/dist` for `https://shneydor.github.io/tech-demos/free-social-api/`.
- Tailwind CSS 4 for the reset. Layout is custom CSS.
- Replay JSON is imported at build time. No runtime fetch to Monid from the page.

## UX

- First screen: title, the claims panel, a topic field, and chips for the recorded queries. Results area explains that nothing has been selected yet. No illustrative counts sit on the post cards.
- Main interaction: pick a recorded topic or type one. Matching text (case-insensitive, trimmed) loads that recording. Three columns update together. Hooks are the first non-empty line of `text`, or the first sentence of a transcript when that recording has one. Creator cards list only returned metrics. Missing fields render as an em dash, not a zero.
- Mentions: two name fields. If both names were recorded, show post counts and the top posts for each platform. The view says the count is keyword-search hits in the recorded page, not every mention on the platform.
- Empty: an unrecorded query says this static page only replays specific recordings, lists them, and does not fill the columns.
- Error inside a recording: a platform whose recorded HTTP status is not 2xx shows that status and Monid's message. The other columns still render.
- A diagram or caption that uses round numbers for layout must carry the exact label `example data, not real API output`. Post cards never use that diagram's numbers.

## File structure

- `PLAN.md`, `demo.json`, `bunfig.toml`, `package.json`, `bun.lock`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `.gitignore`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/data/replay.json` — raw recorded runs, trimmed of any key or account id
- `src/lib/replay.ts` — types and lookup
- `src/lib/present.ts` — sort, hook line, creator fields, mention counts
- `src/lib/present.test.ts`

## Tasks

1. Record real runs.
   - What: with a workspace key that is not committed, `POST /v1/inspect` for the endpoints in the table, then `POST /v1/run` with `maxCost: 0` for 3–5 queries (a topic radar, a second topic or a creator lookup, a transcript for one hook, and a two-name mentions pair). Save the response bodies.
   - Acceptance: `replay.json` contains those responses, each with the query, endpoint, UTC date, HTTP status, and `output`. A unit test fails if a fixture's `output` is missing on a 2xx run. No fixture is hand-written social content.
   - Dependencies: none.
2. Scaffold the Vite app.
   - What: package, relative `base`, `demo.json`, `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` whose script and stylesheet URLs are relative.
   - Dependencies: none. Can land with task 1.
3. Presenters.
   - What: sort posts by the recorded metric, take a hook line only from `text` or transcript text, build creator cards from profile fields that exist, count mentions as the length of each recorded result list.
   - Acceptance: tests use a trimmed real fixture (or a fixture copied from a real `output`) and check sort order, a hook that is the opening of that text, and that a null `likes` does not become 0.
   - Dependencies: task 1.
4. The page.
   - What: radar, mentions, claims, empty state, replay banner with the recording date.
   - Acceptance: loading a recorded query shows posts from all three platforms and the banner text `Recorded from Free Social API on` plus the date. An unknown query leaves the columns empty. The claims panel states the cap, the key requirement, the MIT-connector limit, and that Jev scores are absent.
   - Dependencies: tasks 2 and 3.

## Risks

- Absolute asset paths 404 under `/tech-demos/free-social-api/`. Mitigation: Vite `base: './'`.
- Treating marketing numbers on the landing page as this demo's data. Mitigation: only `output` from our own runs is rendered, and the banner names the recording date.
- A 404 on a narrow query looks like a broken app. Mitigation: the column says the API returned 404 for that query, which the summary defines as no match.
- Reddit `followers` is total karma. Mitigation: the creator card label says total karma when the source is `/free/reddit/user`.
- Committing the recorder key. Mitigation: the key stays in `/tmp`, `.gitignore` ignores env files, and replay JSON is checked for `monid_live_`.
- Schema drift if inspect names a field the summary did not. Mitigation: the recorder follows inspect, and the presenter reads fields that are present instead of assuming a fixed extra field.

## demo.json (draft)

- `title`: Social radar
- `description`: Replay a topic across Reddit, TikTok, and YouTube from Monid's Free Social API, including an Automat-it radar and an Automat-it vs DoiT mentions comparison. Posts and counts are recorded responses. A static page cannot call the API live.
- `date`: 2026-12-09
- `sourceUrl`: https://x.com/shengkunye/status/2130008191815864408
