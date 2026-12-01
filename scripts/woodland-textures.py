"""Compose 64px cutouts from the graded leaf-litter and bark photos."""
from pathlib import Path
from random import Random
import sys

from PIL import Image, ImageDraw, ImageOps

out = Path(sys.argv[1])
leaves = Image.open(out / 'canopy.png').convert('RGB')
bark = Image.open(out / 'trunk.png').convert('RGB')
size = leaves.size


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

# Opaque floor tiles for the overhead map. Keep each crown inside its own cell.
ground = Image.open(out / 'leaf-litter.png').convert('L')
floor = ImageOps.colorize(ground, '#282b21', '#60513b').convert('RGBA')
for index, (width, x, y) in enumerate([(52, 5, 3), (46, 8, 7), (55, 3, 3)], start=1):
    tile = floor.copy()
    tree = crown(top, ('#214225', '#a6bd66'), 31 + index)
    tree = tree.rotate(90 * index).resize((width, width), Image.Resampling.LANCZOS)
    shadow = Image.new('RGBA', tree.size, '#121910')
    shadow.putalpha(tree.getchannel('A'))
    tile.alpha_composite(shadow, (x + 4, y + 6))
    tile.alpha_composite(tree, (x, y))
    tile.convert('RGB').save(out / f'forest-floor-{index}.png')

# Background tree: a single cutout, including the taper and crooked branches.
matte = Image.new('L', size)
draw = ImageDraw.Draw(matte)
draw.polygon([(28, 63), (33, 24), (36, 23), (34, 63)], fill=255)
draw.line([(32, 46), (24, 35), (16, 29)], fill=255, width=2)
draw.line([(34, 40), (42, 31), (50, 26)], fill=255, width=2)
bark.putalpha(matte)
bark.alpha_composite(crown([(29, 16, 12, 10), (18, 23, 9, 9), (44, 22, 12, 11)], forest, 31))
bark.save(out / 'forest-distant.png')
