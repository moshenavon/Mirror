#!/usr/bin/env python3
"""Mirror promo: soundtrack and sound design, synthesised from scratch.

Dependencies: Python 3.10+, numpy, scipy   (pip install numpy scipy)
Usage:        python make_soundtrack.py [out.wav] [--stems DIR]
Output:       48.000 s, 48 kHz, stereo, 24-bit WAV, about -14 LUFS, under -1 dBTP

All times come from promo/CUES.md. 120 BPM, so a beat is 0.5 s and a bar 2 s.
Key: F major, with a D minor opening. The hook is C F G A C, answered by its own
mirror image, C A G F C.
The random generators are seeded per sound, so every render is identical and
changing one sound does not alter the others.
"""
import os
import sys
import time
import wave
import zlib

for _v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_v, "2")

import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 48000
DUR = 48.0
N = int(SR * DUR)
BEAT = 0.5
SEED = 20120
TARGET_LUFS = -14.0
CEILING_DB = -1.3

# ------------------------------------------------------------------ helpers


def rng(tag):
    return np.random.default_rng([SEED, zlib.crc32(str(tag).encode())])


def db(x):
    return 10.0 ** (x / 20.0)


def mtof(m):
    return 440.0 * 2.0 ** ((np.asarray(m, dtype=float) - 69.0) / 12.0)


def tt(dur):
    return np.arange(int(round(dur * SR))) / SR


def fade(x, fin=0.002, fout=0.01):
    """Raised-cosine edges, so that no note starts or stops with a click."""
    x = np.array(x, dtype=np.float64)
    a, b = int(fin * SR), int(fout * SR)
    if a > 1:
        x[..., :a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    if b > 1:
        x[..., -b:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, b + 1) / b)
    return x


def auto(points, n=N):
    """Piecewise-linear automation from (seconds, value) points."""
    p = np.array(points, dtype=float)
    return np.interp(np.arange(n) / SR, p[:, 0], p[:, 1])


def filt(x, kind, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, kind, fs=SR, output="sos"), x, axis=-1)


def pan2(x, pan=0.0):
    a = (pan + 1.0) * np.pi / 4.0
    return np.stack([x * np.cos(a), x * np.sin(a)]) * 1.189


BUS = {}


def bus(name):
    if name not in BUS:
        BUS[name] = np.zeros((2, N), dtype=np.float32)
    return BUS[name]


def put(name, t, x, gain=1.0, pan=0.0):
    x = np.asarray(x)
    if x.ndim == 1:
        x = pan2(x, pan)
    i = int(round(t * SR))
    j = min(N, i + x.shape[1])
    if i < N:
        bus(name)[:, i:j] += (gain * x[:, : j - i]).astype(np.float32)


def spectral(x, gain_fn, win=2048):
    """Time-varying zero-phase filter. gain_fn(freqs[:,None], times[None,:]) -> gain."""
    n = x.shape[-1]
    f, t, Z = signal.stft(x, SR, nperseg=win, noverlap=win * 3 // 4)
    Z *= gain_fn(np.maximum(f, 1.0)[:, None], t[None, :])
    y = signal.istft(Z, SR, nperseg=win, noverlap=win * 3 // 4)[1]
    if y.shape[-1] < n:
        y = np.concatenate([y, np.zeros(y.shape[:-1] + (n - y.shape[-1],))], axis=-1)
    return y[..., :n]


# ------------------------------------------------------------------ harmony
# name: (sub note, pad voicing, arpeggio notes)
CH = {
    "Dm": (38, [50, 57, 60, 64, 65], [62, 65, 69, 72, 76]),
    "Bb#11": (34, [53, 58, 62, 64, 69], [62, 65, 69, 70, 76]),
    "Em7b5": (40, [52, 58, 62, 67, 70], [64, 67, 70, 74, 76]),
    "C7b9": (36, [52, 58, 61, 67, 70], [64, 67, 70, 73, 76]),
    "F": (29, [53, 60, 67, 69, 72], [65, 69, 72, 77, 79]),
    "F/A": (33, [57, 60, 65, 67, 72], [65, 69, 72, 77, 79]),
    "F/C": (36, [55, 60, 65, 69, 72], [65, 69, 72, 77, 81]),
    "C/E": (28, [55, 60, 62, 67, 72], [64, 67, 72, 74, 79]),
    "Dm9": (38, [53, 57, 60, 64, 69], [65, 69, 72, 74, 76]),
    "Bb9": (34, [53, 57, 62, 65, 72], [65, 69, 72, 74, 77]),
    "Gm9": (31, [58, 62, 65, 69, 74], [65, 67, 70, 74, 77]),
    "C": (36, [55, 60, 64, 67, 74], [64, 67, 72, 74, 79]),
    "Csus": (36, [55, 60, 65, 67, 74], [65, 67, 72, 74, 79]),
}
SONG = [
    (0.0, "Dm"), (2.0, "Bb#11"), (4.0, "Em7b5"), (5.0, "C7b9"),
    (6.0, "F"), (8.0, "Bb9"),
    (10.0, "F/A"), (12.0, "Bb9"), (14.0, "Dm9"), (16.0, "C"), (18.0, "Bb9"), (19.0, "Csus"),
    (20.0, "Dm9"), (22.0, "Bb9"), (22.5, "F/C"), (23.5, "C"),
    (24.0, "F"), (26.0, "C/E"), (28.0, "Dm9"), (30.0, "Bb9"), (32.0, "Gm9"), (33.0, "Csus"),
    (34.0, "F"), (36.0, "Dm9"), (38.0, "Bb9"), (39.0, "C"),
    (40.0, "Bb9"), (41.0, "C"), (42.0, "Dm9"), (43.0, "C/E"),
    (44.0, "F"),
]
ENDS = [t for t, _ in SONG[1:]] + [48.0]


def chord_at(t):
    name = SONG[0][1]
    for s, c in SONG:
        if s <= t + 1e-6:
            name = c
    return CH[name]


# -------------------------------------------------------------- instruments
_cache = {}


def cached(fn):
    def wrap(*a, **k):
        key = (fn.__name__, a, tuple(sorted(k.items())))
        if key not in _cache:
            _cache[key] = fn(*a, **k)
        return _cache[key]
    return wrap


def saw(freq, n, phase):
    """Band-limited (polyBLEP) sawtooth."""
    dt = freq / SR
    p = (phase + dt * np.arange(n)) % 1.0
    y = 2.0 * p - 1.0
    lo = p < dt
    hi = p > 1.0 - dt
    q = p[lo] / dt
    y[lo] -= q + q - q * q - 1.0
    q = (p[hi] - 1.0) / dt
    y[hi] -= q * q + q + q + 1.0
    return y


def supersaw(freq, n, tag, cents=9.0, voices=6):
    r = rng(("ss", tag, round(freq, 3)))
    out = np.zeros((2, n))
    for v, d in enumerate(np.linspace(-1, 1, voices)):
        x = saw(freq * 2 ** (d * cents / 1200.0), n, r.random())
        out += pan2(x, 0.85 * d * (-1) ** v)
    return out / np.sqrt(voices)


@cached
def pluck(m, dur=1.0, bright=1.0, body=3.0, width=0.5, cents=5.0, tilt=1.15):
    """Additive pluck. Upper partials die first, as under a closing filter."""
    f0 = float(mtof(m))
    t = tt(dur)
    r = rng(("pluck", m))
    out = np.zeros((2, len(t)))
    kmax = min(24, int(9500 / f0))
    for v, d in enumerate((-1.0, 0.0, 1.0)):
        x = np.zeros(len(t))
        f = f0 * 2 ** (d * cents / 1200)
        for k in range(1, kmax + 1):
            rate = body + (f0 * k / 950.0) ** 1.35 * 5.0 / bright
            amp = k ** -tilt * (0.62 if k % 2 == 0 else 1.0)
            x += amp * np.exp(-rate * t) * np.sin(2 * np.pi * (f * k * t + r.random() * (k > 1)))
        out += pan2(x, d * width) * (0.55 if d else 0.8)
    return fade(out * 0.5, 0.0025, 0.08)


@cached
def bell(m, dur=2.4, soft=1.0):
    """Glassy bell: slightly inharmonic partials with their own decays."""
    f0 = float(mtof(m))
    t = tt(dur)
    r = rng(("bell", m))
    out = np.zeros((2, len(t)))
    for ratio, amp, dec in ((1, 1.0, 1.7), (2.003, 0.36, 2.6), (3.01, 0.13, 4.5),
                            (4.17, 0.09, 7.0), (5.43, 0.05, 11.0)):
        f = f0 * ratio
        if f > 11000:
            continue
        for side in (0, 1):
            det = 1 + (side - 0.5) * 0.0011
            out[side] += amp * soft ** (ratio - 1) * np.exp(-dec * t) * np.sin(
                2 * np.pi * f * det * t + r.random() * 2)
    return fade(out * 0.5, 0.003, 0.3)


@cached
def keys(m, dur=0.5, idx=1.3):
    """Soft FM electric piano for the chord stabs."""
    f = float(mtof(m))
    t = tt(dur + 0.12)
    e = np.exp(-3.2 * t)
    out = np.stack([
        np.sin(2 * np.pi * f * d * t + idx * np.exp(-7 * t) * np.sin(2 * np.pi * f * d * t)
               + 0.22 * np.exp(-22 * t) * np.sin(2 * np.pi * f * 7.0 * t))
        for d in (0.9988, 1.0012)])
    return fade(out * e * 0.5, 0.004, 0.12)


@cached
def bass(m, dur=0.4, grit=1.0, phase=0.0):
    """Clean sine sub, plus a saturated, filtered upper layer that small speakers can play."""
    f = float(mtof(m))
    t = tt(dur)
    sub = np.sin(2 * np.pi * f * t + phase) * (0.86 + 0.14 * np.exp(-6 * t))
    mid = np.zeros(len(t))
    for k in range(2, 13):
        fc = 230 + 900 * grit * np.exp(-9 * t)
        mid += k ** -0.9 / np.sqrt(1 + (f * k / fc) ** 4) * np.sin(2 * np.pi * f * k * t + k * phase + 0.3 * k)
    x = filt(np.tanh(0.92 * sub + 1.15 * grit * mid) * 0.72, "lowpass", 2400)
    return fade(x, 0.005, min(0.05, dur / 3))


@cached
def kick(hard=1.0):
    t = tt(0.42)
    f = 47.0 + 95 * np.exp(-t * 42) + 210 * hard * np.exp(-t * 230)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.0)
    x = np.tanh(1.9 * x) * 0.75
    n = filt(rng("kick").standard_normal(len(t)), "bandpass", [1400, 5200]) * np.exp(-t * 420)
    return fade(x + 0.22 * hard * n, 0.0006, 0.08)


@cached
def clap(seed=0):
    r = rng(("clap", seed))
    t = tt(0.34)
    out = []
    for side in range(2):
        n = r.standard_normal(len(t))
        e = sum(a * np.exp(-np.maximum(t - d, 0) * 190) * (t >= d)
                for a, d in ((0.6, 0), (0.7, 0.0085 + side * 0.0012), (1.0, 0.0185)))
        e = e + 0.42 * np.exp(-np.maximum(t - 0.0185, 0) * 19) * (t >= 0.0185)
        out.append(filt(filt(n, "bandpass", [850, 5200]) * e, "lowpass", 8500))
    return fade(np.stack(out) * 0.62, 0.0008, 0.05)


@cached
def snare(seed=0):
    t = tt(0.2)
    n = filt(rng(("snare", seed)).standard_normal((2, len(t))), "bandpass", [900, 6500])
    tone = np.sin(2 * np.pi * (185 * t + 0.6 * (1 - np.exp(-t * 60))))
    return fade(n * np.exp(-t * 24) * 0.5 + tone * np.exp(-t * 30) * 0.4, 0.0008, 0.05)


@cached
def hat(seed=0, dec=70.0, lo=6500):
    t = tt(min(0.3, 7.0 / dec))
    r = rng(("hat", seed))
    n = r.standard_normal((2, len(t))) * 0.55 + r.standard_normal(len(t)) * 0.7
    x = filt(filt(n, "highpass", lo, 3), "lowpass", 11000, 2)
    return fade(x * np.exp(-t * dec) * 0.5, 0.0012, 0.015)


@cached
def rim():
    t = tt(0.08)
    x = (np.sin(2 * np.pi * 1740 * t) * 0.6 + np.sin(2 * np.pi * 820 * t)) * np.exp(-t * 95)
    return fade(x * 0.5, 0.0008, 0.02)


def crash(dur=2.6, tag="crash", top=9500):
    t = tt(dur)
    n = rng(tag).standard_normal((2, len(t)))
    x = spectral(n, lambda f, tm: (f / 2600) ** 2 / (1 + (f / 2600) ** 2)
                 / np.sqrt(1 + (f / (1800 + (top - 1800) * np.exp(-tm * 1.6))) ** 6))
    return fade(x * np.exp(-t * 2.3) * 0.5, 0.0015, 0.4)


# ------------------------------------------------------------ sound effects


def sweep_noise(dur, f_path, width_oct, tag):
    """Noise through a moving band-pass. f_path = [(fraction of dur, Hz), ...]."""
    n = rng(tag).standard_normal((2, int(dur * SR)))
    n = n * 0.75 + n.mean(0) * 0.5
    p = np.array(f_path, dtype=float)

    def g(f, t):
        c = np.interp(t / dur, p[:, 0], np.log2(p[:, 1]))
        return np.exp(-0.5 * ((np.log2(f) - c) / width_oct) ** 2)
    x = spectral(n, g, 1024)
    e = np.sqrt(uniform_filter1d((x ** 2).mean(0), 2400) + 1e-9)
    return x / e


def whoosh(tag, dur=0.6, lo=350, hi=2600, peak=0.28, up=True, move=0.7):
    """Air movement. A fast front edge marks the cue and the body peaks just after it."""
    t = tt(dur)
    path = [(0, lo), (peak, hi), (1, lo * 1.4)] if up else [(0, hi), (peak, hi * .6), (1, lo)]
    x = sweep_noise(dur, path, 0.75, ("wh", tag))
    pk = peak * dur
    e = np.where(t < pk, 0.30 + 0.70 * np.sin(0.5 * np.pi * np.minimum(t / pk, 1)) ** 2,
                 np.exp(-np.maximum(t - pk, 0) * 4.6 / (dur - pk)))
    p = move * np.linspace(-1, 1, len(t))
    x = x * e * np.stack([np.sqrt(0.5 - 0.5 * p), np.sqrt(0.5 + 0.5 * p)]) * 1.3
    return fade(x * 0.2, 0.004, 0.08)


def levitate(notes, dur=0.85, tag="lev", air=0.35):
    """Weightless rise: a chord glides up into tune while its vibrato opens out."""
    t = tt(dur + 0.45)
    u = np.clip(t / dur, 0, 1)
    gl = -7.0 * (1 - u) ** 2.6
    e = (0.30 + 0.70 * u ** 1.4) * np.exp(-np.maximum(t - dur, 0) * 13)
    out = np.zeros((2, len(t)))
    for i, m in enumerate(notes):
        for s in (0, 1):
            vib = 0.07 * u * np.sin(2 * np.pi * (5.2 + 0.3 * i) * t + s * 1.7 + i)
            f = mtof(m + gl + vib + (s - 0.5) * 0.10)
            ph = 2 * np.pi * np.cumsum(f) / SR
            out[s] += (np.sin(ph) + 0.22 * u * np.sin(2 * ph) + 0.07 * u * np.sin(3 * ph)) * 0.85 ** i
    out *= e / len(notes)
    out += air * 0.16 * sweep_noise(dur + 0.45, [(0, 700), (0.65, 4200), (1, 3000)], 0.6, tag) * e * u
    return fade(out * 0.55, 0.008, 0.12)


def tap(note=89, tag="tap"):
    """UI tap: skin contact, a small body, and a hint of in-key glass."""
    t = tt(0.22)
    n = filt(rng(tag).standard_normal(len(t)), "bandpass", [1500, 6500]) * np.exp(-t * 650)
    body = np.sin(2 * np.pi * (210 * t + 1.1 * (1 - np.exp(-t * 90)))) * np.exp(-t * 48)
    knock = np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 170)
    glass = np.sin(2 * np.pi * mtof(note) * t) * np.exp(-t * 34)
    return fade(0.62 * n + 0.62 * body + 0.34 * knock + 0.17 * glass, 0.0006, 0.04)


def switch():
    a = tap(84, "sw1")
    b = tap(91, "sw2")
    out = np.zeros(int(0.3 * SR))
    out[: len(a)] += 0.75 * a
    i = int(0.042 * SR)
    out[i: i + len(b)] += b
    return out


def keytick(i, deep=False):
    r = rng(("key", i))
    t = tt(0.055)
    n = filt(r.standard_normal(len(t)), "bandpass", [1700, 6000]) * np.exp(-t * r.uniform(520, 800))
    f1 = r.uniform(1050, 1500) * (0.62 if deep else 1)
    x = 0.8 * n + 0.42 * np.sin(2 * np.pi * f1 * t) * np.exp(-t * 230)
    x += 0.36 * np.sin(2 * np.pi * r.uniform(210, 270) * t) * np.exp(-t * 120)
    return fade(x, 0.0006, 0.012)


def pop(m, dur=0.30, snap=1.0):
    """Tuned bubble pop: a fast upward chirp that settles on the note."""
    t = tt(dur)
    f = mtof(m) * (1 - 0.42 * np.exp(-t * 150))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.28 * np.sin(2 * ph) * np.exp(-t * 26) + 0.10 * np.sin(3 * ph) * np.exp(-t * 45)
    n = filt(rng(("pop", m)).standard_normal(len(t)), "bandpass", [1800, 6000]) * np.exp(-t * 700)
    return fade(0.62 * x * np.exp(-t * 13.5) + 0.25 * snap * n, 0.001, 0.05)


def boom(f_end=43.65, dur=2.2, start=130, dec=1.9):
    t = tt(dur)
    f = f_end + (start - f_end) * np.exp(-t * 19)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(1.7 * np.sin(ph) * np.exp(-t * dec) + 0.22 * np.sin(2 * ph) * np.exp(-t * 3.2))
    n = filt(rng("boom").standard_normal(len(t)), "bandpass", [180, 1500]) * np.exp(-t * 26)
    return fade(0.85 * x + 0.30 * n, 0.0012, 0.5)


def boom_phase(f_end, start=150):
    """Phase a boom settles into, so that a bass note can continue it without cancelling."""
    return 2 * np.pi * (start - f_end) / 19


def riser(dur, f0, f1, tag, m0=None, tone=0.35, shape=2.2):
    """Noise and an octave glide, louder and brighter up to a hard stop."""
    t = tt(dur)
    u = t / dur
    e = u ** shape
    x = sweep_noise(dur, [(0, f0), (1, f1)], 0.8, ("rise", tag)) * 0.2 * e
    if m0 is not None:
        for s in (0, 1):
            for k, a in ((0, 1.0), (7.02, 0.6), (12, 0.45)):
                ph = 2 * np.pi * np.cumsum(mtof(m0 + k + 12 * u ** 1.6 + (s - .5) * .14)) / SR
                trem = 0.72 + 0.28 * np.sin(2 * np.pi * np.cumsum(4 + 14 * u) / SR)
                x[s] += tone * 0.22 * a * np.sin(ph + 0.6 * np.sin(ph)) * e * trem
    return fade(x, 0.02, 0.012)


def sparkle(t0, notes, count, span, gain, tag):
    r = rng(("spark", tag))
    for i in range(count):
        when = t0 + span * (i / count) ** 1.25 + r.uniform(0, 0.022) * (i > 0)
        put("sfx", when, bell(int(r.choice(notes)), 0.7, 0.8),
            gain * (1 - 0.72 * i / count) * r.uniform(0.6, 1.0), r.uniform(-0.8, 0.8))


# ---------------------------------------------------------------- the score
HOOK_A = [(0.0, 72), (0.5, 77), (1.0, 79), (1.5, 81), (2.5, 84)]   # C F G A . C
HOOK_B = [(0.0, 84), (0.5, 81), (1.0, 79), (1.5, 77), (2.5, 72)]   # mirrored
KICKS = []
DUCKS = []          # (time, depth in dB, hold, release)


def duck(t, depth=2.5, hold=0.05, rel=0.28):
    DUCKS.append((t, depth, hold, rel))


def k(t, vel=1.0, hard=1.0):
    KICKS.append((t, vel))
    put("kick", t, kick(hard), vel)


def write_pads():
    for (s, name), e in zip(SONG, ENDS):
        _, notes, _ = CH[name]
        big = s in (6.0, 44.0)
        att = 0.012 if big else (0.05 if s in (10, 22.5, 24, 34, 40, 41, 42) else 0.22)
        if s < 6:
            att = 0.35 if s else 0.08
        rel = 0.35 if s < 40 else 0.22
        if s == 44.0:
            rel = 0.01
        n = int((e - s + rel) * SR)
        env = np.ones(n)
        a = int(att * SR)
        env[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
        b = int(rel * SR)
        env[-b:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(b) / b)
        for i, m in enumerate(notes):
            g = 0.13 * (1.0 if i else 0.85)
            put("pad", s, supersaw(float(mtof(m)), n, (s, i)) * env, g)
            if i >= 2 and (big or 24 <= s < 40):
                put("padhi", s, supersaw(float(mtof(m + 12)), n, (s, i, "h"), 12) * env, 0.055)


def write_intro():
    # Uneasy drone: D against a slowly beating semitone, far back.
    t = tt(5.95)
    dr = np.zeros((2, len(t)))
    for f, a in ((73.42, 0.7), (110.0, 0.22), (146.4, 0.18), (147.3, 0.18), (880.3, 0.016), (932.3, 0.013)):
        for s in (0, 1):
            dr[s] += a * np.sin(2 * np.pi * f * (1 + (s - .5) * 0.0015) * t + s) * (
                0.75 + 0.25 * np.sin(2 * np.pi * 0.23 * t + f))
    put("intro", 0, fade(dr * np.interp(t, [0, 1.5, 5, 5.95], [0.5, .8, 1, 1.1]), 0.03, 0.05), 0.16)
    # Clock. It speeds up as time runs out.
    times = [i * 0.5 for i in range(10)] + [5.0, 5.25, 5.5, 5.625, 5.75]
    for i, when in enumerate(times):
        tk = tt(0.09)
        base = 1.0 if i % 2 == 0 else 0.79
        x = sum(a * np.sin(2 * np.pi * f * base * tk) * np.exp(-tk * d)
                for f, a, d in ((2150, 0.6, 110), (3420, 0.32, 160), (980, 0.4, 85)))
        x = x + 0.4 * filt(rng(("tick", i)).standard_normal(len(tk)), "bandpass", [2000, 6500]) * np.exp(-tk * 700)
        put("clock", when, fade(x, 0.0006, 0.02), 0.20 + 0.012 * i, -0.22 if i % 2 == 0 else 0.22)
    # Heartbeat pulse.
    for when, v in ((0, .7), (1.0, .55), (1.25, .35), (3.0, .6), (3.25, .4), (4.0, .7), (4.25, .45), (5.0, .75)):
        x = tt(0.4)
        th = np.sin(2 * np.pi * (52 * x + 0.8 * (1 - np.exp(-x * 40)))) * np.exp(-x * 11)
        put("intro", when, fade(np.tanh(1.6 * th), 0.003, 0.08), 0.42 * v)


def write_drums():
    # 6-10: half-time heartbeat so that the logo has motion but no groove yet.
    for when in (8.0, 9.0):
        k(when, 0.42, 0.3)
    r = rng("drums")
    b = 0
    for bar in range(5, 20):
        s = bar * 2.0
        sec3, sec4, sec5, sec6 = bar < 10, 10 <= bar < 12, 12 <= bar < 17, bar >= 17
        # Kick
        if sec3:
            pat = [0, 1.75, 2.5] if bar % 2 else [0, 1.5, 2.5, 3.5]
            if bar == 9:
                pat = [0, 1.5, 2.5]
        elif sec4:
            pat = [0, 1, 2, 3] if bar == 10 else [0, 3]
        else:
            pat = [0, 1, 2, 3]
            if bar in (16, 19):
                pat = [0, 1, 2]
            elif bar % 2 == 0:
                pat = pat + [3.75]
        for p in pat:
            v = 0.86 if sec3 else 0.80 if sec4 else 0.95 if sec5 else 1.0
            k(s + p * BEAT, v * (0.62 if p % 1 else 1.0), 0.8 if sec3 else 1.0)
        # Clap or rim on two and four
        for p in (1, 3):
            when = s + p * BEAT
            if bar == 11 and p == 1:
                continue
            if sec3 and bar < 7:
                put("perc", when, rim(), 0.34, 0.15)
            else:
                put("clap", when, clap(b % 4), 0.26 if sec3 else 0.32 if sec4 else 0.42 if sec5 else 0.50)
            b += 1
        # Hats: soft swung sixteenths, with an open hat off the beat from 24 s
        for i in range(16):
            when = s + i * BEAT / 4 + (0.006 if i % 2 else 0)
            if when > 39.45:
                continue
            acc = (0.55, 0.22, 0.85, 0.30)[i % 4] * r.uniform(0.8, 1.1)
            if sec3 and i % 2 and bar < 8:
                continue
            lev = 0.15 if sec3 else 0.17 if sec4 else 0.21 if sec5 else 0.25
            put("hat", when, hat(i % 5, 85 if i % 4 != 2 else 60), lev * acc, 0.28 if i % 2 else -0.12)
            if i % 4 == 2 and bar >= 12:
                put("hat", when, hat(7, 24, 6000), 0.085 if sec5 else 0.12, -0.2)
            if bar >= 14 and i % 2 == 0:
                put("hat", when, hat(20 + i % 3, 45, 4200), 0.05 * r.uniform(0.7, 1), 0.55)
    # Fills into 24, 34 and 40, and the last build
    for i in range(8):
        put("clap", 23.0 + i * 0.125, snare(i % 3), 0.04 + 0.018 * i)
    for i in range(4):
        put("clap", 33.5 + i * 0.125, snare(i % 3), 0.07 + 0.03 * i)
    for i in range(12):
        put("clap", 38.5 + i * 0.125, snare(i % 3), 0.035 + 0.013 * i)
    roll = list(np.arange(43.0, 43.5, 0.125)) + list(np.arange(43.5, 43.9, 0.0625))
    for i, when in enumerate(roll):
        put("clap", when, snare(i % 3), 0.04 + 0.015 * i)
    for when in (43.0, 43.25, 43.5, 43.75):
        k(when, 0.5, 0.6)
    for i in range(12):          # soft pulse that carries the recap
        put("hat", 40.0 + i * 0.25, hat(i % 5, 80), 0.10 if i % 2 else 0.055, 0.2)


def write_bass():
    def n(t, beats, m, v=1.0, grit=0.8, phase=0.0):
        put("bass", t, bass(m, round(beats * BEAT, 4), grit, phase), v)
    for (s, name), e in zip(SONG, ENDS):
        root = CH[name][0]
        L = (e - s) / BEAT
        if s < 6 or s == 44.0:
            continue
        if s < 10:
            ph = boom_phase(float(mtof(root))) if s == 6 else 0.0
            n(s, L - 0.05, root, 0.55 if s == 6 else 0.70, 0.55, ph)
        elif s < 20:
            for p, d, v in ((0, 1.4, 1), (1.5, .45, .7), (2.5, .9, .9), (3.5, .4, .65)):
                if p < L:
                    n(s + p * BEAT, min(d, L - p), root + (12 if p == 3.5 else 0), v, 0.7)
        elif s < 24:
            for i in range(int(L * 2)):
                n(s + i * 0.25, 0.44, root, 0.72 if i % 2 else 0.85, 0.6 + (s - 20) * 0.07)
        elif s < 34:
            for p, d, v, o in ((0, .7, .9, 0), (.75, .5, .75, 0), (1.5, .45, .9, 0), (2.0, .4, .7, 0),
                               (2.5, .45, .95, 0), (3.0, .4, .7, 0), (3.5, .45, .85, 12)):
                if p < L:
                    n(s + p * BEAT, d, root + o, v, 0.95)
        elif s < 40:
            for i in range(int(L * 4)):
                if i % 4 == 0:
                    continue    # leave the downbeats to the kick
                o = 12 if i % 8 in (3, 6) else 0
                n(s + i * 0.125, 0.22, root + o, (0, .78, 1.0, .72)[i % 4], 1.15)
        elif s < 43:
            n(s, 1.75, root, 0.42, 0.9, boom_phase(float(mtof(root))))
        else:
            for i in range(8):
                n(s + i * 0.125, 0.2, 40, 0.45 + i * 0.06, 0.9)


def write_melodic():
    r = rng("mel")
    # Hook, hinted by bells under the logo
    for p, m in HOOK_A:
        put("lead", 8.0 + p * BEAT, bell(m, 2.2), 0.40)
        put("pluck", 8.0 + p * BEAT, pluck(m - 12, 1.1, 0.8), 0.24)
    # 10-20: sparse conversational plucks
    for bar in range(5, 10):
        s = bar * 2.0
        for i, p in enumerate((0.5, 1.25, 2.0, 2.75, 3.5)):
            arp = chord_at(s + p * BEAT)[2]
            if (bar, i) in ((5, 1), (5, 2), (5, 3), (5, 4)):
                continue        # the four button pops own this space
            put("pluck", s + p * BEAT, pluck(arp[(i * 2 + bar) % 5], 0.9, 1.0), 0.31 * r.uniform(.8, 1),
                (-0.45, 0.4)[i % 2])
        for p in (0, 1.5):      # warm keys underneath
            for m in chord_at(s + p * BEAT)[1][1:]:
                put("keys", s + p * BEAT, keys(m, 0.55, 1.2), 0.125)
    # 20-24: a rising sixteenth arpeggio builds the pile of cards
    for i in range(32):
        t = 20.0 + i * 0.125
        arp = chord_at(t)[2]
        m = arp[i % 5] + (12 if i >= 20 and i % 3 == 0 else 0)
        put("pluck", t, pluck(m, 0.6, 0.55 + 0.03 * i, 5.0), (0.10 + 0.005 * i) * (1.15 if i % 4 == 0 else .85),
            0.6 * np.sin(i * 1.1))
    # 24-34: keys on the push, plucks answering
    for bar in range(12, 20):
        s = bar * 2.0
        hot = bar >= 17
        for p, d in ((0, .55), (0.75, .3), (1.5, .55), (2.75, .3), (3.5, .4)):
            if s + p * BEAT >= 39.5:
                continue
            for m in chord_at(s + p * BEAT)[1][1:]:
                put("keys", s + p * BEAT, keys(m, d * BEAT + 0.1, 1.7 if hot else 1.3), 0.13 if hot else 0.115)
        seq = (0, 2, 4, 3, 1, 3, 2, 4) if not hot else (0, 2, 3, 4, 2, 3, 4, 1)
        for i in range(16 if hot else 8):
            step = 0.125 if hot else 0.25
            t = s + i * step
            if t >= 39.5:
                continue
            m = chord_at(t)[2][seq[i % 8]] + (12 if hot and i % 4 == 3 else 0)
            put("pluck", t, pluck(m, 0.6 if hot else 0.9, 1.1 if hot else 0.9, 5.0 if hot else 3.5),
                (0.12 if hot else 0.19) * r.uniform(0.75, 1), 0.65 * (-1) ** i)
    # A quiet memory of the hook inside step 2
    for base, H in ((28.0, HOOK_A), ):
        for p, m in H:
            put("lead", base + p * BEAT, bell(m, 1.6, 0.7), 0.22)
    # 34-40: the hook in full, its mirror image, then the hook again
    for base, H in ((34.0, HOOK_A), (36.0, HOOK_B), (38.0, HOOK_A)):
        for p, m in H:
            t = base + p * BEAT
            hold = 1.5 if p == 2.5 else 0.8
            put("lead", t, pluck(m, hold, 1.9, 1.9, 0.75, 10.0, 0.95), 0.50)
            put("lead", t, pluck(m - 12, hold, 1.4, 2.4, 0.4, 7.0), 0.24)
            put("lead", t, bell(m + 12, 1.0, 0.6), 0.085)
    # Ending: hook, then its reflection, coming to rest on F
    for p, m in HOOK_A:
        put("lead", 44.5 + p * BEAT, bell(m, 2.6), 0.36)
        put("pluck", 44.5 + p * BEAT, pluck(m - 12, 1.2, 0.7), 0.16)
    for t, m, v in ((46.25, 84, .24), (46.5, 81, .22), (46.75, 79, .20), (47.0, 77, .22)):
        put("lead", t, bell(m, 1.0), v)


def impact(t, size, sub_hz, notes, tag):
    """Layered cinematic hit: tuned boom, transient, bright air and a chord stab."""
    put("hit", t, boom(sub_hz, 0.9 + 1.7 * size, 150, 3.4 - 1.7 * size), 0.80 * size ** 0.5)
    put("hit", t, kick(1.0), 0.6 * size)
    put("hit", t, clap(9), 0.26 * size)
    put("hitwet", t, crash(1.0 + 2.0 * size, tag), 0.27 * size)
    for i, m in enumerate(notes):
        put("hitwet", t, pluck(m, 2.0, 1.8, 1.6, 0.8, 9.0, 1.0), 0.20 * size, 0)


def write_sfx():
    F6 = 89
    # S1 HOOK ------------------------------------------------------------
    t = tt(0.16)                                            # 0.4 notification
    buzz = np.tanh(1.5 * np.sin(2 * np.pi * 172 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 43 * t))
    put("sfx", 0.40, fade(filt(buzz, "lowpass", 900), 0.004, 0.03), 0.17)
    put("sfx", 0.40, bell(81, 1.3), 0.25, -0.1)
    put("sfx", 0.50, bell(86, 1.5), 0.23, 0.1)
    put("sfx", 2.0, boom(36.71 * 1.0, 1.8, 105, 2.6), 0.62)  # 2.0 low hit
    put("sfx", 2.0, pluck(38, 1.6, 0.8, 1.8, 0.6), 0.34)
    for i, m in enumerate((88, 86, 82, 79, 76, 74)):        # 4.0 memories fading
        x = bell(m, 1.5)
        put("air", 4.0 + i * 0.16, x, 0.115 * 0.86 ** i, (-0.7, .6, -.35, .45, -.6, .3)[i])
        rv = x[:, : int(0.55 * SR)][:, ::-1]
        put("air", 4.0 + i * 0.16, fade(rv, 0.10, 0.03), 0.075 * 0.86 ** i, 0)
    put("sfx", 4.0, whoosh("mem", 1.0, 500, 2300, 0.2, False), 0.26)
    put("sfx", 5.0, riser(0.9, 260, 4200, "suck", 61, 0.36), 0.80)   # 5.0-5.9
    # S2 LOGO --------------------------------------------------------------
    impact(6.0, 1.0, 43.65, (65, 69, 72, 77, 79), "drop")
    duck(6.0, 1.5, 0.05, 0.4)
    for i, (m, p) in enumerate(zip((89, 91, 93, 96, 101), (-.5, -.2, .1, .35, .6))):   # 6.9
        put("sfx", 6.9 + i * 0.055, bell(m, 1.9), 0.30 - 0.025 * i, p)
    put("sfx", 6.9, whoosh("ripple", 1.1, 1300, 5200, 0.3), 0.22)
    sparkle(7.25, (96, 98, 101, 103), 9, 1.0, 0.055, "logo")
    duck(6.9, 3.2, 0.25, 0.5)
    # S3 STEP 1 ------------------------------------------------------------
    put("sfx", 9.1, riser(0.83, 400, 3000, "to10", None), 0.34)
    put("sfx", 10.0, whoosh("s3", 0.75, 300, 2600, 0.24), 0.80)
    put("hitwet", 10.0, crash(1.6, "c10"), 0.10)
    for i, m in enumerate((72, 77, 81, 84)):                # 10.75 four buttons
        put("sfx", 10.75 + 0.25 * i, pop(m), 0.46, -0.3 + 0.2 * i)
        put("sfx", 10.75 + 0.25 * i, pluck(m, 0.6, 1.2, 5), 0.20, -0.3 + 0.2 * i)
        duck(10.75 + 0.25 * i, 1.8, 0.03, 0.2)
    put("sfx", 12.0, levitate((65, 69, 74, 77), 0.92, "l12"), 0.86)
    duck(12.0, 2.0, 0.75, 0.3)
    put("tap", 13.0, tap(F6), 0.66); duck(13.0, 3.0, 0.04, 0.25)
    put("sfx", 13.25, whoosh("dlg", 0.5, 500, 2300, 0.3), 0.48)
    r = rng("typing")                                       # 13.75-16.0 typing
    gaps = np.clip(r.normal(1.0, 0.24, 44), 0.55, 1.6)
    times = 13.75 + 2.25 * np.concatenate([[0], np.cumsum(gaps) / gaps.sum()])
    for i, when in enumerate(times):
        space = i in (4, 9, 13, 20, 26, 31, 38)
        put("tap", when, keytick(i, space), (0.27 if space else 0.22) * r.uniform(0.75, 1.1), r.uniform(-.3, .3))
    duck(13.75, 1.6, 2.2, 0.4)
    put("sfx", 16.5, levitate((67, 72, 76), 0.42, "l16", 0.25), 0.60)
    duck(16.5, 1.2, 0.4, 0.2)
    put("tap", 17.0, switch(), 0.62); duck(17.0, 3.0, 0.08, 0.25)
    put("tap", 18.0, tap(F6), 0.66); duck(18.0, 3.0, 0.04, 0.2)
    put("sfx", 18.25, whoosh("send", 0.6, 600, 4200, 0.22, True, 0.9), 0.82)
    put("sfx", 18.25, pop(77, 0.3, 2.2), 0.44)
    put("sfx", 18.25, pop(65, 0.25, 1.0), 0.30)
    sparkle(18.29, (89, 91, 93, 96, 98, 101), 20, 1.2, 0.13, "confetti")
    for i, m in enumerate((81, 84, 89)):                    # toast
        put("sfx", 18.5 + 0.0625 * i, bell(m, 1.0), 0.15)
    duck(18.25, 2.6, 0.2, 0.5)
    # S4 COLLECT -----------------------------------------------------------
    put("sfx", 20.0, whoosh("s4", 0.42, 300, 1700, 0.18), 0.40)
    for i, m in enumerate((74, 77, 79, 81, 84, 86, 89, 91)):
        put("sfx", 20.25 + 0.25 * i, pop(m), 0.38 + 0.012 * i, (-0.5, 0.45, -0.25, 0.6)[i % 4])
        put("sfx", 20.25 + 0.25 * i, tap(m, ("card", i)), 0.13, (-0.5, 0.45, -0.25, 0.6)[i % 4])
        duck(20.25 + 0.25 * i, 1.4, 0.03, 0.18)
    put("sfx", 22.0, riser(0.43, 500, 3800, "snap", None), 0.26)
    put("tap", 22.5, switch(), 0.50)                        # 22.5 snap
    put("tap", 22.5, clap(3), 0.42)
    impact(22.5, 0.42, 65.41, (72, 77, 81, 84), "snap")
    put("sfx", 22.5, bell(93, 1.8), 0.17)
    put("sfx", 22.5, bell(96, 1.8), 0.13)
    duck(22.5, 2.2, 0.1, 0.35)
    put("sfx", 23.2, riser(0.73, 350, 3800, "to24", 60, 0.16), 0.46)
    # S5 STEP 2 ------------------------------------------------------------
    put("sfx", 24.0, whoosh("s5", 0.75, 300, 2800, 0.24, True, -0.7), 0.80)
    impact(24.0, 0.40, 43.65, (69, 72, 77), "c24")
    put("sfx", 26.0, levitate((67, 72, 76), 0.45, "l26"), 0.78); duck(26.0, 1.8, 0.4, 0.2)
    put("tap", 26.5, tap(91), 0.70); duck(26.5, 3.0, 0.04, 0.25)
    for when, notes, tag, mv in ((27.0, (76, 79, 84), "q1", 0.8), (30.0, (77, 81, 86), "q2", -0.8)):
        put("sfx", when, whoosh(tag, 0.65, 380, 2900, 0.25, True, mv), 0.82)
        for i, m in enumerate(notes):
            put("sfx", when, pluck(m, 1.6, 1.5, 2.2, 0.8, 9.0), 0.21)
        put("sfx", when, bell(notes[2] + 12, 1.6), 0.13)
        put("hitwet", when, crash(1.2, tag), 0.09)
        duck(when, 2.4, 0.12, 0.4)
    put("tap", 29.5, tap(F6), 0.70); duck(29.5, 3.0, 0.04, 0.25)
    put("sfx", 32.0, levitate((65, 70, 74), 0.45, "l32"), 0.78); duck(32.0, 1.8, 0.4, 0.2)
    put("tap", 32.5, tap(86), 0.70); duck(32.5, 3.0, 0.04, 0.25)
    put("sfx", 33.0, riser(0.93, 350, 4800, "to34", 60, 0.22), 0.60)
    # S6 STEP 3 ------------------------------------------------------------
    put("sfx", 34.0, whoosh("s6", 0.7, 320, 3000, 0.22), 0.85)
    impact(34.0, 0.62, 43.65, (69, 72, 77, 81), "c34")
    put("sfx", 34.5, boom(87.31, 0.55, 230, 8.0), 0.80)     # 34.5 card lands
    put("sfx", 34.5, pop(72, 0.3, 2.0), 0.62)
    put("tap", 34.5, tap(84, "land"), 0.42)
    duck(34.5, 4.0, 0.10, 0.3)
    put("tap", 36.5, tap(93, "tick"), 0.48)                 # 36.5 success
    for i, (m, g) in enumerate(((89, .31), (93, .28), (96, .31))):
        put("sfx", 36.5 + 0.11 * i, bell(m, 2.0), g, -0.2 + 0.2 * i)
        put("sfx", 36.5 + 0.11 * i, pluck(m, 0.8, 1.5, 4), 0.14)
    sparkle(36.85, (96, 98, 101, 105), 10, 0.8, 0.07, "done")
    duck(36.5, 3.6, 0.35, 0.5)
    put("sfx", 38.5, whoosh("leave", 0.8, 350, 2200, 0.35), 0.45)
    put("sfx", 38.5, riser(1.42, 280, 4800, "to40", 60, 0.28), 0.72)
    # S7 RECAP: bass climbs Bb, C, D, then E leads into F ------------------
    impact(40.0, 0.62, 58.27, (65, 70, 74, 77), "h1")
    impact(41.0, 0.70, 65.41, (67, 72, 76, 79), "h2")
    impact(42.0, 0.78, 73.42, (69, 74, 77, 81), "h3")
    put("sfx", 43.0, riser(0.93, 300, 5200, "to44", 60, 0.42), 1.0)
    # S8 END ---------------------------------------------------------------
    impact(44.0, 1.06, 43.65, (65, 69, 72, 77, 79, 84), "final")
    put("bass", 44.0, bass(29, 3.6, 0.6, boom_phase(43.65)) * np.exp(-tt(3.6) * 0.75), 0.6)
    sparkle(44.3, (93, 96, 98, 101), 10, 1.6, 0.05, "end")


# --------------------------------------------------------- effects, mixing


def reverb_ir(dur, rt_lo, rt_mid, rt_hi, tag, pre=0.018):
    """Synthetic hall: decorrelated noise whose highs decay faster than its lows."""
    t = tt(dur)
    r = rng(("ir", tag))
    out = np.zeros((2, len(t)))
    for band, rt, g in ((("lowpass", 450), rt_lo, 0.8), (("bandpass", [450, 2600]), rt_mid, 1.0),
                        (("bandpass", [2600, 8000]), rt_hi, 0.75)):
        out += g * filt(r.standard_normal((2, len(t))), *band) * 10 ** (-3 * t / rt)
    out *= 1 - np.exp(-t * 90)
    for _ in range(10):                     # early reflections
        i = int(r.uniform(0.004, 0.06) * SR)
        out[r.integers(2), i] += r.uniform(-1, 1) * 5
    out = fade(out, 0, dur * 0.2)
    out = np.concatenate([np.zeros((2, int(pre * SR))), out], axis=1)
    return out / np.sqrt((out ** 2).sum(1, keepdims=True))


def convolve(x, ir):
    return signal.fftconvolve(x, ir, axes=1)[:, :N]


def pingpong(x, d=0.375, fb=0.42, reps=6):
    """Dotted-eighth ping-pong delay that gets darker with every repeat."""
    out = np.zeros_like(x)
    cur = filt(x, "highpass", 280)
    for i in range(1, reps + 1):
        cur = filt(cur, "lowpass", 4200, 1) * fb ** (0.6 if i == 1 else 1)
        cur = cur[::-1]
        s = int(i * d * SR)
        out[:, s:] += cur[:, : N - s]
    return out


def sidechain(depth, rel=0.26):
    g = np.ones(N)
    u = tt(rel + 0.05)
    for t0, v in KICKS:
        i = int(t0 * SR)
        shape = np.where(u < 0.05, 1.0, 0.5 + 0.5 * np.cos(np.pi * np.clip((u - 0.05) / rel, 0, 1)))
        seg = 1 - depth * min(1, v) * shape
        a = max(0, i - 192)                 # a 4 ms ramp in, so that ducking never clicks
        g[a:i] = np.minimum(g[a:i], np.linspace(1, seg[0], i - a))
        j = min(N, i + len(seg))
        g[i:j] = np.minimum(g[i:j], seg[: j - i])
    return uniform_filter1d(g, 144)


def cue_duck():
    g = np.zeros(N)
    for t0, d, hold, rel in DUCKS:
        u = np.arange(int((0.012 + hold + rel) * SR)) / SR
        e = np.interp(u, [0, 0.012, 0.012 + hold, 0.012 + hold + rel], [0, 1, 1, 0]) * d
        i = int((t0 - 0.012) * SR)
        j = min(N, i + len(e))
        g[i:j] = np.maximum(g[i:j], e[: j - i])
    return db(-uniform_filter1d(g, 480))


def lufs(x):
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285],
                       [1, -1.69065929318241, 0.73248077421585], x, axis=1)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=1)
    c = np.cumsum(np.concatenate([[0], (y ** 2).sum(0)]))
    w, h = int(0.4 * SR), int(0.1 * SR)
    st = np.arange(0, x.shape[1] - w + 1, h)
    p = (c[st + w] - c[st]) / w + 1e-12
    p = p[-0.691 + 10 * np.log10(p) > -70]
    p = p[-0.691 + 10 * np.log10(p) > -0.691 + 10 * np.log10(p.mean()) - 10]
    return -0.691 + 10 * np.log10(p.mean())


def limit(x, ceiling):
    """Look-ahead limiter driven by a four-times oversampled (true) peak."""
    up = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(0)
    pk = up[: x.shape[1] * 4].reshape(-1, 4).max(1)
    g = np.minimum(1.0, ceiling / np.maximum(pk, 1e-9))
    w = int(0.004 * SR) | 1
    g = minimum_filter1d(g, 2 * w + 1)
    # slow release behind the fast gain, both smoothed without phase shift
    slow = uniform_filter1d(minimum_filter1d(g, int(0.05 * SR) | 1), int(0.05 * SR) | 1)
    g = np.minimum(uniform_filter1d(g, w), np.maximum(slow, 0))
    g = minimum_filter1d(g, w)
    return x * uniform_filter1d(g, w)


def write_wav(path, x):
    i = np.round(np.clip(x.T, -1, 1) * 8388607).astype("<i4")
    raw = i.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(raw)


def main():
    t0 = time.time()
    args = sys.argv[1:]
    stems = None
    if "--stems" in args:
        i = args.index("--stems")
        stems = args[i + 1]
        del args[i: i + 2]
    out = args[0] if args else "soundtrack.wav"

    for part in (write_pads, write_intro, write_drums, write_bass, write_melodic, write_sfx):
        part()

    # Pad filter: closed and restless at first, open at the drop, widest at 34 s.
    cut = np.array([(0, 330), (3.9, 480), (4.6, 420), (5.9, 1300), (5.95, 3800), (6.0, 5200), (7.2, 2600),
                    (9.0, 2000), (10, 1700), (14, 1800), (18, 1700), (20, 1400), (22.4, 2300), (22.5, 3300), (23.4, 2300),
                    (24, 2300), (27, 1700), (30, 1900), (33.9, 3400), (34, 4300), (38, 3600), (39.9, 5000),
                    (40, 1500), (42.9, 1800), (43.9, 4200), (44, 5600), (45.5, 2400), (48, 900)])

    def lp(f, t):
        fc = np.exp(np.interp(t, cut[:, 0], np.log(cut[:, 1])))
        fc = fc * (1 + 0.16 * np.sin(2 * np.pi * 0.27 * t))
        q = f / fc
        return (1 + 0.35 * np.exp(-((np.log2(q)) / 0.35) ** 2)) / np.sqrt(1 + q ** 5)
    BUS["pad"] = filt(spectral(bus("pad"), lp), "highpass", 170)
    BUS["padhi"] = filt(spectral(bus("padhi"), lambda f, t: lp(f, t) ** 0.8), "highpass", 500)

    sc = cue_duck()
    pump, pump_b = sidechain(0.55), sidechain(0.72, 0.17)
    level = {
        "pad": auto([(0, .24), (3.5, .32), (5.9, .45), (5.99, 1.45), (6.6, 1.25), (8, .92), (10, .66), (13.9, .74), (18, .74), (20, .72),
                     (22.5, .86), (23.9, .70), (24, .74), (33.9, .82), (34, .98), (39.9, 1.0), (40, .60), (42.9, .70),
                     (43.9, .9), (43.99, 1.15), (45, .95), (48, .5)]) * pump,
        "padhi": auto([(0, 0), (5.99, 1.7), (8, .8), (10, .3), (24, .85), (33.9, 1.1), (34, 1.5), (39.9, 1.5),
                       (43.99, 1.0), (48, .4)]) * pump,
        "bass": auto([(0, .62), (10, .66), (24, .70), (34, .72), (48, .62)]) * pump_b,
        "keys": pump ** 0.6, "pluck": pump ** 0.4 * 0.95, "lead": auto([(0, 1), (33.9, 1), (34, .86), (48, .95)]),
        "kick": np.full(N, 0.80), "clap": np.full(N, 1.75), "hat": auto([(0, 3.6), (20, 3.5), (24, 2.8), (34, 3.0), (48, 3.0)]), "perc": np.full(N, 1.7),
        "intro": np.ones(N), "clock": np.ones(N),
        "hit": np.full(N, 0.80), "hitwet": np.full(N, 1.25), "sfx": np.ones(N), "tap": np.ones(N), "air": np.ones(N),
    }
    music = ("pad", "padhi", "bass", "keys", "pluck", "lead", "hat", "clap", "perc")
    for name, g in level.items():
        BUS[name] = bus(name) * (g * (sc if name in music else 1.0))

    dly = pingpong(0.55 * BUS["pluck"] + 0.42 * BUS["lead"] + 0.12 * BUS["sfx"] + 0.25 * BUS["air"])
    hall = convolve(filt(0.26 * BUS["pad"] + 0.3 * BUS["padhi"] + 0.20 * BUS["pluck"] + 0.32 * BUS["lead"]
                         + 0.14 * BUS["keys"] + 0.30 * BUS["hitwet"] + 0.22 * BUS["sfx"] + 0.7 * BUS["air"]
                         + 0.45 * BUS["clock"] + 0.10 * BUS["hit"] + 0.4 * dly, "highpass", 260),
                    reverb_ir(2.8, 2.0, 2.3, 1.3, "hall", 0.024))
    room = convolve(filt(0.22 * BUS["clap"] + 0.10 * BUS["hat"] + 0.35 * BUS["perc"] + 0.12 * BUS["tap"]
                         + 0.08 * BUS["keys"], "highpass", 300), reverb_ir(0.55, 0.35, 0.45, 0.3, "room", 0.006))
    hall *= pump ** 0.5 * sc ** 0.7
    BUS["fx"] = dly + hall + room

    mix = sum(BUS[n] for n in list(level) + ["fx"]).astype(np.float64)

    # Near-silence just before each big hit, reverb tails included.
    gate = auto([(0, 1), (5.885, 1), (5.915, .012), (5.998, .012), (5.9998, 1), (43.925, 1), (43.95, .06),
                 (43.998, .06), (43.9998, 1), (48, 1)])
    mix *= gate
    mix = filt(mix, "highpass", 27)
    side = filt(0.5 * (mix[0] - mix[1]), "highpass", 140)       # mono low end
    mid = 0.5 * (mix[0] + mix[1])
    mix = np.stack([mid + 1.12 * side, mid - 1.12 * side])
    # Gentle tone: a small dip in the mud, softened top
    b, a = signal.iirpeak(300, 0.9, fs=SR)
    mix = mix - 0.16 * signal.lfilter(b, a, mix, axis=1)
    mix = mix + 0.42 * filt(mix, "highpass", 5200, 1)            # air
    mix = filt(mix, "lowpass", 16500, 1)
    out_fade = auto([(0, 1), (45.8, 1), (47.86, 0), (48, 0)])
    out_fade = np.sin(out_fade * np.pi / 2) ** 1.5

    gain = db(TARGET_LUFS + 2.0 - lufs(mix))
    for _ in range(5):
        y = signal.resample_poly(mix * gain, 2, 1, axis=1)
        y = np.tanh(0.75 * y) / 0.75                            # gentle bus saturation
        y = signal.resample_poly(y, 1, 2, axis=1)[:, :N] * out_fade
        y = limit(y - y.mean(1, keepdims=True) * (out_fade > 0), db(CEILING_DB))
        err = TARGET_LUFS - lufs(y)
        if abs(err) < 0.04:
            break
        gain *= db(err)
    y *= auto([(0, 0), (0.002, 1), (47.84, 1), (47.88, 0), (48, 0)])
    write_wav(out, y)
    if stems:
        os.makedirs(stems, exist_ok=True)
        np.savez(os.path.join(stems, "stems.npz"), **{k_: v.astype(np.float32) for k_, v in BUS.items()})
    print(f"wrote {out}: {lufs(y):.2f} LUFS, sample peak {20 * np.log10(np.abs(y).max()):.2f} dBFS, "
          f"gain {20 * np.log10(gain):.1f} dB, {time.time() - t0:.1f} s")


if __name__ == "__main__":
    main()
