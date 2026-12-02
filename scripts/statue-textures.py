"""Build transparent statue overlays from Mount Tabor's existing CC0 photo textures."""
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageOps


def overlay(folder, filename, source, dark, light, opacity, banded=False):
    with Image.open(folder / f'{source}.png') as photo:
        gray = ImageOps.autocontrast(photo.convert('L'), cutoff=1)
    grain = gray.load()
    rng = random.Random(327)
    pixels = []
    for y in range(64):
        for x in range(64):
            value = grain[x, y] * 0.72 + 36 + rng.randint(-11, 11)
            if banded:
                # Shallow tool marks and bedding, stronger than the original soft camera grade.
                offset = 2 * math.sin(x * math.tau / 64) + grain[x, y] / 90
                value += 26 * math.cos((y + offset) * math.tau / 16)
            shade = max(0, min(10, round(value * 10 / 255))) / 10
            color = tuple(round(lo + (hi - lo) * shade) for lo, hi in zip(dark, light))
            pixels.append((*color, opacity))
    image = Image.new('RGBA', (64, 64))
    image.putdata(pixels)
    image.save(folder / f'{filename}.png', optimize=True)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    overlay(folder, 'statue-rock', 'rock', (70, 76, 75), (181, 185, 173), 150)
    overlay(folder, 'statue-sandstone', 'bluff', (93, 65, 45), (207, 180, 137), 154, banded=True)
    overlay(folder, 'statue-moss', 'overgrowth', (32, 44, 20), (125, 137, 66), 156)
