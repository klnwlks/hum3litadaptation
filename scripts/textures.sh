#!/bin/sh
# Builds public/textures from CC0 Poly Haven photos: download, grade to the found-footage look, crush to 64x64.
# Needs curl, jq, ffmpeg and Python 3 with Pillow. Source photos are cached in .textures-cache/.
set -eu
cd "$(dirname "$0")/.."
CACHE=.textures-cache
OUT=public/textures
SIZE=64
mkdir -p "$CACHE" "$OUT"

# Let room lighting supply the black. Bake cheap-camera softness and compression into the material.
GRADE="eq=saturation=0.62:contrast=1.08,colorbalance=rs=-0.04:gs=0.01:bs=0.03:rh=0.04:gh=0.02:bh=-0.03"

fetch() { # <polyhaven id>
  [ -s "$CACHE/$1.jpg" ] && return
  url=$(curl -fsS "https://api.polyhaven.com/files/$1" | jq -er '.Diffuse["1k"].jpg.url')
  curl -fsS "$url" -o "$CACHE/$1.part"
  mv "$CACHE/$1.part" "$CACHE/$1.jpg"
}

texture() { # <name> <polyhaven id> [extra ffmpeg filters, applied at tile size]
  fetch "$2"
  ffmpeg -loglevel error -y -i "$CACHE/$2.jpg" -vf "$GRADE,scale=$SIZE:$SIZE:flags=area${3:+,$3},gblur=sigma=0.65" -pix_fmt yuvj420p -q:v 28 "$CACHE/$1.tmp.jpg"
  ffmpeg -loglevel error -y -i "$CACHE/$1.tmp.jpg" "$OUT/$1.png"
  rm "$CACHE/$1.tmp.jpg"
}

texture floorboards old_wooden_floor_02
texture wallpaper decrepit_wallpaper
texture overgrowth moss_wood
texture parquet herringbone_parquet
texture plaster white_plaster_rough_01
texture bedroom-floor old_wood_floor
texture bedroom-wall patterned_plaster_wall
texture marble-checker checkered_pavement_tiles
texture hall-wall plastered_stone_wall
texture table dark_wooden_planks
texture leaf-litter forest_floor
texture black-marble dark_rock
texture sand coast_sand_01
texture wet-sand damp_beach_sand
texture bluff mossy_sandstone
texture grass sparse_grass
texture dirt dirt
texture canopy forest_leaves_02
texture rock mossy_rock

# Gold bars: gold-toned metal with dark gaps between the bars.
texture gold-bars metal_plate "colorchannelmixer=rr=1.25:rg=0.1:gr=0.1:gg=0.95:bb=0.35:br=0.05,eq=brightness=0.08:contrast=1.2,drawbox=x=9:y=0:w=12:h=64:color=0x14100a:t=fill,drawbox=x=30:y=0:w=12:h=64:color=0x14100a:t=fill,drawbox=x=51:y=0:w=12:h=64:color=0x14100a:t=fill"

# The Gallery's canvas textures use a separately supplied Minecraft client.
if [ -n "${MINECRAFT_CLIENT_JAR:-}" ]; then
  python3 scripts/gallery-paintings.py "$MINECRAFT_CLIENT_JAR" "$OUT"
fi

# Bark wraps all the way around the trunk. Put the face on its south-facing side (u=0.5).
texture trunk bark_willow
texture trunk-face bark_willow "drawbox=x=26:y=24:w=4:h=5:color=black@0.38:t=fill,drawbox=x=34:y=23:w=4:h=5:color=black@0.38:t=fill,drawbox=x=30:y=32:w=3:h=6:color=black@0.3:t=fill"
python3 scripts/woodland-textures.py "$OUT"
python3 scripts/statue-textures.py "$OUT"

# The indoor windows' skybox: a tonemapped HDRI panorama, cut to a cube and edited to look wrong.
if [ ! -s "$CACHE/kiara_3_morning.jpg" ]; then
  curl -fsS "$(curl -fsS https://api.polyhaven.com/files/kiara_3_morning | jq -er '.tonemapped.url')" -o "$CACHE/kiara_3_morning.part"
  mv "$CACHE/kiara_3_morning.part" "$CACHE/kiara_3_morning.jpg"
fi
python3 scripts/skybox-textures.py "$CACHE/kiara_3_morning.jpg" "$OUT"
