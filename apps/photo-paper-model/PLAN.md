# Photo paper model

## Goal

A gallery visitor opens one card and, in under a minute, turns a photo into a thick low-poly paper model: an interactive 3D shell they can fold and unfold, then A4 or Letter sheets with cut lines, fold lines, glue tabs, and assembly steps. The page is branded for Automat-it and states plainly that this is an independent recreation of [@nutlope's photo-to-paper demo](https://x.com/nutlope/status/2127808620859388061), not his tool. Done means the demo builds and plays as static files with no server and no API key.

## In scope

- Client-only Vite app at `apps/photo-paper-model/`. `bun run build` writes `dist/` with Vite `base: './'`.
- Upload a PNG or JPEG, or pick a built-in sample: the Automat-it wordmark (cropped from the downloaded banner), a paper cloud, and a paper rocket. Cloud and rocket are drawn in code. No third-party photos.
- Silhouette: corner-color or alpha background, holes filled, small noise dropped, letters joined with a closing radius, outer contour simplified to a simple polygon. Detail control:
  - Simple — about 14 outline vertices
  - Medium — about 16
  - Detailed — about 26
- Solid: an extruded prism of that polygon (front, back, one rectangular wall per edge). Thickness is chosen so the walls print at about 18 mm. This is an extrusion, not a scanned 3D reconstruction.
- 3D preview (three.js) with orbit and a hinge fold/unfold. The slider folds one connected net (front fixed, walls swing back, back cap hinges off the first wall). Drag to turn, scroll to zoom.
- Print layout is a separate packing of the same faces so pieces do not overlap:
  - Front and back are separate caps, photo clipped to the outline (back darkened).
  - Walls are a strip of rectangles, split onto extra pieces when the strip is wider than the page.
  - Solid lines cut. Dashed lines are mountain folds (convex wall joins). Dash-dot lines are valley folds (reflex wall joins, and every glue tab).
  - Grey glue tabs, narrower than their edge so neighboring tabs do not meet. Matching numbers on tabs, front edges, and back edges. A `J` tab closes each wall split.
  - Every piece numbered. Page 1 has a legend and short assembly steps.
  - Header uses the real Automat-it logo. Footer on every sheet: "Folded by Automat-it", automat-it.com, page number.
- Page size toggle: A4 or US Letter. Uniform scale so glued edges match. Shelf packing with a gap. If a piece cannot fit, scale down and pack again.
- Download one multi-page SVG, download a PDF (rasterized from those pages), and `window.print()` with a print stylesheet.
- A pure `bun test` checks a sample silhouette (a cloud-like blob) and a square: folded pose matches the extrusion, and packed piece boxes on each page do not overlap and stay inside the page.
- `demo.json`, this plan, and one approved entry in `tracking/seen-bookmarks.json`.

## Out of scope

- A server, an account, an API key, or any optional AI step.
- Claiming Hassan's model, weights, or code. There is no public repo to call.
- Interior holes as cutouts (counters in letters stay printed, the paper is solid).
- A true non-overlapping single-sheet net for every concave outline. Caps are separate parts; long walls split rather than overlap.
- Pepakura-style arbitrary triangle meshes, curved papercraft, or glue-tab optimization beyond the trapezoid used here.
- Invented Automat-it stats or slogans. Copy used from the public site is limited to the logo image, "Helping Startups Grow with AI, DevOps, and Data on AWS", "By your side at startup speed" (it is printed in the logo asset), and "AWS Premier Partner". "Folded by Automat-it" is the owner's requested sheet credit.
- Root config, CI, the gallery generator, `AGENTS.md`, and `skills/`.

## Stack

- Bun. `apps/photo-paper-model/bunfig.toml` sets `[install] minimumReleaseAge = 259200`.
- Vite + React + TypeScript, Tailwind CSS 4, Poppins via `@fontsource/poppins` (self-hosted, not a runtime Google Fonts request).
- `three` for the preview. `jspdf` to wrap rasterized pages in a PDF file.
- `bun run build` runs `tsc -b && vite build` with `base: './'`, so assets resolve under `/tech-demos/photo-paper-model/`.
- Geometry, packing, and SVG are pure TypeScript so `bun test` can run without a browser. The PDF button and WebGL preview are verified in the browser.

## UX

- First screen loads the Automat-it wordmark sample and shows the folded 3D model plus the sheets. No empty canvas and no API key.
- Left column: samples, upload, drag-and-drop, detail (Simple / Medium / Detailed), page size, face count, downloads, assembly reminder.
- Right column: 3D view with Folded–Flat slider and Play, then the sheet preview.
- If the file is not an image, say it could not be read. If the silhouette is almost empty or almost full-frame, say so and fall back to a rectangular card of the photo so the visitor still gets a model.
- One line states what is approximate: simplified outer silhouette, holes not cut out, sheets split so pieces do not overlap.
- Inspiration line, with the post link: "Inspired by @nutlope's photo-to-paper demo; this is an independent recreation, not his tool."
- Header links to https://www.automat-it.com/. Colors from the public site: white `#FFFFFF`, off-white `#F7F7F8`, ink `#111111`, lime `#A7EB20`, greens `#78D04B` and `#55BB6A`, grey `#666666`, line `#D8D6D6`.

## File structure

- `PLAN.md`, `demo.json`, `package.json`, `bun.lock`, `bunfig.toml`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `.gitignore`
- `public/favicon.svg`
- `src/assets/automat-it.png` — the file downloaded from https://www.automat-it.com/wp-content/uploads/2024/04/Automat-it.com-2.png
- `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`
- `src/preview/PaperPreview.tsx`
- `src/lib/geom.ts` — vectors, polygon tests, ear clip
- `src/lib/mask.ts` — threshold, close, trace, simplify
- `src/lib/pose.ts` — extruded prism and hinge pose
- `src/lib/layout.ts` — tabs, scale, pack, overlap test
- `src/lib/svg-sheet.ts` — page SVG
- `src/lib/build.ts` — pipeline used by the UI
- `src/lib/samples.ts` — wordmark crop, cloud, rocket
- `src/lib/pdf.ts` — SVG pages to a PDF file
- `src/lib/net.test.ts`
- `tracking/seen-bookmarks.json` — append the approved bookmark only

## Tasks

1. Scaffold the Vite app and brand tokens.
   - Acceptance: `bun install` respects `minimumReleaseAge`; `bun run build` emits `dist/index.html` whose asset URLs are relative (`./`).
   - Dependencies: none.
2. Implement mask, prism pose, and page packing.
   - Acceptance: `bun test` passes. A cloud-like sample packs onto A4 with piece boxes at least 2 mm apart, inside the content area, with every wall edge number on a tab and on both caps. A unit square at fold amount 1 matches the extrusion; at 0 it is flat.
   - Dependencies: task 1.
3. Render branded SVG sheets (logo, legend, steps, "Folded by Automat-it") and wire PDF plus `window.print()`.
   - Acceptance: the SVG string for the sample contains solid, dashed, and dash-dot strokes, grey tab fills, and the footer credit. Print CSS gives each sheet its own page.
   - Dependencies: task 2.
4. Build the page: samples, upload, detail, 3D orbit, fold control, sheet preview.
   - Acceptance: choosing each sample replaces the model; Simple has fewer outline vertices than Detailed; the wordmark sample shows the Automat-it mark on the front cap; the inspiration sentence and site link are visible.
   - Dependencies: tasks 2 and 3.
5. Record the running app for the pull request.
   - Acceptance: a screenshot and a screen recording show a photo becoming the 3D model and the branded sheets.
   - Dependencies: task 4.

## Risks

- Absolute asset paths break GitHub Pages. Mitigation: Vite `base: './'` and imported assets, checked in `dist/index.html`.
- Concave outlines make a single connected net overlap. Mitigation: print caps and wall segments as separate numbered parts; the packer uses bounding boxes and the test rejects overlaps. The 3D slider is the connected hinge and is described as such.
- A busy photo yields a bad mask. Mitigation: retry the threshold, then a rectangular card and a visible note.
- `window.print()` page size can still follow the printer dialog. Mitigation: `@page` is set from the A4/Letter toggle, and the PDF download is a real multi-page file.
- The logo banner is mostly white space. Mitigation: the sample crops the known wordmark region of the downloaded PNG (scaled if the bitmap size differs). The header uses that same asset.

## demo.json (draft)

- `title`: Photo paper model
- `description`: Turn a photo into a low-poly paper model with a 3D preview and printable A4 or Letter sheets. An independent recreation of a photo-to-paper idea, branded for Automat-it.
- `date`: 2026-12-02
- `sourceUrl`: https://x.com/nutlope/status/2127808620859388061
