#!/bin/sh
# Builds public/adarna/clips/<name>/NNN.webp: the adarna as Filipino film and TV have shown her, muted, sped up and
# made slightly wrong (a slow heat-haze warp, split color, grain), at the game's 320x240 and 12 fps.
# Needs yt-dlp and ffmpeg. Only each shot's few seconds are downloaded, cached in .footage-cache/.
set -eu
cd "$(dirname "$0")/.."
CACHE=.footage-cache
OUT=public/adarna/clips
mkdir -p "$CACHE" "$OUT"

SPEED=3 # TUNE: fast enough to stop reading as life
FPS=12

# The haze: each row slides sideways on a slow sine, so straight lines breathe; then color splits and grain.
WRONG="geq=lum='p(X+2.5*sin(Y/11+T*5),Y)':cb='p(X+2.5*sin(Y/11+T*5),Y)':cr='p(X+2.5*sin(Y/11+T*5),Y)',\
rgbashift=rh=-2:bh=2,noise=alls=10:allf=t"

fetch() { # <youtube id> <start s> <end s>
  f="$CACHE/$1_$2_$3.mp4"
  [ -s "$f" ] && return
  yt-dlp --no-warnings -q -f "bv*[height<=720][ext=mp4]/bv*[height<=720]" --download-sections "*$2-$3" \
    --force-keyframes-at-cuts -o "$CACHE/$1_$2_$3.part.mp4" "https://www.youtube.com/watch?v=$1"
  mv "$CACHE/$1_$2_$3.part.mp4" "$f"
}

# <name> <youtube id> <start s> <end s> [grade]: grade runs before the crop (e.g. lifting a dark transfer).
clip() {
  fetch "$2" "$3" "$4"
  rm -rf "${OUT:?}/$1"
  mkdir -p "$OUT/$1"
  ffmpeg -loglevel error -y -i "$CACHE/$2_$3_$4.mp4" -an -vf "${5:+$5,}setpts=PTS/$SPEED,fps=$FPS,\
scale=320:240:force_original_aspect_ratio=increase:flags=area,crop=320:240,format=yuv444p,$WRONG,format=rgb24" -c:v libwebp -quality 75 "$OUT/$1/%03d.webp"
  echo "$1: $(ls "$OUT/$1" | wc -l) frames"
}

# What talking to her cuts to in song rooms 1-7, in order (src/levels/songs/dream.ts): from a light in the sky to a pet on a perch.
# 1. Ang TV Movie: The Adarna Adventure (ABS-CBN Star Cinema, 1996); the top 75% keeps the subtitles out.
clip tv1996-flight GTaevz3NNDE 2980.2 2984 "crop=iw*0.75:ih*0.75:iw*0.125:0"
# 2. Ibong Adarna: The Pinoy Adventure (2014), trailer
clip pinoy2014-phoenix DedBf_5SWYQ 118 120.5
# 3-4. Adarna (GMA Network, 2013), episode 1
clip gma2013-spin G1iWIJx5QOg 145 148
clip gma2013-stairs G1iWIJx5QOg 163.4 165.5
# 5-6. Ang Hiwaga ng Ibong Adarna (1972)
clip hiwaga1972-apparition niQ_Xi1irfc 460 468 "eq=brightness=0.1:gamma=1.4"
clip hiwaga1972-macaw niQ_Xi1irfc 2651.4 2656
# 7. Ibong Adarna (LVN Pictures, 1941): a live cockatoo; the center crop drops the channel logos in the corners.
clip lvn1941-perch Ds9v9H9XITo 2682.5 2687.5 "crop=iw*0.78:ih*0.78"
