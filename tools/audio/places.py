"""Cuts the positional ambience loops (public/audio/place_*.webm) out of the recordings pinned in places.json.
Run: uv run --with numpy --with scipy python tools/audio/places.py [names]
Each source is downloaded once into assets-src/places and checked against its sha256 (filled in on the first fetch)."""
import subprocess, os, sys, json, hashlib, urllib.request, numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; RAW = "assets-src/places/"; OUT = "public/audio/"; TARGET = -24.0; CEIL = -2.0; MANIFEST = os.path.join(os.path.dirname(__file__), "places.json")
os.makedirs(RAW, exist_ok=True); man = json.load(open(MANIFEST)); only = sys.argv[1:]

def fetch(name, m):
    path = f"{RAW}{name}.mp3"
    if not os.path.exists(path):
        open(path, "wb").write(urllib.request.urlopen(urllib.request.Request(m["url"], headers={"User-Agent": "game-asset-fetch/1.0"}), timeout=120).read())
    h = hashlib.sha256(open(path, "rb").read()).hexdigest()
    if not m["sha256"]: m["sha256"] = h
    elif m["sha256"] != h: raise SystemExit(f"{name}: {path} changed (sha256 {h})")
    return path

def load(path):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)

def loop(x, start, length, xfade):
    """Joins the tail onto the head. The join point is the best-correlated one within half a second, so a hum keeps its phase."""
    a, L, X = int(start * SR), int(length * SR), int(xfade * SR); s = x[a:a + L + X + SR // 2]; head = s[:X]; best, at = -2, L
    for e in range(L - SR // 4, min(L + SR // 4, len(s) - X), 24):
        t = s[e:e + X]; c = float(head @ t) / (np.linalg.norm(head) * np.linalg.norm(t) + 1e-12)
        if c > best: best, at = c, e
    t = np.linspace(0, np.pi / 2, X); body = s[:at].copy(); body[:X] = head * np.sin(t) + s[at:at + X] * np.cos(t); return body

def lufs(x):
    p = subprocess.run(["ffmpeg", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(p.split("Summary:")[-1].split("I:")[1].split("LUFS")[0])

for name, m in man.items():
    path = fetch(name, m)
    if only and name not in only: continue
    x = loop(load(path), m["start"], m["len"], m["xfade"]); x = sosfilt(butter(2, 35, "highpass", fs=SR, output="sos"), x)
    g = 10 ** ((TARGET - lufs(x)) / 20); peak = np.abs(x).max() * g; cap = 10 ** (CEIL / 20)
    if peak > cap: g *= cap / peak
    x = x * g; got = lufs(x)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "48k", f"{OUT}place_{name}.webm"], input=x.astype(np.float32).tobytes(), check=True)
    print(f"place_{name}: {len(x) / SR:.1f}s {got:.1f} LUFS peak {20 * np.log10(np.abs(x).max()):.1f} dBFS {os.path.getsize(f'{OUT}place_{name}.webm') // 1024} KB")
json.dump(man, open(MANIFEST, "w"), indent=2); open(MANIFEST, "a").write("\n")
