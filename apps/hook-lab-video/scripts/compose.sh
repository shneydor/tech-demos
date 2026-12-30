#!/usr/bin/env bash
# Rebuild public/videos/*.mp4 and public/posters/*.jpg from the Higgsfield
# clips and voiceovers listed in src/data/hook-lab-video.json.
# Needs bun, curl, ffmpeg (with freetype) and `bun install` for the font.
set -euo pipefail

app="$(cd "$(dirname "$0")/.." && pwd)"
data="$app/src/data/hook-lab-video.json"
font="${FONT:-$app/node_modules/@fontsource/archivo/files/archivo-latin-700-normal.woff2}"
work="${WORK:-$(mktemp -d)}"
mkdir -p "$work" "$app/public/videos" "$app/public/posters"

FONT_SIZE=86
LINE_HEIGHT=98
TEXT_TOP=250
CRF=23

declare -A LINES=(
  [a]="Have you ever noticed|how many agent steps|only need to decide?"
  [b]="Everyone's obsessing|over agents|that generate.|I think deciding|matters more."
  [c]="Generating an answer|and deciding|the next step aren't|the same thing."
)

field() { bun -e "console.log(require('$data').hooks.find(h => h.id === '$1').$2)"; }
seconds() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }

ffmpeg -v error -y -f lavfi -i "color=black:s=1080x1920,format=rgba" -frames:v 1 \
  -vf "geq=r=0:g=0:b=0:a='if(lt(Y,900),178*(1-Y/900),0)'" "$work/gradient.png"

for id in a b c; do
  clip="$work/$id.mp4"
  voice="$work/$id.wav"
  [[ -s "$clip" ]] || curl --http1.1 -fsSL "$(field "$id" clip_url)" -o "$clip"
  [[ -s "$voice" ]] || curl --http1.1 -fsSL "$(field "$id" voiceover_url)" -o "$voice"

  length="$(awk -v c="$(seconds "$clip")" -v v="$(seconds "$voice")" \
    'BEGIN { v += 0.3; printf "%.3f", (c > v ? c : v) }')"

  text=""
  IFS='|' read -ra lines <<<"${LINES[$id]}"
  for i in "${!lines[@]}"; do
    printf '%s' "${lines[$i]}" >"$work/$id-$i.txt"
    text+=",drawtext=fontfile='$font':textfile='$work/$id-$i.txt':fontsize=$FONT_SIZE"
    text+=":fontcolor=white:borderw=6:bordercolor=black:x=(w-text_w)/2"
    text+=":y=$((TEXT_TOP + i * LINE_HEIGHT)):y_align=font:alpha='min(1,t/0.25)'"
  done

  ffmpeg -v error -y -i "$clip" -i "$voice" -loop 1 -i "$work/gradient.png" -filter_complex "
    [0:v]scale=1080:1920,setsar=1,fps=24,tpad=stop_mode=clone:stop_duration=5[base];
    [base][2:v]overlay=shortest=0:format=auto${text},format=yuv420p[v];
    [1:a]adelay=200:all=1,apad[a]" \
    -map "[v]" -map "[a]" -t "$length" -r 24 \
    -c:v libx264 -preset veryslow -crf "$CRF" -pix_fmt yuv420p \
    -c:a aac -b:a 128k -movflags +faststart "$app/public/videos/$id.mp4"

  ffmpeg -v error -y -ss 1.5 -i "$app/public/videos/$id.mp4" -frames:v 1 \
    -vf "scale=720:-2" -q:v 4 "$app/public/posters/$id.jpg"

  echo "$id: ${length}s, $(stat -c %s "$app/public/videos/$id.mp4") bytes"
done
