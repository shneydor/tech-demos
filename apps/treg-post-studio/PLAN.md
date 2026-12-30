# TREG Post Studio

## Goal

Someone who writes social posts opens the gallery card, writes (or loads) one draft, and in under a minute sees four rule-based rewrites as network-style cards, rehearses publishing them through an agent call, and compares how the variations "performed" on seeded sample data. Done means the whole loop from the source bookmark (publish through an agent, then read back how each post did) is playable from the gallery with no key, no server, and no network request, and nobody could mistake any of it for a real post or real metrics.

## Source, and what may be said about Treg

- Bookmark: https://x.com/razamit/status/2137927793811849409 (Hebrew post by @razamit). It says an agent can publish posts to your social networks through Treg and then read back how each post performed, plus SEO/AEO promotion tools.
- It quotes https://x.com/treg_ai/status/2137504462876938344: "Treg is now free for everyone. Get free API key: freeapi.now. 10k calls per month. Free People API, Company API, SEO/AEO API, Social API, Jobs API, Ads API, LinkedIn/TikTok/Reddit/X API... no credit card needed."
- Treg describes itself as "OpenRouter for tools - 4,000+ agent-friendly data & tools".

Nothing beyond those quotes is claimed about Treg. The request and response JSON in the demo is an illustrative shape invented here, and the page says so. It is not presented as Treg's documented schema, and it names no Treg endpoint.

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

## Out of scope

- Calling Treg or any other API, asking for an API key, or posting anywhere.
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
- Hebrew drafts work: text direction is automatic and the added question is in Hebrew. The entity check relies on capital letters, so it only finds numbers, handles, and Latin names there.

## Stack

- Bun, Vite, React, TypeScript, plain CSS, `lucide-react` icons, self-hosted fonts from Fontsource. The chart is hand-written SVG.
- `bun run build` is `tsc -b && vite build` with Vite `base: './'`, writing to `dist/` with relative asset URLs.
- The build adds a Content-Security-Policy with `connect-src 'none'`, so the browser itself refuses any request the page tried to make.

## UX

- First screen: product name, one sentence, the composer, and the AEO check beside it.
- Main interaction: write or load the example, generate, pick which variations to publish, press `Publish (simulated)`, then compare.
- Empty: the generate button is disabled until there is text, and later sections each say what they are waiting for. The example draft is labeled fictional.
- Errors: an over-limit draft shows by how much and that the variations will be trimmed. With no variation selected, publish is disabled and says why. With one selected, the comparison says there is nothing to compare it with. If `localStorage` is blocked, the composer says the draft is not saved.
- No API key field.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `index.html`, `vite.config.ts`, `tsconfig*.json`
- `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/components/` — `Composer`, `AeoPanel`, `Variations`, `NetworkCard`, `PublishPanel`, `Performance`, `LineChart`, `Labels`
- `src/lib/` — `networks`, `text`, `variations`, `sample`, `winner`, `aeo`, `publish`, `storage`, and tests beside them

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

## Risks

- Absolute asset paths would 404 under the subpath. Mitigation: `base: './'`, checked by serving the build from that subpath.
- Sample metrics read as real ones in a cropped screenshot. Mitigation: the label sits inside the chart and table panels, not only in the page header.
- The JSON is mistaken for Treg's API. Mitigation: the payload carries `"simulated": true`, and the panel says the shape is illustrative.
- Rule-based rewrites read badly on unusual drafts. Mitigation: rules only move, cut, or reformat the writer's own sentences, plus one closing question.

## demo.json (draft)

- `title`: TREG Post Studio
- `description`: Write one post, compare four rule-based rewrites as LinkedIn, X, Reddit, or TikTok cards, then rehearse an agent publishing them and reading back results. Everything is simulated with sample data. Unofficial.
- `date`: 2026-12-30
- `sourceUrl`: https://x.com/razamit/status/2137927793811849409
