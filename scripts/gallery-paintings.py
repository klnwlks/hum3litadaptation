"""Digitally warp original Minecraft paintings into the Gallery's low-res canvas textures."""
import argparse
import math
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageOps

# Filename, Minecraft asset, canvas size, source focal point, and color ramp.
PAINTINGS = (
    ('red', 'burning_skull', (60, 26), (0.62, 0.61), ('#180d19', '#7a2538', '#f3bc88')),
    ('blue', 'sunset', (64, 22), (0.51, 0.40), ('#101424', '#393e71', '#cfafc6')),
    ('ochre', 'skull_and_roses', (34, 32), (0.52, 0.49), ('#231420', '#87633f', '#e3d2a1')),
    ('green', 'wanderer', (28, 40), (0.51, 0.49), ('#111f23', '#496a58', '#c3cf9f')),
    ('violet', 'pointer', (48, 29), (0.58, 0.49), ('#1c1228', '#74466c', '#e9b3ba')),
    ('ash', 'void', (42, 22), (0.57, 0.60), ('#14222a', '#625f65', '#eaddb4')),
    ('rust', 'fighters', (60, 22), (0.52, 0.54), ('#23141d', '#824440', '#e5ae83')),
    ('cyan', 'donkey_kong', (34, 32), (0.52, 0.45), ('#101a26', '#39717b', '#d9c883')),
)
ASSETS = 'assets/minecraft/textures/painting/'


def distort(source, size, focus, palette, phase):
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
            # Let one recognizable fragment survive the warp: the eyes, the hand, or the horizon.
            hold = min(1, max(0, 1.65 * (1 - (dx / 0.46) ** 2 - (dy / 0.49) ** 2)))
            locked_x = focus[0] + 0.72 * dx + 0.018 * math.sin(math.tau * (2 * v + phase / 8))
            locked_y = focus[1] + 0.92 * dy + 0.03 * dx
            sx += hold * (locked_x - sx)
            sy += hold * (locked_y - sy)
            main = tone(sx, sy)
            ghost = tone(1 - sx + 0.12, sy + 0.14)
            edge = tone(sx - 0.04, sy) - tone(sx + 0.04, sy)
            bayer = ((0, 4), (6, 2))[y % 2][x % 2]
            # The reflected image registers as a displaced shadow, not another bright layer.
            shadow = max(0, ghost - main)
            falloff = 1 - 0.53 * min(1, 2 * dx * dx + 3 * dy * dy)
            value = falloff * (main + 0.26 * edge) - 0.27 * shadow + bayer - 3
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
        for phase, (name, source, size, focus, palette) in enumerate(PAINTINGS):
            with archive.open(f'{ASSETS}{source}.png') as asset, Image.open(asset) as image:
                artwork = distort(image, size, focus, palette, phase)
            artwork.save(args.output / f'painting-{name}.png', optimize=True)


if __name__ == '__main__':
    main()
