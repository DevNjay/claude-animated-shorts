"""Temporary TTS voice + word timings.
  python audio/voice.py            synthesize public/voice.wav from SCRIPT.md (Kokoro) and align it
  python audio/voice.py --align    keep your own public/voice.wav (48 kHz mono) and only rebuild words.json
Writes public/words.json: [{"w": "In", "s": 0.05, "e": 0.18, "line": 0}, ...]"""
import json, os, re, subprocess, sys, tempfile, urllib.request
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
SR, VOICE, TOTAL = 48000, "am_michael", 30.0
LINES = [l for l in (ROOT / "SCRIPT.md").read_text().split("```")[1].splitlines() if l.strip()]
norm = lambda w: re.sub(r"[^a-z']", "", w.lower())


def model(name):
    p = ROOT / "models" / name
    if not p.exists():
        p.parent.mkdir(exist_ok=True)
        print("downloading", name)
        urllib.request.urlretrieve(f"https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/{name}", p)
    return str(p)


def trim(x, sr, thr=0.012):
    i = np.flatnonzero(np.abs(x) > thr)
    return x[max(0, i[0] - int(0.015 * sr)): i[-1] + int(0.05 * sr)]


def synth():
    from kokoro_onnx import Kokoro
    k = Kokoro(model("kokoro-v1.0.onnx"), model("voices-v1.0.bin"))
    gaps = [0.14] * len(LINES)
    for i in range(len(LINES) - 1):  # a breath before the explanation and the last line
        if LINES[i + 1].startswith(("You see", "And now", "Only")):
            gaps[i] = 0.3
    parts = []
    for i, line in enumerate(LINES):
        x, sr = k.create(line, voice=VOICE, speed=1.2, lang="en-us")
        parts += [trim(x, sr), np.zeros(int(gaps[i] * sr), np.float32)]
    x = np.concatenate(parts[:-1])
    # fit the read to the video with a pitch-preserving tempo change
    tempo = len(x) / sr / (TOTAL - 0.9)
    print(f"raw {len(x) / sr:.2f} s, atempo {tempo:.3f}")
    ffmpeg = next(ROOT.glob("node_modules/@remotion/compositor-*/ffmpeg"), "ffmpeg")
    with tempfile.TemporaryDirectory() as tmp:
        a, b = f"{tmp}/a.wav", f"{tmp}/b.wav"
        sf.write(a, x, sr, subtype="PCM_16")
        env = {**os.environ, "LD_LIBRARY_PATH": str(Path(ffmpeg).parent)}
        subprocess.run([str(ffmpeg), "-v", "error", "-y", "-i", a, "-filter:a", f"atempo={tempo:.4f}", b], check=True, env=env)
        x, sr = sf.read(b)
    x = signal.resample_poly(x, SR, sr)
    x = np.concatenate([np.zeros(int(0.08 * SR)), x])
    x *= 0.8 / np.abs(x).max()
    sf.write(ROOT / "public" / "voice.wav", x, SR, subtype="PCM_16")


def align():
    from pocketsphinx import Decoder
    x, sr = sf.read(ROOT / "public" / "voice.wav")
    assert sr == SR and x.ndim == 1, "voice.wav must be 48 kHz mono"
    y = signal.resample_poly(x, 1, 3)
    pcm = (np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()
    words = [(w, i) for i, l in enumerate(LINES) for w in l.split()]
    d = Decoder(samprate=16000, bestpath=False, loglevel="FATAL")
    d.add_word("unluckily", "AH N L AH K AH L IY", True)
    missing = [norm(w) for w, _ in words if d.lookup_word(norm(w)) is None]
    if missing:
        sys.exit(f"not in the aligner dictionary: {missing}")
    d.set_align_text(" ".join(norm(w) for w, _ in words))
    d.start_utt(); d.process_raw(pcm, full_utt=True); d.end_utt()
    segs = [s for s in d.seg() if not s.word.startswith(("<", "[", "("))]
    assert len(segs) == len(words), (len(segs), len(words))
    out = [{"w": w, "s": round(s.start_frame / 100, 2), "e": round((s.end_frame + 1) / 100, 2), "line": i}
           for (w, i), s in zip(words, segs)]
    (ROOT / "public" / "words.json").write_text(json.dumps(out, indent=1))
    print(len(out), "words,", out[-1]["e"], "s")
    for i in range(len(LINES)):
        ws = [o for o in out if o["line"] == i]
        print(f"{ws[0]['s']:6.2f}-{ws[-1]['e']:5.2f}  {LINES[i]}")


if "--align" not in sys.argv:
    synth()
align()
