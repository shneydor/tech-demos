# Spec to Mockup

## Goal

A gallery visitor opens one card and plays a fictional ACP FDE engagement for Tidewell Logistics, a made-up software ISV whose board wants an AI plan and has several competing ideas. The Day 1 use case is a support-triage agent for Tidewell’s customers’ dispatch teams. The visitor can one-shot “Build a support agent for Tidewell” and watch a bloated dashboard appear, or walk Day 1 executive alignment, a clickable mockup review, joint build slices with evals, a charter-protecting restart, and an executive read-out. Done means every name, hour, eval, and ROI figure is labeled example data, no model is called, and the page is static under `/tech-demos/spec-to-mockup/`.

## In scope

- One static page. Persistent banner: Tidewell Logistics is fictional example data; no live model; no real customer.
- Compact Qualification strip at the top, labeled example data: named executive sponsor, executive and technical hours booked, 12-month production intent, agreed eval pass threshold.
- Mode switch: **One-shot from prompt** versus **Spec → Mockup workflow**.
- One-shot: prompt “Build a support agent for Tidewell” produces a bloated analytics dashboard with an invented billing copilot, no evals, and no human handoff state.
- Stage 1, Day 1 Executive Alignment: interview with the CTO sponsor. Five questions write a live signed Agentic Charter (`SPEC.md`): primary users, first screen, autonomous vs human-escalate boundary, success metric, kickoff eval pass threshold.
- Stage 2, Clickable HTML mockup review: Draft v1 cluttered versus Draft v2 queue-first with explicit Approve and Escalate. Four clickable states: Empty, Active, Low-confidence Human Handoff, Tool/Data Unavailable.
- Stages 3–4, Joint Build Days: four vertical slices — starter repo + eval harness, core agent flow, escalation and edge states, full eval run against threshold. Each slice shows a PR + AI-review badge and a pass/fail eval meter.
- Stage 5, Protect the Charter: mid-sprint scope creep (“add billing automation and keep the old dashboard”) tangles the branch. Throw-out carries lessons into a v2 charter and logs billing automation on the Production Roadmap instead of bloating the demo.
- Executive Read-Out card: demo summary, eval score vs threshold, labeled example ROI preview (tasks handled autonomously × unit cost vs model cost), 12-month production roadmap with named owner, and handoff pack. Shown after a clean restart, and reachable from the workflow.
- Why one-shotting fails: short panel in both modes.
- Reset for the whole replay.
- `bun test` covers charter rendering, slice unlock and eval meters, drift restart with roadmap logging, and the example ROI math.

## Out of scope

- A live model, an API key, a backend, or persistence beyond the page session.
- Real customers, real sponsors, internal funding figures, partner-internal names, staffing, or CRM steps.
- Other apps, gallery generator, CI, or root config. The approved bookmark row already exists.
- More than one fictional engagement.

## Stack

- Bun. `apps/spec-to-mockup/bunfig.toml` sets `minimumReleaseAge = 259200`.
- Vite + React + TypeScript. No UI kit. One CSS file.
- `bun run build` is `tsc -b && vite build`. Vite `base` is `'./'`. Output is `apps/spec-to-mockup/dist` for `https://shneydor.github.io/tech-demos/spec-to-mockup/`.

## UX

- First screen: title, ACP FDE framing, example-data banner, Qualification strip, mode switch, one-shot prompt already filled.
- Main interaction: answer the CTO interview and watch the charter change; click mockup drafts and all four states; build slices and read eval meters; trigger drift; read the executive read-out.
- Empty: unanswered charter lines stay OPEN. Mockup Empty is a designed quiet queue. One-shot board appears only after generate.
- Waiting: generate and slice-build use a short scripted beat. Controls stay disabled until it finishes.
- Errors: no network. Tool/Data Unavailable is a designed mockup state. Drift is the designed branch failure.
- Narrow screens: qualification cells wrap, interview and charter stack, mockup stays full width, type stays at least 16px.
- Motion: progress and eval meters. `prefers-reduced-motion` drops easing; scripted beats still complete.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `.gitignore`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `public/favicon.svg`
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/data/engagement.ts` — fictional Tidewell qualification, tickets, ROI constants, roadmap
- `src/lib/spec.ts`, `src/lib/spec.test.ts` — charter interview
- `src/lib/workflow.ts`, `src/lib/workflow.test.ts` — slices, eval meters, drift, roadmap
- `src/lib/readout.ts`, `src/lib/readout.test.ts` — example ROI math
- `src/components/Qualification.tsx`, `OneShot.tsx`, `Interview.tsx`, `MockupCanvas.tsx`, `SupportMock.tsx`, `Slices.tsx`, `Drift.tsx`, `ReadOut.tsx`

## Tasks

1. Rewrite this plan and `demo.json` for the Tidewell ACP FDE engagement.
   - Acceptance: plan and metadata name Tidewell Logistics, the support-triage agent, and example-data labeling. No real customer names.
   - Depends on: none.

2. Encode engagement data, charter rendering, slices with eval meters, drift plus roadmap logging, and ROI math, with tests.
   - Acceptance: `bun test` passes. Unanswered interview leaves five OPEN lines. Slice 2 stays locked until slice 1 is verified. Throw-out logs billing automation on the roadmap. ROI preview equals autonomous tasks × unit cost minus model cost, and the helper labels the figures as example data.
   - Depends on: 1.

3. Build qualification strip, one-shot failure, five stages, and executive read-out.
   - Acceptance: generate shows the bloated dashboard, billing copilot, no evals, and no handoff. Five answers sign the charter. Draft v2 exposes Approve and Escalate across Empty, Active, Low-confidence Human Handoff, and Tool/Data Unavailable. Each slice shows PR + AI-review badge and eval meter. Drift throw-out writes a v2 charter and a Production Roadmap item. Read-out shows eval vs threshold, example ROI, roadmap owner, and handoff pack.
   - Depends on: 2.

4. Restyle for desktop and a narrow viewport.
   - Acceptance: qualification strip is readable at 1280px and wraps at 390px; interview and charter stack on a narrow screen; banner stays visible.
   - Depends on: 3.

## Risks

- Absolute asset paths would break GitHub Pages. Mitigation: Vite `base: './'` and a build check for relative URLs.
- A visitor could read Tidewell as a real customer. Mitigation: banner, qualification label, mockup chrome, and `demo.json` say fictional example data.
- Confidential delivery details could leak into copy. Mitigation: generic ACP FDE language only; fictional names; no funding, staffing, or CRM steps.
- Double-clicks could skip a beat. Mitigation: generate, slice build, and drift ignore input unless that phase is current.

## demo.json (draft)

- title: Spec to Mockup
- description: Play a fictional ACP FDE engagement for Tidewell Logistics: one-shot a support agent and watch it fail, or sign an Agentic Charter, click mockups, ship eval-backed slices, protect the charter, and read out example ROI. Example data only; no model is called.
- date: 2026-12-19
- sourceUrl: https://x.com/trq212/status/2132202069406994826
