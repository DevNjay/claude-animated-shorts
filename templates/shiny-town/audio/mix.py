"""Synthesized march score + SFX + voice -> out/mix.wav (48 kHz stereo, exactly 30 s, -15 LUFS, peak <= -1.2 dBFS).
All cues are timed from public/words.json, mirroring src/story.ts."""
import json, re
from pathlib import Path
import numpy as np
from dsp import SR, ns, tt, dbg, rng, lp, hp, bp, colored, fades, place, st, integrated, true_peak, read_wav, write_wav
import instruments as I

ROOT = Path(__file__).resolve().parent.parent
DUR = 30.0
N = ns(DUR)
words = json.loads((ROOT / "public" / "words.json").read_text())
norm = lambda s: re.sub(r"[^a-z']", "", s.lower())
T = lambda word, line=None: next(w["s"] for w in words if norm(w["w"]) == word and (line is None or w["line"] == line))
r = rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def noise(dur, lo, hi):
    n = ns(dur)
    return bp(colored(n, r), lo, hi)


def env(x, att=0.005, decay=0.1):
    t = np.arange(x.shape[-1]) / SR
    return x * np.minimum(1, t / att) * np.exp(-t / decay)


def sweep(f0, f1, dur):
    f = np.geomspace(f0, f1, ns(dur))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def norm_peak(x):
    return x / (np.abs(x).max() + 1e-9)


# ------------------------------------------------------------ music: a light march, 120 bpm, stops for the disaster gag
music = np.zeros((2, N))
add = lambda bus, x, t, g, p=0.0: place(bus, st(x) * np.array([[1 - max(0, p)], [1 + min(0, p)]]), t, g)
ROOTS = [46, 46, 51, 46, 53, 53, 46, 53]  # Bb Bb Eb Bb F F Bb F
MEL = [70, 74, 77, 74, 75, 79, 77, 74, 72, 77, 81, 77, 74, 70, 72, 65]
hole = (T("luckily") - 0.1, T("unluckily"))
end_stop = DUR - 0.35
for k in range(int(DUR / 0.5)):
    t = k * 0.5
    if hole[0] <= t < hole[1] or t >= end_stop:
        continue
    root = ROOTS[(k // 4) % len(ROOTS)]
    add(music, norm_peak(I.brass(hz(root - (0 if k % 2 == 0 else 5)), 0.28, 0.8, r, "tuba")), t, 0.5)
    add(music, norm_peak(I.snare(0.5, r)), t + 0.25, 0.16, 0.15)
    for off in (0.0, 0.25):
        note = MEL[(k * 2 + int(off * 4)) % len(MEL)]
        add(music, norm_peak(I.pluck(hz(note), 0.6, r)), t + off, 0.2, -0.2)

# ------------------------------------------------------------ sfx
sfx = np.zeros((2, N))


def cue(x, t, level, p=0.0):
    add(sfx, fades(norm_peak(x), 0.003, 0.02), max(0, t - 0.06), dbg(level), p)


ding = lambda f=1760: I.glock(f, 0.7, r, 0.9)
cue(ding(1568), 0.1, -16)
cue(env(noise(0.3, 90, 2500), 0.002, 0.07), T("just"), -10)                       # hook flash
cue(env(noise(0.6, 900, 5000), 0.002, 0.12) + env(sweep(330, 320, 0.6), 0.002, 0.2), T("jail"), -10)  # bars clank
for i in range(8):                                                                # the hall rises
    cue(env(noise(0.35, 40, 400), 0.02, 0.12), T("builds") + i * 0.16, -11, (i % 3 - 1) * 0.4)
cue(I.cymbal(0.6, r, 1.6), T("glass"), -17)
for i in range(4):
    cue(ding(hz(84 + i * 4)), T("sparkles") + i * 0.09, -15, (i - 1.5) * 0.3)
for i in range(3):                                                                # toast springs
    cue(env(sweep(220, 900 + 80 * i, 0.22), 0.004, 0.1), T("toast") + i * 0.17, -11)
sizzle = hp(colored(ns(2.6), r), 3500) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 23 * tt(2.6))))
cue(fades(sizzle, 0.3, 0.4), T("wednesday"), -19)
cue(sweep(620, 110, 1.1) * np.linspace(1, 0.2, ns(1.1)), T("melts"), -13)          # melt slide
cue(env(noise(0.9, 120, 3000), 0.15, 0.3), T("hat"), -7)                           # fire whoosh
cue(fades(noise(1.6, 500, 6000) * (r.random(ns(1.6)) > 0.6), 0.05, 0.4), T("hat") + 0.3, -13)
for i in range(5):                                                                # panicked yelps
    cue(env(sweep(500 + 60 * i, 900, 0.12), 0.01, 0.07), T("on", 7) + i * 0.2, -16)
cue(fades(sweep(200, 1400, 1.3) * 0.5, 0.4, 0.1), T("curved"), -18)
cue(ding(2093), T("spot"), -12)
cue(env(sweep(150, 90, 0.5), 0.002, 0.18), T("magnifying"), -9)
cue(I.timpani(hz(41), 0.9, r, 1.2), T("only"), -9)
for i, t in enumerate(np.arange(T("smears"), T("smears") + 1.4, 0.2)):              # mud splats
    cue(env(noise(0.25, 80, 1400), 0.002, 0.05) + env(sweep(180, 60, 0.25), 0.002, 0.07), t, -8, (i % 3 - 1) * 0.5)
cue(I.cymbal(0.5, r, 1.2), T("illegal", 11), -18)
cue(env(sweep(130, 70, 0.5), 0.002, 0.2), T("illegal", 11), -8)
cue(ding(2349), T("clean"), -12)
for i, m in enumerate((70, 74, 77, 82)):                                           # button
    cue(I.glock(hz(m), 0.7, r, 1.0), 29.2 + i * 0.09, -13)

# ------------------------------------------------------------ mix
x, sr = read_wav(str(ROOT / "public" / "voice.wav"))
assert sr == SR
voice = np.zeros(N)
v = x.mean(0)[:N]
voice[: len(v)] = v
voice = st(voice)

duck = np.zeros(N)
for w in words:
    duck[ns(max(0, w["s"] - 0.08)): ns(w["e"] + 0.15)] = 1
from scipy import ndimage
duck = ndimage.uniform_filter1d(duck, ns(0.12))
lv = integrated(voice)
music *= dbg(lv - 10 - integrated(music)) * dbg(-3 * duck + 3)      # about -10 LU under speech, +3 dB in the gaps
sfx *= dbg(lv - 4) / (np.abs(sfx).max() + 1e-9) * 4                  # sits under the voice
mix = voice + music + sfx
mix *= dbg(-15 - integrated(mix))
ceil = dbg(-1.8)
for _ in range(3):                                                  # soft peak limiter
    g = np.minimum(1, ceil / (np.abs(mix).max(0) + 1e-9))
    g = ndimage.uniform_filter1d(ndimage.minimum_filter1d(g, ns(0.01)), ns(0.005))
    mix *= g
    mix *= dbg(-15 - integrated(mix))
mix = np.clip(mix, -ceil, ceil)
mix[:, -ns(0.05):] *= np.linspace(1, 0, ns(0.05))
(ROOT / "out").mkdir(exist_ok=True)
write_wav(str(ROOT / "out" / "mix.wav"), mix)
print(f"mix {integrated(mix):.1f} LUFS, peak {true_peak(mix):.1f} dBTP, voice over music "
      f"{integrated(voice) - integrated(music):.1f} LU, over sfx {integrated(voice) - integrated(sfx):.1f} LU")
