# TREG Post Studio

## Goal

Someone who writes social posts opens the gallery card, writes (or loads) one draft, and in under a minute sees four rule-based rewrites as network-style cards, rehearses publishing them through an agent call, and compares how the variations "performed" on seeded sample data. Done means the whole loop from the source bookmark (publish through an agent, then read back how each post did) is playable from the gallery with no key, no server, and no network request (unless the visitor chooses to try TREG with their own key), and nobody could mistake any of it for a real post or real metrics.

## Source, and what may be said about Treg

- Bookmark: https://x.com/razamit/status/2137927793811849409 (Hebrew post by @razamit). It says an agent can publish posts to your social networks through Treg and then read back how each post performed, plus SEO/AEO promotion tools.
- It quotes https://x.com/treg_ai/status/2137504462876938344: "Treg is now free for everyone. Get free API key: freeapi.now. 10k calls per month. Free People API, Company API, SEO/AEO API, Social API, Jobs API, Ads API, LinkedIn/TikTok/Reddit/X API... no credit card needed."
- Treg describes itself as "OpenRouter for tools - 4,000+ agent-friendly data & tools".

Beyond those quotes, the page claims only what the TREG docs below say. The simulated request and response JSON in the demo is an illustrative shape invented here, and the page says so. It is not presented as Treg's documented schema, and it names no Treg endpoint.

## TREG research (checked 2026-12-31)

`https://freeapi.now` redirects to https://treg.to/free. Docs: https://docs.treg.to, https://treg.to/llms.txt, https://treg.to/openapi.json. Source: https://github.com/superdesigndev/treg (read at commit `486fe2a`). No TREG account or key was used for any of this.

### Can a web page call it? No

- **The docs say not to.** https://docs.treg.to/http-api: "Can I call Treg from a browser? No, keep the token on your server. Anyone who can read it can spend your balance." https://docs.treg.to/authentication and https://docs.treg.to/sdks/typescript say the same.
- **The API does not allow it.** With `Origin: https://shneydor.github.io`, `OPTIONS https://treg.to/call/<id>` answers 401 or 405 with no `Access-Control-Allow-Origin`. The public catalog `GET` routes send no such header either. The server source has no CORS handling.
- **Checked in Chrome with a made-up key.** Only the `OPTIONS` preflight goes out. It fails with `PreflightMissingAllowOriginHeader`, and the key is never put on the wire. (Playwright's request interception skips preflights and hides this, so the check must run without it.)

So live numbers cannot load from GitHub Pages today. A proxy would fix that and is out of scope.

### Is there a suitable read endpoint? Yes

Calls are `GET` or `POST https://treg.to/call/<endpoint-id>` with an `X-Treg-Token` header (https://docs.treg.to/http-api). Shapes below come from each endpoint's public catalog entry, `https://treg.to/catalog/endpoints/<id>`, which includes an example answer.

| Network | Endpoint | Input | Fields used | List price |
| --- | --- | --- | --- | --- |
| X | `getxapi.x.post.detail` | `GET ?id=` post id | `data.viewCount`, `likeCount`, `replyCount`, `retweetCount`, `quoteCount` | $0.00033 |
| LinkedIn | `harvestapi.linkedin.post.get` | `GET ?url=` | `element.engagement.likes`, `comments`, `shares` | $0.004 |
| Reddit | `brightdata.reddit-posts` | `POST ?dataset_id=gd_lvz8ah06191smkebj4&format=json`, body `[{"url"}]` | `[0].num_upvotes`, `num_comments` | $0.0015 |
| TikTok | `unlimitedscrapers.tiktok.video.detail` | `GET ?url=` | `data.stats.views`, `likes`, `comments`, `shares` | $0.000135 |

- **Not free calls.** The free list at https://treg.to/free has no post-by-URL lookup. These would draw on the $1 signup credit. The app sends `X-Treg-Route-Max-Cost: 0.01`, which TREG documents as a per-call ceiling (https://docs.treg.to/reference/headers).
- **One snapshot, public counts only.** No endpoint above returns clicks, or a day-by-day history. LinkedIn and Reddit return no views.
- **Private analytics exist but do not fit.** `x.get-posts-analytics` and `tiktok.tiktok.user.videos` need the user's own connected account, and the X one publishes no example answer.
- **Routed ids were rejected.** `treg.linkedin.post.detail`, `treg.reddit.post.detail`, and `treg.tiktok.video.detail` return "the provider's own object", so their shape is not fixed.
- X's example answer has `viewCount: 0` for a post with 325,637 likes, so 0 views is shown as unknown.

## In scope

- S1. Composer: network picker (LinkedIn, X, Reddit, TikTok caption), draft textarea, live character count against that network's limit.
- S2. Four variations from deterministic rules: hook first, shorter, question ending, list format. Each says in one line what the rule changed. Each is trimmed to the network's limit.
- S3. Network-style preview card per variation, side by side.
- S4. "Publish (simulated)" flow with a request/response JSON panel stamped `SIMULATED — NOTHING WAS POSTED`. It covers both agent calls: publish, then read performance back.
- S5. Performance compare: impressions, engagement rate, clicks, and comments on a 7-day line chart plus a totals table, from seeded data, each carrying a visible `Sample data` label.
- S6. Winning variation highlighted, with a one-line reason built from the sample numbers.
- S7. AEO check: answer up front, entities, length. Labeled as a heuristic demo, not Treg output.
- S8. Footer: credit to Treg and the bookmark, unofficial, simulated data, no affiliation.
- S9. Draft and chosen network persist in `localStorage`.
- S10. Desktop and mobile layouts.
- S11. `bun test` coverage for the variation rules, the sample-data generator, and winner selection.
- S12. A `Connect TREG` panel that says plainly why live numbers cannot load, with the key form behind `Try it with your own key`.
- S13. The key is held in `sessionStorage` only, sent only to `https://treg.to`, and removed by `Clear key`.
- S14. Live lookup of up to four post URLs through the four read endpoints above, shown in the compare view as `Live TREG data` with the fetch time, apart from the sample data. Works only if TREG starts allowing browser calls.
- S15. Fallback: a blocked, offline, refused, or unreadable lookup says what happened and leaves the sample data in place.
- S16. `bun test` coverage for key handling, parsing against TREG's published examples, and the fallback.

## Out of scope

- A backend or proxy, even though it is the only way to get live numbers today.
- Any TREG endpoint that publishes, posts, or writes. Publishing stays simulated.
- LLM rewriting.
- Predicting performance. The sample numbers come from a seed and say nothing about how good the text is. The page says this.
- Images, video upload, scheduling, threads, accounts, multiple saved drafts.
- Changes outside `apps/treg-post-studio/`.

## Decisions

- One draft is shared by all four networks. Switching network keeps the text and re-fits the variations, so the same idea can be compared across networks.
- Variations are live once generated: editing the draft updates them.
- A simulated run is a snapshot. If the draft or network changes afterwards, the results stay and a note says they belong to the earlier text.
- Limits used: LinkedIn 3,000; X 280, the free-account limit (links count as 23, emoji as 2); Reddit title 300 and body 40,000; TikTok video caption 2,200. On Reddit the first line, or first sentence, becomes the title.
- Winner rule: highest 7-day engagement rate, then clicks, then comments, then order. Engagement rate is (reactions + comments + clicks) / impressions.
- The blocked note is always visible and the key form is collapsed, so nobody is led to paste a key that cannot work today.
- No request is made until the visitor presses `Get live numbers`. After a failed call, one keyless request for TREG's favicon tells "blocked" apart from "offline".
- Live results live in memory only. A reload drops them.
- The live leader is the post with the most likes, comments, and shares combined, because views are missing on two networks.
- Hebrew drafts work: text direction is automatic and the added question is in Hebrew. The entity check relies on capital letters, so it only finds numbers, handles, and Latin names there.

## Stack

- Bun, Vite, React, TypeScript, plain CSS, `lucide-react` icons, self-hosted fonts from Fontsource. The chart is hand-written SVG.
- `bun run build` is `tsc -b && vite build` with Vite `base: './'`, writing to `dist/` with relative asset URLs.
- The build adds a Content-Security-Policy with `connect-src https://treg.to`, so the browser itself refuses to send anything anywhere else.

## UX

- First screen: product name, one sentence, the composer, and the AEO check beside it.
- Main interaction: write or load the example, generate, pick which variations to publish, press `Publish (simulated)`, then compare.
- Empty: the generate button is disabled until there is text, and later sections each say what they are waiting for. The example draft is labeled fictional.
- Errors: an over-limit draft shows by how much and that the variations will be trimmed. With no variation selected, publish is disabled and says why. With one selected, the comparison says there is nothing to compare it with. If `localStorage` is blocked, the composer says the draft is not saved.
- TREG key: optional, a password field in the connect panel, `sessionStorage` only.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `index.html`, `vite.config.ts`, `tsconfig*.json`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/components/` — `Composer`, `AeoPanel`, `Variations`, `NetworkCard`, `PublishPanel`, `Performance`, `LineChart`, `LiveCompare`, `ConnectPanel`, `Labels`
- `src/lib/` — `networks`, `text`, `variations`, `sample`, `winner`, `aeo`, `publish`, `storage`, `tregKey`, `treg`, `live`, and tests beside them
- `src/lib/fixtures/` — TREG's published example answers, trimmed

## Tasks

1. Scaffold.
   - What: package, relative Vite base, `demo.json`, `bunfig.toml`.
   - Acceptance: `bun run build` writes `dist/index.html` with only relative asset URLs.
   - Dependencies: none.
2. Text rules.
   - What: sentence splitting, network limits, four variation rules.
   - Acceptance: tests show the same draft always gives the same four texts, each rule does what its name says, and every result fits its network's limit.
   - Dependencies: none.
3. Sample data and winner.
   - What: seeded 7-day series, totals, winner rule, one-line reason.
   - Acceptance: tests show identical input gives identical numbers, different text gives different numbers, and the winner follows the stated rule including ties.
   - Dependencies: none.
4. Composer, AEO check, persistence.
   - What: S1, S7, S9.
   - Acceptance: the count follows the network, the score changes as you type, and a reload restores the draft and network.
   - Dependencies: 1, 2.
5. Variation cards.
   - What: S2 and S3.
   - Acceptance: four cards sit side by side on desktop and in a swipeable row on a phone, styled for the chosen network.
   - Dependencies: 2, 4.
6. Simulated publish.
   - What: S4.
   - Acceptance: the flow finishes with the JSON for both calls and the stamp in view, and the browser records no request.
   - Dependencies: 3, 5.
7. Performance compare and footer.
   - What: S5, S6, S8.
   - Acceptance: chart and table each show `Sample data`, the winner is marked in both, and its reason matches the table.
   - Dependencies: 3, 6.
8. Validate.
   - What: tests, build, a run from `/tech-demos/treg-post-studio/`, desktop and mobile checks, screenshots, video.
   - Acceptance: no console errors and no requests outside the page's own files.
   - Dependencies: 1 to 7.
9. TREG research.
   - What: endpoints, prices, CORS, and browser policy from public docs.
   - Acceptance: every claim above has a link or a repeatable check.
   - Dependencies: none.
10. Key handling and TREG client.
   - What: S13, S14, S15 logic.
   - Acceptance: tests show the key reaches only `sessionStorage` and the `X-Treg-Token` header, only the four read endpoints can be called, and each published example parses to its known numbers.
   - Dependencies: 9.
11. Connect panel and live compare.
   - What: S12, S14, S15 interface.
   - Acceptance: with no key nothing changes and no request is made. In Chrome against the real TREG, a lookup ends in the blocked state with the sample data still shown.
   - Dependencies: 7, 10.

## Risks

- Absolute asset paths would 404 under the subpath. Mitigation: `base: './'`, checked by serving the build from that subpath.
- Sample metrics read as real ones in a cropped screenshot. Mitigation: the label sits inside the chart and table panels, not only in the page header.
- The JSON is mistaken for Treg's API. Mitigation: the payload carries `"simulated": true`, and the panel says the shape is illustrative.
- Rule-based rewrites read badly on unusual drafts. Mitigation: rules only move, cut, or reformat the writer's own sentences, plus one closing question.

- A key pasted into a web page can spend its owner's TREG balance. Mitigation: session only, one allowed host, a cost ceiling per call, and a note that quotes TREG's own advice.
- The live path cannot be tested end to end without a TREG change. Mitigation: it is tested against TREG's published examples, and the PR says it has never shown real live numbers.

## demo.json (draft)

- `title`: TREG Post Studio
- `description`: Write one post, compare four rule-based rewrites as LinkedIn, X, Reddit, or TikTok cards, then rehearse an agent publishing them and reading back results. Publishing is simulated and the results are sample data. Unofficial.
- `date`: 2026-12-30
- `sourceUrl`: https://x.com/razamit/status/2137927793811849409
