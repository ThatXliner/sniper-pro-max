"""Cuts the music (public/audio/music_*.webm) out of the tracks pinned in music.json. Which track plays where is src/engine/music.ts.
Run: uv run --with numpy python tools/audio/music.py [names]
Each track is downloaded once into assets-src/music and checked against its sha256 (filled in on the first fetch).
Every file is cut the same way: leading silence off, anything past a track's `end` (seconds, for a live recording's applause) dropped, anything past CAP ended at its quietest moment with a fade, one gain to TARGET, and a limiter only when that gain would push the true peak over CEIL."""
import subprocess, os, sys, json, hashlib, urllib.request, numpy as np
SR = 48000; RAW = "assets-src/music/"; OUT = "public/audio/"; TARGET = -20.0; CEIL = -1.5; CAP = 200; FADE = 3.0; KBPS = 96
MANIFEST = os.path.join(os.path.dirname(__file__), "music.json")
os.makedirs(RAW, exist_ok=True); man = json.load(open(MANIFEST)); only = sys.argv[1:]

def fetch(name, m):
    path = f"{RAW}{m['title']}.{m['url'].rsplit('.', 1)[-1].lower()}"
    if not os.path.exists(path) or os.path.getsize(path) < 100_000:
        open(path, "wb").write(urllib.request.urlopen(urllib.request.Request(m["url"], headers={"User-Agent": "game-asset-fetch/1.0"}), timeout=300).read())
    h = hashlib.sha256(open(path, "rb").read()).hexdigest()
    if not m["sha256"]: m["sha256"] = h
    elif m["sha256"] != h: raise SystemExit(f"{name}: {path} changed (sha256 {h})")
    return path

def load(path):
    """Stereo at 48 kHz, with nothing above 19 kHz: Opus drops it anyway, and a synth track can hold enough up there to throw its measured loudness off by 3 dB."""
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-af", "lowpass=f=19000,lowpass=f=19000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)

def run(x, af):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", af, "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)

def measure(x=None, path=None):
    """Integrated loudness (LUFS) and true peak (dBTP)."""
    src = ["-i", path] if path else ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    p = subprocess.run(["ffmpeg", "-nostats", *src, "-af", "ebur128=peak=true", "-f", "null", "-"], input=None if path else x.astype(np.float32).tobytes(), capture_output=True).stderr.decode().split("Summary:")[-1]
    return float(p.split("I:")[1].split("LUFS")[0]), float(p.split("Peak:")[1].split("dBFS")[0])

def rms(x, w):
    e = np.convolve((x ** 2).mean(1), np.ones(w) / w, "same"); return 10 * np.log10(e + 1e-12)

def cut(x):
    level = rms(x, SR // 5); loud = np.flatnonzero(level > -50)
    a = max(0, int(loud[0]) - SR // 20) if len(loud) else 0; x = x[a:]
    if len(x) > (CAP + 20) * SR:
        # end at the quietest second in the forty before the cap
        hop = SR // 2; lo, hi = (CAP - 40) * SR, CAP * SR; level = rms(x[:hi + SR], SR)
        at = lo + int(np.argmin(level[lo:hi:hop])) * hop; x = x[:at].copy()
        x[-int(FADE * SR):] *= np.cos(np.linspace(0, np.pi / 2, int(FADE * SR)))[:, None] ** 2
    else:
        x = x.copy(); x[-SR // 2:] *= np.linspace(1, 0, SR // 2)[:, None]
    x[:SR // 50] *= np.linspace(0, 1, SR // 50)[:, None]; return x

def level(x):
    """One gain to TARGET. When that gain puts the true peak over CEIL, the peaks are limited and the gain found again around the limiter."""
    i, tp = measure(x); g = 10 ** ((TARGET - i) / 20)
    if tp + 20 * np.log10(g) <= CEIL: return x * g, False
    for _ in range(6):
        y = run(x * g, f"alimiter=limit={10 ** ((CEIL - .7) / 20):.4f}:attack=2:release=60:level=0:asc=1"); i, tp = measure(y)
        if abs(i - TARGET) < .2: break
        g *= 10 ** ((TARGET - i) / 20)
    return y, True

total = 0
for name, m in man.items():
    path = fetch(name, m); out = f"{OUT}{name}.webm"
    if only and name not in only:
        total += os.path.getsize(out) if os.path.exists(out) else 0; continue
    x = load(path)
    if "end" in m: x = x[:int(m["end"] * SR)]
    y, limited = level(cut(x))
    # measured again as it'll be heard, and made up if Opus moved it
    for _ in range(3):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libopus", "-b:a", f"{KBPS}k", out], input=y.astype(np.float32).tobytes(), check=True)
        i, tp = measure(path=out)
        if abs(i - TARGET) < .3: break
        y = y * 10 ** ((TARGET - i) / 20)
    total += os.path.getsize(out)
    print(f"{name}: {len(y) / SR:.0f}s {i:.1f} LUFS {tp:.1f} dBTP{' limited' if limited else ''} {os.path.getsize(out) // 1024} KB")
print(f"music: {total / 1e6:.1f} MB")
json.dump(man, open(MANIFEST, "w"), indent=2, ensure_ascii=False); open(MANIFEST, "a").write("\n")
