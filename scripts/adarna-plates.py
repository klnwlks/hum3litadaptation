"""Cut public-domain plates of Philippine birds out of their paper, fold each bird into a mirror-image "face" and
smear each into the next: her sprite, transparent everywhere but the bird.

Each bird is folded down the middle (one half mirrored onto the other), so it stares back with two eyes,
dead center. Between plates nothing dissolves: the bird's own pixels are dragged along the optical flow toward the
next one, compounding into something no plate shows, until the next seeps through in blotches like ink in wet paper.
Each transition is written once; src/levels/songs/dream.ts decides how unevenly it plays.
Needs opencv-python-headless and numpy. Plates are cached in .plates-cache/; writes public/adarna/plates/<i>-<k>.webp,
where frame k of transition i runs from plate i (k = 0) toward plate i + 1.
"""
import time
import urllib.request
from pathlib import Path

import cv2
import numpy as np

COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/'
# Name, Wikimedia Commons path, the square to cut: center x, center y (fractions of the plate), side (of its width),
# and which half to keep for the fold (the one with the head; 1 = right). From the national bird to a specimen.
PLATES = (
    # Philippine eagle, J. G. Keulemans, watercolor.
    ('eagle', 'b/b5/The_Monkey-Eating_Eagle_by_John_Gerrard_Keulemans%2C_watercolor.jpg', (0.45, 0.4, 1.0), 1),
    # Philippine trogon (Harpactes ardens), John Gould, Birds of Asia, plate 76.
    ('trogon', 'thumb/d/dc/Birds_of_Asia_-_by_John_Gould_%28Plate_76%29_%286900289862%29.jpg/960px-Birds_of_Asia_-_by_John_Gould_%28Plate_76%29_%286900289862%29.jpg', (0.55, 0.5, 0.8), 0),
    # Philippine oriole (Oriolus steerii), Keulemans, Catalogue of the Birds in the British Museum vol. 3, 1877.
    ('oriole', 'thumb/6/65/OriolusSteeriiKeulemans.jpg/960px-OriolusSteeriiKeulemans.jpg', (0.55, 0.36, 0.95), 0),
    # Philippine hanging parrot (Loriculus), Keulemans, The Ibis, 1872.
    ('hanging-parrot', 'thumb/a/a0/LoriculusIbis1872.jpg/960px-LoriculusIbis1872.jpg', (0.5, 0.48, 0.95), 1),
    # Philippine dwarf kingfisher (Ceyx melanurus), Keulemans, Sharpe's Monograph of the Alcedinidae.
    ('kingfisher', '1/1e/Ceyx_melanura_by_John_Gerrard_Keulemans.jpg', (0.48, 0.42, 0.6), 0),
)
SIZE = 256
FRAMES = 15  # per transition, plate included
SMEAR = 0.65  # TUNE: how far each frame drags along the flow; it compounds
BLEED_FROM = 9  # TUNE: frame where the next plate starts seeping through
ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / '.plates-cache'
OUT = ROOT / 'public' / 'adarna' / 'plates'
GRID = np.dstack(np.meshgrid(np.arange(SIZE), np.arange(SIZE))).astype(np.float32)
# Plates the paper-colour cut gets wrong. The eagle stands in a painted sky as pale as its head: cut it from a box,
# then insist on the head (likely-bird ellipse around a certain-bird core, center and axes in pixels of the square).
# The trogon perches among leaves it shares no colour with: drop the greens.
EAGLE_BOX = (4, 4, 216, 250)
EAGLE_HEAD = (((172, 52), (42, 36)), ((178, 52), (20, 14)))


def fetch(name, path):
    f = CACHE / f'{name}.jpg'
    if not f.exists():
        req = urllib.request.Request(COMMONS + path, headers={'User-Agent': 'hum3/1.0 (school project)'})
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


def square(img, cx, cy, side):
    h, w = img.shape[:2]
    s = round(side * w)
    x = min(max(round(cx * w - s / 2), 0), w - s)
    y = min(max(round(cy * h - s / 2), 0), h - s)
    return cv2.resize(img[y:y + s, x:x + s], (SIZE, SIZE), interpolation=cv2.INTER_AREA)


def cutout(name, img):
    """Alpha of the bird alone: GrabCut seeded with the paper (pale, unsaturated) as likely background."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    paper = (hsv[..., 1] < 60) & (hsv[..., 2] > 150)
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65))
    if name == 'eagle':
        m = np.zeros((SIZE, SIZE), np.uint8)
        cv2.grabCut(img, m, EAGLE_BOX, bg, fg, 10, cv2.GC_INIT_WITH_RECT)
        (likely, la), (certain, ca) = EAGLE_HEAD
        cv2.ellipse(m, likely, la, 0, 0, 360, cv2.GC_PR_FGD, -1)
        cv2.ellipse(m, certain, ca, 0, 0, 360, cv2.GC_FGD, -1)
    else:
        m = np.full((SIZE, SIZE), cv2.GC_PR_FGD, np.uint8)
        m[paper] = cv2.GC_PR_BGD
        m[:6], m[-6:], m[:, :6], m[:, -6:] = cv2.GC_BGD, cv2.GC_BGD, cv2.GC_BGD, cv2.GC_BGD
        if name == 'trogon':
            m[(hsv[..., 0] > 30) & (hsv[..., 0] < 90) & (hsv[..., 1] > 40)] = cv2.GC_BGD
    cv2.grabCut(img, m, None, bg, fg, 8, cv2.GC_INIT_WITH_MASK)
    bird = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    # Only the largest piece: stray fruit, twigs and specks go with the paper.
    n, labels, stats, _ = cv2.connectedComponentsWithStats(bird)
    bird = labels == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    return cv2.GaussianBlur(bird.astype(np.float32) * 255, (0, 0), 0.8).astype(np.uint8)


def fold(img, side):
    half = img[:, :SIZE // 2] if side == 0 else img[:, SIZE // 2:][:, ::-1]
    return np.hstack([half, half[:, ::-1]])


def flow(a, b):
    # Tracked on the birds alone (on black), so the paint flows bird to bird.
    gray = [cv2.cvtColor((x[..., :3] * (x[..., 3:] / 255)).astype(np.uint8), cv2.COLOR_BGR2GRAY) for x in (a, b)]
    f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(gray[0], gray[1], None)
    return cv2.GaussianBlur(f, (0, 0), 2)


def warp(img, offset):
    m = GRID + offset
    return cv2.remap(img, m[..., 0], m[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def main():
    CACHE.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.webp'):
        old.unlink()
    plates = []
    for name, path, crop, side in PLATES:
        img = square(fetch(name, path), *crop)
        plates.append(fold(np.dstack([img, cutout(name, img)]), side))
    rng = np.random.default_rng(7)
    for i, a in enumerate(plates):
        b = plates[(i + 1) % len(plates)]
        f = flow(a, b) * SMEAR
        back = flow(b, a) * SMEAR / 2
        # Blotches for the next bird to seep through, like ink spreading in wet paper.
        stain = cv2.GaussianBlur(rng.random((SIZE, SIZE)).astype(np.float32), (0, 0), 10)
        stain = (stain - stain.min()) / (stain.max() - stain.min())
        frame = a
        for k in range(FRAMES):
            if k:
                frame = warp(frame, -f)
            if k >= BLEED_FROM:
                u = (k - BLEED_FROM + 1) / (FRAMES - BLEED_FROM)
                mask = np.clip((u * 1.1 - stain) / 0.08, 0, 1)[..., None]
                # The next bird arrives still smeared toward this one and pulls itself together.
                frame = (warp(b, -back * (FRAMES - 1 - k)) * mask + frame * (1 - mask)).astype(np.uint8)
            cv2.imwrite(str(OUT / f'{i}-{k:02d}.webp'), frame, [cv2.IMWRITE_WEBP_QUALITY, 85])
    print(f'{len(plates)} plates x {FRAMES} frames -> {OUT}')


if __name__ == '__main__':
    main()
