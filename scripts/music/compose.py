# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy"]
# ///
"""hum3's music, composed in code. `uv run scripts/music/compose.py [name ...]` renders every track (or the named ones)
to .music-cache/<name>.ogg as seamless loops."""
import sys
from pathlib import Path

import numpy as np

from synth import (Track, bell, chirp, chord, crush, dropouts, hiss, hz, level, midi, music_box, pad, phrase, piano,
                   pluck, pulse, save, static, thump, wow)

OUT = Path(__file__).resolve().parents[2] / '.music-cache'

# The Adarna's lullaby: a kundiman in 3/4 that turns from A minor to A major. Each song is a variation on it.
LULLABY_MINOR = '''
E5:2 D5 | C5 B4 A4 | B4:1.5 C5:0.5 B4 | E4:3 |
E5:2 F5 | E5 D5 C5 | D5:1.5 C5:0.5 B4 | A4:3 |
C5:2 D5 | E5 G5 F5 | E5:2 C5 | D5:3 |
B4:2 C5 | D5 C5 B4 | G#4:1.5 A4:0.5 B4 | A4:3'''
MINOR_CHORDS = 'Am Am E E Am Fmaj7 E7 Am C C Am G E Dm E Am'.split()
LULLABY_MAJOR = '''
E5:2 D5 | C#5 B4 A4 | B4:1.5 C#5:0.5 B4 | E4:3 |
E5:2 F#5 | E5 D5 C#5 | D5:1.5 C#5:0.5 B4 | A4:3 |
C#5:2 D5 | E5 A5 F#5 | E5:2 C#5 | D5:3 |
B4:2 C#5 | D5 C#5 B4 | G#4:1.5 A4:0.5 B4 | A4:3'''
MAJOR_CHORDS = 'A A E E A D E7 A A F#m A D E Bm E A'.split()


def waltz(t, symbols, start_bar=0, vel=0.35, seed=0):
    """Left-hand piano: root, fifth, tenth, twelfth, tenth, fifth in eighths, pedal half down."""
    rng = np.random.default_rng(seed)
    for bar, symbol in enumerate(symbols, start_bar):
        root, third = chord(symbol, 2)[:2]
        if root < midi('G2'):
            root, third = root + 12, third + 12
        for step, p in enumerate((root, root + 7, third + 12, root + 19, third + 12, root + 7)):
            v = vel * (1.0 if step == 0 else 0.7) * rng.uniform(0.85, 1.1)
            t.put('piano', piano(hz(p), t.at(1.5), vel=v), t.at(bar * 3 + step * 0.5) + rng.normal(0, 0.008), -0.25)


def pads(t, symbols, beats_per_bar, octave=3, vel=0.06, bus='pad'):
    """Sustained chords, one per run of equal symbols."""
    bar = 0
    while bar < len(symbols):
        run = 1
        while bar + run < len(symbols) and symbols[bar + run] == symbols[bar]:
            run += 1
        for p in chord(symbols[bar], octave)[:3]:
            t.put(bus, pad(hz(p), t.at(run * beats_per_bar), vel=vel), t.at(bar * beats_per_bar))
        bar += run


def birds(t, bars, beats_per_bar, seed=0):
    rng = np.random.default_rng(seed)
    for bar in bars:
        start = t.at((bar + 1) * beats_per_bar - 1.2)
        for k in range(rng.integers(2, 4)):
            t.put('birds', chirp(rng.uniform(2700, 3600), vel=rng.uniform(0.15, 0.3)), start + k * rng.uniform(0.09, 0.14),
                  rng.uniform(-0.8, 0.8))


def tabor():
    """The climb: a march up the mountain that is a little too cheerful, with one wrong chord per phrase."""
    t = Track(bpm=76, beats=64)
    bars = 'Dm G Dm G Bbmaj7 C Eb A7'.split() * 2
    for bar, symbol in enumerate(bars):
        root = chord(symbol, 2)[0]
        for beat, p, v in ((0, root, 0.5), (1, root + 7, 0.4), (1.5, root + 12, 0.25), (2, root, 0.45), (3, root + 7, 0.4),
                           (3.5, root + 12, 0.25)):
            t.put('bass', pluck(hz(p), t.at(0.45), vel=v), t.at(bar * 4 + beat))
        for beat in (0, 2):
            t.put('drum', thump(52, vel=0.4 if beat == 0 else 0.28), t.at(bar * 4 + beat))
        if symbol == 'Eb':
            t.put('bell', bell(hz(midi('Eb5')), vel=0.35), t.at(bar * 4), 0.4)
    pads(t, bars, 4, octave=3, vel=0.05)
    first = phrase('''
        A4 D5:0.5 E5:0.5 F5 E5 | D5:1.5 B4:0.5 D5:2 | A4 D5:0.5 E5:0.5 F5 A5 | G5 F5:0.5 E5:0.5 D5:2 |
        F5:1.5 D5:0.5 A4 D5 | E5:1.5 C5:0.5 G4:2 | G5 Eb5 Bb4 G4 | A4 C#5:0.5 E5:0.5 G5:2''')
    second = first[:-8] + phrase('G5:0.5 Bb5:0.5 G5 Eb5:2 | D5 C#5 A4:2')
    end = t.play('lead', pulse, first, pan=-0.1, jitter=0.004, vel=0.32)
    t.play('lead', pulse, second, start=end, pan=-0.1, jitter=0.004, seed=1, vel=0.32)
    t.play('box', music_box, second, start=end, shift=12, pan=0.35, vel=0.25)
    x = t.mix({
        'lead': {'gain': 1, 'send': 0.25, 'lowpass': 4500},
        'box': {'gain': 1, 'send': 0.4},
        'bass': {'gain': 1, 'send': 0.1, 'lowpass': 1800},
        'drum': {'gain': 1, 'send': 0.05},
        'pad': {'gain': 1, 'send': 0.5, 'lowpass': 2500},
        'bell': {'gain': 1, 'send': 0.6},
    }, verb=2.2)
    return hiss(crush(wow(x, depth=0.0015), bits=12, hold=2), 0.003)


def song_1():
    """The first song: the lullaby whole, on an old tape. Minor, then it opens into major."""
    t = Track(bpm=66, beats=96)
    t.play('box', music_box, phrase(LULLABY_MINOR), pan=0.15, jitter=0.006, vel=0.6)
    t.play('piano', piano, phrase(LULLABY_MAJOR), start=48, shift=-12, pan=0.05, jitter=0.01, seed=1, vel=0.45)
    t.play('box', music_box, phrase(LULLABY_MAJOR), start=48, pan=0.35, jitter=0.006, seed=2, vel=0.45)
    waltz(t, MINOR_CHORDS + MAJOR_CHORDS)
    pads(t, MINOR_CHORDS + MAJOR_CHORDS, 3, vel=0.04)
    birds(t, (3, 11, 19, 23, 27, 31), 3)
    x = t.mix({
        'box': {'gain': 1, 'send': 0.45},
        'piano': {'gain': 1, 'send': 0.3, 'lowpass': 3500},
        'pad': {'gain': 1, 'send': 0.5, 'lowpass': 2000},
        'birds': {'gain': 1, 'send': 0.7},
    }, verb=3.0)
    return hiss(wow(x, depth=0.0025, rate=0.35), 0.005)


def song_7():
    """The last song: the same tape, worn through. Slower, out of tune, notes scratched out; it never resolves."""
    t = Track(bpm=52, beats=48, tail=8)
    rng = np.random.default_rng(7)
    melody = phrase(LULLABY_MINOR.rsplit('A4:3', 1)[0] + 'G#4:3')
    beat, gaps = 0, []
    for pitches, beats in melody:
        if rng.random() < 0.18:
            t.put('static', static(t.at(beats) * 0.6, vel=0.08, seed=int(beat * 10)), t.at(beat), rng.uniform(-0.5, 0.5))
            gaps.append(t.at(beat))
        else:
            for p in pitches:
                t.put('box', music_box(hz(p + rng.normal(0, 0.18)), vel=rng.uniform(0.35, 0.75), ring=2.8), t.at(beat), 0.15)
        beat += beats
    for bar, symbol in enumerate(MINOR_CHORDS):
        root = chord(symbol, 1)[0]
        t.put('piano', piano(hz(root), t.at(2.5), vel=0.45, detune=9), t.at(bar * 3), -0.2)
        if bar in (2, 6, 14):
            t.put('piano', piano(hz(root + 13), t.at(2), vel=0.3, detune=9), t.at(bar * 3 + 1), -0.2)
        t.put('drum', thump(46, vel=0.45), t.at(bar * 3))
        t.put('drum', thump(44, vel=0.3), t.at(bar * 3 + 0.4))
    for bar in (0, 8):
        t.put('bell', bell(hz(midi('A3')), vel=0.4, ring=4), t.at(bar * 3), -0.3)
    seconds = t.at(48)
    for p in ('A1', 'Bb1'):
        t.put('drone', pad(hz(midi(p)), seconds, vel=0.12, attack=2, release=2), 0)
    x = t.mix({
        'box': {'gain': 1, 'send': 0.55},
        'static': {'gain': 1, 'send': 0.3},
        'piano': {'gain': 1, 'send': 0.4, 'lowpass': 2200},
        'drum': {'gain': 1, 'send': 0.15, 'lowpass': 400},
        'bell': {'gain': 1, 'send': 0.6},
        'drone': {'gain': 1, 'send': 0.3, 'lowpass': 600},
    }, verb=4.5, damp=2500)
    x = dropouts(wow(x, depth=0.006, rate=0.25, seed=3), gaps[1::3])
    return hiss(crush(x, bits=10, hold=3), 0.008)


TRACKS = {'tabor': tabor, 'song_1': song_1, 'song_7': song_7}

if __name__ == '__main__':
    for name in sys.argv[1:] or TRACKS:
        save(OUT / f'{name}.ogg', level(TRACKS[name]()))
        print(OUT / f'{name}.ogg')
