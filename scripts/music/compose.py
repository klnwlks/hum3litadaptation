# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy"]
# ///
"""hum3's music, composed in code. `uv run scripts/music/compose.py [name ...]` renders every track (or the named ones)
to public/music/<name>.ogg as seamless loops; each song also as <name>_wear1..3, worn further by his cuts, and songs 1-6
as violin_<n>, his arm played against her."""
import json
import re
import sys
from functools import cache
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen, urlretrieve

import numpy as np

from synth import (Sampler, Track, bell, chirp, chord, circular, crackle, dropouts, filtered, gramophone, guitar, hiss, hz,
                   level, load, midi, music_box, pad, phrase, piano, resample, reverb, save, skips, smear, thump, violin,
                   wow)

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'music'
CACHE = ROOT / '.sounds-cache'


def bars(text, chords):
    return list(zip((b.strip() for b in text.split('|')), chords.split()))


# The Adarna's lullaby: a kundiman in 3/4 that turns from A minor to A major. Each of her seven songs is this tune,
# heard more worn each time.
MINOR = bars('''
    E5:2 D5 | C5 B4 A4 | B4:1.5 C5:0.5 B4 | E4:3 |
    E5:2 F5 | E5 D5 C5 | D5:1.5 C5:0.5 B4 | A4:3 |
    C5:2 D5 | E5 G5 F5 | E5:2 C5 | D5:3 |
    B4:2 C5 | D5 C5 B4 | G#4:1.5 A4:0.5 B4 | A4:3''', 'Am Am E E Am Fmaj7 E7 Am C C Am G E Dm E Am')
MAJOR = bars('''
    E5:2 D5 | C#5 B4 A4 | B4:1.5 C#5:0.5 B4 | E4:3 |
    E5:2 F#5 | E5 D5 C#5 | D5:1.5 C#5:0.5 B4 | A4:3 |
    C#5:2 D5 | E5 A5 F#5 | E5:2 C#5 | D5:3 |
    B4:2 C#5 | D5 C#5 B4 | G#4:1.5 A4:0.5 B4 | A4:3''', 'A A E E A D E7 A A F#m A D E Bm E A')

# How worn each song is, by room: 1 shore, 2 garden, 3 gallery, 4 childhood, 5 palace, 6 orchard, 7 cage.
# major: bars of the major half that survive; detune: semitones of drift per note; drop: chance a note is gone
# (the redactions start in song 4); waltz: which of the six left-hand eighths are still played.
SONGS = {
    1: dict(bpm=66, major=16, detune=0.0, drop=0.0, wow=0.0025, verb=3.0, waltz=(0, 1, 2, 3, 4, 5)),
    2: dict(bpm=64, major=16, detune=0.03, drop=0.0, wow=0.003, verb=3.0, waltz=(0, 1, 2, 3, 4, 5)),
    3: dict(bpm=62, major=16, detune=0.05, drop=0.0, wow=0.003, verb=4.2, waltz=(0, 1, 2, 3, 4, 5)),
    4: dict(bpm=58, major=8, detune=0.07, drop=0.06, wow=0.0035, verb=3.5, waltz=(0, 2, 3, 4)),
    5: dict(bpm=56, major=0, detune=0.09, drop=0.08, wow=0.004, verb=3.0, waltz=(0, 2, 4)),
    6: dict(bpm=54, major=0, detune=0.12, drop=0.12, wow=0.0045, verb=3.5, waltz=(0, 3)),
    7: dict(bpm=52, major=0, detune=0.16, drop=0.15, wow=0.005, verb=4.5, waltz=(0,)),
}


def waltz(t, symbols, steps, vel=0.35, detune=0.8, seed=0):
    """Left-hand piano: root, fifth, tenth, twelfth, tenth, fifth in eighths, pedal half down; `steps` picks which play."""
    rng = np.random.default_rng(seed)
    for bar, symbol in enumerate(symbols):
        root, third = chord(symbol, 2)[:2]
        if root < midi('G2'):
            root, third = root + 12, third + 12
        voicing = (root, root + 7, third + 12, root + 19, third + 12, root + 7)
        for step in steps:
            v = vel * (1.0 if step == 0 else 0.7) * rng.uniform(0.85, 1.1)
            t.put('piano', piano(hz(voicing[step]), t.at(1.5), vel=v, detune=detune),
                  t.at(bar * 3 + step * 0.5) + rng.normal(0, 0.008), -0.25)


def pads(t, symbols, beats_per_bar, octave=3, vel=0.06):
    """Sustained chords, one per run of equal symbols."""
    bar = 0
    while bar < len(symbols):
        run = 1
        while bar + run < len(symbols) and symbols[bar + run] == symbols[bar]:
            run += 1
        for p in chord(symbols[bar], octave)[:3]:
            t.put('pad', pad(hz(p), t.at(run * beats_per_bar), vel=vel), t.at(bar * beats_per_bar))
        bar += run


def drone(t, notes, vel):
    """Held under the whole loop; its fade-in overlaps the fade-out wrapped from the end."""
    for name in notes:
        t.put('drone', pad(hz(midi(name)), t.loop / 44100, vel=vel, attack=2, release=2), 0)


def birds(t, bars_, beats_per_bar, seed=0):
    rng = np.random.default_rng(seed)
    for bar in bars_:
        start = t.at((bar + 1) * beats_per_bar - 1.2)
        for k in range(rng.integers(2, 4)):
            t.put('birds', chirp(rng.uniform(2700, 3600), vel=rng.uniform(0.15, 0.3)), start + k * rng.uniform(0.09, 0.14),
                  rng.uniform(-0.8, 0.8))


def tabor():
    """The climb: a walk up the mountain that is a little too cheerful, with one wrong chord per phrase."""
    t = Track(bpm=76, beats=64)
    symbols = 'Dm G Dm G Bbmaj7 C Eb A7'.split() * 2
    rng = np.random.default_rng(0)
    for bar, symbol in enumerate(symbols):
        tones = chord(symbol, 3)
        root = tones[0] - 12
        for beat, p, v in ((0, root, 0.55), (1, root + 7, 0.4), (2, root, 0.5), (3, root + 7, 0.4)):
            t.put('guitar', guitar(hz(p), t.at(0.9), vel=v), t.at(bar * 4 + beat) + rng.normal(0, 0.006), -0.3)
        for beat in (1.5, 3.5):
            for k, p in enumerate(tones[1:3]):
                t.put('guitar', guitar(hz(p), t.at(0.4), vel=0.22, position=0.12), t.at(bar * 4 + beat) + k * 0.012, -0.3)
        if symbol == 'Eb':
            t.put('bell', bell(hz(midi('Eb5')), vel=0.3), t.at(bar * 4), 0.4)
    pads(t, symbols, 4, octave=3, vel=0.04)
    first = phrase('''
        A4 D5:0.5 E5:0.5 F5 E5 | D5:1.5 B4:0.5 D5:2 | A4 D5:0.5 E5:0.5 F5 A5 | G5 F5:0.5 E5:0.5 D5:2 |
        F5:1.5 D5:0.5 A4 D5 | E5:1.5 C5:0.5 G4:2 | G5 Eb5 Bb4 G4 | A4 C#5:0.5 E5:0.5 G5:2''')
    second = first[:-8] + phrase('G5:0.5 Bb5:0.5 G5 Eb5:2 | D5 C#5 A4:2')
    end = t.play('lead', piano, first, pan=0.1, jitter=0.008, vel=0.5)
    t.play('lead', piano, second, start=end, pan=0.1, jitter=0.008, seed=1, vel=0.5)
    t.play('box', music_box, second, start=end, shift=12, pan=0.35, vel=0.22)
    x = t.mix({
        'lead': {'gain': 1, 'send': 0.3, 'lowpass': 4000},
        'box': {'gain': 1, 'send': 0.4},
        'guitar': {'gain': 1, 'send': 0.2, 'lowpass': 3500},
        'pad': {'gain': 1, 'send': 0.5, 'lowpass': 2500},
        'bell': {'gain': 1, 'send': 0.6},
    }, verb=2.4)
    return hiss(wow(x, depth=0.0015), 0.003)


def lullaby(n):
    s = SONGS[n]
    score = MINOR + MAJOR[: s['major']]
    if n == 7:  # "a tune coming back to its first note"
        score[-1] = ('E5:3', 'E')
    symbols = [symbol for _, symbol in score]
    t = Track(s['bpm'], beats=3 * len(score), tail=8)
    rng = np.random.default_rng(n)
    beat, gaps = 0, []
    for bar, (text, symbol) in enumerate(score):
        major = bar >= 16
        for pitches, beats in phrase(text):
            if rng.random() < s['drop']:  # redacted: the note is simply not there
                gaps.append(t.at(beat))
                beat += beats
                continue
            # "Good. Good.": in the palace a note sometimes says itself twice.
            onsets = [beat, beat + beats / 2] if n == 5 and beats >= 1 and rng.random() < 0.25 else [beat]
            for p in pitches:
                p += rng.normal(0, s['detune'])
                for on in onsets:
                    at = t.at(on) + rng.normal(0, 0.006)
                    if n == 4:  # the child's violin, low
                        t.put('lead', violin(hz(p - 12), t.at(beats) * 0.95, vel=0.3), at, 0.05)
                        if major:
                            t.put('box', music_box(hz(p), vel=0.3), at, 0.35)
                        continue
                    sag = 0.45 if n == 6 and beats >= 2 else 0  # fruit bending the branch
                    t.put('box', music_box(hz(p), vel=0.45 if major else 0.6, sag=sag, ring=2.0 + 0.15 * n), at,
                          0.35 if major else 0.15)
                    if major:
                        t.put('lead', piano(hz(p - 12), t.at(beats), vel=0.45), at, 0.05)
                    if n == 3:  # the gallery answers each note a beat late, from the other wall
                        t.put('box', music_box(hz(p + 12), vel=0.16), at + t.at(1), -0.5)
            beat += beats
        if n == 2 and rng.random() < 0.6:  # small bright notes opening one by one
            t.put('box', music_box(hz(rng.choice(chord(symbol, 5)[:3])), vel=0.18), t.at(bar * 3 + 2.5), rng.uniform(-0.7, 0.7))
    waltz(t, symbols, s['waltz'], vel=0.35 if n < 6 else 0.3, detune=0.8 + 1.2 * n, seed=n)
    if n <= 4:
        pads(t, symbols, 3, vel=0.04)
    if n == 1:
        birds(t, (3, 11, 19, 23, 27, 31), 3)
    if n == 2:  # the bride
        for bar in (0, 16):
            t.put('bell', bell(hz(midi('A4')), vel=0.18, ring=4), t.at(bar * 3), 0.3)
    if n == 5:
        drone(t, ['A2'], 0.05)
    if n == 6:
        pads(t, symbols, 3, vel=0.06)
        drone(t, ['A1'], 0.06)
    if n == 7:
        drone(t, ['A1', 'Bb1'], 0.07)
        for bar, symbol in enumerate(symbols):
            if bar in (2, 6, 14):
                t.put('piano', piano(hz(chord(symbol, 2)[0] + 13), t.at(2), vel=0.25, detune=9), t.at(bar * 3 + 1), -0.2)
            t.put('drum', thump(46, vel=0.35), t.at(bar * 3))
            t.put('drum', thump(44, vel=0.22), t.at(bar * 3 + 0.4))
        for bar in (0, 8):
            t.put('bell', bell(hz(midi('A3')), vel=0.3, ring=4), t.at(bar * 3), -0.3)
    x = t.mix({
        'box': {'gain': 1, 'send': 0.45 + 0.02 * n},
        'lead': {'gain': 1, 'send': 0.35, 'lowpass': 3500},
        'piano': {'gain': 1, 'send': 0.3, 'lowpass': 3500 - 200 * n},
        'pad': {'gain': 1, 'send': 0.5, 'lowpass': 2000},
        'drone': {'gain': 1, 'send': 0.3, 'lowpass': 600},
        'birds': {'gain': 1, 'send': 0.7},
        'bell': {'gain': 1, 'send': 0.6},
        'drum': {'gain': 1, 'send': 0.15, 'lowpass': 400},
    }, verb=s['verb'], damp=3500 - 150 * n)
    if n == 5:  # heard from outside, beyond the windows
        x = filtered(x, 1600, 'lowpass')
    x = wow(x, depth=s['wow'], rate=0.35 - 0.015 * n, seed=n)
    if n == 7:
        x = dropouts(x, gaps[::4][:2], length=0.15)
    return hiss(x, 0.004)


def wear(x, stage, seed=0):
    """The song as he hears it after more cuts (stages 1-3, by numbness), after The Caretaker's Everywhere at the End of
    Time: an old 78, then a record that sticks under a sunken ghost of itself, then a wash in which the tune surfaces
    once, clear, and goes under again."""
    x = level(x)
    if stage == 1:
        y = gramophone(resample(x, 0.985), 200, 4500, drive=1.2, width=0.5)
        y += 0.35 * circular(lambda z: reverb(z, 4, 3000), y)
        return y + crackle(len(y), 3, 0.005, seed)
    if stage == 2:
        y = skips(resample(x, 0.97), stick=0.07, jump=0.04, seed=seed)
        ghost = smear(resample(x, 0.94), len(y), grain=0.4, scatter=0.5, seed=seed)  # half a semitone under the record
        y = gramophone(y + 0.5 * ghost, 300, 3000, drive=2, width=0.3)
        y += 0.5 * circular(lambda z: reverb(z, 6, 2500), y)
        return y + crackle(len(y), 8, 0.012, seed)
    length = 2 * len(x)
    y = (smear(x, length, grain=0.5, scatter=1.0, seed=seed)
         + 0.7 * smear(resample(x, 0.84), length, grain=0.7, scatter=2.0, seed=seed + 1)     # three semitones down
         + 0.5 * smear(resample(x, 0.707), length, grain=0.9, scatter=3.0, seed=seed + 2))   # a tritone down
    lucid = x[: 6 * 44100].copy()  # the opening phrase, once, as it was
    lucid *= np.clip(np.minimum(np.arange(len(lucid)), len(lucid) - np.arange(len(lucid))) / 44100, 0, 1)[:, None]
    y[length // 2: length // 2 + len(lucid)] += 1.2 * lucid
    y = gramophone(y, 350, 2500, drive=4, width=0.2)
    y += 0.8 * circular(lambda z: reverb(z, 9, 2000), y)
    return y + crackle(length, 15, 0.02, seed)


# His forearm, played against her, on a real violin (credits in public/music/CREDITS.md). A hunter's call in 4/4 and Bb,
# a semitone over her A, with E for a tritone. It is not a tune he can hold: the notes sag flat, a ghost of each line plays
# it again a quarter tone under, held notes slide down, the bow is heard being drawn backwards into the downbeats, and
# something small and quick crawls along the low string. It starts with his first cut, louder every song (the volumes are
# in src/levels/songs/dream.ts) and more worn, after The Caretaker; in the cage, song 7, it is gone.
CALL = 'Bb4:1.5 F5:0.5 Bb5:2 | Ab5:0.5 Gb5:0.5 F5 E5:2 | F5:1.5 Gb5:0.5 F5 E5 | Bb4:4'
# The same call a semitone higher: the hunt does not stop. It ends on the tritone.
CLIMB = 'B4:1.5 F#5:0.5 B5:2 | A5:0.5 G5:0.5 F#5 F5:2 | F#5:1.5 G5:0.5 F#5 F5 | B4+F5:4'

VSCO = 'Strings/Solo%20Violin/'


@cache
def solo_violin():
    """The solo violin of Versilian Studios' VSCO 2 CE (CC0): arco with vibrato, tremolo and spiccato, by dynamic,
    downloaded into .sounds-cache/ on first use."""
    folder = CACHE / 'vsco-violin'
    if not (folder / '.complete').exists():
        folder.mkdir(parents=True, exist_ok=True)
        for kind in ('Arco Vib', 'Trem', 'spic'):
            listing = json.load(urlopen(f'https://api.github.com/repos/sgossner/VSCO-2-CE/contents/{VSCO}{quote(kind)}'))
            for entry in listing:
                urlretrieve(entry['download_url'], folder / entry['name'])
        (folder / '.complete').touch()
    layers = {}
    for path in sorted(folder.glob('LLVln_*.wav')):
        kind, note, dynamic = path.stem.split('_')[1:4]
        pitch = midi(note) + (0 if kind == 'ArcoVib' else 12)  # tremolo and spiccato are named an octave low
        layer = f"{kind.lower()}_{'soft' if dynamic in ('p', 'v1') else 'loud'}"
        layers.setdefault(layer, {}).setdefault(pitch, []).append(path)
    return Sampler(layers)


@cache
def freesound(sid, user):
    """A Freesound preview, cached like scripts/sounds.sh's."""
    path = CACHE / f'{sid}.mp3'
    if not path.exists():
        page = urlopen(Request(f'https://freesound.org/people/{user}/sounds/{sid}/', headers={'User-Agent': 'Mozilla/5.0'}))
        urlretrieve(re.search(rf'https://cdn\.freesound\.org/previews/\d+/{sid}_\d+-hq\.mp3', page.read().decode())[0], path)
    x = load(path)
    return x / np.abs(x).max()


def scrapes():
    """Bow noise from Freesound (CC0): a squeaking violin, a scratched A string, scratches."""
    return [freesound('838140', 'ElSchorscho'), freesound('394907', 'nikviolinist97'), freesound('159161', 'cms4f')]


def excerpt(x, seconds, rng):
    """A random stretch of `x` at least half as loud as the whole, faded at both ends."""
    n = int(seconds * 44100)
    whole = np.sqrt(np.mean(x ** 2))
    for _ in range(50):
        start = int(rng.integers(0, len(x) - n))
        y = x[start:start + n]
        if np.sqrt(np.mean(y ** 2)) > 0.5 * whole:
            break
    return y * np.clip(np.minimum(np.arange(n), n - np.arange(n)) / (0.05 * 44100), 0, 1)


def bowed(t, text, start, layer, vel, rng, flat=0.0, drift=0.0, slide=0.0, drop=0.0, shift=0, bus='bow', pan=0.0):
    """Plays `text` on the violin from beat `start`: each note `flat` semitones under and `drift` astray, held notes
    (2 beats or more) sliding `slide` semitones, a `drop` share of notes simply not there."""
    v = solo_violin()
    beat = start
    for pitches, beats in phrase(text):
        if rng.random() >= drop:
            for p in pitches:
                p += shift - flat + rng.normal(0, drift)
                t.put(bus, v(hz(p), t.at(beats) * 0.98, layer, vel=vel, attack=0.06, release=0.5,
                             slide=slide if beats >= 2 else 0), t.at(beat) + rng.normal(0, 0.02), pan)
        beat += beats


def held(t, pitch, start, beats, layer, vel, slide=0.0, bus='cluster', pan=0.0):
    """One note held for any length: rebowed every 6 seconds under a slow crossfade, sliding `slide` semitones in all."""
    v = solo_violin()
    total, at = t.at(beats), t.at(start)
    for k, s in enumerate(np.arange(0, total, 6)):
        seconds = min(8, total - s)
        t.put(bus, v(hz(pitch + slide * s / total), seconds, layer, vel=vel, attack=2 if k else 0.8, release=2,
                     slide=slide * seconds / total, offset=1.5), at + s, pan)


def cluster(t, pitches, start, beats, layer, vel, slide=0.0):
    """Each pitch held with its quarter tones either side, so the three beat against each other."""
    for p in pitches:
        for q, pan in ((-0.5, -0.6), (0, 0), (0.5, 0.6)):
            held(t, p + q, start, beats, layer, vel, slide, pan=pan)


def inhale(t, pitch, beat, seconds, vel):
    """A bowed note played backwards, so it swells out of nothing and stops dead on `beat`."""
    t.put('swell', solo_violin()(hz(pitch), seconds, 'arcovib_loud', vel=vel, release=0.4, reverse=True),
          t.at(beat) - seconds - 0.4)


def crawl(t, start, beats, per_beat, rng, low='G3', high='Eb4'):
    """Spiccato, too quick and in no time: something with many legs on the low string."""
    v, at, end = solo_violin(), t.at(start), t.at(start + beats)
    while at < end:
        p = rng.integers(midi(low), midi(high) + 1) + rng.normal(0, 0.3)
        t.put('crawl', v(hz(p), 0.12, 'spic_soft' if rng.random() < 0.7 else 'spic_loud', vel=rng.uniform(0.3, 0.7), release=0.05),
              at, rng.uniform(-0.8, 0.8))
        at += rng.exponential(t.at(1) / per_beat)


def whisper(t, pitches, start, beats, vel, rng):
    """Tremolo high on the string, thinned to a hiss at the bridge."""
    for p in pitches:
        held_trem = solo_violin()(hz(p + rng.normal(0, 0.2)), t.at(beats), 'trem_soft', vel=vel, attack=1.5, release=1.5)
        t.put('air', held_trem, t.at(start), rng.uniform(-0.9, 0.9))


def scratch(t, beat, seconds, vel, rng):
    """Hair dragged across a string: a stretch of one of the Freesound scrapes."""
    t.put('scratch', vel * excerpt(scrapes()[rng.integers(3)], seconds, rng), t.at(beat) + rng.normal(0, 0.05),
          rng.uniform(-0.7, 0.7))


def bow(n):
    """His violin in song n, as played."""
    t = Track(SONGS[n]['bpm'], beats=32, tail=10)
    rng = np.random.default_rng(100 + n)
    flat = 0.07 * n
    both = CALL + ' | ' + CLIMB
    if n == 1:  # nearly not there: a breath in, one note sinking a quarter tone toward her A, a hiss
        inhale(t, midi('Bb4'), 8, 3, 0.25)
        held(t, midi('Bb4'), 8, 14, 'arcovib_soft', 0.35, slide=-0.5, bus='bow')
        whisper(t, [midi('Bb6'), midi('B6')], 20, 10, 0.12, rng)
    if n == 2:  # the call, once, flat; under it the low string, sinking
        inhale(t, midi('Bb4'), 0, 3, 0.3)
        bowed(t, CALL, 0, 'arcovib_soft', 0.4, rng, flat=flat, drift=0.08)
        held(t, midi('Bb3'), 16, 16, 'arcovib_soft', 0.3, slide=-1)
        whisper(t, [midi('E6')], 22, 8, 0.12, rng)
    if n == 3:  # and a ghost of it a beat behind, a quarter tone under, from the other wall
        bowed(t, both, 0, 'arcovib_soft', 0.42, rng, flat=flat, drift=0.1, pan=0.3)
        bowed(t, both, 1, 'arcovib_soft', 0.4, rng, flat=flat + 0.5, drift=0.15, bus='ghost', pan=-0.7)
        whisper(t, [midi('Bb6'), midi('B6'), midi('A6')], 8, 8, 0.1, rng)
        whisper(t, [midi('E6'), midi('F6')], 24, 8, 0.1, rng)
        crawl(t, 28, 4, 2, rng)
    if n == 4:  # his forearm is a violin: the call stopped with its tritone, the incisions heard at every phrase
        inhale(t, midi('Bb5'), 16, 4, 0.4)
        bowed(t, both, 0, 'arcovib_loud', 0.45, rng, flat=flat, drift=0.12, slide=-3, pan=0.2)
        bowed(t, both, 0, 'arcovib_soft', 0.3, rng, flat=flat, drift=0.12, slide=-3, shift=-6, pan=-0.2)
        bowed(t, both, 1, 'arcovib_soft', 0.4, rng, flat=flat + 0.5, drift=0.2, bus='ghost', pan=-0.7)
        held(t, midi('Bb3'), 0, 32, 'arcovib_soft', 0.6, slide=-2)
        crawl(t, 12, 4, 3, rng)
        crawl(t, 28, 4, 4, rng)
        for beat in (0, 8, 16, 24):
            scratch(t, beat, 0.8, 0.5, rng)
    if n >= 5:  # the call falling apart over a cluster that beats and sinks, the bow's wood and hair everywhere
        last = n == 6
        cluster(t, [midi('Bb3'), midi('Bb4')] + [midi('Bb5')] * last, 0, 32, 'arcovib_loud' if last else 'arcovib_soft',
                0.25, slide=-7 if last else -1)
        bowed(t, both, 0, 'arcovib_loud', 0.5, rng, flat=flat, drift=0.2, slide=-12 if last else -5, drop=0.5 if last else 0.3)
        bowed(t, both, 1, 'arcovib_loud', 0.3, rng, flat=flat + 0.5, drift=0.3, bus='ghost', pan=-0.7, drop=0.4)
        crawl(t, 0, 32, 3 if last else 2, rng)
        for beat in range(0, 32, 8):
            inhale(t, midi('Bb5') + rng.integers(-2, 3), beat, 3, 0.45)
        for _ in range(16 if last else 8):
            scratch(t, rng.uniform(0, 32), rng.uniform(0.4, 2.5 if last else 1.2), 0.3, rng)
        if last:
            t.put('air', solo_violin()(hz(midi('E6')), t.at(32), 'trem_loud', vel=0.3, attack=3, release=2), 0, 0.5)
            t.put('air', solo_violin()(hz(midi('F6') - 0.5), t.at(32), 'trem_loud', vel=0.3, attack=3, release=2), 0, -0.5)
    return t.mix({
        'bow': {'gain': 1, 'send': 0.4},
        'ghost': {'gain': 1, 'send': 0.8, 'lowpass': 3500},
        'cluster': {'gain': 0.8, 'send': 0.6},
        'swell': {'gain': 1, 'send': 0.5},
        'air': {'gain': 1, 'send': 0.7, 'highpass': 2500},
        'crawl': {'gain': 0.8, 'send': 0.3, 'lowpass': 6000},
        'scratch': {'gain': 0.5, 'send': 0.4, 'highpass': 200},
    }, verb=5.5 - 0.4 * n, damp=3000)


def violin_part(n):
    """Song n's violin, worn: tape, then a horn, then a needle that sticks, and by song 6 a wash under which the call
    surfaces once as it sounded in song 2, all of it driven harder each song."""
    x = level(bow(n))
    y = wow(x, depth=0.0008 * n, rate=0.4, seed=n)
    if n >= 3:
        y = gramophone(y, 100 + 40 * n, 9000 - 800 * n, drive=0.5 * n, width=0.8)
    if n >= 5:
        y = skips(y, stick=0.15 * (n - 4), jump=0.03, seed=n)
    if n == 6:
        y = y + 0.8 * smear(resample(y, 0.84), len(y), grain=0.5, scatter=1.5, seed=n)  # three semitones down
        bar = int(4 * 60 / SONGS[2]['bpm'] * 44100)
        lucid = level(bow(2))[:bar]
        lucid *= np.clip(np.minimum(np.arange(bar), bar - np.arange(bar)) / 4410, 0, 1)[:, None]
        y[len(y) // 2: len(y) // 2 + bar] += 1.5 * lucid
    peak = np.abs(y).max()
    drive = 1 + 0.9 * (n - 1)
    y = np.tanh(drive * y / peak) / np.tanh(drive) * peak
    return y + crackle(len(y), 2 * n, 0.002 * n, seed=n)


TRACKS = {'tabor': tabor, **{f'song_{n}': lambda n=n: lullaby(n) for n in SONGS},
          **{f'violin_{n}': lambda n=n: violin_part(n) for n in range(1, 7)}}

if __name__ == '__main__':
    for name in sys.argv[1:] or TRACKS:
        x = TRACKS[name]()
        renders = {name: x} | ({f'{name}_wear{k}': wear(x, k, k) for k in (1, 2, 3)} if name.startswith('song_') else {})
        for out, y in renders.items():
            save(OUT / f'{out}.ogg', level(y))
            print(OUT / f'{out}.ogg')
