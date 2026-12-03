"""Cut a CC0 equirectangular morning photo into a full-resolution cube skybox that is subtly wrong.

The game renders at 240 lines; the sky renders at screen resolution behind it, so the one sharp thing in the
world is the view outside. Nothing is duplicated or mirrored: the photo stays continuous, only graded with a
faint cyan cast and a different exposure per side, so the cube's seams show as steps in brightness.
"""
import math
import sys
from pathlib import Path

from PIL import Image

SIZE = 1024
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


def project(pano, size, face):
    source = pano.load()
    width, height = size
    image = Image.new('RGB', (SIZE, SIZE))
    pixels = image.load()
    direction = FACES[face]
    for y in range(SIZE):
        v = (2 * y + 1) / SIZE - 1
        for x in range(SIZE):
            dx, dy, dz = direction((2 * x + 1) / SIZE - 1, v)
            lon = math.atan2(dx, -dz)
            lat = math.atan2(dy, math.hypot(dx, dz))
            pixels[x, y] = source[int((0.5 + lon / math.tau) * width) % width, min(height - 1, int((0.5 - lat / math.pi) * height))]
    return image


def grade(image, exposure):
    # Still a photo, but the morning has a faint cyan cast and each face is exposed a little differently.
    r, g, b = image.split()
    r = r.point(lambda c: min(255, int(c * 0.93 * exposure)))
    g = g.point(lambda c: min(255, int(c * 1.03 * exposure)))
    b = b.point(lambda c: min(255, int(c * 1.04 * exposure + 6)))
    return Image.merge('RGB', (r, g, b))


def main():
    source, output = Path(sys.argv[1]), Path(sys.argv[2])
    with Image.open(source) as photo:
        pano = photo.convert('RGB').resize((4 * SIZE, 2 * SIZE), Image.Resampling.LANCZOS)
    faces = {face: project(pano, pano.size, face) for face in FACES}

    for face, exposure in zip(SIDES, (1.0, 0.93, 1.07, 0.96)):
        faces[face] = grade(faces[face], exposure)
    for face in ('py', 'ny'):
        faces[face] = grade(faces[face], 1.0)

    output.mkdir(parents=True, exist_ok=True)
    for face, image in faces.items():
        image.save(output / f'skybox-morning-{face}.jpg', quality=88, optimize=True)


if __name__ == '__main__':
    main()
