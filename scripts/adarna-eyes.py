#!/usr/bin/env python3
"""Builds public/adarna/eyes/NN.webp: bird eyes from Wikimedia Commons (CC0 / CC BY / CC BY-SA), cropped to the game's
320x240 around the eye, pushed a little too hard and grained. src/levels/songs/dream.ts strobes them against black.
Needs Pillow. Run from the repo root: python3 scripts/adarna-eyes.py"""
import io, json, os, random, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageEnhance, ImageFilter

OUT = 'public/adarna/eyes'
W, H = 320, 240
SCALE = .5  # how much of the card the eye fills
# Commons title, eye center (x, y as fractions), zoom on top of the 4:3 fit
EYES = [
    ('Arara-vermelha - PARNA da Serra da Capivara - LeonardoRamos(001).jpg', .5, .5, 1),
    ('Red-and-green Macaw eye detail from- Eye of the Bird (cropped).jpg', .5, .5, 1),
    ('Ojo Búho real (Bubo bubo).jpg', .5, .55, 1),
    ('Teddy pigeon eyes.jpg', .5, .5, 1),
    ('Eagle(owl)-eye.JPG', .5, .5, 1),
    ('Owl eye detail, from- Eye-wildlife (24242561661) (cropped).jpg', .5, .5, 1),
    ('Columba livia - 01 (eye crop).jpg', .52, .55, 1.4),
    ('Tawny Frogmouth 1.jpg', .55, .5, 2.2),
    ('Tawny Frogmouth 2.jpg', .55, .47, 2.2),
    ('Tawny Frogmouth 3.jpg', .55, .4, 2.2),
    ('Tawny Frogmouth 4.jpg', .58, .52, 2.2),
    ('Eye of the Owl, Living Desert 3-15 (16774220682).jpg', .57, .58, 2.4),
]
UA = {'User-Agent': 'hum3-eyes/1.0 (game art build script)'}


def get(url):
    for i in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(4 * (i + 1))
    raise RuntimeError(url)


def source(title):
    q = urllib.parse.urlencode(dict(action='query', format='json', titles='File:' + title, prop='imageinfo', iiprop='url', iiurlwidth=1000))
    page = next(iter(json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))['query']['pages'].values()))
    return page['imageinfo'][0]['thumburl']


os.makedirs(OUT, exist_ok=True)
random.seed(7)
for n, (title, fx, fy, zoom) in enumerate(EYES):
    im = Image.open(io.BytesIO(get(source(title)))).convert('RGB')
    cw = min(im.width, im.height * W / H) / zoom
    ch = cw * H / W
    x = min(max(fx * im.width - cw / 2, 0), im.width - cw)
    y = min(max(fy * im.height - ch / 2, 0), im.height - ch)
    im = im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(.7)).enhance(1.5)
    im = ImageEnhance.Brightness(im).enhance(.85).filter(ImageFilter.GaussianBlur(.4))
    r, g, b = im.split()  # split color, like the footage
    shift = lambda c, dx: c.transform(c.size, Image.AFFINE, (1, 0, dx, 0, 1, 0))
    im = Image.merge('RGB', (shift(r, -2), g, shift(b, 2)))
    px = im.load()
    for yy in range(H):
        for xx in range(W):
            d = random.randint(-14, 14)
            p = px[xx, yy]
            px[xx, yy] = (p[0] + d, p[1] + d, p[2] + d)
    card = Image.new('RGB', (W, H))  # black, the eye small in the middle of it
    card.paste(im.resize((int(W * SCALE), int(H * SCALE)), Image.LANCZOS), (int(W * (1 - SCALE) / 2), int(H * (1 - SCALE) / 2)))
    card.save(f'{OUT}/{n:02d}.webp', quality=75)
    print(n, title)
