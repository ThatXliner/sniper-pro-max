"""Makes every sound of the potato cannon, the paintball gun and the firework from nothing but noise and sine waves, so it needs no recordings
and nothing from assets-src.
Run: uv run --with numpy --with scipy python tools/audio/silly.py [names to write, all when left out]"""
import json, subprocess, sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; OUT = "public/audio/"; CUES = "src/engine/cues.json"; ONLY = tuple(sys.argv[1:]); made = []; rng = np.random.default_rng(11)

def T(L): return np.arange(int(L * SR)) / SR
def dec(L, t): return np.exp(-T(L) / t)
def flt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, "highpass", fs=SR, output="sos"), x)
    if hi: x = sosfilt(butter(o, hi, "lowpass", fs=SR, output="sos"), x)
    return x
def pk(x, p=1.0): return x * p / (np.abs(x).max() + 1e-9)
def noise(L, lo=None, hi=None): return pk(flt(rng.normal(size=int(L * SR)), lo, hi))
def sine(f0, f1, L, slide, t): f = f1 + (f0 - f1) * np.exp(-T(L) / slide); return np.sin(2 * np.pi * np.cumsum(f) / SR) * dec(L, t)
def ring(L, parts): return sum(a * np.sin(2 * np.pi * f * T(L) + i) * dec(L, t) for i, (f, a, t) in enumerate(parts))
def env(L, pts): return np.interp(T(L), *zip(*pts))
def mix(L, *parts):
    o = np.zeros(int(L * SR))
    for x, at, g in parts: s = int(at * SR); m = min(len(x), len(o) - s); o[s:s + max(0, m)] += x[:max(0, m)] * g
    return o
def room(x, L, t, lo, hi, wet):
    """the same sound in a space, a little different in each ear"""
    ears = [];
    for _ in range(2): i = rng.normal(size=int(L * SR)) * dec(L, t); i = flt(i, lo, hi); i[:int(.009 * SR)] *= .15; i /= np.sqrt((i ** 2).sum()); y = fftconvolve(x, i) * wet; y[:len(x)] += x; ears.append(y)
    return np.stack(ears, 1)
def out(name, x, level, br=96):
    """levelled by the loudest 50 ms, like the cues in build.py"""
    made.append(name)
    if ONLY and not name.startswith(ONLY): return
    if x.ndim == 1: x = np.stack([x, x], 1)
    x = x.copy(); n, m = int(.0005 * SR), int(.04 * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 2; w = int(.05 * SR)
    x *= 10 ** (level / 20) / (np.sqrt(np.convolve((x ** 2).mean(1), np.ones(w) / w, "same").max()) + 1e-9); p = np.abs(x).max()
    if p > .89: x = np.tanh(x / p * 2) / np.tanh(2) * .89
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libopus", "-b:a", f"{br}k", f"{OUT}{name}.webm"], input=x.astype(np.float32).tobytes(), check=True)
    print(name, round(len(x) / SR, 2), "s")

# ---- potato cannon. A metre of pipe shut at one end sings at about 86 Hz and three and five times that; the pop is the potato letting go of it
pipe = ring(.7, ((86, 1, .13), (258, .55, .07), (430, .3, .045), (602, .14, .03)))
out("shot_potato", room(mix(.8, (pk(pipe), .004, .9), (sine(210, 62, .5, .03, .11), 0, .9), (noise(.35, 120, 900) * dec(.35, .06), .002, .55), (noise(.05, 700, 3200) * dec(.05, .009), 0, .3), (noise(.5, 500, 2600) * env(.5, ((0, 0), (.03, 1), (.5, 0))) ** 2, .02, .09)), .7, .13, 90, 1800, .5), -9)
def wet(L, k):
    """something soft bursting: short gulps of noise, each a bit higher than the last"""
    o = np.zeros(int(L * SR))
    for i in range(k): at, w = rng.uniform(0, L * .45) if i else 0, rng.uniform(.018, .05); f = rng.uniform(300, 1500); g = noise(w, f * .7, f * 1.6) * np.hanning(int(w * SR)); s = int(at * SR); o[s:s + len(g)] += g[:len(o) - s] * (1 if i == 0 else rng.uniform(.2, .6))
    return pk(o)
for i in (1, 2): out(f"potato_hit{i}", room(mix(.5, (sine(170, 58, .25, .02, .05), 0, .9), (noise(.12, 90, 1100) * dec(.12, .025), 0, .8), (wet(.38, 13), .004, .75), (noise(.3, 1500, 5000) * dec(.3, .05), .01, .1)), .4, .08, 150, 2500, .25), -12.5)
rub = noise(.36, 260, 1300) * (.55 + .45 * np.sin(2 * np.pi * np.cumsum(np.linspace(38, 70, int(.36 * SR))) / SR)) * env(.36, ((0, 0), (.08, .7), (.3, 1), (.36, 0)))
out("potato_in", mix(.75, (rub, 0, .5), (sine(620, 880, .3, .1, .4) * env(.3, ((0, 0), (.1, 1), (.3, 0))) * (.6 + .4 * np.sin(2 * np.pi * 61 * T(.3))), .05, .1), (pk(pipe)[:int(.3 * SR)], .37, .8), (noise(.05, 200, 1500) * dec(.05, .012), .37, .5)), -20, 80)
out("hairspray", mix(.55, (noise(.5, 2600, 11000) * env(.5, ((0, 0), (.02, 1), (.4, .85), (.44, .1), (.5, 0))), .02, .8), (noise(.5, 500, 1500) * env(.5, ((0, 0), (.03, 1), (.4, .7), (.5, 0))), .02, .12), (ring(.03, ((2300, 1, .004), (3900, .6, .003))), 0, .5)), -25, 80)
snap = lambda f, t=.006: pk(mix(.06, (ring(.06, ((f, 1, t), (f * 1.62, .7, t * .7), (f * 2.7, .4, t * .5))), 0, 1), (noise(.012, 2000, 12000) * dec(.012, .0025), 0, .7)))
out("igniter", mix(.24, (snap(2100), 0, .5), (snap(3100, .009), .09, 1), (noise(.02, 4000, 14000) * dec(.02, .004), .094, .4)), -22, 80)

# ---- paintball gun: a cough of gas, the bolt slapping home behind it
for i, k in ((1, 1), (2, 1.05), (3, .95)): out(f"shot_paint{i}", room(mix(.3, (noise(.14, 700 * k, 5200) * dec(.14, .021), 0, .8), (sine(420 * k, 150 * k, .1, .012, .024), 0, .75), (ring(.08, ((980 * k, 1, .012), (1710 * k, .5, .008))), .001, .28), (snap(1450 * k, .008), .034, .33)), .22, .035, 300, 5000, .16), -15.5, 80)
for i in (1, 2, 3): out(f"paint_hit{i}", mix(.26, (sine(520 + 60 * i, 170, .08, .01, .018), 0, .8), (noise(.03, 500, 4000) * dec(.03, .006), 0, .7), (wet(.2, 6), .003, .7)), -16, 80)
out("lid_open", mix(.2, (snap(1300, .01), 0, 1), (noise(.1, 900, 3000) * env(.1, ((0, 0), (.05, .4), (.1, 0))), .02, .25), (snap(900, .012), .1, .5)), -22, 80)
out("lid_close", mix(.2, (snap(760, .014), 0, 1), (sine(260, 190, .08, .02, .02), 0, .6), (snap(1500, .008), .022, .6)), -20, 80)
pour = np.zeros(int(.72 * SR))
for at in np.sort(rng.beta(1.6, 1.8, 150)) * .62: f = rng.uniform(1500, 3400); b = ring(.03, ((f, 1, .0035), (f * 1.9, .4, .002), (420, .5, .008))) * rng.uniform(.25, 1); s = int(at * SR); pour[s:s + len(b)] += b[:len(pour) - s]
out("paint_pour", pour, -22, 80)

# ---- firework: a fuse catching, a whistle that climbs as it goes, a bang and then the crackle
fizz = noise(.9, 1800, 12000) * (.6 + .4 * flt(np.sign(rng.normal(size=int(.9 * SR))), None, 60) / .06).clip(0, 1.6)
out("shot_firework", room(mix(.95, (noise(.8, 400, 6500) * env(.8, ((0, 0), (.03, 1), (.16, .55), (.8, 0))) ** 1.3, 0, .8), (sine(190, 70, .2, .03, .05), 0, .6), (pk(fizz) * env(.9, ((0, .2), (.05, 1), (.9, 0))), 0, .3)), .3, .06, 300, 5000, .2), -14.5)
L = 1.6; f = env(L, ((0, 1500), (.25, 2300), (1.0, 3150), (1.6, 3500))) * (1 + .018 * np.sin(2 * np.pi * 13 * T(L)) + .012 * flt(rng.normal(size=int(L * SR)), None, 40) * 12); ph = 2 * np.pi * np.cumsum(f) / SR
out("whistle", (np.sin(ph) + .3 * np.sin(2 * ph) + .12 * np.sin(3 * ph) + .22 * noise(L, 2000, 8000)) * env(L, ((0, 0), (.12, .8), (.5, 1), (1.45, .6), (1.6, 0))) * (.85 + .15 * np.sin(2 * np.pi * 27 * T(L))), -21, 80)
crackle = np.zeros(int(1.5 * SR))
for at in .22 + rng.beta(1.5, 2.4, 90) * 1.15: b = noise(.018, 1800, 13000) * dec(.018, .0028) * rng.uniform(.2, 1); s = int(at * SR); crackle[s:s + len(b)] += b[:len(crackle) - s]
out("firework_burst", room(mix(1.6, (sine(150, 44, .6, .04, .15), 0, 1), (noise(.6, 60, 1500) * dec(.6, .09), 0, .9), (noise(.06, 900, 9000) * dec(.06, .012), 0, .6), (pk(crackle), 0, .5)), 1.1, .22, 120, 4500, .4), -8.5, 112)
out("rocket_in", mix(.42, (noise(.24, 1200, 5000) * env(.24, ((0, 0), (.1, .7), (.24, 0))), 0, .3), (ring(.22, ((2650, 1, .05), (4130, .5, .03), (6900, .25, .015))), .2, .35), (snap(700, .012), .2, .5)), -22, 80)
out("lighter", mix(.7, (noise(.05, 2500, 12000) * dec(.05, .014), 0, .9), (snap(2700, .005), .004, .5), (noise(.16, 200, 1200) * env(.16, ((0, 0), (.03, 1), (.16, 0))), .06, .4), (pk(fizz)[:int(.5 * SR)] * env(.5, ((0, 0), (.1, 1), (.42, .7), (.5, 0))), .17, .42)), -23, 80)

names = sorted(set(json.load(open(CUES))) | set(made)); open(CUES, "w").write(json.dumps(names) + "\n")
