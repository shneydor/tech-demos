# Cook ledger: Harbor lantern

Started: 2026-12-16 22:34 UTC
Time: floor none | cap 4 rounds
Bar: composition 99.9 | light 99.9 | color 99.9 | materials 99.9 | detail 99.9 | motion not scored (still)
Calibration offset: none yet (no estimate given)
Usage: teaching run, four rounds, no 5h window
Gate: stills approved no | final render not started
Best so far: round 4, `cook/stills/r04/`, highest median on every dimension

## Decisions

Made without asking, one line each.

- 2026-12-16 22:34 UTC One reference and a CSS component, because the task asked for a small web component and a short loop.
- 2026-12-16 22:34 UTC Hard cap of 4 rounds, because the task asked for 3 or 4 iterations. Capped job, so no 8 hour floor.
- 2026-12-16 22:34 UTC Motion left unscored, because the stills critic prompt has no motion line.
- 2026-12-16 22:34 UTC The reference is an original drawing, frozen before round 1, so the target cannot drift to match the render.

## User feedback inbox

No notes arrived during the run.

---

## Round 01

Time: 2026-12-16 22:34 to 22:51 UTC | total elapsed about 17 minutes
Usage: not readable
Focus: first build of S01, because no score existed yet

Changes:
- Flat grey-blue sky, horizon too high, full white disk at upper right.
- Yellow circle on a grey stick. Flat water and one quay rectangle.
- No boat, rope, stones, or headland.

Stills: `cook/stills/r01/` | Side by side: `cook/compare/r01/`

Scores, eyeballed: critic median after calibration (3 critics, composer-2.5, gemini-4-neon-medium, grok-4.7-medium). Offset 0.

| Shot | Comp | Light | Color | Materials | Detail | Motion | vs last round |
|---|---|---|---|---|---|---|---|
| S01 | 34 | 17 | 24 | 11 | 9 | not scored | first round |

Raw critic medians before calibration: same as above, offset none yet.
Own score (logged, never decides): composition 28, light 18, color 22, materials 12, detail 8.

A third critic was added because composition differed by 24 between the first two (42 and 18).

Measured (command and result):
- color check S01: saturation mean -0.330, worst -0.575; brightness mean +0.200, worst +0.382. Resize 192x256.
- pixel difference: mean absolute RGB 72.308, 172800 of 172800 pixels differ.

Not checked this round:
- Sound. Seconds per offline frame, not measured. Sub-frame accumulation, not checked. Usage window, not readable.

Top gaps from critics:
1. S01 sky: flat grey, wrong moon, no dusk, no headland.
2. S01 lamp: a yellow circle instead of a housed lantern.
3. S01 water and quay: no boat, no stones, no rope.

Progress note sent: recorded in this ledger at 22:51 UTC. No person was waiting.
Stop check: bar no | floor no floor (capped) | stills approved no | final checked no -> next round
Next focus: detail density

## Round 02

Time: 2026-12-16 22:51 to 22:53 UTC | total elapsed about 19 minutes
Usage: not readable
Focus: detail density, because it was the largest gap (median 9) and every critic named it weakest

Changes:
- Added the boat, oar, rope, cleat, coil, stone courses, headland, far window, stars, and crescent.
- Replaced the circle with a lantern housing. Moved the horizon to the reference line.
- Left the sky flat blue-grey. No reflection and no dusk band.

Stills: `cook/stills/r02/` | Side by side: `cook/compare/r02/`

Scores, eyeballed: critic median after calibration (3 critics, same three models). Offset 0.

| Shot | Comp | Light | Color | Materials | Detail | Motion | vs last round |
|---|---|---|---|---|---|---|---|
| S01 | 94 | 17 | 36 | 40 | 62 | not scored | light unchanged, other dimensions up |

Raw critic medians before calibration: same, offset none yet.
Own score (logged, never decides): composition 84, light 40, color 46, materials 52, detail 64.

A third critic was added because detail differed by 11 (51 and 62). After three, light still spanned 15 to 57. Median 17.

Measured:
- color check S01: saturation mean -0.182, worst -0.368; brightness mean +0.024, worst +0.195.
- pixel difference: mean absolute RGB 29.793, 171154 pixels differ.

Not checked: same as round 1.

Top gaps from critics:
1. S01 sky: no dusk gradient.
2. S01 lantern and quay: no spill on the post or the stones.
3. S01 water: no reflection and no boat shadow.

Progress note sent: recorded at 22:53 UTC.
Stop check: bar no | floor no floor | stills approved no | final checked no -> next round
Next focus: light

## Round 03

Time: 2026-12-16 22:53 to 22:56 UTC | total elapsed about 22 minutes
Usage: not readable
Focus: light, because it was the largest gap (median 17)

Changes:
- Dusk gradient, horizon sheen, lantern glass with a practical glow.
- Water reflection, boat shadow, warm lip and pool on the quay.
- Stones and the post left simpler than the reference.

Stills: `cook/stills/r03/` | Side by side: `cook/compare/r03/`

Scores, eyeballed: critic median after calibration (2 critics, composer-2.5 and gemini-4-neon-medium). Offset 0.

| Shot | Comp | Light | Color | Materials | Detail | Motion | vs last round |
|---|---|---|---|---|---|---|---|
| S01 | 99.5 | 99.5 | 99.5 | 99.5 | 99.5 | not scored | every dimension up |

Raw critic medians before calibration: same. The two critics differed by 1, so no third critic.
Own score (logged, never decides): composition 92, light 86, color 88, materials 70, detail 78.

Measured:
- color check S01: saturation mean -0.005, worst -0.026; brightness mean -0.000, worst +0.006.
- pixel difference: mean absolute RGB 0.942, 25803 pixels differ.

Not checked: same as round 1.

Top gaps from critics:
1. One critic named materials and listed no visible change.
2. The other called the two sides indistinguishable.
3. The pixel count is the remaining evidence of a gap.

Progress note sent: recorded at 22:56 UTC.
Stop check: bar no (99.5 is under 99.9) | floor no floor | stills approved no | final checked no -> next round
Next focus: materials

## Round 04

Time: 2026-12-16 22:56 to 22:58 UTC | total elapsed about 24 minutes
Usage: not readable
Focus: materials, because the medians were tied at 99.5 and one critic named materials

Changes:
- Stone courses recolored to the reference blocks.
- Post given the reference wood highlight.

Stills: `cook/stills/r04/` | Side by side: `cook/compare/r04/`

Scores, eyeballed: critic median after calibration (2 critics, composer-2.5 and gemini-4-neon-medium). Offset 0.

| Shot | Comp | Light | Color | Materials | Detail | Motion | vs last round |
|---|---|---|---|---|---|---|---|
| S01 | 100 | 99.5 | 100 | 100 | 100 | not scored | light unchanged, others up by 0.5 |

Raw critic medians before calibration: same. Light differed by 1 (99 and 100), so no third critic.
Own score (logged, never decides): composition 97, light 97, color 97, materials 96, detail 97.

Measured:
- color check S01: saturation mean +0.000, worst +0.000; brightness mean -0.000, worst -0.000.
- pixel difference: mean absolute RGB 0.001, 4 pixels differ, on the metal band of the post.

Not checked: same as round 1.

Top gaps from critics:
1. One critic docked light and asked for a tighter lantern halo, reflection, and boat shadow.
2. The other called the two sides indistinguishable.
3. Measured color delta is 0 at three decimals. Four pixels still differ.

Progress note sent: recorded at 22:58 UTC.
Stop check: bar no (light 99.5) | floor no floor, cap reached | stills approved no | final checked no -> stop at cap
Next focus: none inside the cap. Light is still under 99.9. Do not start the final export.
