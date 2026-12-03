"""Cut a CC0 equirectangular morning photo into a small, deliberately wrong cube skybox."""
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageOps

SIZE = 64
# Three.js cube order. Each maps a face pixel (u right, v down, both -1..1) to a view direction.
FACES = {
    'px': lambda u, v: (1, -v, -u),
    'nx': lambda u, v: (-1, -v, u),
    'py': lambda u, v: (u, 1, v),
    'ny': lambda u, v: (u, -1, -v),
    'pz': lambda u, v: (u, -v, 1),
    'nz': lambda u, v: (-u, -v, -1),
}
SIDES = ('px', 'nx', 'pz', 'nz')


def project(photo, face):
    pano = photo.load()
    width, height = photo.size
    image = Image.new('RGB', (SIZE, SIZE))
    pixels = image.load()
    for y in range(SIZE):
        for x in range(SIZE):
            dx, dy, dz = FACES[face]((2 * x + 1) / SIZE - 1, (2 * y + 1) / SIZE - 1)
            lon = math.atan2(dx, -dz)
            lat = math.atan2(dy, math.hypot(dx, dz))
            px = int((0.5 + lon / math.tau) * width) % width
            py = min(height - 1, int((0.5 - lat / math.pi) * height))
            pixels[x, y] = pano[px, py]
    return image


def grade(image, exposure):
    # Morning, but wrong: a cyan-green cast in the sky, bruised shadows, banded to a few levels per channel.
    image = ImageOps.autocontrast(image, cutoff=2)
    r, g, b = image.split()
    r = r.point(lambda c: min(255, int(c * 0.82 * exposure + 8)))
    g = g.point(lambda c: min(255, int(c * 1.14 * exposure)))
    b = b.point(lambda c: min(255, int(c * 0.98 * exposure + 26)))
    return ImageOps.posterize(Image.merge('RGB', (r, g, b)), 4)


def main():
    source, output = Path(sys.argv[1]), Path(sys.argv[2])
    with Image.open(source) as photo:
        photo = photo.convert('RGB').resize((1024, 512), Image.Resampling.BOX)
    faces = {face: project(photo, face) for face in FACES}

    # The sun is cut out and pasted low over the horizon on every side, so each window has one.
    sun_face = max(SIDES, key=lambda f: max(sum(f_px) for f_px in faces[f].get_flattened_data()))
    image = faces[sun_face]
    brightest = max(range(SIZE * SIZE), key=lambda i: sum(image.getpixel((i % SIZE, i // SIZE))))
    sx, sy = min(max(brightest % SIZE, 6), SIZE - 7), min(max(brightest // SIZE, 6), SIZE - 7)
    patch = image.crop((sx - 6, sy - 6, sx + 7, sy + 7))
    mask = Image.new('L', patch.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 12, 12), fill=255)
    for face in SIDES:
        faces[face].paste(patch, (34, 18), mask)

    # The faces don't agree: the horizon steps at each seam, one face is mirrored, exposures differ.
    for face, shift, exposure in zip(SIDES, (0, 3, -2, 2), (1.0, 0.9, 1.08, 0.95)):
        image = ImageChops.offset(faces[face], 0, shift)
        # The far hills repeat, floating just above themselves, on two faces only.
        if face in ('px', 'nz'):
            ridge = image.crop((0, 29, SIZE, 37))
            band = image.crop((0, 20, SIZE, 28))
            image.paste(Image.blend(band, ridge, 0.6), (0, 20))
        if face == 'nz':
            image = ImageOps.mirror(image)
        faces[face] = grade(image, exposure)
    for face in ('py', 'ny'):
        faces[face] = grade(faces[face], 1.0)

    output.mkdir(parents=True, exist_ok=True)
    for face, image in faces.items():
        draw = ImageDraw.Draw(image)
        draw.rectangle((0, 0, SIZE - 1, SIZE - 1), outline=(28, 30, 36))
        image.save(output / f'skybox-morning-{face}.png', optimize=True)


if __name__ == '__main__':
    main()
