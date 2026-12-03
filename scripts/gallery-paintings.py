"""Digitally warp original Minecraft paintings into the Gallery's low-res canvas textures."""
import argparse
import math
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageOps

# Filename, Minecraft asset, aperture size, shadow/midtone/highlight ramps.
PAINTINGS = (
    ('red', 'burning_skull', (60, 26), ('#26102d', '#b3384c', '#ffcf8a')),
    ('blue', 'sunset', (64, 22), ('#15152e', '#453eaa', '#ffc9b7')),
    ('ochre', 'skull_and_roses', (34, 32), ('#351b25', '#ca7b2d', '#f5e7b3')),
    ('green', 'wanderer', (28, 40), ('#182536', '#388c70', '#d0dea2')),
    ('violet', 'pointer', (48, 29), ('#21152f', '#914389', '#eea6e8')),
    ('ash', 'void', (42, 22), ('#172337', '#827a85', '#f3dfb3')),
    ('rust', 'fighters', (60, 22), ('#351722', '#ac4334', '#f4b072')),
    ('cyan', 'donkey_kong', (34, 32), ('#152841', '#248197', '#ebd47e')),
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

    def color(value):
        return ramp[max(0, min(255, round(value))) & 248]

    twist_sign = 4.6 if phase % 2 else -4.6
    pixels = []
    for y in range(height):
        v = (y + 0.5) / height
        # Vertical roll and hard horizontal tears break the image into misregistered strips.
        tear = (0.31, -0.32, 0.08, -0.18, 0.37)[(y // 4 + phase) % 5]
        shift = tear + 0.29 * math.sin(math.tau * (1.45 * v + phase / 7))
        split = 0.53 if (y // 4 + phase) % 3 == 0 else 0.28
        for x in range(width):
            u = (x + 0.5) / width
            dx, dy = u - 0.5, v - 0.5
            # A center twist folds the subject while leaving the frame untouched.
            twist = twist_sign * max(0, 1 - 3 * (dx * dx + dy * dy))
            c, s = math.cos(twist), math.sin(twist)
            jump = (-0.19, 0.09, 0.25, -0.05)[(x // 7 + phase) % 4]
            sx = 0.5 + dx * c - dy * s + shift
            sy = 0.5 + dx * s + dy * c + jump + 0.19 * math.sin(math.tau * (1.5 * u + phase / 9))
            main = tone(sx, sy)
            ghost = tone(1 - sx + 0.18, sy + 0.20)
            edge = tone(sx - 0.04, sy) - tone(sx + 0.04, sy)
            bayer = ((0, 4), (6, 2))[y % 2][x % 2]
            value = 0.78 * main + 0.22 * ghost + 0.38 * edge + bayer - 3
            # Offset the red and blue channels in opposite directions, as on a bad video dub.
            red = color(value + split * (tone(sx - 0.075, sy - 0.03) - main))[0]
            blue = color(value + split * (tone(sx + 0.075, sy + 0.03) - main))[2]
            pixels.append((red, color(value)[1], blue))
    image = Image.new('RGB', size)
    image.putdata(pixels)
    return image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('client', type=Path, help='Minecraft Java 1.21.1 client JAR')
    parser.add_argument('output', type=Path, help='Texture output directory')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.client) as archive:
        for phase, (name, source, size, palette) in enumerate(PAINTINGS):
            with archive.open(f'{ASSETS}{source}.png') as asset, Image.open(asset) as image:
                artwork = distort(image, size, palette, phase)
            artwork.save(args.output / f'painting-{name}.png', optimize=True)


if __name__ == '__main__':
    main()
