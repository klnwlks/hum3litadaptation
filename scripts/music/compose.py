# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy"]
# ///
"""hum3's music, composed in code. `uv run scripts/music/compose.py [name ...]` renders every track (or the named ones)
to public/music/<name>.ogg as seamless loops; each song also as <name>_wear1..3, worn further by his cuts, and songs 1-6
as violin_<n>, his arm played against her."""
import sys
from pathlib import Path

import numpy as np

from synth import (Track, bell, chirp, chord, circular, crackle, dropouts, filtered, gramophone, guitar, hiss, hz, level,
                   midi, music_box, pad, phrase, piano, resample, reverb, save, skips, smear, thump, violin, wow)

OUT = Path(__file__).resolve().parents[2] / 'public' / 'music'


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


# His forearm, played against her: a hunter's call in 4/4 at her tempo, so its duple tread treads on her waltz, and in Bb,
# a semitone over her A, with E for a tritone. It starts with his first cut, louder every song (the volumes are in
# src/levels/songs/dream.ts) and more worn, after The Caretaker; in the cage, song 7, it is gone.
CALL = 'Bb4:1.5 F5:0.5 Bb5:2 | Ab5:0.5 Gb5:0.5 F5 E5:2 | F5:1.5 Gb5:0.5 F5 E5 | Bb4:4'
# The same call a semitone higher: the hunt does not stop. It ends on the tritone.
CLIMB = 'B4:1.5 F#5:0.5 B5:2 | A5:0.5 G5:0.5 F#5 F5:2 | F#5:1.5 G5:0.5 F#5 F5 | B4+F5:4'

# By song: pressure overbows into a scratch; ponticello thins him at the bridge; slide sags held notes (semitones);
# under: the low string pacing under the call, in notes a beat (0 for none).
STAGES = {
    1: dict(score='Bb4:8 | .:8 | Bb4:1.5 F5:0.5 Bb5:6 | .:8', pressure=0.0, ponticello=0.7, slide=0, under=0),
    2: dict(score=CALL + ' | .:16', pressure=0.1, ponticello=0.4, slide=0, under=0),
    3: dict(score=CALL + ' | ' + CLIMB, pressure=0.2, ponticello=0.3, slide=0, under=2),
    4: dict(score=CALL + ' | ' + CLIMB, pressure=0.35, ponticello=0.2, slide=-2, under=4),
    5: dict(score=CALL + ' | ' + CLIMB, pressure=0.6, ponticello=0.3, slide=-4, under=4),
    6: dict(score=CALL + ' | ' + CLIMB, pressure=0.9, ponticello=0.5, slide=-7, under=4),
}


def bow(n):
    """His violin in song n, as written: the call, the low string, the bow's wood."""
    s = STAGES[n]
    t = Track(SONGS[n]['bpm'], beats=32, tail=6)
    rng = np.random.default_rng(100 + n)
    beat = 0
    for pitches, beats in phrase(s['score']):
        long = beats >= 4
        for p in pitches:
            opts = dict(pressure=s['pressure'], ponticello=s['ponticello'], vibrato=0.004 + 0.001 * n,
                        slide=s['slide'] if long else 0, attack=1.2 if n == 1 else 0.06, release=1.5 if n == 1 else 0.2)
            at = t.at(beat) + rng.normal(0, 0.01)
            t.put('bow', violin(hz(p), t.at(beats) * 0.97, vel=0.4, **opts), at, 0.1)
            if n >= 4:  # double-stopped a tritone under: the forearm is a violin
                t.put('bow', violin(hz(p - 6), t.at(beats) * 0.97, vel=0.25, **opts), at, -0.1)
            if n == 6 and long:  # held notes torn into tremolo
                for k in range(int(beats * 4)):
                    t.put('hit', violin(hz(p + 12), t.at(0.2), vel=0.2, pressure=1, attack=0.004, release=0.03),
                          at + t.at(k / 4), rng.uniform(-0.6, 0.6))
        beat += beats
    if s['under']:
        steps = np.arange(0, 32, 1 / s['under'])
        for k, on in enumerate(steps):
            p = midi('Bb3') if k % 2 == 0 else midi('E4' if int(on) % 16 >= 12 else 'F4')
            v = (0.3 if on % 1 == 0 else 0.18) * rng.uniform(0.85, 1.1)
            t.put('under', violin(hz(p), t.at(0.6 / s['under']), vel=v, pressure=s['pressure'], attack=0.008, release=0.05),
                  t.at(on) + rng.normal(0, 0.006), -0.35)
    if n >= 5:  # col legno: the wood of the bow on every beat, like the record's needle
        for on in range(32):
            t.put('hit', violin(hz(midi('Bb2')), 0.03, vel=0.5, pressure=1, attack=0.002, release=0.02), t.at(on), 0.3)
    if n == 2:
        t.put('under', violin(hz(midi('Bb3')), t.at(16), vel=0.2, ponticello=0.5, attack=2, release=2), t.at(16), -0.35)
    return t.mix({
        'bow': {'gain': 1, 'send': 0.35 - 0.04 * n, 'highpass': 180},
        'under': {'gain': 1, 'send': 0.2, 'lowpass': 5000},
        'hit': {'gain': 1, 'send': 0.15, 'highpass': 300},
    }, verb=3.5 - 0.4 * n, damp=4000)


def violin_part(n):
    """Song n's violin, worn: tape, then a horn, then a needle that sticks, and by song 6 a wash under which the bare call
    surfaces once, all of it driven harder each song."""
    x = level(bow(n))
    y = wow(x, depth=0.0008 * n, rate=0.4, seed=n)
    if n >= 3:
        y = gramophone(y, 120 + 40 * n, 8000 - 700 * n, drive=0.6 * n, width=0.7)
    if n >= 5:
        y = skips(y, stick=0.15 * (n - 4), jump=0.03, seed=n)
    if n == 6:
        y = y + 0.8 * smear(resample(y, 0.84), len(y), grain=0.5, scatter=1.5, seed=n)  # three semitones down
        bar = int(4 * 60 / SONGS[2]['bpm'] * 44100)
        lucid = level(bow(2))[:bar]  # the first bar of the call, once, as it sounded in song 2
        lucid *= np.clip(np.minimum(np.arange(bar), bar - np.arange(bar)) / 4410, 0, 1)[:, None]
        y[len(y) // 2: len(y) // 2 + bar] += 1.5 * lucid
    peak = np.abs(y).max()
    drive = 1 + 1.2 * (n - 1)
    y = np.tanh(drive * y / peak) / np.tanh(drive) * peak
    return y + crackle(len(y), 2 * n, 0.002 * n, seed=n)


TRACKS = {'tabor': tabor, **{f'song_{n}': lambda n=n: lullaby(n) for n in SONGS},
          **{f'violin_{n}': lambda n=n: violin_part(n) for n in STAGES}}

if __name__ == '__main__':
    for name in sys.argv[1:] or TRACKS:
        x = TRACKS[name]()
        renders = {name: x} | ({f'{name}_wear{k}': wear(x, k, k) for k in (1, 2, 3)} if name.startswith('song_') else {})
        for out, y in renders.items():
            save(OUT / f'{out}.ogg', level(y))
            print(OUT / f'{out}.ogg')
