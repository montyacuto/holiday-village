"""Build Winterpost's chamber arrangements and charts with Python 3, numpy and imageio-ffmpeg.

P. I. Tchaikovsky, Suite from The Nutcracker, Op. 71a. Transcribed and
reduced from the public-domain Jurgenson (1892, pl. 17668) full score,
Rahter reprint, pl. 319. Sibley Music Library scan, IMSLP #231707.
https://urresearch.rochester.edu/institutionalPublicationPublicView.action?institutionalItemId=17956
The page numbers below count PDF pages. No samples or recordings are needed.
"""

import json
from pathlib import Path
import subprocess

import imageio_ffmpeg
import numpy as np

SITE = Path(__file__).resolve().parents[1] / "site"
FF = imageio_ffmpeg.get_ffmpeg_exe()
RATE = 44100
START = 1.53
LENGTH = 30


class Part:
    """A shared grid in quarter notes. Pitch is a concert MIDI key number."""

    def __init__(self, name, title, beat, lanes):
        self.name, self.title, self.beat = name, title, beat
        self.notes, self.cues = [], []
        self.lanes = iter(int(c) - 1 for c in lanes.replace(" ", ""))

    def note(self, at, pitch, length=0.4, voice="bell", level=1):
        self.notes.append((at, pitch, length, voice, level))

    def step(self, at, hold=0):
        # Select existing attacks only. A tail counts beats from that attack.
        onset = next(n[0] for n in self.notes if n[0] == at)
        ms = round((START + onset * self.beat) * 1000)
        if self.cues:
            last, _, tail = self.cues[-1]
            assert ms - last - tail >= 300, (self.name, at, last)
        self.cues.append([ms, next(self.lanes), round(hold * self.beat * 1000)])


def sugar():
    # IIb, pp. 48–50. Four pizzicato bars, then two celesta phrases.
    p = Part(
        "sugar-plum",
        "Dance of the Sugar Plum Fairy",
        0.69,
        "2314 321 3241 342 1324 31 3241 321 4321 2341",
    )
    for i in range(8):
        p.note(i, 52, 0.38, "pluck", 0.92)
        p.note(i, 40, 0.45, "pluck", 0.54)
        for key in [(59, 64), (60, 66), (61, 67), (60, 63)][i % 4]:
            p.note(i + 0.5, key, 0.25, "pluck", 0.72)
    for i in [0, 1, 2, 3, 5, 6, 7]:
        p.step(i, int(i == 3))
    # Sixteenth-note positions within a bar, melody and lower celesta voice.
    a = [
        [(2, 91, 83), (3, 88, 76), (4, 91, 83), (6, 90, 81)],
        [(0, 87, 78), (2, 88, 79), (4, 86, 80), (5, 86, 80), (6, 86, 80)],
        [(0, 85, 78), (1, 85, 78), (2, 85, 78), (4, 84, 76), (5, 84, 76), (6, 84, 76)],
        [(0, 83, 71), (1, 88, 79), (2, 84, 76), (3, 88, 76), (4, 83, 71)],
    ]
    b = [
        [(2, 79, 72), (3, 76, 64), (4, 79, 72), (6, 78, 71)],
        [(0, 84, 70), (2, 81, 71), (4, 91, 83), (5, 91, 83), (6, 91, 83)],
        [(0, 88, 79), (1, 88, 79), (2, 88, 79), (4, 89, 80), (5, 89, 80), (6, 89, 80)],
        [(0, 86, 78), (1, 88, 79), (2, 84, 76), (3, 88, 79), (4, 86, 78)],
    ]
    c = [
        [(2, 88, 80), (3, 85, 76), (4, 88, 80), (6, 87, 81)],
        [(2, 86, 78), (3, 83, 74), (4, 86, 78), (6, 85, 79)],
        [(2, 84, 76), (3, 81, 71), (4, 84, 76), (6, 83, 77)],
        [(2, 83, 71), (2.5, 87, 75), (3, 90, 78), (3.5, 95, 83), (4, 88, 83)],
    ]
    bass = [52, 52, 52, 52, 41, 40, 47, 52, 52, 52, 52, 52, 53, 52, 50, 47]
    for i, measure in enumerate(a + b + a + c):
        t = 8 + 2 * i
        for j in [0, 1]:
            p.note(t + j, bass[i], 0.32, "pluck", 0.86)
            if i < 15:
                p.note(
                    t + j + 0.5,
                    bass[i] + [12, 14, 15, 11, 7, 10, 7, 12, 12, 14, 15, 11, 14, 12, 12][i],
                    0.26,
                    "pluck",
                    0.5,
                )
        for pos, hi, lo in measure:
            t0 = t + pos / 4
            accent = 1 if pos == measure[0][0] or pos == 4 else 0.76
            p.note(t0, hi - 12, 0.35, "bell", accent)
            p.note(t0, lo - 12, 0.3, "bell", accent * 0.54)
            p.note(t0, hi, 0.27, "chime", accent * 0.19)
        if i == 15:
            for key in [40, 52, 59, 64, 67]:
                p.note(t + 1, key, 0.75, "pluck", 0.72)
    for t in [
        8.5,
        10,
        11,
        12,
        13,
        14,
        15,
        16.5,
        18,
        19,
        20,
        21,
        22,
        23,
        24.5,
        26,
        27,
        28,
        29,
        30,
        31,
        32.5,
        33.5,
        34.5,
        35.5,
        36.5,
        37.5,
        39,
    ]:
        p.step(t, 1 if t in [15, 23, 31] else 0)
    return p


def march():
    # IIa, pp. 24–27. Wind calls alternating with the violin answers.
    p = Part("march", "March", 0.43, "1123 4 4432 1 2314 321 34 3321 2 1123 4 3412 3432 1")
    calls = [
        (0, 74, 0.48),
        (1, 74, 0.24),
        (4 / 3, 74, 0.24),
        (5 / 3, 74, 0.24),
        (2, 76, 0.48),
        (3, 76, 0.48),
        (4, 78, 0.6),
        (5, 74, 0.52),
        (6, 76, 1.75),
    ]
    for t in (0, 8, 32, 40):
        for pos, key, dur in calls:
            v = 0.84 if pos < 2 else 1
            if pos == 4 and t % 16:
                key = 79
            p.note(t + pos, key, dur, "pipe", v)
            p.note(t + pos, 69 if pos == 4 and not t % 16 else 67, dur, "horn", 0.51)
            p.note(t + pos, key + 12, dur, "chime", 0.32 * v)
            p.note(t + pos, 47 if pos < 4 else (45 if pos == 4 else 48), dur, "pluck", 0.94)
        p.note(t + 4, 55, 0.48, "horn", 0.64)
        if t in (8, 40):
            p.note(t + 7.75, 67, 0.22, "string", 0.44)
    answers = [
        [72, 74, 72, 71, 69, 67, 66, 62],
        [71, 72, 71, 69, 67, 66, 64, 67],
        [66, 64, 63, 69, 67, 66, 64, 71],
        [72, 71, 69, 67, 74],
        [71, 72, 71, 69, 67, 66, 64, 67],
        [72, 74, 72, 71, 69, 67, 66, 69],
        [74, 72, 71, 74, 76, 74, 72, 75],
        [78, 76, 74, 75, 71],
    ]
    bass = [
        [45, 44, 45, 47, 48, 49, 50, 42],
        [43, 42, 43, 45, 46, 47, 48, 40],
        [45, 46, 47, 48, 49, 51, 52, 55],
        [57, 59, 60, 61, 62],
        [43, 42, 43, 45, 46, 47, 48, 40],
        [47, 46, 47, 48, 50, 51, 52, 50],
        [48, 47, 43, 48, 50, 48, 47, 50],
        [52, 55, 57, 58, 59],
    ]
    for i, keys in enumerate(answers):
        t = 16 + i * 4 + (16 if i >= 4 else 0)
        times = [0, 0.75, 1, 1.75, 2, 2.75, 3, 3.75]
        if i in (3, 7):
            times = [0, 0.75, 1, 1.75, 2]
        for pos, key in zip(times, keys, strict=True):
            p.note(t + pos, key, 0.44 if pos % 1 == 0 else 0.21, "string", 0.89)
            p.note(t + pos, key + 12, 0.28, "bell", 0.46)
        for j, key in enumerate(bass[i]):
            p.note(t + j / 2, key, 0.38, "pluck", 0.93)
        if i == 7:
            for key in [52, 59, 67, 76]:
                p.note(62, key, 1.5, "horn", 0.48)
                p.note(62, key, 1.5, "bell", 0.6)
    for t in (0, 32):
        for j in [0, 1, 2, 4, 6, 8, 9, 10, 12, 14]:
            p.step(t + j, 1.25 if j in [6, 14] else 0)
        for j in [16, 18, 20, 22, 24, 25, 26, 28, 30]:
            p.step(t + j, 1 if j in [18, 22] else 0)
    return p


def flowers():
    # III, pp. 89–90. A tempo after the harp, horn theme, clarinet reply.
    p = Part(
        "flowers", "Waltz of the Flowers", 0.455, "2134 2341 3142 321 4123 4321 2341 3421 234123"
    )
    for i, root in enumerate([50] * 11 + [50, 49, 48, 47, 43, 52, 47, 46, 45]):
        t = i * 3
        p.note(t, root, 0.72, "pluck", 1)
        p.note(t, root - 12, 1.65, "horn", 0.44)
        upper = [
            (54, 57, 62),
            (52, 57, 61),
            (52, 55, 58),
            (55, 59, 62),
            (55, 59, 62),
            (55, 62, 67),
            (55, 62, 67),
            (56, 61, 64),
            (57, 61, 64),
        ]
        chord = upper[i - 11] if i >= 11 else ((57, 60, 66) if i in [5, 9] else (57, 62, 66))
        for j in (1, 2):
            for key in chord:
                p.note(t + j, key, 0.49, "pluck", 0.51)
    horns = [
        (0, 57, 50, 0.8),
        (1, 62, 52, 0.8),
        (2, 66, 57, 0.85),
        (3, 67, 59, 2),
        (5, 67, 59, 0.6),
        (5.75, 66, 57, 0.23),
        (6, 66, 57, 5.8),
        (12, 57, 50, 0.8),
        (13, 62, 52, 0.8),
        (14, 66, 57, 0.86),
        (15, 67, 59, 0.95),
        (16, 66, 58, 1.4),
        (17.5, 64, 57, 0.46),
        (18, 69, 57, 1.85),
        (20, 62, 57, 0.86),
    ]
    for pos, key, lo, dur in horns:
        p.note(12 + pos, key, dur, "horn", 0.97)
        p.note(12 + pos, lo, dur, "string", 0.43)
        p.note(12 + pos, key + 12, dur, "bell", 0.66)
    winds = [
        (1, [59, 61, 62, 64]),
        (0, [63, 66, 64, 66, 64]),
        (1, [60, 62, 63, 64]),
        (0, [66, 67, 66, 67, 66]),
        (1, [64, 66, 67, 69]),
        (0, [68, 69, 68, 66, 68, 69]),
        (0, [74, 73, 71, 74, 71, 67]),
        (0, [66, None, None, None, 64]),
        (0, [64, 63, 62, 61, 59, 58]),
    ]
    for i, (offset, keys) in enumerate(winds):
        for j, key in enumerate(keys):
            if key:
                t = 33 + i * 3 + offset + j / 2
                p.note(t, key, 2 if i == 7 and j == 0 else 0.51, "pipe", 0.93)
                p.note(t, key + 12, 0.4, "chime", 0.38)
    for key in [50, 57, 62, 66, 69]:
        p.note(60, key, 1, "bell", 0.67)
        p.note(60, key, 1, "string", 0.36)
    for t in [
        0,
        3,
        6,
        9,
        12,
        13,
        14,
        15,
        17,
        18,
        21,
        24,
        25,
        26,
        27,
        28,
        30,
        32,
        34,
        35,
        36,
        38,
        40,
        41,
        42,
        44,
        46,
        47,
        48,
        50,
        51,
        53,
        54,
        56,
        57,
        58.5,
        60,
    ]:
        p.step(t, 2 if t in (6, 18, 21) else 1 if t in (15, 28, 30, 54) else 0)
    return p


def voice(key, beats, kind):
    bell = kind in ("bell", "chime")
    pluck = kind == "pluck"
    length = min(2.8, beats + (1.8 if bell else 0.58 if pluck else 0.22))
    t = np.arange(round(RATE * length)) / RATE
    f = 440 * 2 ** ((key - 69) / 12)
    phase = 2 * np.pi * f * t
    if bell or pluck:
        attack = 1 - np.exp(-t * 550)
        partials = (
            [(1, 1), (2, 0.46), (3, 0.21), (4, 0.1), (5, 0.08)]
            if pluck
            else [(1, 1), (2.006, 0.22), (3.992, 0.095), (5.42, 0.085), (8.92, 0.038)]
        )
        decay = 0.14 if pluck else 0.49 if kind == "bell" else 0.34
        signal = sum(
            vol * np.sin(phase * ratio) * np.exp(-t * ratio**0.62 / decay)
            for ratio, vol in partials
            if f * ratio < 15500
        )
        return signal * attack * (0.8 if bell else 1.2) * np.minimum(1, (length - t) * 10)
    attack = 0.019 if kind == "pipe" else 0.034
    env = (1 - np.exp(-t / attack)) * np.exp(-np.maximum(0, t - beats) / 0.047)
    phase += 0.0028 * f / 5 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t * 3)
    coeff = {
        "pipe": [1, 0.11, 0.27, 0.04, 0.09],
        "horn": [0.94, 0.5, 0.15, 0.065],
        "string": [1, 0.53, 0.33, 0.16, 0.21, 0.088, 0.061, 0.052],
    }[kind]
    signal = sum(v * np.sin(phase * i) for i, v in enumerate(coeff, 1))
    if kind == "string":
        signal = 0.69 * signal + 0.31 * np.sin(phase * 1.004) + 0.19 * np.sin(phase * 0.997)
    return signal * env * 0.64


def render(part):
    assert next(part.lanes, None) is None, "Unused lane cues"
    samples = RATE * LENGTH
    mix = np.zeros((samples, 2))
    pans = dict(bell=-0.12, chime=0.2, pluck=-0.27, horn=0.18, pipe=-0.15, string=0.29)
    for at, key, dur, kind, level in part.notes:
        start = round(RATE * (START + at * part.beat))
        signal = voice(key, dur * part.beat, kind)[: samples - start] * level
        pan = pans[kind]
        mix[start : start + len(signal)] += signal[:, None] * [1 - pan, 1 + pan]
    rng = np.random.default_rng(1892)
    for channel in mix.T:
        impulse = rng.normal(size=RATE) * np.exp(-np.arange(RATE) / 6100)
        impulse[:850] = 0
        impulse *= 0.24 / np.linalg.norm(impulse)
        n = samples + RATE
        channel += np.fft.irfft(np.fft.rfft(channel, n) * np.fft.rfft(impulse, n))[:samples]
    mix[-RATE:] *= np.linspace(1, 0, RATE)[:, None]
    mix = 0.87 * np.tanh(mix / (np.std(mix) * 4.6))
    path = str(SITE / "assets" / (part.name + ".mp3"))
    fmt = ["-f", "f32le", "-ar", str(RATE), "-ac", "2"]
    ff = [FF, "-loglevel", "error", "-y"]
    subprocess.run(
        ff + fmt + ["-i", "pipe:0", "-c:a", "libmp3lame", "-q:a", "3", path],
        input=mix.astype("<f4").tobytes(),
        check=True,
    )
    decoded = np.frombuffer(
        subprocess.check_output(ff + ["-i", path] + fmt + ["pipe:1"]), "<f4"
    ).reshape(-1, 2)
    assert decoded.shape == mix.shape
    # Cross-correlate decoded playback against the sequencer at EVERY cue.
    offsets = []
    for ms, lane, tail in part.cues:
        i = round(ms * RATE / 1000)
        a = mix[i - 5000 : i + 11000, 0]
        b = decoded[i - 5000 : i + 11000, 0]
        corr = np.fft.irfft(np.conj(np.fft.rfft(a)) * np.fft.rfft(b))
        peak = np.argmax(corr)
        offsets.append(min(peak, len(corr) - peak))
    print(part.title, len(part.cues), "cues, maximum offset", max(offsets), "samples")
    assert max(offsets) < RATE * 0.005
    return dict(id=part.name, title=part.title, duration=LENGTH, notes=part.cues)


if __name__ == "__main__":
    songs = [render(p()) for p in (sugar, march, flowers)]
    lines = [
        "// Generated by art/nutcracker.py. Milliseconds, zero-based lane, hold milliseconds.",
        "export const songs = [",
    ]
    for song in songs:
        lines.append("  {")
        for field in ("id", "title", "duration"):
            lines.append(f"    {field}: {json.dumps(song[field])},")
        lines.append("    notes: [")
        lines.extend(f"      {cue}," for cue in song["notes"])
        lines.extend(["    ],", "  },"])
    lines.extend(
        [
            "].map(({ notes, ...song }) => ({",
            "  ...song,",
            "  cues: notes.map(([ms, lane, tail]) => ({",
            "    at: ms / 1000,",
            "    lane,",
            "    hold: tail / 1000,",
            "  })),",
            "}));",
        ]
    )
    (SITE / "js/chart.js").write_text("\n".join(lines) + "\n")
