"""Cut a CC0 equirectangular morning photo into a full-resolution cube skybox that is subtly wrong.

The game renders at 240 lines; the sky renders at screen resolution behind it, so the one sharp thing in the
world is the view outside. The edits stay photographic: the sun is cut out and pasted onto every side, the far
hills float above themselves on two faces, one face is mirrored, and the faces disagree at the seams.
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageOps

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

    # The sun, cut out with a hard edge, pasted low over the horizon on every side.
    sun_face = max(SIDES, key=lambda f: faces[f].convert('L').getextrema()[1])
    gray = faces[sun_face].convert('L')
    peak = gray.getextrema()[1]
    left, top, right, bottom = gray.point(lambda c: 255 if c >= peak - 3 else 0).getbbox()
    radius = SIZE * 3 // 32
    cx = min(max((left + right) // 2, radius), SIZE - radius)
    cy = min(max((top + bottom) // 2, radius), SIZE - radius)
    patch = faces[sun_face].crop((cx - radius, cy - radius, cx + radius, cy + radius))
    mask = Image.new('L', patch.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 2 * radius - 1, 2 * radius - 1), fill=255)
    for face in SIDES:
        faces[face].paste(patch, (SIZE * 5 // 8 - radius, SIZE * 3 // 8 - radius), mask)

    # The faces don't agree: the horizon steps at each seam, one face is mirrored, exposures differ.
    band = SIZE // 8
    for face, shift, exposure in zip(SIDES, (0, 20, -14, 12), (1.0, 0.94, 1.06, 0.97)):
        image = ImageChops.offset(faces[face], 0, shift)
        # The far hills repeat, floating just above themselves, on two faces only.
        if face in ('px', 'nz'):
            ridge = image.crop((0, SIZE * 29 // 64, SIZE, SIZE * 29 // 64 + band))
            sky = image.crop((0, SIZE * 5 // 16, SIZE, SIZE * 5 // 16 + band))
            image.paste(Image.blend(sky, ridge, 0.6), (0, SIZE * 5 // 16))
        if face == 'nz':
            image = ImageOps.mirror(image)
        faces[face] = grade(image, exposure)
    for face in ('py', 'ny'):
        faces[face] = grade(faces[face], 1.0)

    output.mkdir(parents=True, exist_ok=True)
    for face, image in faces.items():
        image.save(output / f'skybox-morning-{face}.jpg', quality=88, optimize=True)


if __name__ == '__main__':
    main()
