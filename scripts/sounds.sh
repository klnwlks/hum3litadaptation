#!/bin/sh
# Builds public/sounds from Freesound previews (CC0 / CC-BY, see public/sounds/CREDITS.md): download, cut, grade to the
# found-footage sound (bandlimited, slightly crushed, a little wow), loop or slice.
# Needs curl and ffmpeg. Previews are cached in .sounds-cache/.
set -eu
cd "$(dirname "$0")/.."
CACHE=.sounds-cache
OUT=public/sounds
mkdir -p "$CACHE" "$OUT"

# A cheap recorder: no deep lows or airy highs, a little bit-crush, a slow wobble in pitch.
GRADE="highpass=f=70,lowpass=f=8500,acrusher=bits=11:mix=0.25:mode=log,vibrato=f=0.4:d=0.015"

fetch() { # <freesound id> <user>
  [ -s "$CACHE/$1.mp3" ] && return
  url=$(curl -fsSL -A Mozilla/5.0 "https://freesound.org/people/$2/sounds/$1/" | grep -oE "https://cdn\.freesound\.org/previews/[0-9]+/$1_[0-9]+-hq\.mp3" | head -n1)
  curl -fsSL -A Mozilla/5.0 "$url" -o "$CACHE/$1.part"
  mv "$CACHE/$1.part" "$CACHE/$1.mp3"
}

# Seamless loop of <seconds> from a filtergraph whose output is [mix]: the last 3 s fold back over the start.
loop() { # <name> <seconds> <inputs...> -- <filtergraph ending in [mix]>
  name=$1 len=$2 x=3
  shift 2
  inputs=""
  while [ "$1" != -- ]; do inputs="$inputs $1"; shift; done
  shift
  # shellcheck disable=SC2086
  ffmpeg -loglevel error -y $inputs -filter_complex "$1;[mix]$GRADE,atrim=0:$((len + x)),asetpts=N/SR/TB,asplit=3[a][b][c];\
[a]atrim=0:$x,asetpts=N/SR/TB,afade=t=in:d=$x:curve=qsin[head];[b]atrim=$x:$len,asetpts=N/SR/TB[body];\
[c]atrim=$len:$((len + x)),asetpts=N/SR/TB,afade=t=out:d=$x:curve=qsin[tail];\
[tail][head]amix=inputs=2:normalize=0[seam];[seam][body]concat=v=0:a=1,loudnorm=I=-24:TP=-3,aresample=32000" \
    -c:a libvorbis -q:a 2 "$OUT/$name.ogg"
}

# Peak level of a file in dB.
peak() { ffmpeg -hide_banner -i "$1" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \([-0-9.]*\) dB.*/\1/p'; }

# Single hits: the <count> strongest attacks after <skip> seconds (RMS jumping 15 dB within 150 ms, at most 30 dB under
# the loudest), at least <seconds> apart, each cut to <seconds> and peak-normalized to $PEAK dB.
slice() { # <prefix> <source id> <count> <skip> <seconds> [extra filters]
  onsets=$(ffmpeg -hide_banner -ss "$4" -i "$CACHE/$2.mp3" -ac 1 \
    -af "highpass=f=120,asetnsamples=n=441,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-" \
    -f null - 2>/dev/null | awk -v len="$5" -v count="$3" '
      /pts_time/ { split($3, p, ":"); t = p[2] }
      /RMS_level/ { split($0, v, "="); r = v[2] == "-inf" ? -120 : v[2] + 0; n++; T[n] = t; R[n] = r; if (r > top) top = r }
      BEGIN { top = -120 }
      END {
        last = -len
        for (i = 16; i <= n; i++) {
          low = R[i]; for (j = i - 15; j < i; j++) if (R[j] < low) low = R[j]
          if (R[i] - low >= 15 && R[i] > top - 30 && T[i] - last >= len) { m++; S[m] = T[i]; P[m] = R[i] < R[i + 3] ? R[i + 3] : R[i]; last = T[i] }
        }
        for (k = 1; k <= count && k <= m; k++) { b = 0; for (i = 1; i <= m; i++) if (!used[i] && (b == 0 || P[i] > P[b])) b = i; used[b] = 1; pick[b] = 1 }
        for (i = 1; i <= m; i++) if (pick[i]) print S[i]
      }')
  i=1
  for t in $onsets; do
    start=$(awk "BEGIN { print $4 + $t - 0.02 }")
    ffmpeg -loglevel error -y -ss "$start" -t "$5" -i "$CACHE/$2.mp3" \
      -af "$GRADE${6:+,$6},afade=t=in:d=0.005,afade=t=out:st=$(awk "BEGIN { print $5 * 0.6 }"):d=$(awk "BEGIN { print $5 * 0.4 }")" \
      -ac 1 -ar 32000 "$CACHE/slice.wav"
    ffmpeg -loglevel error -y -i "$CACHE/slice.wav" -af "volume=$(awk "BEGIN { print $PEAK - ($(peak "$CACHE/slice.wav")) }")dB" \
      -c:a libvorbis -q:a 3 "$OUT/$1-$i.ogg"
    i=$((i + 1))
  done
  rm -f "$CACHE/slice.wav"
}

fetch 828436 kevp888       # crickets, Oriental Mindoro
fetch 253301 RTB45         # night rainforest, Borneo: insects, stream, unseen creatures
fetch 441219 kevp888       # cicadas, Sibuyan forest
fetch 864385 Sadiquecat    # wind in a tall tree
fetch 836484 kevp888       # calm sea at night, Tingloy
fetch 754436 klankbeeld    # old-house room tone
fetch 381381 FunWithSound  # breeze through trees
fetch 27086 daveincamas    # mantel clock
fetch 797581 Vrymaa        # porcelain clinks
fetch 628432 carlopatrao   # crackling candle
fetch 636872 nlux          # rubbed wine glass
fetch 451539 Eelke         # steps: grass, forest floor
fetch 556002 Nox_Sound     # steps: gravel
fetch 674338 D-Ryro        # steps: sand
fetch 564893 Nox_Sound     # steps: wet sand
fetch 584078 newlocknew    # steps: creaky wood floor
fetch 118985 ragamuffin    # steps: marble hall
fetch 329600 InspectorJ    # steps: dry leaves
fetch 427867 leonelmail    # menu: cloth
fetch 240789 f4ngy         # menu: paper
fetch 244258 bajko         # cut: kitchen knife scraped, ringing
fetch 637470 kyles         # cut: knife through flesh
fetch 536831 newlocknew    # cut: wet squelch
fetch 252227 Reitanna      # cut: breath sucked in through teeth
fetch 863689 Valerie-Vivegnis # cut: heartbeat, contact mic on the chest

C=$CACHE
# Tabor: a Philippine night that thins as he climbs. Crickets throughout, the forest far off and fading, wind near the top.
loop tabor-foot 60 -ss 20 -i $C/828436.mp3 -ss 100 -i $C/253301.mp3 -- \
  "[0]volume=0.8[near];[1]lowpass=f=2500,volume=0.25[far];[near][far]amix=inputs=2:normalize=0[mix]"
loop tabor-ascent-a 60 -ss 20 -i $C/828436.mp3 -ss 180 -i $C/253301.mp3 -- \
  "[0]highpass=f=1500,volume=0.65[near];[1]lowpass=f=1800,volume=0.12[far];[near][far]amix=inputs=2:normalize=0[mix]"
loop tabor-ascent-b 60 -ss 10 -i $C/828436.mp3 -ss 30 -i $C/864385.mp3 -- \
  "[0]highpass=f=3000,volume=0.45[thin];[1]volume=0.7[wind];[thin][wind]amix=inputs=2:normalize=0[mix]"
# Piedras Platas: wind, and the crickets slowed two octaves into a low breath.
loop tree 60 -ss 90 -i $C/864385.mp3 -ss 0 -i $C/828436.mp3 -- \
  "[1]asetrate=44100/4,aresample=44100,lowpass=f=700,volume=1.6[drone];[0]volume=0.4[wind];[drone][wind]amix=inputs=2:normalize=0[mix]"
# Song 1: the night sea, softened.
loop shore 60 -ss 15 -i $C/836484.mp3 -- "[0]lowpass=f=5000[mix]"
# Song 2: a shut house, the garden pressing on it from outside.
loop garden 30 -stream_loop -1 -i $C/754436.mp3 -ss 5 -i $C/381381.mp3 -- \
  "[1]lowpass=f=1200,volume=0.5[out];[0][out]amix=inputs=2:duration=first:normalize=0[mix]"
# Song 3: the same room tone, lowered into a building-sized hum.
loop gallery 40 -stream_loop -1 -i $C/754436.mp3 -- "[0]asetrate=44100*0.6,aresample=44100,lowpass=f=2500[mix]"
# Song 4: a summer afternoon through the window, a clock in the room.
loop childhood 30 -stream_loop -1 -i $C/441219.mp3 -stream_loop -1 -i $C/27086.mp3 -- \
  "[0]lowpass=f=2200,volume=0.35[out];[1]volume=0.8[clock];[out][clock]amix=inputs=2:duration=first:normalize=0[mix]"
# Song 5: a feast with no one talking: porcelain slowed and smeared, candles.
loop palace 40 -stream_loop -1 -i $C/797581.mp3 -ss 10 -i $C/628432.mp3 -- \
  "[0]asetrate=44100*0.6,aresample=44100,aecho=0.8:0.7:120|260:0.5|0.35,volume=0.6[plates];[1]volume=0.7[candle];\
[plates][candle]amix=inputs=2:duration=first:normalize=0[mix]"
# Song 6: the Tabor night played backwards.
loop orchard 60 -ss 20 -t 63 -i $C/828436.mp3 -ss 100 -t 63 -i $C/253301.mp3 -- \
  "[0][1]amix=inputs=2:weights=1 0.6:normalize=0,areverse,volume=0.8[mix]"
# Song 7: a glass ringing, slowed an octave, in a very long room.
loop cage 60 -stream_loop -1 -i $C/636872.mp3 -- \
  "[0]asetrate=44100/2,aresample=44100,aecho=0.8:0.85:700|1500:0.5|0.4,volume=0.6[mix]"

# Steps sit well under the ambience; menu sounds are close to the ear.
PEAK=-11
slice step-grass 451539 6 1 0.32
slice step-rock 556002 6 0.5 0.3
slice step-sand 674338 6 1 0.32
slice step-wet-sand 564893 6 0.5 0.32
slice step-wood 584078 6 2 0.45
slice step-marble 118985 4 0 0.5
slice step-leaves 329600 6 1 0.35

PEAK=-3
slice menu-open 427867 1 2 0.35
slice menu-close 427867 1 10 0.3 "asetrate=44100*0.85,aresample=44100"
slice menu-move 240789 1 0.5 0.25

# The cut: the blade's ring dragged down a tritone, the flesh it goes through (close, and an octave under it), the wet,
# a breath hissed in through the teeth, then his heart, slowed, twice. Peak-normalized to $PEAK dB.
ffmpeg -loglevel error -y -ss 0.55 -t 2.2 -i $C/244258.mp3 -ss 1.0 -t 1.0 -i $C/637470.mp3 -ss 0.15 -t 0.8 -i $C/536831.mp3 \
  -ss 0.08 -t 0.72 -i $C/252227.mp3 -ss 30.2 -t 1.6 -i $C/863689.mp3 -filter_complex "\
[0]aformat=channel_layouts=mono,aresample=44100,asetrate=44100*0.7,aresample=44100,volume=8dB[blade];\
[1]aformat=channel_layouts=mono,aresample=44100,acompressor=threshold=-40dB:ratio=6:attack=2:release=60:makeup=8,volume=12dB,asplit[f1][f2];\
[f1]afade=t=out:st=0.6:d=0.4,adelay=30[flesh];\
[f2]asetrate=44100*0.5,aresample=44100,lowpass=f=900,volume=4dB,afade=t=out:st=1.2:d=0.8,adelay=50[gut];\
[2]aformat=channel_layouts=mono,aresample=44100,volume=6dB,afade=t=out:st=0.5:d=0.3,adelay=40[wet];\
[3]aformat=channel_layouts=mono,aresample=44100,afade=t=in:d=0.05,afade=t=out:st=0.5:d=0.22,adelay=320[breath];\
[4]aformat=channel_layouts=mono,aresample=44100,asetrate=44100*0.8,aresample=44100,lowpass=f=400,volume=16dB,afade=t=out:st=1.6:d=0.4,adelay=900[heart];\
[blade][flesh][gut][wet][breath][heart]amix=inputs=6:normalize=0:duration=longest,$GRADE,alimiter=limit=0.7,\
atrim=0:3,afade=t=out:st=2.5:d=0.5" -ac 1 -ar 32000 "$CACHE/cut.wav"
ffmpeg -loglevel error -y -i "$CACHE/cut.wav" -af "volume=$(awk "BEGIN { print $PEAK - ($(peak "$CACHE/cut.wav")) }")dB" \
  -c:a libvorbis -q:a 3 "$OUT/cut.ogg"
rm -f "$CACHE/cut.wav"
