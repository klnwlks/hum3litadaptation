"""Composite distorted Minecraft paintings onto the Gallery's 64×64 plaster tiles."""
import argparse
import math
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageDraw, ImageOps

# Filename, Minecraft asset, aperture size, shadow/midtone/highlight ramps.
PAINTINGS = (
    ('red', 'burning_skull', (38, 38), ('#26102d', '#b3384c', '#ffcf8a')),
    ('blue', 'sunset', (42, 24), ('#15152e', '#453eaa', '#ffc9b7')),
    ('ochre', 'skull_and_roses', (38, 38), ('#351b25', '#ca7b2d', '#f5e7b3')),
    ('green', 'wanderer', (24, 38), ('#182536', '#388c70', '#d0dea2')),
    ('violet', 'pointer', (44, 34), ('#21152f', '#914389', '#eea6e8')),
    ('ash', 'void', (40, 28), ('#172337', '#827a85', '#f3dfb3')),
    ('rust', 'fighters', (44, 25), ('#351722', '#ac4334', '#f4b072')),
    ('cyan', 'donkey_kong', (28, 39), ('#152841', '#248197', '#ebd47e')),
)
ASSETS = 'assets/minecraft/textures/painting/'


def distort(source, size, palette, phase):
    width, height = size
    gray = ImageOps.autocontrast(ImageOps.grayscale(source), cutoff=1)
    sw, sh = gray.size
    sample = gray.load()
    # Build a 5-bit tone ramp for sharp color bands rather than a soft blur.
    gradient = Image.new('L', (256, 1))
    gradient.putdata(range(256))
    ramp = list(ImageOps.colorize(gradient, palette[0], palette[2], palette[1]).getdata())

    def tone(x, y):
        return sample[math.floor(x * sw) % sw, math.floor(y * sh) % sh]

    pixels = []
    for y in range(height):
        v = (y + 0.5) / height
        # Abrupt horizontal tears through a larger wave; the offset only affects the canvas.
        tear = (0.17, -0.21, 0.06, -0.10, 0.24)[(y // 4 + phase) % 5]
        shift = tear + 0.20 * math.sin(math.tau * (1.35 * v + phase / 7))
        for x in range(width):
            u = (x + 0.5) / width
            sx = u * 0.88 + shift
            sy = v * 0.88 + 0.12 * math.sin(math.tau * (1.35 * u + phase / 9))
            main = tone(sx, sy)
            ghost = tone(1 - sx + 0.08, sy + 0.12)
            edge = tone(sx - 0.04, sy) - tone(sx + 0.04, sy)
            bayer = ((0, 4), (6, 2))[y % 2][x % 2]
            value = round(0.84 * main + 0.16 * ghost + 0.32 * edge + bayer - 3)
            pixels.append(ramp[max(0, min(255, value)) & 248])
    image = Image.new('RGB', size)
    image.putdata(pixels)
    return image


def framed(plaster, artwork):
    tile = plaster.copy()
    draw = ImageDraw.Draw(tile)
    x, y = (64 - artwork.width) // 2, (64 - artwork.height) // 2
    right, bottom = x + artwork.width - 1, y + artwork.height - 1
    draw.rectangle((x - 3, y - 3, right + 5, bottom + 5), fill='#56493b')
    draw.rectangle((x - 4, y - 4, right + 4, bottom + 4), fill='#8f6537', outline='#302012')
    draw.line((x - 3, bottom + 3, x - 3, y - 3, right + 3, y - 3), fill='#d4a669')
    draw.line((x - 2, bottom + 3, right + 3, bottom + 3, right + 3, y - 2), fill='#56341e')
    draw.rectangle((x - 1, y - 1, right + 1, bottom + 1), outline='#382619')
    tile.paste(artwork, (x, y))
    return tile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('client', type=Path, help='Minecraft Java 1.21.1 client JAR')
    parser.add_argument('output', type=Path, help='Texture directory containing plaster.png')
    args = parser.parse_args()
    with Image.open(args.output / 'plaster.png') as image:
        plaster = image.convert('RGB')
    with ZipFile(args.client) as archive:
        for phase, (name, source, size, palette) in enumerate(PAINTINGS):
            with archive.open(f'{ASSETS}{source}.png') as asset, Image.open(asset) as image:
                tile = framed(plaster, distort(image, size, palette, phase))
            tile.save(args.output / f'painting-{name}.png', optimize=True)


if __name__ == '__main__':
    main()
