"""Compose 64px cutouts from the graded leaf-litter and bark photos."""
from pathlib import Path
from random import Random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

out = Path(sys.argv[1])
leaves = Image.open(out / 'canopy.png').convert('RGB')
bark = Image.open(out / 'trunk.png').convert('RGB')
size = leaves.size

# Keep the willow grain but grade its highlights from antique brass to pale gold.
gold_grain = ImageOps.autocontrast(bark.convert('L'), cutoff=2)
ImageOps.colorize(gold_grain, '#513313', '#ecc36b', mid='#a67732').save(out / 'gold-bark.png')


def crown(clumps, tones, seed, fruit=False):
    rng = Random(seed)
    matte = Image.new('L', size)
    draw = ImageDraw.Draw(matte)
    for x, y, rx, ry in clumps:
        for _ in range(55):
            dx, dy = rng.uniform(-1, 1), rng.uniform(-1, 1)
            if dx * dx + dy * dy > 1:
                continue
            cx, cy = x + dx * rx, y + dy * ry
            w, h = rng.randint(2, 6), rng.randint(1, 4)
            draw.ellipse((cx - w, cy - h, cx + w, cy + h), fill=255)
    # Retain holes from the darker details of the actual leaf photo.
    luma = ImageOps.autocontrast(ImageOps.grayscale(leaves))
    matte.paste(0, mask=luma.point(lambda p: 255 if p < 33 else 0))
    color = ImageOps.colorize(luma, *tones)
    if fruit:
        spots = ImageDraw.Draw(color)
        for x, y in [(16, 36), (25, 43), (39, 38), (49, 30), (32, 26)]:
            if matte.getpixel((x, y)):
                spots.ellipse((x - 1, y - 1, x + 1, y + 1), fill='#c5a83e')
                spots.point((x, y - 1), fill='#e1cf74')
    color.putalpha(matte)
    return color


side = [(13, 36, 9, 7), (24, 23, 13, 10), (38, 27, 13, 10), (51, 37, 9, 7), (31, 40, 15, 6)]
top = [(29, 13, 14, 8), (17, 27, 11, 13), (45, 24, 12, 13), (27, 43, 14, 12), (45, 45, 10, 10)]
forest = ('#161e18', '#647957')
crown(side, forest, 13).save(out / 'forest-crown.png')
crown(top, forest, 29).save(out / 'forest-top.png')
crown(side, ('#20261a', '#77814d'), 13, fruit=True).save(out / 'orchard-crown.png')
crown(side, ('#32281a', '#c4a354'), 17).save(out / 'gold-crown.png')

# Tabor's overhead canopy: two silhouettes and a separate, subdued mossy floor.
crown(top, ('#182d1e', '#77914b'), 43).save(out / 'woodland-crown-light.png')
canopy = [(19, 19, 11, 9), (34, 24, 13, 12), (19, 38, 12, 13), (43, 43, 15, 11)]
crown(canopy, ('#0c2115', '#49743f'), 51).save(out / 'woodland-crown-dark.png')
ground = Image.open(out / 'leaf-litter.png').convert('L')
ImageOps.colorize(ground, '#101c14', '#34492c').save(out / 'woodland-floor.png')
# Dark blades over a photographic base. Wrap the clumps across every edge.
grass = Image.open(out / 'grass.png').convert('L')
detail = ImageChops.subtract(grass, grass.filter(ImageFilter.GaussianBlur(4)), offset=128)
grass = ImageOps.colorize(detail, '#0b1610', '#233c24')
draw = ImageDraw.Draw(grass)
rng = Random(123)
for _ in range(84):
    x, y = rng.randrange(64), rng.randrange(64)
    palette = rng.choice([('#13281a', '#29492a'), ('#182e1d', '#355330'), ('#203820', '#45613a')])
    for dx in (-3, 0, 3):
        lean, length = dx + rng.randint(-2, 2), rng.randint(5, 11)
        for sx in (-64, 0, 64):
            for sy in (-64, 0, 64):
                bx, by = x + dx + sx, y + sy
                tip = (bx + lean, by - length)
                draw.polygon([(bx - 1, by + 1), (bx + 2, by), tip], fill=palette[0])
                draw.line([(bx, by - 1), tip], fill=palette[1])
grass.save(out / 'tabor-grass.png')

# Background tree: a single cutout, including the taper and crooked branches.
matte = Image.new('L', size)
draw = ImageDraw.Draw(matte)
draw.polygon([(28, 63), (33, 24), (36, 23), (34, 63)], fill=255)
draw.line([(32, 46), (24, 35), (16, 29)], fill=255, width=2)
draw.line([(34, 40), (42, 31), (50, 26)], fill=255, width=2)
bark.putalpha(matte)
bark.alpha_composite(crown([(29, 16, 12, 10), (18, 23, 9, 9), (44, 22, 12, 11)], forest, 31))
bark.save(out / 'forest-distant.png')
