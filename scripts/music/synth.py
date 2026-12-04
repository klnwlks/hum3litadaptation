"""Small offline synth for hum3's music: voices, a beat-timed track that renders as a seamless loop, lo-fi tape effects.
Everything is float audio at 44.1 kHz; voices return mono, tracks stereo."""
import subprocess

import numpy as np
from scipy import signal

SR = 44100
TAU = 2 * np.pi
_STEPS = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
_CHORDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10)}


def midi(name):
    """'A4' -> 69, 'Bb3' -> 58, 'G#4' -> 68."""
    pitch, i = _STEPS[name[0]], 1
    while name[i] in '#b':
        pitch += 1 if name[i] == '#' else -1
        i += 1
    return pitch + 12 * (int(name[i:]) + 1)


def hz(pitch):
    """MIDI pitch (fractions are cents/100) to Hz."""
    return 440.0 * 2 ** ((pitch - 69) / 12)


def phrase(text):
    """'E5:2 D5 | C5+E5 . B4:0.5' -> [(pitches, beats)]: '.' rests, '+' stacks, ':n' lasts n beats (default 1), '|' is decoration."""
    notes = []
    for token in text.split():
        if token == '|':
            continue
        name, _, beats = token.partition(':')
        pitches = () if name == '.' else tuple(midi(n) for n in name.split('+'))
        notes.append((pitches, float(beats or 1)))
    return notes


def chord(symbol, octave):
    """'Bbmaj7', 3 -> [58, 62, 65, 69]: root in `octave`, tones stacked above it."""
    split = 2 if len(symbol) > 1 and symbol[1] in '#b' else 1
    root = midi(symbol[:split] + str(octave))
    return [root + step for step in _CHORDS[symbol[split:]]]


def _time(seconds):
    return np.arange(int(seconds * SR)) / SR


def _edges(y, attack=0.003, fade=0.02):
    a = min(len(y), max(1, int(attack * SR)))
    y[:a] *= np.linspace(0, 1, a)
    f = min(len(y), max(1, int(fade * SR)))
    y[-f:] *= np.linspace(1, 0, f)
    return y


def _release(y, t, seconds, tau):
    held = t > seconds
    y[held] *= np.exp(-(t[held] - seconds) / tau)
    return y


# Voices: (hz, seconds held, ...) -> mono. Ringing voices ignore how long they are held.

def music_box(f, seconds=0, vel=0.8, ring=2.0, sag=0.0):
    """`sag` semitones: the note droops as it rings, like a tape slowing under it."""
    ring *= (440 / f) ** 0.35
    t = _time(ring * 2.5)
    phase = TAU * np.cumsum(f * 2 ** (-sag * (1 - np.exp(-t / 0.8)) / 12)) / SR
    y = np.sin(phase) * np.exp(-t / ring) + 0.2 * np.sin(2 * phase) * np.exp(-t / (ring * 0.35))
    if 5.4 * f < SR * 0.45:  # the tine's inharmonic overtone: the metallic tick on each note
        y += 0.15 * np.sin(5.4 * phase) * np.exp(-t / 0.08)
    return vel * _edges(y, 0.001, 0.05)


def piano(f, seconds, vel=0.6, detune=0.8):
    """Felt-ish piano: two slightly detuned strings, stretched partials that die faster the higher they are."""
    rng = np.random.default_rng(int(f * 1000))
    t = _time(seconds + 0.3)
    y = np.zeros_like(t)
    for k in range(1, 14):
        fk = k * f * np.sqrt(1 + 0.0003 * k * k)
        if fk > SR * 0.4:
            break
        amp = k ** -(2.6 - 1.2 * vel)
        tau = 2.5 * (220 / f) ** 0.4 / k ** 0.8
        for cents in (-detune, detune):
            y += 0.5 * amp * np.sin(TAU * fk * 2 ** (cents / 1200) * t + rng.uniform(0, TAU)) * np.exp(-t / tau)
    return vel * _edges(_release(y, t, seconds, 0.07), 0.004, 0.01)


def guitar(f, seconds, vel=0.6, position=0.18):
    """Plucked nylon string: partials shaped by where it is plucked, damped once released."""
    t = _time(seconds + 0.1)
    tau = 1.6 * (110 / f) ** 0.3
    y = sum(np.sin(k * np.pi * position) / k * np.sin(TAU * k * f * np.sqrt(1 + 0.00005 * k * k) * t) * np.exp(-t * k ** 0.9 / tau)
            for k in range(1, int(5000 / f) + 1))
    return vel * _edges(_release(y, t, seconds, 0.05), 0.002, 0.01)


def violin(f, seconds, vel=0.5, attack=0.18, release=0.3):
    """Bowed string: a sawtooth with slow vibrato, a little bow noise, swelling in and out."""
    rng = np.random.default_rng(int(f * 1000))
    t = _time(seconds + release)
    vibrato = 1 + 0.004 * np.sin(TAU * 5.4 * t + rng.uniform(0, TAU)) * np.clip((t - 0.15) / 0.4, 0, 1)
    phase = TAU * np.cumsum(f * vibrato) / SR
    y = sum(np.sin(k * phase) / k for k in range(1, int(6000 / f) + 1))
    y += 0.05 * filtered(rng.standard_normal(len(t)), (1500, 5000), 'bandpass')
    env = np.clip(t / attack, 0, 1) * np.clip(1 - (t - seconds) / release, 0, 1)
    return vel * env * y / 2


def pad(f, seconds, vel=0.25, attack=1.2, release=1.8, top=1800):
    """Three detuned saws, slow in and out."""
    rng = np.random.default_rng(int(f * 1000))
    t = _time(seconds + release)
    y = np.zeros_like(t)
    for cents in (-7, 0, 7):
        g = f * 2 ** (cents / 1200)
        for k in range(1, int(top / g) + 1):
            y += np.sin(TAU * k * g * t + rng.uniform(0, TAU)) / k
    env = np.clip(t / attack, 0, 1) * np.clip(1 - (t - seconds) / release, 0, 1)
    return vel * y * env / 3


def bell(f, seconds=0, vel=0.5, ring=3.0):
    t = _time(ring * 2)
    partials = ((0.5, 0.5, 1.2), (1, 1, 1), (1.19, 0.5, 0.7), (1.5, 0.35, 0.5), (2, 0.3, 0.4), (2.74, 0.2, 0.25), (3.76, 0.12, 0.15))
    y = sum(a * np.sin(TAU * r * f * t) * np.exp(-t / (ring * d)) for r, a, d in partials if r * f < SR * 0.45)
    return vel * _edges(y, 0.001, 0.1) / 2


def thump(f=50, seconds=0.35, vel=0.8):
    """Soft kick / heartbeat."""
    t = _time(seconds)
    phase = TAU * np.cumsum(f * (1 + 2 * np.exp(-t / 0.02))) / SR
    return vel * _edges(np.sin(phase) * np.exp(-t / (seconds / 4)), 0.001, 0.02)


def load(path):
    """Any audio file as mono float at SR."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


class Sampler:
    """Recorded notes. `layers` maps a layer name to {midi pitch: [files]}; a note plays the nearest recorded pitch,
    resampled to the one asked for, taking turns through its takes."""

    def __init__(self, layers):
        self.layers = layers
        self.audio = {}
        self.turn = 0

    def __call__(self, f, seconds, layer, vel=0.5, attack=0.0, release=0.3, slide=0.0, offset=0.0, reverse=False):
        """`slide` semitones glide the pitch across the held note; `offset` seconds skips into the recording (past the
        bow's bite); `reverse` plays it backwards, swelling into its end."""
        pitch = 69 + 12 * np.log2(f / 440)
        recorded = min(self.layers[layer], key=lambda p: abs(p - pitch))
        takes = self.layers[layer][recorded]
        self.turn += 1
        path = takes[self.turn % len(takes)]
        if path not in self.audio:
            self.audio[path] = load(path)
        x = self.audio[path]
        t = _time(seconds + release)
        rate = 2 ** ((pitch - recorded + slide * np.clip(t / seconds, 0, 1)) / 12)
        pos = offset * SR + np.cumsum(rate) - rate[0]
        pos = pos[pos < len(x) - 1]
        i0 = pos.astype(int)
        y = x[i0] + (x[i0 + 1] - x[i0]) * (pos - i0)
        t = t[: len(y)]
        y *= (np.clip(t / attack, 0, 1) if attack else 1) * np.clip(1 - (t - seconds) / release, 0, 1)
        y = _edges(y, 0.002, 0.03)
        return vel * (y[::-1].copy() if reverse else y)


def chirp(f, seconds=0.09, vel=0.3):
    """One falling bird chirp."""
    t = _time(seconds)
    phase = TAU * np.cumsum(f * (1 + 0.35 * np.exp(-t / 0.02))) / SR
    return vel * np.sin(phase) * np.sin(np.pi * t / seconds) ** 2


class Track:
    """Voices placed on named buses by beat, mixed into a loop `beats` long whose tails wrap onto its start."""

    def __init__(self, bpm, beats, tail=6.0):
        self.bpm = bpm
        self.loop = int(round(beats * 60 / bpm * SR))
        self.size = self.loop + int(tail * SR)
        self.buses = {}

    def at(self, beat):
        return beat * 60 / self.bpm

    def put(self, bus, sound, seconds, pan=0.0):
        b = self.buses.setdefault(bus, np.zeros((self.size, 2)))
        i = max(0, int(round(seconds * SR)))
        n = min(len(sound), self.size - i)
        if n <= 0:
            return
        angle = (pan + 1) * np.pi / 4
        b[i:i + n, 0] += sound[:n] * np.cos(angle)
        b[i:i + n, 1] += sound[:n] * np.sin(angle)

    def play(self, bus, voice, notes, start=0, pan=0.0, shift=0, jitter=0.0, seed=0, **opts):
        """Plays `phrase` notes from beat `start`; returns the beat after the last one."""
        rng = np.random.default_rng(seed)
        beat = start
        for pitches, beats in notes:
            for p in pitches:
                self.put(bus, voice(hz(p + shift), self.at(beats), **opts), self.at(beat) + rng.normal(0, jitter), pan)
            beat += beats
        return beat

    def mix(self, buses, verb=2.5, damp=3500):
        """`buses`: name -> {gain, send, lowpass, highpass}. Every bus must be listed."""
        missing = set(self.buses) - set(buses)
        if missing:
            raise ValueError(f'unmixed buses: {missing}')
        dry = np.zeros((self.size, 2))
        send = np.zeros((self.size, 2))
        for name, opts in buses.items():
            x = self.buses.get(name)
            if x is None:
                continue
            if 'lowpass' in opts:
                x = filtered(x, opts['lowpass'], 'lowpass')
            if 'highpass' in opts:
                x = filtered(x, opts['highpass'], 'highpass')
            x = x * opts.get('gain', 1)
            dry += x
            send += x * opts.get('send', 0)
        out = dry + reverb(send, verb, damp)
        out[: self.size - self.loop] += out[self.loop:]
        return out[: self.loop]


# Effects on stereo (n, 2) arrays. The master ones keep a loop seamless.

def filtered(x, cutoff, kind):
    return signal.sosfilt(signal.butter(2, cutoff, kind, fs=SR, output='sos'), x, axis=0)


def reverb(x, seconds, damp, seed=7):
    """Convolution with decaying stereo noise that darkens as it fades."""
    rng = np.random.default_rng(seed)
    t = _time(seconds)[:, None]
    ir = rng.standard_normal((len(t), 2)) * np.exp(-6.9 * t / seconds)
    dark = np.minimum(1, t / (seconds * 0.4))
    ir = ir * (1 - dark) + filtered(ir, damp, 'lowpass') * dark
    ir[: int(0.015 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(axis=0))
    return np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], axis=1)


def wow(x, depth=0.002, rate=0.45, flutter=0.00012, seed=0):
    """Tape wow and flutter: a wobbling read head. Every wobble cycles a whole number of times per loop."""
    rng = np.random.default_rng(seed)
    n = len(x)
    i = np.arange(n)

    def wave(hz_, amount):
        return amount * SR * np.sin(TAU * max(1, round(hz_ * n / SR)) * i / n + rng.uniform(0, TAU))

    pos = (i - wave(rate, depth) - wave(rate * 0.37, depth * 0.6) - wave(6.5, flutter)) % n
    i0 = np.floor(pos).astype(int)
    frac = (pos - i0)[:, None]
    return x[i0] * (1 - frac) + x[(i0 + 1) % n] * frac


def hiss(x, level, seed=0):
    rng = np.random.default_rng(seed)
    noise = filtered(filtered(rng.standard_normal(x.shape), 6000, 'lowpass'), 300, 'highpass')
    return x + level * noise


def dropouts(x, seconds, length=0.25):
    """Tape dropouts: the sound falls out for `length` at each time in `seconds`."""
    gain = np.ones(len(x))
    ramp = int(0.01 * SR)
    for s in seconds:
        a, b = int(s * SR), int((s + length) * SR)
        gain[a:b] = 0.03
        gain[max(0, a - ramp):a] = np.linspace(1, 0.03, len(gain[max(0, a - ramp):a]))
        gain[b:b + ramp] = np.linspace(0.03, 1, len(gain[b:b + ramp]))
    return x * gain[:, None]


# Record wear, after The Caretaker: loops that age into an old 78, stick, and blur into a memory of themselves.

def circular(fn, x):
    """Runs a filter over three copies of a loop and keeps the middle one, so its memory wraps around the seam."""
    y = fn(np.concatenate([x, x, x]))
    n = len(y) // 3
    return y[n:2 * n]


def resample(x, ratio):
    """Plays a loop `ratio` times as fast: below 1 it is lower and slower, a record on a tired turntable."""
    pos = np.arange(0, len(x), ratio)
    i0 = pos.astype(int)
    frac = (pos - i0)[:, None]
    return x[i0] * (1 - frac) + x[(i0 + 1) % len(x)] * frac


def gramophone(x, low, high, drive=1.0, width=0.3):
    """A 78 through a horn: a narrow band, nearly mono, driven into its own grit."""
    mid = x.mean(axis=1, keepdims=True)
    y = circular(lambda z: filtered(filtered(z, high, 'lowpass'), low, 'highpass'), mid + width * (x - mid))
    peak = np.abs(y).max()
    return np.tanh(drive * y / peak) / np.tanh(drive) * peak


def crackle(n, pops, surface, seed=0):
    """Vinyl: `pops` clicks a second, mostly small, some loud, over a surface noise that swells with each turn of a 78."""
    rng = np.random.default_rng(seed)
    impulses = np.zeros((n, 2))
    count = rng.poisson(pops * n / SR)
    sizes = np.minimum(0.3, 0.02 * rng.pareto(2.5, count))
    np.add.at(impulses, rng.integers(0, n, count), sizes[:, None] * rng.uniform(0.3, 1, (count, 2)))
    click = np.exp(-np.arange(int(0.0015 * SR)) / (0.0003 * SR)) * rng.standard_normal(int(0.0015 * SR))
    out = np.stack([signal.fftconvolve(impulses[:, c], click)[:n] for c in range(2)], axis=1)
    turns = max(1, round(78 / 60 * n / SR))
    swell = 1 + 0.5 * np.sin(TAU * turns * np.arange(n) / n)
    return out + surface * filtered(filtered(rng.standard_normal((n, 2)), 1800, 'lowpass'), 150, 'highpass') * swell[:, None]


def skips(x, stick, jump, seed=0, fade=0.02):
    """A record that sticks and jumps, one groove (a turn of a 78) at a time: a groove plays 2-4 times with chance
    `stick` and is skipped with chance `jump`."""
    rng = np.random.default_rng(seed)
    groove = int(60 / 78 * SR)
    order = []
    for i in range(len(x) // groove):
        roll = rng.random()
        if roll >= jump:
            order += [i] * (int(rng.integers(2, 5)) if roll < jump + stick else 1)
    f = int(fade * SR)
    out = np.zeros((len(order) * groove + f, 2))
    for j, i in enumerate(order):
        piece = x[(i * groove + np.arange(groove + f)) % len(x)]
        piece[:f] *= np.linspace(0, 1, f)[:, None]
        piece[-f:] *= np.linspace(1, 0, f)[:, None]
        out[j * groove: j * groove + groove + f] += piece
    out[:f] += out[-f:]
    return out[:-f]


def smear(x, length, grain=0.3, scatter=0.2, seed=0):
    """Granular stretch to `length` samples: x is read start to end as the output runs, in overlapping grains read up to
    about `scatter` seconds off, so the music blurs into a wash of itself."""
    rng = np.random.default_rng(seed)
    g = int(grain * SR)
    idx = np.arange(g)
    window = np.hanning(g)[:, None]
    out = np.zeros((length, 2))
    for o in range(0, length, g // 4):
        read = int(o * len(x) / length + rng.normal(0, scatter * SR))
        out[(o + idx) % length] += x[(read + idx) % len(x)] * window
    return out / 2


def level(x, rms=0.08):
    """Even loudness across tracks, soft-clipped below full scale."""
    x = x * rms / np.sqrt(np.mean(x ** 2))
    return 0.95 * np.tanh(x / 0.95)


def save(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
         '-c:a', 'libvorbis', '-q:a', '5', str(path)],
        input=x.astype(np.float32).tobytes(), check=True,
    )
