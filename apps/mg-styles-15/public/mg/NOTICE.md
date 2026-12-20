# Vendored from mg-styles-15

The films, prompts, picture code, textures, and the published 3D video in this folder are from
[Vincentwei1021/mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15), copyright Vincentwei1021,
released under the MIT License (`LICENSE` in this folder).

This demo plays those films from the vendored files. It does not load the official showcase.

## What changed so the films play here

Film pages request `/demos/…`, `/assets/…`, and `/node_modules/…` from the host root. On GitHub Pages
this app lives at `/tech-demos/mg-styles-15/`, so those URLs were rewritten to relative paths inside
the HTML, JS, and CSS that the browser runs. Python soundtrack scripts were left as published.

The isometric film is opened with `?spp=1`. Its source still defaults to 16 samples per frame.

## Pre-rendered

`04-3d-render` (style 05, soft. — Soft Landing) draws Blender frame sequences that are not in the
upstream repository (`demos/*/out/frames/` is gitignored). The player shows the published file
`videos/04-3d-render.mp4`, including its soundtrack. The page source and the Blender scripts are
still in `demos/04-3d-render/`. Glyph meshes (`*.ply`) were not copied.

## Left out

- `lib/audio` instrument samples and each film's rendered `audio.wav`. Live films are silent.
- Collage sound-effect wavs, the shared HDRI, and the WeChat images.
- Font files the upstream repository does not contain.

## Fonts

OFL families used by the films are included under `assets/fonts/` (Google Fonts, LXGW Marker Gothic,
Fusion Pixel). Luckiest Guy is Apache 2.0. Licenses are in `assets/fonts/licenses/`.

These upstream families are not redistributable here and are drawn with Noto Sans SC instead:
HarmonyOS Sans SC, Alibaba PuHuiTi, Alimama ShuHeiTi, Douyin Sans, Resource Han Rounded.
Noto Sans SC and Noto Serif SC in this folder are subsets of the characters the films name.

## Libraries

Browser builds under `vendor/` keep their own licenses:

- three.js 0.186.1 (MIT)
- d3 7.9.0 (ISC)
- topojson-client 3.1.0 (ISC)
- simplex-noise 4.0.3 (MIT)
- opentype.js 2.0.0 (MIT)

Shared textures, cut-out photos, and Natural Earth map data stay CC0 or public domain, as stated
in the upstream README.
