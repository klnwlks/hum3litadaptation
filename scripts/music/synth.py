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

def music_box(f, seconds=0, vel=0.8, ring=2.0):
    ring *= (440 / f) ** 0.35
    t = _time(ring * 2.5)
    y = np.sin(TAU * f * t) * np.exp(-t / ring) + 0.2 * np.sin(TAU * 2 * f * t) * np.exp(-t / (ring * 0.35))
    if 5.4 * f < SR * 0.45:  # the tine's inharmonic overtone: the metallic tick on each note
        y += 0.15 * np.sin(TAU * 5.4 * f * t) * np.exp(-t / 0.08)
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


def pulse(f, seconds, vel=0.5, width=0.25, vibrato=0.005, release=0.1, top=6000):
    """Band-limited pulse lead with a vibrato that creeps in on held notes."""
    t = _time(seconds + release)
    lfo = 1 + vibrato * np.sin(TAU * 5.3 * t) * np.clip((t - 0.2) / 0.3, 0, 1)
    phase = TAU * np.cumsum(f * lfo) / SR
    y = sum(2 / (k * np.pi) * np.sin(k * np.pi * width) * np.cos(k * phase) for k in range(1, int(top / f) + 1))
    y = y * (0.75 + 0.25 * np.exp(-t / 0.15))
    return vel * _edges(_release(y, t, seconds, release / 4), 0.006, 0.01)


def pluck(f, seconds, vel=0.7, tau=0.35):
    """Triangle pluck for bass lines."""
    t = _time(seconds + 0.06)
    y = sum((-1) ** (k // 2) / k ** 2 * np.sin(TAU * k * f * t) for k in range(1, int(4000 / f) + 1, 2))
    return vel * _edges(_release(y * np.exp(-t / tau), t, seconds, 0.015), 0.002, 0.01)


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


def chirp(f, seconds=0.09, vel=0.3):
    """One falling bird chirp."""
    t = _time(seconds)
    phase = TAU * np.cumsum(f * (1 + 0.35 * np.exp(-t / 0.02))) / SR
    return vel * np.sin(phase) * np.sin(np.pi * t / seconds) ** 2


def static(seconds=0.2, vel=0.3, seed=0):
    """A burst of crushed noise: a scratched-out note."""
    rng = np.random.default_rng(seed)
    y = np.repeat(rng.standard_normal(int(seconds * SR) // 6 + 1), 6)[: int(seconds * SR)]
    y = signal.sosfilt(signal.butter(2, (400, 3000), 'bandpass', fs=SR, output='sos'), y)
    return vel * _edges(y, 0.005, 0.03)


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


def crush(x, bits=12, hold=1):
    """Fewer bits and a lower sample rate, measured against the signal's own peak."""
    peak = np.abs(x).max()
    y = np.repeat(x[::hold], hold, axis=0)[: len(x)] / peak
    steps = 2 ** (bits - 1)
    return np.round(y * steps) / steps * peak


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
