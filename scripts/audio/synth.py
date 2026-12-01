"""Synthesizes OddPair's original sound kit (SFX + music loop).

Everything here is generated from scratch with simple oscillators, so the
audio is original and free to use. Run: python3 scripts/audio/synth.py <outdir>
then encode the WAVs to MP3 with ffmpeg (see encode.sh).
"""

import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100


def note(name: str) -> float:
    names = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3,
             "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    pitch, octave = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((names[pitch] + (octave - 4) * 12) / 12)


def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(SR * dur)) / SR


def square(freq, dur, duty=0.5):
    t = t_axis(dur)
    f = np.broadcast_to(freq, t.shape) if np.ndim(freq) else np.full(t.shape, freq)
    phase = np.cumsum(f) / SR
    return np.where((phase % 1.0) < duty, 1.0, -1.0)


def triangle(freq, dur):
    t = t_axis(dur)
    f = np.broadcast_to(freq, t.shape) if np.ndim(freq) else np.full(t.shape, freq)
    phase = np.cumsum(f) / SR
    return 2 * np.abs(2 * (phase % 1.0) - 1) - 1


def noise(dur, seed=1):
    return np.random.default_rng(seed).uniform(-1, 1, int(SR * dur))


def env(n, attack=0.005, release=0.06, sustain=1.0):
    e = np.full(n, sustain)
    a = min(int(SR * attack), n)
    r = min(int(SR * release), n - a)
    e[:a] = np.linspace(0, sustain, a)
    if r > 0:
        e[n - r:] = np.linspace(sustain, 0, r)
    return e


def decay(n, rate):
    return np.exp(-np.arange(n) / SR * rate)


def seq(parts, gap=0.0):
    out = []
    for p in parts:
        out.append(p)
        if gap:
            out.append(np.zeros(int(SR * gap)))
    return np.concatenate(out)


def blip(freq, dur, duty=0.25, rate=18, vol=0.5):
    s = square(freq, dur, duty)
    return s * env(len(s), release=dur * 0.3) * decay(len(s), rate) * vol


def sweep(f0, f1, dur, wave_fn=square, vol=0.4):
    t = t_axis(dur)
    f = np.geomspace(f0, f1, len(t))
    s = wave_fn(f, dur) if wave_fn is triangle else wave_fn(f, dur, 0.5)
    return s * env(len(s), release=dur * 0.4) * vol


def write(path: Path, data: np.ndarray, peak=0.8):
    data = data / max(1e-9, np.max(np.abs(data))) * peak
    pcm = (data * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def sfx() -> dict[str, np.ndarray]:
    return {
        "tap": blip(note("A5"), 0.05, 0.125, 40, 0.4),
        "flip": sweep(note("C5"), note("C6"), 0.09, triangle, 0.5)
        + np.pad(noise(0.04) * decay(int(SR * 0.04), 80) * 0.15, (0, int(SR * 0.05))),
        "correct": seq([blip(note("E5"), 0.08), blip(note("B5"), 0.18, rate=10)]),
        "wrong": seq([blip(note("D#3"), 0.12, 0.5, 8), blip(note("C3"), 0.26, 0.5, 6)]),
        "your-turn": seq([blip(note("G5"), 0.07, rate=20), blip(note("G5"), 0.07, rate=20),
                          blip(note("D6"), 0.16, rate=12)], gap=0.03),
        "reaction": sweep(note("C5"), note("G6"), 0.14, triangle, 0.5),
        "win": seq([blip(note(n), d, 0.25, r) for n, d, r in
                    [("C5", .09, 14), ("E5", .09, 14), ("G5", .09, 14), ("C6", .12, 10),
                     ("G5", .07, 14), ("C6", .4, 4)]]),
        "lose": seq([blip(note(n), d, 0.5, r) for n, d, r in
                     [("G4", .14, 8), ("F#4", .14, 8), ("F4", .14, 8), ("E4", .5, 3)]]),
    }


# --- Music: an original 8-bar loop at 112 bpm in C major (I–vi–IV–V). ---
BPM = 112
BEAT = 60 / BPM
STEP = BEAT / 2  # eighth notes

CHORDS = [  # root, third, fifth per bar
    ("C3", "E4", "G4"), ("A2", "C4", "E4"), ("F2", "A3", "C4"), ("G2", "B3", "D4"),
    ("C3", "E4", "G4"), ("A2", "C4", "E4"), ("F2", "A3", "C4"), ("G2", "B3", "D4"),
]
# Eighth-note melody, "-" holds, "." rests. 8 steps per bar.
MELODY = [
    "E5 . G5 - A5 G5 E5 .", "C5 . E5 - D5 . C5 .", "A4 . C5 - F5 E5 C5 .", "D5 - - . B4 . G4 .",
    "E5 . G5 - C6 B5 A5 .", "G5 . E5 - C5 . E5 .", "F5 E5 D5 - C5 . A4 .", "B4 . D5 . C5 - - .",
]


def render_music() -> np.ndarray:
    total = int(SR * STEP * 8 * len(MELODY))
    lead = np.zeros(total)
    bass = np.zeros(total)
    arp = np.zeros(total)
    drums = np.zeros(total)
    step_n = int(SR * STEP)

    for bar, line in enumerate(MELODY):
        tokens = line.split()
        i = 0
        while i < 8:
            tok = tokens[i]
            start = (bar * 8 + i) * step_n
            if tok not in ("-", "."):
                length = 1
                while i + length < 8 and tokens[i + length] == "-":
                    length += 1
                dur = length * STEP
                s = square(note(tok), dur, 0.25) * env(int(SR * dur), 0.004, 0.05, 0.9)
                s *= 1 - 0.25 * (np.arange(len(s)) / len(s))
                lead[start:start + len(s)] += s * 0.22
                i += length
            else:
                i += 1

        root, third, fifth = CHORDS[bar]
        for beat in range(8):
            start = (bar * 8 + beat) * step_n
            f = note(root) if beat % 2 == 0 else note(root) * 2
            s = triangle(f, STEP) * env(step_n, 0.003, 0.03)
            bass[start:start + step_n] += s * 0.35
            # Sixteenth-note arpeggio, very quiet.
            for k, n in enumerate((third, fifth)):
                half = step_n // 2
                a = square(note(n) * 2, half / SR, 0.125) * decay(half, 30)
                arp[start + k * half:start + (k + 1) * half] += a * 0.05
            # Kick on 1 and 3, hat on offbeats, snare on 2 and 4.
            if beat % 4 == 0:
                k = sweep(150, 45, 0.12, triangle, 1.0)
                drums[start:start + len(k)] += k * 0.5
            if beat % 2 == 1:
                h = noise(0.03, bar * 8 + beat) * decay(int(SR * 0.03), 160)
                drums[start:start + len(h)] += h * 0.08
            if beat % 4 == 2:
                sn = noise(0.12, 99 + beat) * decay(int(SR * 0.12), 35)
                drums[start:start + len(sn)] += sn * 0.18

    mix = lead + bass + arp + drums
    # Tiny fade at the seam so the loop clicks less.
    fade = int(SR * 0.004)
    mix[:fade] *= np.linspace(0, 1, fade)
    mix[-fade:] *= np.linspace(1, 0, fade)
    return mix


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, data in sfx().items():
        write(out / f"{name}.wav", data, 0.7)
    music = render_music()
    write(out / "music-loop.wav", np.concatenate([music, music]), 0.55)


if __name__ == "__main__":
    main()
