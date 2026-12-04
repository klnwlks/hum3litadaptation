"""Photobash the prince's top-down walk sprite: Muybridge's walking man dressed in Velázquez's prince.

Body and gait come from Animal Locomotion plate 1 (1887): one man photographed walking from the side, toward the
camera and away from it, 12 frames each. He is cut from each frame (rembg's isnet model, a segmenter, not a
generator), shrunk to sprite size, and repainted zone by zone with swatches from Velázquez's "Don Baltasar Carlos
with a Dwarf" (1631): brocade doublet, pink sash, lace collar, the dwarf's brown hair, a cape from the red curtain,
gold from the tassel for the crown. The photo keeps its light: every swatch is shaded by the man's own luminance.

Writes public/prince/<side>-<k>.png, side n/e/s/w, frame 0 standing and 1-4 the walk cycle (see `walk` in README).
West is east mirrored; the front and back views mirror their first half-cycle for the second (the other leg).
Run: uv run --python 3.12 --with 'rembg[cpu]' --with opencv-python-headless scripts/prince-sprite.py
Plates and masks are cached in .prince-cache/.
"""
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / '.prince-cache'
OUT = ROOT / 'public' / 'prince'
FILEPATH = 'https://commons.wikimedia.org/wiki/Special:FilePath/'
PLATE = 'Animal_locomotion._Plate_1_(Boston_Public_Library).jpg'
PAINTING = 'Diego_Rodríguez_de_Silva_y_Velázquez_-_Don_Baltasar_Carlos_with_a_Dwarf_-_Google_Art_Project.jpg'

# Plate 1 at 1920 wide: rows lateral (walking east), front (south), rear (north); 12 cells each.
ROWS = ((38, 296), (321, 581), (650, 882))
COLS = (41, 188, 338, 492, 647, 804, 959, 1113, 1266, 1422, 1574, 1727, 1878)
LATERAL, FRONT, REAR = range(3)
# Walk frames per row, in stride order. The lateral strides at 2, 3 and 9 lose the shaded far leg to the cut.
# Front and rear give half a cycle; the mirror supplies the other leg's half.
WALK = {LATERAL: (1, 5, 8, 11), FRONT: (0, 3), REAR: (6, 9)}
# Frames whose cut is whole enough to stand still in; the one with the feet closest together wins.
STAND = {LATERAL: (4, 5, 6, 7), FRONT: (0, 1, 2, 3, 4, 5, 6), REAR: (5, 6, 7, 8, 9, 10, 11)}

SIZE = 32
FIGURE = 27  # TUNE: head to heel, in sprite pixels; the crown and outline fit above and below
FEET = SIZE - 2  # last row of the feet; the outline takes the row under it
LEG_GRAY = 45  # TUNE: the lateral row's far leg, in shadow, is brighter than the black backdrop by this much

# Swatches cut from the painting at 1280 wide (x0, y0, x1, y1), and the size each is shrunk to before tiling,
# so its pattern survives at sprite scale.
SWATCHES = {
    'brocade': ((585, 1065, 750, 1290), (7, 9)),
    'sash': ((610, 750, 680, 800), (4, 3)),
    'lace': ((622, 660, 750, 687), (6, 2)),
    'velvet': ((90, 70, 430, 320), (8, 6)),
    'hair': ((185, 720, 350, 815), (5, 2)),
    'skin': ((622, 570, 730, 640), (4, 3)),
    'gold': ((975, 1335, 1035, 1455), (2, 4)),
}
HOSE = np.array((24, 30, 22), np.float32)  # BGR: the dark green between the brocade's gold
SHOES = np.array((18, 26, 40), np.float32)
OUTLINE = (14, 10, 18, 255)


def fetch(name, width):
    f = CACHE / name
    if not f.exists():
        url = f'{FILEPATH}{urllib.parse.quote(name)}?width={width}'
        req = urllib.request.Request(url, headers={'User-Agent': 'hum3/1.0 (school project)'})
        for attempt in range(5):
            try:
                data = urllib.request.urlopen(req).read()
                break
            except urllib.error.HTTPError as e:
                if e.code != 429 or attempt == 4:
                    raise
                time.sleep(10)  # Wikimedia rate limit
        f.write_bytes(data)
    return cv2.imread(str(f))


def cells(plate):
    return {(r, i): plate[y0 + 4:y1 - 4, COLS[i] + 8:COLS[i + 1] - 4] for r, (y0, y1) in enumerate(ROWS) for i in range(12)}


def masks(cut):
    """The man alone in every cell, cached: the segmenter is the slow part."""
    f = CACHE / 'masks.npz'
    if f.exists():
        saved = np.load(f)
        return {(int(k[0]), int(k[2:])): saved[k] for k in saved.files}
    from PIL import Image
    from rembg import new_session, remove
    session = new_session('isnet-general-use')
    clahe = cv2.createCLAHE(3.0, (4, 4))
    out = {}
    for (r, i), cell in cut.items():
        # Contrast lifted and doubled: the 1887 collotype is too flat and small for the segmenter as it is.
        gray = clahe.apply(cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY))
        big = cv2.resize(cv2.cvtColor(gray, cv2.COLOR_GRAY2RGB), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        m = np.array(remove(Image.fromarray(big), session=session, only_mask=True))
        out[r, i] = cv2.resize(m, cell.shape[1::-1], interpolation=cv2.INTER_AREA) > 127
    np.savez_compressed(f, **{f'{r}_{i}': m for (r, i), m in out.items()})
    return out


def far_leg(cell, m):
    """Lateral frames: add the shaded far leg the segmenter drops, where it touches the cut below the hips."""
    ys = np.nonzero(m)[0]
    hip = int(ys.min() + (ys.max() - ys.min()) * 0.45)
    gray = cv2.GaussianBlur(cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    lit = (gray > LEG_GRAY).astype(np.uint8)
    # Opening drops the backdrop's thin grid lines.
    lit = cv2.morphologyEx(lit, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    lit[:hip] = 0
    lit[int(len(lit) * 0.86):] = 0  # the pale ground strip
    n, labels = cv2.connectedComponents(lit)
    near = cv2.dilate(m.astype(np.uint8), np.ones((5, 5))).astype(bool)
    keep = [k for k in range(1, n) if (near & (labels == k)).any()]
    return m | np.isin(labels, keep)


def clean(m):
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
    body = (labels == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # Fill holes: whatever the border can't reach is inside him.
    flood = np.pad(1 - body, 1, constant_values=1)
    cv2.floodFill(flood, None, (0, 0), 2)
    return (body | (flood[1:-1, 1:-1] == 1)).astype(bool)


def swatches(painting):
    out = {}
    for name, ((x0, y0, x1, y1), size) in SWATCHES.items():
        out[name] = cv2.resize(painting[y0:y1, x0:x1], size, interpolation=cv2.INTER_AREA).astype(np.float32)
    return out


def tile(swatch, x, y):
    h, w = swatch.shape[:2]
    return swatch[y % h, x % w]


def gap(m):
    """How far apart the feet are: the cut's width across its lowest rows."""
    ys, xs = np.nonzero(m)
    low = ys > ys.max() - (ys.max() - ys.min()) * 0.12
    return xs[low].max() - xs[low].min()


def dress(cell, m, row, scale, sw):
    """One sprite frame: the cut shrunk so `scale` maps photo pixels to sprite pixels, then costumed."""
    ys, xs = np.nonzero(m)
    top, bottom = ys.min(), ys.max()
    head_x = xs[ys < top + (bottom - top) * 0.1].mean()
    gray = cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY).astype(np.float32)
    # Shrink about the head (x) and heels (y), so the sprite doesn't wander as the legs swing.
    a = np.float32([[scale, 0, SIZE / 2 - head_x * scale], [0, scale, FEET + 1 - (bottom + 1) * scale]])
    alpha = cv2.warpAffine(m.astype(np.float32), a, (SIZE, SIZE), flags=cv2.INTER_AREA)
    lum = cv2.warpAffine(gray * m, a, (SIZE, SIZE), flags=cv2.INTER_AREA) / np.maximum(alpha, 1e-3)
    body = alpha > 0.5
    if row == REAR:
        # The cape hangs straight from the shoulders: fill the gaps between arms and body.
        y0, y1 = round(FEET - FIGURE * 0.86), round(FEET - FIGURE * 0.38)
        for y in range(y0, y1):
            xs_row = np.nonzero(body[y])[0]
            if len(xs_row):
                body[y, xs_row.min():xs_row.max() + 1] = True
    by, bx = np.nonzero(body)
    head_top = by.min()
    lo, hi = np.percentile(lum[body], (5, 95))
    light = np.clip((lum - lo) / max(hi - lo, 1), 0, 1)
    height = FEET + 1 - head_top
    center = SIZE / 2
    img = np.zeros((SIZE, SIZE, 4), np.uint8)
    for y, x in zip(by, bx):
        f = (y - head_top) / height  # 0 at the crown of the head, 1 under the heels
        if f < 0.12:
            back_of_head = row == REAR or (row == LATERAL and x < center - 0.5)
            base = tile(sw['hair'], x, y) if back_of_head or f < 0.04 else tile(sw['skin'], x, y)
        elif row == REAR and f < 0.62:
            base = tile(sw['velvet'], x, y)
        elif f < 0.16:
            base = tile(sw['lace'], x, y)
        elif f < 0.56:
            base = tile(sw['brocade'], x, y)
            # The sash: over one shoulder to the other hip in front, a band at the waist from the side.
            across = (x - center) - (y - head_top - height * 0.18) * 0.55 + 3
            if (row == FRONT and abs(across) < 1.1) or (row == LATERAL and 0.42 < f < 0.47):
                base = tile(sw['sash'], x, y)
        elif f < 0.95:
            base = HOSE
        else:
            base = SHOES
        shade = 0.5 + 0.8 * light[y, x]
        img[y, x, :3] = np.clip(base * shade, 0, 255)
        img[y, x, 3] = 255
    if row == LATERAL:
        cape(img, body, head_top, height, sw)
    crown(img, body, head_top, sw)
    return outline(img)


def cape(img, body, head_top, height, sw):
    """From the side: the cape trails behind him (west of a man walking east), shoulders to below the hips."""
    for y in range(round(head_top + height * 0.15), round(head_top + height * 0.62)):
        xs = np.nonzero(body[y])[0]
        if not len(xs):
            continue
        u = (y - head_top - height * 0.15) / (height * 0.47)
        for x in range(xs.min() - 1 - round(u * 2.5), xs.min() + 1):
            if 0 <= x < SIZE:
                img[y, x, :3] = np.clip(tile(sw['velvet'], x, y) * (0.55 + 0.25 * (x - xs.min() + 3) / 4), 0, 255)
                img[y, x, 3] = 255


def crown(img, body, head_top, sw):
    xs = np.nonzero(body[head_top + 1])[0]
    x0, x1 = xs.min(), xs.max()
    gold = sw['gold'].reshape(-1, 3).mean(0)
    for x in range(x0, x1 + 1):
        img[head_top - 1, x] = (*np.clip(gold * 1.25, 0, 255), 255)
        if (x - x0) % 2 == 0:
            img[head_top - 2, x] = (*np.clip(gold * 1.5, 0, 255), 255)


def outline(img):
    solid = img[..., 3] > 0
    ring = cv2.dilate(solid.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)).astype(bool) & ~solid
    img[ring] = OUTLINE
    return img


def main():
    CACHE.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.png'):
        old.unlink()
    cut = cells(fetch(PLATE, 1920))
    mask = masks(cut)
    sw = swatches(cv2.resize(fetch(PAINTING, 1280), (1280, 1683), interpolation=cv2.INTER_AREA))
    for (r, i), m in mask.items():
        mask[r, i] = clean(far_leg(cut[r, i], m) if r == LATERAL else m)

    def height(k):
        ys = np.nonzero(mask[k])[0]
        return ys.max() + 1 - ys.min()


    def frame(row, i, mirror=False):
        cell, m = cut[row, i], mask[row, i]
        if mirror:
            cell, m = cell[:, ::-1], m[:, ::-1]
        # Every frame the same height: he walks toward and away from two of the cameras, and a stride's
        # real dip reads as a stumble at this size.
        scale = FIGURE / height((row, i))
        return dress(cell, m, row, scale, sw)

    def stand(row):
        return min(STAND[row], key=lambda i: gap(mask[row, i]))

    sides = {
        'e': [frame(LATERAL, stand(LATERAL))] + [frame(LATERAL, i) for i in WALK[LATERAL]],
        's': [frame(FRONT, stand(FRONT))] + [frame(FRONT, i, m) for m in (False, True) for i in WALK[FRONT]],
        'n': [frame(REAR, stand(REAR))] + [frame(REAR, i, m) for m in (False, True) for i in WALK[REAR]],
    }
    sides['w'] = [f[:, ::-1] for f in sides['e']]
    for side, frames in sides.items():
        for k, img in enumerate(frames):
            cv2.imwrite(str(OUT / f'{side}-{k}.png'), img)
    print(f'{sum(map(len, sides.values()))} frames -> {OUT}')


if __name__ == '__main__':
    main()
