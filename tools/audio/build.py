"""Mixes the game's sound cues out of CC0 recordings (assets-src) plus a little synthesis.
Run: uv run --with numpy --with scipy python tools/audio/build.py [names to write, all when left out]"""
import subprocess, glob, os, re, sys, json, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR = 48000; SRC = "assets-src/"; OUT = "public/audio/"; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(4)
GUN = SRC + "guns/Prepared SFX Library/"; BFH = glob.glob(SRC + "oga/75-cc0*/**/bfh1_hit_01.ogg", recursive=True)[0].replace("bfh1_hit_01.ogg", ""); UI = os.path.dirname(glob.glob(SRC + "oga/interface-sounds/**/toggle_001.ogg", recursive=True)[0]) + "/"
RL = SRC + "oga/gun-reload-sounds/"; FAN = os.path.dirname(glob.glob(SRC + "oga/fantozzis*/**/*StoneL1.flac", recursive=True)[0]) + "/"

def load(f, a=0, d=None, ch=2):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
    s = int(a * SR); x = x[s:s + int(d * SR)] if d else x[s:]; return x.copy()
def flt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, "highpass", fs=SR, output="sos"), x, axis=0)
    if hi: x = sosfilt(butter(o, hi, "lowpass", fs=SR, output="sos"), x, axis=0)
    return x
def pitch(x, k): n = int(len(x) / k); i = np.linspace(0, len(x) - 1.001, n); a = i.astype(int); f = (i - a)[:, None]; return x[a] * (1 - f) + x[np.minimum(a + 1, len(x) - 1)] * f
def pk(x, p=1.0): return x * (p / (np.abs(x).max() + 1e-9))
def fade(x, i=.001, o=.03): n, m = int(i * SR), int(o * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 2; return x
def decay(n, t): return np.exp(-np.arange(n) / SR / t)[:, None]
def mix(L, *parts):
    n = int(L * SR); o = np.zeros((n, 2))
    for x, at, g in parts:
        x = x if x.shape[1] == 2 else np.repeat(x, 2, 1); s = int(at * SR); m = min(len(x), n - s)
        if m > 0: o[s:s + m] += x[:m] * g
    return o
def ir(L, t, lo, hi, taps=()):
    n = int(L * SR); x = rng.normal(size=(n, 2)) * decay(n, t); x = flt(x, lo, hi); x = x / np.sqrt((x ** 2).sum(0)); x[:int(.012 * SR)] *= .2
    for at, g, pan in taps: i = int(at * SR); x[i:i + 60] += np.hanning(60)[:, None] * g * np.array([1 - pan, 1 + pan])
    return x
STREET = ir(1.9, .34, 160, 5200, [(.062, .10, -.7), (.094, .085, .8), (.171, .06, -.4), (.262, .045, .6)])
FAR = ir(2.6, .62, 90, 1500, [(.11, .06, -.5), (.23, .05, .5)])
def wet(x, i, w, dry=1.0): y = fftconvolve(x, i, axes=0); o = np.zeros_like(y); o[:len(x)] = x * dry; return o + y * w
def sub(f0, f1, L, t): n = int(L * SR); f = f1 + (f0 - f1) * np.exp(-np.arange(n) / SR / .035); return (np.sin(2 * np.pi * np.cumsum(f) / SR)[:, None] * decay(n, t)).repeat(2, 1)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def bell(f, L, t, parts=((1, 1), (2.76, .5), (5.4, .22), (8.9, .08))): n = int(L * SR); T = np.arange(n) / SR; return sum(a * np.sin(2 * np.pi * f * r * T) * np.exp(-T / (t / r ** .55)) for r, a in parts)[:, None].repeat(2, 1)
def noise(L, lo, hi): return flt(rng.normal(size=(int(L * SR), 2)), lo, hi)
head = lambda z: z[max(0, int(np.argmax(np.abs(z).max(1) > .3 * np.abs(z).max())) - 24):]
def limit(x, ceil, look=.0015, rel=.02):
    """a peak limiter: the gain comes down just ahead of a peak and back up over `rel`, so a crack keeps its edge where tanh would round it into a plateau"""
    n = int(look * SR); r = np.maximum(0, 1 - ceil / (np.abs(x).max(1) + 1e-12)); k = np.arange(len(r)) / (rel * SR)
    r = np.exp(np.maximum.accumulate(np.log(r + 1e-12) + k) - k)  # held, then let go exponentially
    r = np.convolve(np.pad(r, (0, 2 * n)), np.hanning(2 * n + 1) / np.hanning(2 * n + 1).sum(), "same")[n:n + len(x)]  # and eased in a little early
    return x * (1 - np.maximum(r, 1 - ceil / (np.abs(x).max(1) + 1e-12)))[:, None]
def let_go(x, t, hold=.06):
    """x let go over t seconds once `hold` is past, or left as it is when t is None. The near takes were recorded outdoors and carry their own echo, so a gun that shouldn't ring has to be cut short"""
    return x if t is None else x * np.exp(-np.maximum(0, np.arange(len(x)) / SR - hold) / t)[:, None]
def street(x, ir, w, lo=150):
    """x with the street answering only what's above lo. Fed a shot's thump, the tail swells into a boom 100-200 ms late that buries the shot"""
    y = wet(flt(x, lo) if lo else x, ir, w, 0); y[:len(x)] += x; return y
def loudness(x):
    """EBU R128 integrated and loudest momentary (400 ms) loudness, as ffmpeg measures them"""
    p = subprocess.run(["ffmpeg", "-nostats", "-v", "verbose", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(p.split("I:")[-1].split("LUFS")[0]), max(float(m) for m in re.findall(r"M:\s*(-?[\d.]+)", p))

# The hit feedback files are checked-in recordings (WAV).
meta = dict.fromkeys(("mark", "kill", "ding"), "recording"); ONLY = tuple(sys.argv[1:])
def out(name, x, lufs, br=112, i=.0004, o=.05, peak=.89, limited=False):
    """short cues are levelled by their loudest 50 ms, which is what the ear judges them by.
    Gunshots aren't (limited=True): a shot's loudest 50 ms pushed to -6 under a -1 dB ceiling keeps 5 dB of crest, which only a clipped bass sine has, so the crack went first and the thump was all that was left.
    They're levelled by their loudest 400 ms as EBU R128 weighs it (lufs is that momentary loudness), with the peaks limited rather than clipped"""
    if ONLY and not name.startswith(ONLY): meta[name] = "kept"; return
    x = fade(x, i, o)
    if limited:
        for _ in range(6): x = limit(x * 10 ** ((lufs - loudness(x)[1]) / 20), peak * .92)  # each pass makes up what the limiter took; the .92 is room for Opus, which overshoots a hard-limited crack
        for _ in range(6):  # a short, dry shot takes a few more
            if abs(lufs - loudness(x)[1]) < .3: break
            x = limit(x * 10 ** ((lufs - loudness(x)[1]) / 20), peak * .92)
    else:
        w = int(.05 * SR); e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(w) / w, "same").max()); x = x * (10 ** (lufs / 20) / (e + 1e-9))
        p = np.abs(x).max()
        if p > peak: x = np.tanh(x / peak * 1.0) * peak if p < peak * 3 else np.tanh(x / p * 2.2) * peak
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libopus", "-b:a", f"{br}k", f"{OUT}{name}.webm"], input=x.astype(np.float32).tobytes(), check=True)
    meta[name] = [round(len(x) / SR, 2), round(20 * np.log10(np.abs(x).max()), 1)]

def presence(x, lift, hold, gone, lo=2000, hi=5000):
    """x with its lo-hi band up `lift` dB for its first `hold` s, eased back out by `gone`, so the start of a shot gets clearer and its tail keeps its colour"""
    t = np.arange(len(x)) / SR; w = np.clip((gone - t) / (gone - hold), 0, 1); w = (.5 - .5 * np.cos(np.pi * w))[:, None]
    return x + flt(x, lo, hi) * (10 ** (lift / 20) - 1) * w
def snap(x, L, t, lo=1800, hi=14000):
    """the first L s of a near take, its top only, with the energy a noise burst of that shape would have. A synthetic burst used to be the snap; its noise is still drawn, so every later cue's stays the same"""
    z = flt(head(x), lo, hi)[:int(L * SR)] * decay(int(L * SR), t); was = pk(noise(L, lo, hi) * decay(int(L * SR), t))
    return z * np.sqrt((was ** 2).sum() / (z ** 2).sum())
def shot(name, body, crack, k, low, L=2.5, thump=(130, 42), tail=.5, lufs=-7.5, tone=1.0, dr=2.2, lift=6):
    """body: the take from mid distance, pitched by k and driven for weight, its first 30 ms a little clearer. crack: the take beside the shooter, pitched with it, only its top, and its own first 20 ms for the snap.
    The weight is the thump, the drive on the sum and the whole street answering: thin those out and the gun sounds like somebody else's, down the road"""
    b = presence(drive(pk(flt(pitch(body, k), 45)), dr), lift, .03, .08); cp = pitch(crack, k * 1.04); c = pk(flt(cp, 900))
    dry = mix(1.3, (b * decay(len(b), .22), 0, .8), (c * decay(len(c), .07), 0, .55 * tone), (snap(cp, .02, .0035), (len(cp) - len(head(cp))) / SR, .5 * tone), (sub(*thump, .5, .11), .002, .95 * low))
    out(name, wet(drive(dry, 1.5), STREET, tail), lufs)
g = lambda p, a, d=1.4: load(GUN + p, a, d)
shot("shot_heavy", g("Tikka/W_24P.wav", .745), g("Tikka/W_29P.wav", .565), .88, 1.0, tail=.62, lufs=-6.5)
shot("shot_light", g("Savage 10 .300 Blackout/T_17P.wav", .855), g("Savage 10 .300 Blackout/T_27P.wav", .945), 1.08, .45, thump=(170, 62), tail=.32, lufs=-9.5, dr=1.6)
shot("shot_wood", g("Mosin Nagant/M_26P.wav", 1.135), g("Mosin Nagant/M_21P.wav", 1.025), .96, .85, tail=.6, lufs=-7)
shot("shot_semi", g("AR-15/D_24P.wav", .545), g("AR-15/D_32P.wav", .695), .97, .6, thump=(150, 55), tail=.4, lufs=-8)
shot("shot_fifty", g("1917/B_16P.wav", .595), g("Arisaka/E_25P.wav", .519), .66, 1.5, thump=(105, 31), tail=.85, lufs=-5.5, dr=3)
shot("shot_pistol", g("Walther PPQ/X_31P.wav", 1.075), g("Walther PPQ/X_39P.wav", 1.405), 1.02, .4, thump=(180, 70), tail=.28, lufs=-10, dr=1.5)
for i, (p, a) in enumerate((("SKS/U_19P.wav", 2.605), ("Marlin 336/I_17P.wav", .595), ("Mosin Nagant/M_26P.wav", 6.095))): out(f"far{i + 1}", wet(flt(pk(g(p, a, .9)), 80, 1100), FAR, .9, .35), -20, 64)

# handling
ar, gr, sc = load(RL + "assaultriflereload1_0.wav"), load(RL + "gunreload1.wav"), load(RL + "shotguncock_0.wav"); cl = load(SRC + "oga/gun-reload-sound-effects/clipload1.wav"); sb = load(SRC + "oga/gun-reload-sound-effects/singlebullet1.wav")
S = lambda x, a, d: x[int(a * SR):int((a + d) * SR)]
half = len(sc) // 2; a, b = pk(sc[:int(.21 * SR)]), pk(sc[int(.19 * SR):])
room = ir(.35, .06, 300, 6000)
out("bolt_open", wet(mix(.32, (a, .0, .9), (pk(S(ar, 1.19, .1)), .05, .35), (flt(noise(.09, 1500, 7000), 1500) * .1, .05, .5)), room, .12), -17)
out("bolt_close", wet(mix(.34, (b, .0, .95), (pk(S(ar, 1.26, .2)), .085, .8), (sub(210, 90, .06, .02), .085, .25)), room, .12), -15.5)
out("mag_out", wet(mix(.4, (pk(S(gr, .11, .25)), 0, .8), (pk(cl), .05, .3)), room, .1), -19)
out("mag_in", wet(mix(.45, (pk(cl), 0, .7), (pk(S(gr, 1.26, .3)), .09, .95), (sub(180, 80, .07, .025), .09, .35)), room, .1), -16)
out("dry", wet(mix(.15, (pk(sb), -0 + 0, .9)), room, .05), -22)
out("draw", mix(.4, (pk(S(ar, 1.03, .3)), .06, .5), (flt(pk(load(SRC + "oga/swishes-sound-pack/swishes/swish-9.wav")), None, 2500), 0, .6)), -22)
out("scope_in", mix(.16, (flt(pk(load(SRC + "oga/swishes-sound-pack/swishes/swish-3.wav")), 200, 2600), 0, .8), (pk(load(UI + "switch_002.ogg")), .05, .2)), -27)
out("scope_out", mix(.14, (flt(pk(load(SRC + "oga/swishes-sound-pack/swishes/swish-11.wav")), 200, 2000), 0, .8)), -30)
out("zoom", mix(.08, (pk(load(UI + "tick_001.ogg")), 0, 1)), -28)
br = load(SRC + "foley/brass.mp3")
for i, t in enumerate((.05, 2.32, 4.08, 7.61, 9.93)): out(f"brass{i + 1}", flt(pk(S(br, t, .75)), 900), -28, 64)

# grenade countdown tick
def anvil_sample():
    path = f"{SRC}hits/anvil.mp3"
    if not os.path.exists(path):
        os.makedirs(f"{SRC}hits", exist_ok=True)
        subprocess.run(["curl", "-sfA", "asset-fetch", "-o", path, "https://cdn.freesound.org/previews/270/270589_3094998-hq.mp3"], check=True)
    sample = load(path)
    envelope = np.abs(sample).max(1)
    return sample[max(0, int(np.argmax(envelope > .25 * envelope.max())) - 48):]
anvil = flt(pitch(anvil_sample(), .72), 1500)[:int(.1 * SR)]
out("tick", mix(.16, (pk(anvil) * decay(len(anvil), .04), 0, .75), (pk(noise(.004, 3000, 12000)), 0, .4)), -17)
NOTE = lambda s: 293.66 * 2 ** (s / 12)

# world
for n, src in dict(stone=("rock_hit_01", "rock_breaking_02", "rock_falling_02"), wood=("wood_hit_01", "wood_hit_02", "wood_hit_03"), metal=("metal_hit_02", "metal_hit_05", "metal_hit_06"), tile=("rock_breaking_01", "glass_hit_01", "rock_breaking_03")).items():
    for i, f in enumerate(src): x = load(f"{BFH}bfh1_{f}.ogg")[:int(.55 * SR)]; out(f"hit_{n}{i + 1}", mix(.55, (pk(x) * decay(len(x), .16), 0, .8), (pk(noise(.012, 900, 9000)), 0, .5), (sub(240, 90, .05, .015), 0, .3)), -17, 72)
sand = [load(FAN + f"Fantozzi-Sand{s}.flac") for s in ("L1", "R1", "L2", "R2")]; stone = [load(FAN + f"Fantozzi-Stone{s}.flac") for s in ("L1", "R1", "L2", "R2", "L3", "R3")]
for i in range(3): out(f"hit_sand{i + 1}", mix(.3, (pk(sand[i]), 0, .8), (pk(noise(.04, 200, 2600)) * decay(int(.04 * SR), .012), 0, .6)), -20, 64); out(f"hit_cloth{i + 1}", flt(pk(sand[i]), 200, 1800)[:int(.2 * SR)], -26, 64)
for i, s in enumerate(stone): f = load(SRC + f"foley/step{i + 1}.mp3"); out(f"step{i + 1}", flt(mix(.4, (pk(s), 0, .8), (flt(pk(f), None, 5000), 0, .35)), 70, 7500), -26, 64)
sw = lambda i: pk(load(SRC + f"oga/swishes-sound-pack/swishes/swish-{i}.wav"))
for i, (s, k) in enumerate(((3, .62), (7, .7), (9, .8), (5, .66))): x = pitch(sw(s), k); out(f"whiz{i + 1}", wet(mix(.5, (flt(x, 500, 7000), .012, .9), (pk(noise(.006, 2500, 14000)), .01, .75)), STREET, .1), -15, 72)
wind = load(glob.glob(SRC + "oga/wind-whoosh-loop/*loop.ogg")[0])
n = int(.95 * SR); env = np.interp(np.arange(n) / SR, [0, .03, .2, .95], [0, 1, .7, 0])[:, None]; out("slide", mix(1, (flt(noise(.95, 250, 3400), 250) * env * .12, 0, 1), (pk(pitch(wind[:n * 2], 1.5)[:n]) * env, 0, .25), *[(pk(sand[i % 4]), .02 + i * .11, .4 * (1 - i / 9)) for i in range(7)]), -22)
cloth = load(SRC + "foley/cloth.mp3"); c1, c2 = pk(S(cloth, 4.6, .5)), pk(S(cloth, 8.75, .5))
[out(f"rustle{i + 1}", flt(pk(S(cloth, t, .24)), 260, 5200), -33, 64, i=.03, o=.12) for i, t in enumerate((4.6, 4.75, 8.75, 8.9))]
out("jump", mix(.35, (flt(c1, 150, 4000), 0, .7), (pk(stone[0]), 0, .35)), -26, 64); out("land", mix(.4, (drive(sub(120, 55, .16, .05), 2), 0, .6), (pk(stone[1]), 0, .7), (pk(stone[4]), .035, .5), (flt(c2, 150, 4000), .01, .3)), -20, 72)
out("dive", mix(.6, (flt(pitch(sw(7), .42), 120, 3000), 0, .8), (flt(c2, 150, 4000), .05, .5)), -21, 72); out("mantle", mix(.45, (flt(c1, 150, 4200), 0, .7), (pk(stone[2]), .06, .5), (pk(stone[3]), .22, .5)), -23, 72)
out("hook_shoot", wet(mix(.5, (pk(load(f"{BFH}bfh1_metal_hit_03.ogg"))[:int(.2 * SR)], 0, .4), (drive(sub(420, 120, .12, .04), 2), 0, .5), (flt(pitch(sw(9), .5), 600, 9000), .01, .8)), room, .2), -17)
out("hook_bite", wet(mix(.5, (pk(load(f"{BFH}bfh1_metal_hit_06.ogg"))[:int(.35 * SR)], 0, .8), (pk(load(f"{BFH}bfh1_rock_hit_01.ogg"))[:int(.3 * SR)], .004, .6)), STREET, .12), -16)
T = np.arange(int(.5 * SR)) / SR; out("blink", wet(mix(.7, (flt(noise(.32, 500, 9000)[::-1] * decay(int(.32 * SR), .09)[::-1], 500) * .3, 0, .8), ((np.sin(2 * np.pi * np.cumsum(260 + 900 * np.exp(-T * 9)) / SR) * np.exp(-T / .11))[:, None].repeat(2, 1), .05, .45), (sub(170, 48, .3, .09), .06, .7), (bell(1760, .4, .1), .06, .12)), STREET, .3), -17)
# powers: a sonar ping with a long tail
T = np.arange(int(1.6 * SR)) / SR; ping = (np.sin(2 * np.pi * (1180 * T + 30 * np.exp(-T * 14))) * np.exp(-T / .34) * (1 - np.exp(-T * 400)))[:, None].repeat(2, 1); out("power_pulse", wet(mix(1.9, (ping, 0, .7), (bell(590, 1.2, .3), 0, .3), (sub(210, 60, .4, .12), 0, .8), (flt(noise(.7, 900, 5000) * decay(int(.7 * SR), .16), 900), .02, .10)), FAR, .8), -18, o=.4)
out("smoke_pop", wet(mix(2.6, (drive(sub(200, 60, .2, .06), 2), 0, .8), (pk(load(f"{BFH}bfh1_metal_falling_02.ogg"))[:int(.4 * SR)], 0, .3), (noise(2.5, 1800, 9000) * np.interp(np.arange(int(2.5 * SR)) / SR, [0, .04, .5, 2.5], [0, 1, .5, 0])[:, None] * .1, .02, 1)), STREET, .15), -17, o=.4)
out("throw", flt(pitch(sw(4), .55), 150, 3500), -24, 64)
out("hurt", mix(.35, (drive(sub(150, 50, .22, .06), 3), 0, .9), (flt(pk(load(f"{BFH}bfh1_hit_05.ogg"))[:int(.2 * SR)], None, 2200), 0, .7)), -15, 72); out("die", wet(mix(1.6, (drive(sub(110, 28, 1.2, .35), 2), 0, .9), (flt(pk(load(f"{BFH}bfh1_falling_03.ogg"))[:int(.7 * SR)], None, 1800), .05, .6)), FAR, .3), -14, o=.4)
fb = pk(load(f"{BFH}bfh1_falling_02.ogg"))[:int(.7 * SR)]; out("bodyfall", flt(fb, 60, 3500), -24, 64)
out("glint", mix(.9, (bell(2637, .9, .3, ((1, 1), (1.5, .4), (2.01, .3))) * np.interp(np.arange(int(.9 * SR)) / SR, [0, .05, .9], [0, 1, .3])[:, None], 0, 1)), -27, 64)
out("ui_hover", mix(.06, (pk(load(UI + "tick_004.ogg")), 0, 1)), -33, 64); out("ui_click", mix(.2, (pk(S(ar, 1.19, .08)), 0, .6), (bell(880, .15, .04), 0, .25)), -24, 64); out("ready", mix(.3, (bell(1318.5, .3, .07), 0, .6), (bell(1760, .3, .08), .06, .5)), -29, 64)
for n, seq in (("win", (0, 4, 7, 12, 16)), ("lose", (0, 3, 7, 5, 0))): out(n, wet(mix(3, *[(bell(NOTE(s), 1.8, .6, ((1, 1), (2, .5), (3, .25))), i * .13, .35) for i, s in enumerate(seq)], (drive(sub(90, 40, 1, .3), 2), 0, .5)), FAR, .4), -16, o=.6)

# beds: wind plus a far-off firefight built from the same recordings
def bed(name, L, base, hi, shots, seed):
    r = np.random.default_rng(seed); n = int((L + 3) * SR); w = np.tile(flt(wind, 60, hi), (int(n / len(wind)) + 2, 1)); wl = len(wind)
    x = np.zeros((n, 2)); hop = wl // 2; win = np.sin(np.linspace(0, np.pi, wl))[:, None] ** 2
    for k in range(0, n - wl, hop): x[k:k + wl] += pitch(np.tile(flt(wind, 60, hi), (2, 1)), r.uniform(.6, 1.0))[:wl] * win * r.uniform(.5, 1.1)
    x = pk(x) * base + flt(r.normal(size=(n, 2)), 50, 260) * .05
    src = [wet(flt(pk(g(p, a, .7)), 90, 900), FAR, 1.0, .15) for p, a in (("SKS/U_19P.wav", 2.605), ("Marlin 336/I_17P.wav", .595), ("Mosin Nagant/M_26P.wav", 1.135))]
    for _ in range(shots):
        s = src[r.integers(3)] * r.uniform(.05, .22) * np.array([r.uniform(.4, 1), r.uniform(.4, 1)]); at = r.integers(0, n - 4 * SR)
        for b in range(r.integers(1, 5)): q = at + int(b * r.uniform(.1, .16) * SR); m = min(len(s), n - q); x[q:q + m] += s[:m]
    c = 3 * SR; e = np.linspace(0, np.pi / 2, c)[:, None]; y = x[:int(L * SR)].copy(); y[:c] = x[:c] * np.sin(e) + x[int(L * SR):int(L * SR) + c] * np.cos(e); return y
def raw(name, x, lufs, br):
    if ONLY and not name.startswith(ONLY): meta[name] = "kept"; return
    i = loudness(x)[0]; x = np.tanh(x * 10 ** ((lufs - i) / 20))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libopus", "-b:a", f"{br}k", f"{OUT}{name}.webm"], input=x.astype(np.float32).tobytes(), check=True); meta[name] = [round(len(x) / SR, 1), f"{i:.1f}->{lufs} LUFS"]
raw("amb_souk", bed("souk", 28, .5, 2600, 9, 3), -30, 80)
hum = sum(np.sin(2 * np.pi * f * np.arange(28 * SR) / SR + p) * a for f, a, p in ((50, .5, 0), (100, .3, 1), (150, .12, 2), (299.9, .04, 0)))[:, None].repeat(2, 1); raw("amb_annex", bed("annex", 28, .25, 700, 5, 8) + hum * .05, -31, 80)
for n, f in (("music_souk", "Ibn Al-Noor"), ("music_menu", "Desert City"), ("music_annex", "Mesmerize")): raw(n, fade(load(SRC + f"music/{f}.mp3"), .02, 2), -20, 96)
# Blue Hour: evening traffic, crickets on the roofs and a church bell a long way off
def dusk(L=28):
    r = np.random.default_rng(21); n = int(L * SR); T = np.arange(n) / SR; x = bed("rooftops", L, .3, 1200, 5, 21)
    f = np.fft.rfftfreq(n, 1 / SR); hum = np.fft.irfft(np.fft.rfft(r.normal(size=(n, 2)), axis=0) * (np.exp(-((f - 90) / 70) ** 2))[:, None], n, axis=0); x += pk(hum) * .16 * (.75 + .25 * np.sin(2 * np.pi * 2 * T / L))[:, None]
    for hz, rate, pan, a, ph in ((4310, 2.5, .25, .013, 0), (4680, 3.25, .8, .009, .3), (3970, 1.75, .55, .007, .6)):
        chirp = (np.sin(np.pi * np.clip(((T * rate + ph) % 1) / .34, 0, 1)) ** 2) * (.5 + .5 * np.sin(2 * np.pi * 34 * T)) * (.6 + .4 * np.sin(2 * np.pi * (1 + int(ph * 5)) * T / L + ph * 9)); x += (np.sin(2 * np.pi * hz * T) * chirp * a)[:, None] * np.array([1 - pan, pan]) * 2
    b = flt(wet(bell(311, 5, 1.6, ((1, 1), (2.0, .45), (2.4, .4), (3.0, .2), (.5, .5))), FAR, .8, .25), None, 1400)
    for at in (9.0, 11.6): i = int(at * SR); x[i:i + len(b)] += pk(b)[:n - i] * .05
    return x
raw("amb_rooftops", dusk(), -30, 80); raw("music_rooftops", fade(load(SRC + "music/Bossa Antigua.mp3"), .02, 2), -20, 96)


# knives, grenades and the suppressor. Added last so the noise every earlier cue is built from stays the same.
GEAR = SRC + "gear/"; T2 = lambda L: np.arange(int(L * SR)) / SR
boom, deb = load(GEAR + "m67.mp3"), load(GEAR + "debris.mp3", .09, 2.6)
rubble = mix(2.4, *[(pk(load(f"{BFH}bfh1_{f}.ogg"))[:int(.6 * SR)], .22 + i * .19, .5 - i * .06) for i, f in enumerate(("rock_falling_02", "rock_breaking_02", "rock_hit_01", "rock_breaking_01", "rock_breaking_03"))])
out("blast", wet(mix(2.6, (drive(pk(boom), 2.4), 0, .8), (drive(sub(95, 24, 1.2, .3), 3), 0, 1.1), (pk(noise(.03, 1500, 12000)), 0, .55), (flt(pk(deb), None, 5200) * decay(len(deb), .5), .01, .55), (rubble, 0, .35)), STREET, .8), -5, o=.5)
out("blast_far", wet(mix(1.6, (flt(pk(boom), None, 900), 0, .8), (sub(80, 28, 1.0, .3), 0, .8)), FAR, 1.0, .5), -13, 80, o=.4)
out("stun", wet(mix(1.4, (drive(pk(pitch(boom, 1.5)), 2.5), 0, .9), (pk(noise(.05, 2500, 15000)) * decay(int(.05 * SR), .015), 0, .8), (sub(160, 50, .4, .1), 0, .5)), STREET, .5), -7, o=.3)
t = T2(3.2); out("ringing", ((np.sin(2 * np.pi * 3150 * t) + .5 * np.sin(2 * np.pi * 3171 * t)) * np.interp(t, [0, .05, 1.2, 3.2], [0, 1, .5, 0]))[:, None].repeat(2, 1), -24, 64, o=.8)
out("pin", wet(mix(.4, (flt(pitch(pk(S(ar, 1.19, .1)), 1.5), 1500), 0, .6), (bell(3300, .3, .05, ((1, 1), (1.7, .6), (2.9, .3))), .07, .35), (flt(pitch(pk(S(ar, 1.26, .15)), 1.35), 900), .12, .5)), room, .08), -21, 64)
for i, f in enumerate(("metal_hit_02", "metal_hit_05")): out(f"nade_bounce{i + 1}", mix(.4, (flt(pitch(pk(load(f"{BFH}bfh1_{f}.ogg"))[:int(.3 * SR)], 1.15), 300, 7000), 0, .6), (sub(260, 120, .06, .02), 0, .5)), -22, 64)
sl, stb, uns = load(GEAR + "slash.mp3", .05), load(GEAR + "stab.mp3", .2), load(GEAR + "unsheathe.mp3", .02, .6)
for i, (s, k) in enumerate(((4, 1.15), (7, 1.0), (9, 1.25))): out(f"knife_swing{i + 1}", mix(.35, (flt(pitch(sw(s), k), 500, 9000), 0, .9), (noise(.16, 2500, 9000) * np.interp(T2(.16), [0, .06, .16], [0, 1, 0])[:, None] * .12, .01, 1)), -20, 64, o=.08)
out("knife_hit1", mix(.6, (pk(sl), 0, .8), (pk(stb), 0, .6), (drive(sub(170, 60, .14, .045), 2), .02, .7)), -11, 80); out("knife_hit2", mix(.6, (pitch(pk(stb), .92), 0, .9), (pitch(pk(sl), 1.12), .015, .6), (drive(sub(150, 55, .14, .045), 2), .02, .7)), -11, 80)
out("knife_draw", mix(.5, (flt(pk(uns), 500), 0, .8), (flt(pk(sw(9)), None, 2500), 0, .25)), -23, 64)
q = g("Savage 10 .300 Blackout/T_17P.wav", .855); q = flt(pk(pitch(q, .95)), 60, 5000) * decay(len(pitch(q, .95)), .06)
out("shot_quiet", wet(mix(.8, (drive(q, 2), 0, .8), (sub(150, 60, .16, .05), 0, .6), (noise(.12, 900, 5200) * decay(int(.12 * SR), .03), .004, .16), (pk(a) * .5, .015, .35)), room, .2), -13.5, 96)
def rapid(name, takes, k, low, thump, lufs, tone=1.0, tail=.2, dr=2.0, rattle=.0, lift=6):
    """Automatic fire: short and tight, because the next shot is already on its way. One cue per take, so held fire never repeats itself. Built like shot(), shorter"""
    for i, (body, crack) in enumerate(takes):
        b = presence(drive(pk(flt(pitch(body, k), 55)), dr), lift, .02, .05); cp = pitch(crack, k * 1.04); c = pk(flt(cp, 1100))
        dry = mix(.8, (b * decay(len(b), .085), 0, .85), (c * decay(len(c), .035), 0, .6 * tone), (snap(cp, .016, .003), (len(cp) - len(head(cp))) / SR, .5 * tone), (sub(*thump, .3, .06), .001, low), (pk(a), .02, rattle))
        out(f"{name}{i + 1}", wet(drive(dry, 1.6), STREET[:int(.9 * SR)], tail)[:int(1.3 * SR)], lufs, o=.3)
AK, AR, PP = (lambda f, at: g(f, at, .7)), lambda f, at: g(f"AR-15/{f}", at, .7), lambda at: g("PPSh/P_30P.wav", at, .5)
rapid("shot_ak", [(AK("AK-47/C_31P.wav", .35), AK("AK-47/C_28P.wav", .605)), (AK("AK-47/C_31P.wav", 4.41), AK("AK-47/C_28P.wav", 3.25)), (AK("AK-47/C_31P.wav", .35), AK("AK-47/C_28P.wav", 6.015))], .94, 1.0, (135, 46), -8, tail=.26, dr=2.6)
rapid("shot_burst", [(AR("D_24P.wav", .54), AR("D_32P.wav", .695)), (AR("D_24P.wav", 3.905), AR("D_32P.wav", 5.64)), (AR("D_32P.wav", .695), AR("D_32P.wav", 5.64))], 1.1, .5, (175, 70), -9.5, tone=1.25, dr=1.7)
rapid("shot_hose", [(PP(.96), PP(4.38)), (PP(4.38), PP(8.235)), (PP(8.235), PP(11.415)), (PP(11.415), PP(.96))], 1.06, .4, (200, 85), -11, tail=.16, dr=1.8, rattle=.14)

# quarry: wind over the rims, cicadas in the cypresses, a chisel somewhere. Everything periodic fits the loop a whole number of times, so the seam is silent.
def cicadas(L, seed):
    r = np.random.default_rng(seed); n = int(L * SR); t = np.arange(n) / SR; y = np.zeros((n, 2))
    for f, pan, swell in ((4300, .15, 2), (4720, .85, 3), (5150, .5, 5)):
        tone = np.fft.irfft(np.fft.rfft(r.normal(size=n)) * np.exp(-((np.fft.rfftfreq(n, 1 / SR) - f) / 330) ** 2), n); rattle = .35 + .65 * np.clip(np.sin(2 * np.pi * round(L * (f / 118)) / L * t), 0, 1)
        y += pk(tone)[:, None] * (rattle * (.25 + .75 * (.5 + .5 * np.sin(2 * np.pi * swell / L * t + f)) ** 2))[:, None] * np.array([1 - pan, pan])
    return pk(y)
def chisel(L, seed):
    r = np.random.default_rng(seed); y = np.zeros((int(L * SR), 2)); hit = wet(mix(.35, (flt(pk(load(f"{BFH}bfh1_rock_hit_01.ogg"))[:int(.2 * SR)], 500, 5000), 0, .7), (bell(2350, .3, .04), 0, .25)), FAR, 1.0, .25)
    for at in (3.1, 12.4, 13.0, 21.7):
        for b in range(r.integers(4, 7)):
            q = int((at + b * r.uniform(.5, .56)) * SR); y += np.roll(np.pad(hit, ((0, len(y) - len(hit)), (0, 0))), q, 0) * r.uniform(.5, 1)
    return pk(y)
raw("amb_quarry", bed("quarry", 28, .5, 2200, 6, 21) + cicadas(28, 4) * .05 + chisel(28, 6) * .07, -30, 80)
raw("music_quarry", fade(load(SRC + "music/Beauty Flow.mp3"), .02, 2), -20, 96)
# the freighter: rain on steel, the sea working along the hull, an engine far below. Kept last for the same reason.
SEA = SRC + "sea/"
def loop(x, L): c = 3 * SR; e = np.linspace(0, np.pi / 2, c)[:, None]; y = x[:int(L * SR)].copy(); y[:c] = x[:c] * np.sin(e) + x[int(L * SR):int(L * SR) + c] * np.cos(e); return y
def tide(L):
    r = np.random.default_rng(21); n = int((L + 3) * SR); w = [load(f) for f in sorted(glob.glob(SEA + "wave_*jasinski*.flac"))]; x = np.zeros((n, 2)); at = 0
    while at < n:
        s = flt(pitch(pk(w[r.integers(len(w))]), r.uniform(.55, .8)), 45, 3200) * r.uniform(.5, 1) * np.array([r.uniform(.5, 1), r.uniform(.5, 1)]); s = fade(s, .6, 1.5); m = min(len(s), n - at); x[at:at + m] += s[:m]; at += int(r.uniform(2.2, 4.5) * SR)
    return x
rms = lambda x, d: x * (10 ** (d / 20) / np.sqrt((x ** 2).mean()))
if not ONLY or "amb_freighter".startswith(ONLY):
    n = 31 * SR; T = np.arange(n) / SR; tl = lambda x: np.tile(x, (n // len(x) + 1, 1))[:n]
    engine = (sum(np.sin(2 * np.pi * f * T + p) * a for f, a, p in ((31, .5, 0), (46.5, .35, 1), (62, .3, 2), (93, .12, .5))) * (1 + .25 * np.sin(2 * np.pi * 1.94 * T)))[:, None].repeat(2, 1)
    storm = rms(flt(tl(load(SEA + "amb_rain2.flac", 8, 34)), 180, 9000), -27) + rms(flt(tl(load(SEA + "rain-gutter-loop_0.mp3")), 300, 6000), -38) + rms(tide(28), -29) + rms(engine, -33)
    raw("amb_freighter", loop(storm, 28) + rms(bed("freighter", 28, .3, 900, 5, 13), -34), -30, 80)
# this track has flat, dense drums, so the soft limiter takes 4 dB off; the finished file measures -20
raw("music_freighter", fade(load(SRC + "music/Rising Tide.mp3"), .02, 2), -16.2, 96) if not ONLY or "music_freighter".startswith(ONLY) else meta.update(music_freighter="kept")
meta.setdefault("amb_freighter", "kept")
# open desert: wind over a crest, slow and hollow, with sand hissing along the ground when it gusts
if not ONLY or "amb_dunes".startswith(ONLY):
    n = 31 * SR; T = np.arange(n) / SR; r = np.random.default_rng(33); gust = (.45 + .3 * np.sin(2 * np.pi * T / 15.5 + 1) + .25 * np.sin(2 * np.pi * T / 6.2 + 4))[:, None]
    hiss = flt(r.normal(size=(n, 2)), 2600, 9000) * gust ** 3 * (.7 + .3 * np.sin(2 * np.pi * 2.3 * T + 2 * np.sin(T)))[:, None]; howl = sum(flt(r.normal(size=(n, 2)), f * .97, f * 1.03) * (np.clip(np.sin(2 * np.pi * T / p + q), 0, 1) ** 2)[:, None] for f, p, q in ((310, 15.5, .6), (415, 10.33, 2.5), (520, 31, 4)))
    raw("amb_dunes", rms(bed("dunes", 28, .5, 1500, 4, 34), -27) + loop(rms(hiss, -42) + rms(howl, -41), 28), -30, 80)
raw("music_dunes", fade(load(SRC + "music/Finding the Balance.mp3"), .02, 2), -20, 96); meta.setdefault("amb_dunes", "kept")
# stepping through the dark, all of it recordings at the speed they were made: a breath drawn in, a coat going past your ears, then your weight coming down and rolling away
def freesound(n, group, user, into="shade"):
    path = f"{SRC}{into}/{n}.mp3"
    if not os.path.exists(path): os.makedirs(f"{SRC}{into}", exist_ok=True); subprocess.run(["curl", "-sfA", "game-asset-fetch/1.0", "-o", path, f"https://cdn.freesound.org/previews/{group}/{n}_{user}-hq.mp3"], check=True)
    return load(path)
gasp, blow, gale, coat, flap, thud, drum = (freesound(*q) for q in ((547906, 547, 4920550), (346237, 346, 5150944), (569109, 569, 10612333), (391448, 391, 7280678), (244982, 244, 3008343), (434876, 434, 1358210), (149966, 149, 2514850)))
env = lambda x, *at: x * np.interp(np.arange(len(x)) / SR, *zip(*at))[:, None]
out("veil", mix(.72, (env(flt(pk(S(gasp, 1.45, .56)), 180), (0, .25), (.45, 1), (.56, .1)), .04, .8), (env(flt(pk(S(blow, .6, .66)), 120, 2200), (0, .1), (.6, 1), (.66, 0)), 0, .2), (env(flt(pk(S(gale, .8, .62)), 250), (0, .1), (.55, 1), (.62, .2)), .06, .55)), -19, o=.08)
out("through", mix(.52, (pk(S(coat, .42, .4)), 0, .9), (pk(S(coat, 2.16, .34)), .1, .8), (env(flt(pk(S(gale, 1.25, .5)), 300), (0, .1), (.2, 1), (.3, .9), (.5, 0)), 0, .7)), -17, 80, o=.12)
out("arrive", mix(1.7, (pk(S(thud, .535, .5)), 0, .8), (env(flt(pk(S(drum, 0, 1.68)), 34), (0, 1), (.6, .8), (1.68, .5)), .012, .85), (flt(pk(flap), 160), .015, .4), (env(flt(pk(S(gale, 1.55, 1.1)), 220, 5000), (0, 0), (.08, 1), (1.1, .4)), .05, .32)), -14.5, o=.6)
# letting go of the rope early: the harness fires its gas and throws you. A blast first and the hiss after it, all CC0 recordings at the speed they were made:
# a pneumatic nailer firing (reg7783, 131304) is the bang, a train's air line letting go between cars (Singular_Estudio, 136462) the whoomp under it,
# a fire extinguisher's first blast (tranzfusion, 642961) the gas, and the nailer's air line hissing out (reg7783, 131302) what's left after.
# It used to be the hiss alone, all of it above 300 Hz, and it read as a weak hiss. Levelled like a shot, by its loudest 400 ms with the peaks limited, so the bang keeps its edge
nailer, line, letgo, extinguisher = (freesound(n, n // 1000, user, "grapple") for n, user in ((131304, 2394357), (131302, 2394357), (136462, 2053141), (642961, 13654584)))
out("hook_vent", mix(.9, (pk(flt(S(nailer, .2835, .3), 40)) * decay(int(.3 * SR), .09), 0, 1), (let_go(pk(flt(S(letgo, .117, .7), 35)), .14, .05), 0, 1.05),
    (env(pk(flt(S(extinguisher, .006, .8), 150)), (0, .3), (.03, 1), (.22, .65), (.8, 0)), .004, .62), (env(pk(flt(S(line, .34, .42), 300)), (0, .7), (.06, 1), (.3, .75), (.42, 0)), .18, .2)), -16.5, 96, o=.2, limited=True)
# the sidearms: a twelve gauge that booms and gets racked, shells thumbed in one at a time, and a pistol that sounds like a small rifle
shot("shot_pump", g("Model 12/K_17P.wav", .905), g("Mossberg/N_30P.wav", 1.6955), .84, 1.35, thump=(120, 36), tail=.6, lufs=-6.5, tone=.8, dr=2.8)
shot("shot_magnum", g("1911/A_34P.wav", 1.54), g("1911/A_42P.wav", .94), .8, 1.1, thump=(150, 44), tail=.46, lufs=-7.5, tone=1.1, dr=2.6)
rail = lambda L: flt(noise(L, 700, 4200), 700) * np.sin(np.linspace(0, np.pi, int(L * SR)))[:, None] * .12
out("pump_back", wet(mix(.3, (rail(.12), 0, .9), (pitch(a, .86), .0, .9), (sub(190, 85, .07, .025), .07, .35)), room, .14), -15.5)
out("pump_fwd", wet(mix(.34, (rail(.1), 0, .9), (pitch(b, .86), .0, .95), (sub(200, 75, .08, .03), .06, .45)), room, .14), -14.5)
for i, r in enumerate((.82, .76, .88)): out(f"shell_in{i + 1}", wet(mix(.3, (rail(.07), 0, .5), (pitch(pk(sb), r), 0, .8), (flt(pitch(pk(cl), r), 300), .05, .4), (sub(170, 90, .05, .018), .07, .3)), room, .1), -18.5, 80)
# the Sharps, out of black powder going off beside the mics, at the speed it was recorded: an old musket fired in the mountains (bruno.auzet, CC0) for the crack and the slopes answering,
# a 1777 Charleville (J8054, CC BY 4.0) under it for the shove, and a thump. It used to be a lever gun slowed to half speed, which took all its treble with it
rng.normal(size=(int(.03 * SR), 2))  # the noise the old mix drew, so every later cue's stays the same
bang, shove = head(freesound(538795, 538, 11519060, "sharps")[int(.25 * SR):]), head(freesound(648755, 648, 10669908, "sharps"))
dry = mix(2.6, (bang, 0, 1), (shove * decay(len(shove), .3), .002, .35), (sub(92, 34, .5, .09), .002, .2)); out("shot_sharps", street(dry, FAR, .3)[:int(3 * SR)], -13.3, o=.5, limited=True)
# its lever: a latch, a swing and a heavy block landing at the bottom, then the same the other way with the hammer coming back after it
out("lever_open", wet(mix(.34, (pk(S(ar, 1.19, .1)), 0, .45), (pitch(pk(sc[:int(.21 * SR)]), .82), .03, .9), (sub(150, 70, .08, .025), .12, .5)), room, .12), -16)
out("round_in", wet(mix(.3, (pk(sb), 0, .75), (pk(bell(2350, .12, .03)), .015, .16), (pitch(pk(cl), .8), .05, .55)), room, .1), -18)
out("lever_close", wet(mix(.5, (pitch(pk(sc[int(.19 * SR):]), .84), 0, 1), (sub(170, 60, .09, .03), .07, .55), (pk(S(ar, 1.19, .1)), .19, .5), (pk(S(ar, 1.26, .12)), .235, .4)), room, .12), -14.5)
# the BB gun: a spring lets go, a puff of air, and six hundred copper balls shift about in a tin barrel. A ball is a spent case landing, pitched up until it's the size of a peppercorn.
bbs = [pk(flt(pitch(S(br, t, .16), k), 2600))[:int(.05 * SR)] * decay(int(.05 * SR), .011) for t in (.05, 2.32, 4.08, 7.61, 9.93) for k in (2.1, 2.6, 3.1)]; dice = np.random.default_rng(650)
def rattle(n, L, late): return mix(L + .06, *[(bbs[dice.integers(len(bbs))] * np.array([dice.uniform(.6, 1), dice.uniform(.6, 1)]), at, .5 * dice.uniform(.3, 1) * np.exp(-at / late)) for at in dice.uniform(0, L, n)])
puff = noise(.12, 350, 3800) * decay(int(.12 * SR), .018); spring = bell(410, .3, .045, ((1, 1), (2.32, .6), (4.25, .35), (6.6, .15)))
out("shot_bb", wet(mix(.5, (pk(puff), 0, .75), (spring, .004, .16), (sub(190, 85, .07, .022), 0, .5), (pitch(pk(sc[:int(.12 * SR)]), 1.7), .006, .12), (pk(rattle(16, .28, .12)), .03, .3)), room, .12), -18.5, 80)
out("bb_open", wet(mix(.34, (pitch(pk(sc[:int(.21 * SR)]), 1.35), 0, .8), (pk(S(ar, 1.19, .1)), .03, .3), (pk(rattle(14, .2, .1)), .05, .3)), room, .1), -19.5, 80)
out("bb_close", wet(mix(.34, (pitch(pk(sc[int(.19 * SR):]), 1.4), 0, .9), (sub(260, 120, .05, .016), .05, .3), (pk(rattle(12, .2, .08)), .07, .3)), room, .1), -18, 80)
for i in range(3): out(f"bb_pour{i + 1}", wet(mix(.42, (pk(rattle(70, .34, 9)), 0, .8), (flt(noise(.36, 1800, 6000), 1800) * np.sin(np.linspace(0, np.pi, int(.36 * SR)))[:, None] * .04, 0, 1)), room, .15), -25, 80, i=.02, o=.1)
for i, (n, k, hz) in enumerate((("02", 2.3, 5300), ("05", 2.6, 6100), ("06", 2.45, 4700))): out(f"hit_bb{i + 1}", wet(mix(.3, (flt(pitch(pk(load(f"{BFH}bfh1_metal_hit_{n}.ogg"))[:int(.4 * SR)], k), 2200)[:int(.12 * SR)] * decay(int(.12 * SR), .025), 0, .5), (bell(hz, .25, .035, ((1, 1), (1.62, .5), (2.4, .25))), 0, .35), (pk(noise(.003, 2500, 14000)), 0, .3)), STREET, .06)[:int(.8 * SR)], -21, 80, o=.3)
out("hit_bb_soft", mix(.12, (flt(pk(sand[1]), 200, 1500)[:int(.09 * SR)] * decay(int(.09 * SR), .02), 0, .9)), -31, 64)
# the Brown Bess, out of recordings of real ones: a shot across a field, two 1770 flintlocks close up, and one more for its weight. It has to land all at once, because the pan has already kept you waiting
M = lambda n, a=0, d=None: load(glob.glob(f"{SRC}musket/{n}_*.mp3")[0], a, d)
field, near, close, heavy = (head(pk(flt(M(n, a, d), lo))) for n, a, d, lo in ((125932, 39.6, .8, 40), (128977, .18, .9, 45), (128979, .18, 1.2, 60), (347647, .215, .8, 38)))
boom = mix(1.6, (field * decay(len(field), .12), 0, 1), (flt(near, 90) * decay(len(near), .09), 0, .9), (flt(close, 140) * decay(len(close), .1), 0, .8), (flt(heavy, None, 1400) * decay(len(heavy), .05), 0, .5), (sub(135, 50, .5, .06), 0, .4))
# the field answers twice, duller each time, and then it all rolls off
roll = mix(3, (boom, 0, 1), (flt(boom, 90, 1700), .21, .13), (flt(boom, 80, 900), .47, .1)); out("shot_musket", wet(drive(roll, 1.5), STREET, .2)[:int(3.6 * SR)] + mix(3.6, (flt(fftconvolve(roll, FAR, axes=0), 70), .03, .24)), -5, o=.8)
bf = lambda f, L=.5: pk(load(f"{BFH}bfh1_{f}.ogg"))[:int(L * SR)]; T3 = lambda L, *k: np.interp(T2(L), *k)[:, None]
# a metre of closed tube answers whatever goes on inside it
pipe = np.zeros((int(.09 * SR), 2)); pipe[[int(k * .0061 * SR) for k in range(14)]] = np.array([(-.72) ** k for k in range(14)])[:, None]; tube = lambda x: pk(flt(fftconvolve(x, pipe, axes=0), 70, 5200))
# its lock: the real clack from just before one of those shots, over the lock of a 1777 Charleville, then a match flaring for the pan
lock, snap, flare = pk(flt(M(128979, .012, .15), 250)), pk(flt(M(648749, .01, .11), 180)), pk(flt(M(462111, .42, .6), 300))
out("flint", wet(mix(.66, (lock * decay(len(lock), .05), 0, .8), (snap * decay(len(snap), .035), 0, .55), (flare * T3(len(flare) / SR, [0, .03, .12, .45, .6], [.2, 1, .7, .08, 0]), .025, .6)), room, .15), -11.5, o=.15)
# two heavy clicks, half cock and then full
tick = [pk(flt(M(505197, a, .13), 300)) for a in (4.165, 4.325)]; steel = [pk(flt(M(648750, a, .07), 220)) * decay(int(.07 * SR), .02) for a in (.018, .068)]
out("cock", wet(mix(.5, (pitch(tick[0], .72), 0, .6), (pitch(steel[0], .8), .004, .4), (pitch(tick[1], .62), .17, 1), (pitch(steel[1], .7), .174, .8), (sub(210, 90, .06, .02), .175, .35)), room, .16), -14)
out("frizzen", wet(mix(.3, (pitch(steel[0], 1.12), 0, 1), (pitch(tick[1], .9), .002, .4)), room, .15), -16)
# teeth in a paper cartridge, then powder: a pinch in the pan, the rest down the barrel
tear, salt = pk(flt(M(804974, .2, 1), 500)), pk(flt(M(137259, 3, 5), 900)); T = lambda a, L: pk(tear[int(a * SR):int((a + L) * SR)])
out("bite", mix(.42, (T(.1, .16) * T3(.16, [0, .02, .16], [0, 1, .3]), 0, .7), (T(.5, .17) * T3(.17, [0, .1, .16, .17], [.2, 1, .6, 0]), .15, 1)), -21, 80)
grain = lambda a, L: pk(salt[int(a * SR):int((a + L) * SR)])
out("prime", mix(.5, (flt(grain(.2, .42), 1100, 8500, 3) * T3(.42, [0, .05, .3, .42], [0, 1, .6, 0]), .02, .9)), -24, 80)
out("pour", mix(.85, (tube(grain(1, .75))[:int(.75 * SR)] * T3(.75, [0, .08, .55, .75], [0, 1, .7, 0]), .02, .9), (flt(grain(1, .75), 2500) * T3(.75, [0, .08, .3, .75], [0, .5, .15, 0]), .02, .6), (pk(flt(M(406555, 0, .12), 200)) * decay(int(.12 * SR), .02), .7, .25)), -19.5, 80)
# the ramrod: a steel rod drawn along a pipe, a bolt sliding home, and a rod struck on a tube for each time it hits the ball
ring = [pk(flt(M(415146, a, .42), 700)) for a in (.86, 3.42, 5.3)]; slide, seat = pk(flt(M(391794, 8.85, .72), 400)), pk(flt(M(391794, 9.56, .2), 200)); knock = pk(flt(M(406555, 0, .3), 60))
swell = lambda x, L, at=.75: pk(x[:int(L * SR)]) * T3(L, [0, L * at, L], [.12, 1, 0])
out("rod_out", wet(mix(.6, (swell(slide, .3), 0, .55), (pitch(ring[0], .8) * T3(len(pitch(ring[0], .8)) / SR, [0, .16, .5], [.05, 1, 0]), .05, .75), (bell(1240, .4, .1, ((1, 1), (1.93, .5), (3.2, .3))), .24, .1)), room, .16), -16.5)
for i, (L, k) in enumerate(((.2, 1), (.15, .92), (.17, .96))): out(f"rod_ram{i + 1}", wet(mix(.6, (tube(swell(slide[int(i * .1 * SR):], L, .9)), 0, .24), (flt(pitch(knock, .62 * k), 130), L - .01, 1), (tube(pitch(knock, .8 * k)), L - .01, .5), (sub(190 * k, 80 * k, .1, .022), L - .01, .4), (pitch(ring[i], 1.1 * k)[:int(.3 * SR)] * decay(int(.3 * SR), .07), L, .14)), room, .16), -13.5)
out("rod_home", wet(mix(.6, (swell(slide, .24), 0, .38), (pitch(ring[1], .9) * decay(len(pitch(ring[1], .9)), .1), .03, .3), (pitch(seat, .75), .22, .9), (pitch(knock, .9), .22, .5)), room, .15), -15.5)
# a metre of steel leaving sideways, and then finding something
f = T2(.7); out("rod_fly", wet(mix(.8, (pk(flt(pitch(sw(7), .55), 180))[:int(.7 * SR)], 0, .5), (flt(noise(.7, 400, 4200), 400) * ((.5 + .5 * np.sin(2 * np.pi * 21 * f)) ** 2 * np.interp(f, [0, .04, .7], [0, 1, 0]))[:, None], 0, .7), (pitch(ring[2], .7) * decay(len(pitch(ring[2], .7)), .2), 0, .3)), STREET, .2), -16, 80, o=.2)
fall = pk(flt(M(389680, 1.4, .6), 200)); out("rod_land", wet(mix(1.4, (pitch(fall, .72), 0, .9), (pitch(knock, .6), 0, .6), (pitch(fall, .8) * decay(len(pitch(fall, .8)), .15), .42, .25)), STREET, .2), -13, 96, o=.3)
# ---- the silly guns, out of the real thing wherever somebody has recorded it
Q = lambda n, a=0, d=None: load(glob.glob(f"{SRC}silly/{n}_*.mp3")[0], a, d)
short = lambda x, t: x * decay(len(x), t); lvl = lambda L, *k: T3(L, *k)
# the potato cannon: a balloon bursting at the far end of a metre of pipe, with a stage cannon under it for weight and the gas following it out
pop, gas = pk(Q(458398, .005, .34)), [pk(flt(Q(753109, a, .17), 350)) for a in (.12, .508)]; kb = head(pk(flt(Q(448002, .1, .9), 45, 1600)))
out("shot_potato", wet(mix(1, (tube(pitch(pop, .42)), 0, 1), (pitch(pop, .6), 0, .35), (short(kb, .1), .001, .55), (short(sub(150, 82, .4, .12), .12), 0, .5), (short(gas[0], .06), .03, .16)), STREET, .16), -8, o=.2)
squash, toms = pk(flt(Q(500912, 0, .6), 60)), [pk(flt(Q(178156, a, .3), 200)) for a in (1.9, 2.84)]
for i, (k, tom) in enumerate(zip((.72, .82), toms)): out(f"potato_hit{i + 1}", wet(mix(.8, (short(pitch(squash, k), .12), 0, 1), (tom, .05, .4), (sub(170, 60, .2, .045), 0, .5)), room, .2), -11.5, o=.1)
out("potato_in", wet(mix(.75, (pitch(toms[0], .7) * lvl(len(pitch(toms[0], .7)) / SR, [0, .1, .3, .43], [.1, .7, 1, 0]), 0, .45), (tube(short(pitch(pop, .5), .05)), .37, .8), (pitch(knock, .7), .37, .35)), room, .12), -17)
out("hairspray", mix(.55, (pk(flt(Q(516815, .8, .5), 500)) * lvl(.5, [0, .03, .42, .5], [0, 1, .9, 0]), .02, .8)), -22, 80)
zip1, zip2 = pk(flt(Q(467204, .375, .16), 400)), pk(flt(Q(467204, 4.03, .16), 400)); out("igniter", wet(mix(.26, (zip2, 0, .5), (zip1, .09, 1)), room, .08), -18, 80)
# the paintball gun: gas let go in a hurry, and the clack of a real one's bolt
clack, lid = pk(flt(Q(708619, 2.872, .2), 180)), [pk(flt(Q(708619, a, .2), 250)) for a in (.432, 6.187)]
for i, k in enumerate((1, 1.06, .95)): out(f"shot_paint{i + 1}", wet(mix(.32, (short(pitch(gas[i % 2][int(.012 * SR):], k), .028), 0, .8), (short(pitch(pop, .95 * k), .016), 0, .6), (short(pitch(clack, 1.25 * k), .03), .012, .7), (sub(260 * k, 110, .08, .02), 0, .35)), room, .16), -13.5, 96)
for i, k in enumerate((1.35, 1.55, 1.2)): out(f"paint_hit{i + 1}", wet(mix(.3, (short(pitch(squash, k), .035), 0, 1), (pk(flt(Q(521957, .3, .1), 150)), .004, .5)), room, .12), -14.5, 80)
out("lid_open", wet(mix(.24, (pitch(lid[0], 1.1), 0, 1)), room, .1), -19, 80); out("lid_close", wet(mix(.26, (pitch(lid[1], .9), 0, 1), (sub(200, 100, .06, .02), 0, .3)), room, .1), -17, 80)
balls = pk(flt(Q(448334, .19, .95), 300, 7000)); out("paint_pour", mix(.85, (pitch(balls, 1.15) * lvl(len(pitch(balls, 1.15)) / SR, [0, .08, .6, .83], [.2, 1, .8, 0]), 0, .9)), -18.5, 80)
# the firework: one real rocket leaving, another one's whistle, and a third going off over a park
off = pk(flt(Q(840511, .22, 1.1), 200)); out("shot_firework", wet(mix(1.1, (off * lvl(1.1, [0, .01, .25, 1.1], [.5, 1, .55, 0]), 0, .9), (pk(flt(Q(238955, .42, .35), 250)) * lvl(.35, [0, .02, .35], [.4, 1, 0]), 0, .6), (sub(190, 70, .2, .05), 0, .3)), STREET, .1), -13, o=.2)
fly = pitch(pk(flt(Q(186933, .02, 1.4), 900)), .84); out("whistle", fly * lvl(len(fly) / SR, [0, .05, .5, .6, 1.1, 1.5, len(fly) / SR], [.3, .55, .9, 3, 5, 6, 0]), -19, 96)
park, sparks = head(pk(flt(Q(328864, 3.1, 1.6), 45))), pk(flt(Q(238955, 2.95, .95), 1500))
out("firework_burst", wet(mix(2, (park, 0, 1), (short(sub(140, 48, .5, .1), .12), 0, .55), (sparks * lvl(.95, [0, .15, .6, .95], [0, 1, .8, 0]), .3, .4)), STREET, .2), -8, 128, o=.3)
glass = pk(flt(Q(448334, .06, .12), 500)); out("rocket_in", wet(mix(.45, (T(.2, .2) * lvl(.2, [0, .12, .2], [0, .5, 0]), 0, .35), (short(pitch(glass, .55), .05), .19, .9), (pitch(knock, 1.1), .19, .3)), room, .14), -18.5, 80)
out("lighter", mix(.7, (pk(flt(Q(423777, .09, .14), 500)), 0, 1), (flare * lvl(len(flare) / SR, [0, .05, .3, .5, .6], [0, .7, .5, 0, 0]), .12, .5)), -19, 80)
# Wall's ice, all of it recordings at the speed they were made: cracked by hand as it comes up, struck with a stone and with more ice, and icicles knocked off a rock face when it goes
ICE = lambda n, user: freesound(n, n // 1000, user, "ice")
cracked, creak, stone, puddle, chunk, broke, icicles = (ICE(*q) for q in ((342546, 3562222), (169897, 27124), (591152, 11076342), (557110, 3921235), (668786, 2397507), (719973, 14083205), (677718, 1934171)))
# it's drawn up out of the ground over .8 s (WALL.rise), so it's heard growing: a crack as the ground gives, which is the warning, the ice straining and cracking louder as it climbs, and the weight of it landing as it stops
crack = lambda a, d=.3: pk(S(cracked, a, d)); climb = pk(flt(S(creak, 8.35, .95), 110)); climb = climb * lvl(len(climb) / SR, [0, .1, .7, .95], [.6, .6, 1, 0])
out("wall_rise", mix(1.6, (pk(chunk), 0, .75), (crack(4.02), 0, .6), (climb, .02, .7), (crack(1.33), .13, .5), (crack(2.53), .25, .6), (crack(4.53), .36, .65), (crack(1.88), .47, .7), (crack(4.02), .58, .8), (pk(stone), .72, .55), (pk(S(thud, .535, .5)), .72, .5), (crack(4.53, .55), .8, .4)), -14, o=.25)
for i, x in enumerate((stone, S(puddle, .04, .5), chunk)): out(f"hit_ice{i + 1}", pk(flt(x, 90)), -19, 80, o=.08)
out("wall_break", mix(1.5, (pk(broke), 0, .9), (pk(S(icicles, 2.28, 1.1)), .03, .6), (pk(S(icicles, 5.0, .9)), .35, .35)), -12, o=.4)
out("wall_melt", mix(1.3, (pk(S(icicles, 7.42, 1.3)), 0, .8), (flt(pk(S(creak, 9.3, 1.2)), 200), .05, .3)), -21, 96, o=.5)
# thin ice that's been shot, from the same two recordings of ice cracking: cracks running out from the hit, and it giving under somebody's feet
for i, (a, d) in enumerate(((3.9, .5), (4.45, .75), (2.45, .7)), 1): out(f"ice_crack{i}", pk(flt(S(cracked, a, d), 110)), -18, 80, i=.004, o=.2)
for i, (a, d) in enumerate(((10.7, .8), (12.95, .65), (15.6, .7)), 1): out(f"ice_creak{i}", pk(flt(S(creak, a, d), 90)), -22, 80, i=.05, o=.25)
# the .50's reload, at the speed it was recorded: the M82A1's own charging handle, a box magazine going in, and a clunk with some iron behind it
handle, box, deck, deck2, field = (freesound(n, n // 1000, u, "fifty") for n, u in ((855598, 71257), (855601, 71257), (855597, 71257), (855596, 71257), (169170, 1050391)))
clunk, iron = head(pk(S(thud, 2.0, .3))), pk(flt(S(load(glob.glob(f"{SRC}musket/391794_*.mp3")[0]), 9.56, .2), 150))
out("fifty_open", wet(mix(.5, (pk(flt(S(handle, .06, .36), 120)), 0, 1), (clunk, .1, .3)), room, .1), -15)
out("fifty_close", wet(mix(.6, (pk(flt(S(handle, .43, .5), 120)), 0, 1), (iron, .045, .5), (clunk, .05, .6)), room, .12), -13)
out("fifty_out", wet(mix(.5, (pk(S(gr, .11, .25)), 0, .7), (pk(flt(S(box, .08, .3), 200)), .03, .5), (clunk, .065, .5)), room, .1), -17.5)
out("fifty_in", wet(mix(.6, (pk(flt(S(box, .33, .12), 200)), 0, .4), (pk(S(gr, 1.26, .3)), .09, .7), (iron, .11, .7), (clunk, .115, 1)), room, .12), -13)
# the BFG 50, underneath: a real Barrett from twenty feet away and an M82A1 on a wooden deck, with the crack taken down, laid over the Barrett's own shot. Both get a thud for the shove and a far explosion rolling under them
def biquad(x, f, db, shelf=False):
    """one band of an equaliser, the same sums a browser's does"""
    A, w = 10 ** (db / 40), 2 * np.pi * f / SR; c = np.cos(w)
    if not shelf: a = np.sin(w) / 1.8; b, d = [1 + a * A, -2 * c, 1 - a * A], [1 + a / A, -2 * c, 1 - a / A]
    else: k = np.sin(w) * np.sqrt(2 * A); b, d = [A * (A + 1 + (A - 1) * c + k), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - k)], [A + 1 - (A - 1) * c + k, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - k]
    return sosfilt([[v / d[0] for v in b + d]], x, axis=0)
def loudest(x): return np.sqrt(np.convolve((x ** 2).mean(1), np.ones(2400) / 2400, "same").max())
bark = head(pk(flt(S(field, 25.2, 1.9), 45))); crack = flt(bark, 1500) * decay(len(bark), .035); warm = lambda x: flt(flt(x, None, 900, 1), None, 5000, 1)
bark, body, body2 = env(warm(bark), (0, 1), (.2, .9), (.235, .4), (.34, .35), (.4, .7), (1.2, .6), (1.88, 0)), env(warm(pk(flt(deck[:int(2.1 * SR)], 50))), (0, 1), (.07, 1), (.3, .45), (1.2, .3), (2.1, 0)), env(warm(pk(flt(deck2[:int(2.4 * SR)], 50, 2500))), (0, 1), (.3, .6), (1.4, .3), (2.4, 0))
shove, roll = head(pk(S(thud, .5, .5))), env(pk(flt(S(drum, 0, 2.2), 28, 160)), (0, .5), (.03, 1), (.35, .85), (.9, .3), (2.2, 0))
real = drive(mix(2.5, (pk(bark), 0, .5), (pk(crack), 0, .4), (pk(body), .002, .45), (pk(body2), .012, .2), (shove, 0, 1), (roll, .008, 1.5)), 1.5)
push = pk(flt(S(thud, .5, .5), None, 400)); push = push[int(np.argmax(np.abs(push).max(1) > .2)):]; far = drum[int(np.argmax(np.abs(drum).max(1) > .1 * np.abs(drum).max())):]; far = env(pk(flt(far[:int(2.4 * SR)], 28, 220)), (0, .4), (.04, 1), (.5, .8), (1.1, .35), (2.4, 0))
deepen = lambda x, L, tail: pk(fade(drive(mix(L, (pk(x), 0, 1), (push, .002, .6), (far, .012, .9)), 1.3), .0004, tail))
real = deepen(pk(real) + .8 * flt(pk(real), None, 320, 1), 3, .6); real /= loudest(real); real = biquad(biquad(real, 3681, -10), 6134, -13.5, True)
# the Barrett's shot rings on, so its treble is cut short and its body a little
under = pitch(deepen(load(OUT + "shot_fifty.webm"), 2.6, .5), .92); under /= loudest(under); T = np.arange(len(under))[:, None] / SR; die = lambda hold, t: np.exp(-np.maximum(0, T - hold) / t)
under = flt(flt(under, None, 1200), None, 1200) * die(.09, .303) + flt(flt(under, 1200), 1200) * die(.05, .07)
muffled = mix(3, (real, 0, 1), (under, 0, 1)); muffled /= loudest(muffled)
# on top of that: the Barrett's shot slowed down to sound bigger, a real Barrett's crack and bark so it reads as a gun, and the thud's shove, with 30% of the muffled mix above under it
crack = head(pk(flt(deck, 60))); bite = pk(flt(crack, 1500, None, 4)) * decay(len(crack), .045); bark2 = head(pk(flt(deck2, 60))); bark2 = pk(flt(bark2 * np.exp(-np.maximum(0, np.arange(len(bark2)) / SR - .08) / .3)[:, None], 250, 7000))
deeper = drive(mix(3, (pk(pitch(head(load(OUT + "shot_fifty.webm")), .86)), 0, 1), (bite, 0, .8), (bark2, .001, .5), (pk(flt(head(pk(S(thud, .5, .5))), None, 300)), 0, .4)), 1.3); deeper /= loudest(deeper)
out("shot_bfg", mix(3, (deeper, 0, 1), (muffled, 0, .3)), -5.5, 128, o=.6)
# melee, all recordings at the speed they were made: a short sword's swipe for the machete, a baseball bat through the air, a short stick's flick for the hammer, long bamboo for the stick;
# a bat on a head with punches to a body under it, a hammer on a thigh, a wooden stick on a medicine ball and on a head
MEL = lambda n, user: freesound(n, n // 1000, user, "melee")
def take(x, a, L, rise=.1, pre=.004):
    """L seconds of x from just before the first point after a where it reaches `rise` of its loudest"""
    w = x[int(a * SR):int((a + L + .3) * SR)]; e = np.convolve(np.abs(w).max(1), np.ones(96) / 96, "same")
    s = max(0, int(np.argmax(e > rise * e.max())) - int(pre * SR)); return w[s:s + int(L * SR)]
blade, bat, flick, cane, canes = MEL(555732, 11888343), MEL(201216, 2900692), MEL(728718, 12863902), MEL(855844, 5287430), MEL(427979, 2247456)
for i, a in enumerate((1.0, 5.5)): out(f"machete_swing{i + 1}", pk(flt(take(blade, a, .36, .05, .03), 250, 9000)), -19, 80, o=.1)
for i, a in enumerate((1.9, 8.1)): out(f"bat_swing{i + 1}", pk(flt(take(bat, a, .3, .05, .05), 110, 12000)), -19, 80, o=.1)
for i, a in enumerate((.8, 1.65)): out(f"hammer_swing{i + 1}", pk(flt(take(flick, a, .22, .05, .04), 200, 12000)), -21, 80, o=.07)
out("stick_swing1", pk(flt(take(cane, 0, .45, .05, .05), 150, 12000)), -19, 80, o=.12)
out("stick_swing2", pk(flt(take(canes, 10.1, .4, .05, .05), 150, 12000)), -19, 80, o=.12)
heads, punches, thigh, ball, crown = MEL(328317, 5045665), MEL(241950, 2931583), MEL(515860, 10648660), MEL(569541, 12816528), MEL(735436, 11053383)
for i, (a, b) in enumerate(((4.1, 4.6), (5.0, 12.6), (5.8, 3.15))): out(f"bat_hit{i + 1}", mix(.5, (pk(flt(take(heads, a, .45), 60)), 0, .85), (pk(flt(take(punches, b, .3), 50, 4000)), 0, .7)), -10, 96, o=.2)
for i, a in enumerate((16.35, 17.25, 21.4)): out(f"hammer_hit{i + 1}", pk(flt(take(thigh, a, .26), 50, 2600, 4)), -11, 96, o=.14)
for i, (x, a) in enumerate(((ball, 1.75), (ball, 3.05), (crown, 0))): out(f"stick_hit{i + 1}", pk(flt(take(x, a, .3), 70)), -11.5, 96, o=.16)
# the double-barrel, all of it recordings at the speed they were made and cut, never pitched or built up. The shots are three cuts from two close-range side-by-side shotguns by moosegravy (CC0), each with the loudest sample inside its first 20 ms. The break, the shells and the close are a Stoeger Coach Gun from smill.and.welson (CC BY 4.0)
duo, duo2 = freesound(435405, 435, 6138164, "break"), freesound(435403, 435, 6138164, "break")
for i, (x, at, L) in enumerate(((duo, .5484, 1.0), (duo2, .3271, .85), (duo2, 1.2454, 1.4))): out(f"shot_break{i + 1}", wet(S(x, at - .005, L), STREET, .12), -6, o=.3)
coach = lambda n: pk(freesound(n, 858, 15125049, "break"))
out("break_open", mix(.34, (coach(858548), 0, 1)), -16)
for i, n in enumerate((858578, 858582)): out(f"break_out{i + 1}", mix(.26, (coach(n), 0, 1)), -20)
for i, n in enumerate((858558, 858562, 858566)): out(f"break_in{i + 1}", mix(.28, (coach(n), 0, 1)), -17.5)
out("break_close", mix(.32, (coach(858547), 0, 1)), -14.5)
# the energy drink: a cap cracking with its hiss, and swallows, all recordings by qubodup (CC0, OpenGameArt "bottle and drink sounds")
CAN = lambda n: load(SRC + f"oga/qubodup-bottle-and-drink-sounds/{n}.flac")
for i, n in enumerate(("03", "02"), 1): out(f"can_crack{i}", pk(CAN(f"bottle-open-{n}")), -20, 96, o=.12)
for i in range(1, 5): out(f"can_gulp{i}", pk(CAN(f"swallow-0{i}")), -22, 96, o=.06)
# a glass bottle, recordings at the speed they were made: real breaks (OpenGameArt's Glass break under the 75 CC0 breaking SFX), a cap coming off, swallows with the liquid moving under them, glass knocking on glass for the catch
GLS = BFH; BOT = SRC + "oga/qubodup-bottle-and-drink-sounds/"; smash = load(SRC + "oga/glass-break/glass_breaking.wav")
for i, (n, a, g) in enumerate((("06", 0, .5), ("01", .02, .6), ("04", .05, .45))): out(f"bottle_break{i + 1}", mix(1.2, (pk(flt(load(GLS + f"bfh1_glass_breaking_{n}.ogg"), 200)), 0, 1), (pk(flt(S(smash, a, 1.1), 300)), 0, g)), -9, 112, o=.4)
out("bottle_pop", pk(flt(load(BOT + "bottle-open-02.flac"), 120)), -17, 96, o=.08)
for i, (sw, sh) in enumerate((("02", "12"), ("03", "13"), ("04", "08"))): out(f"bottle_glug{i + 1}", mix(.8, (pk(flt(load(BOT + f"swallow-{sw}.flac"), 80)), 0, 1), (pk(flt(load(BOT + f"bottle-shake-{sh}.flac"), 150)), 0, .35)), -19, 96, o=.1)
# and after the swallows, a real burp, a different person's each time, only cut and levelled to sound as loud as each other (all on Freesound, CC0):
# riippumattog 815339, DavetasticDave 863684 (after an energy drink), kulppari 345273, mmaruska 170487, SamuelGremaud 426739
BURP = lambda n, user, a, d: pk(flt(S(freesound(n, n // 1000, user, "burp"), a, d), 70))
for i, (n, user, a, d, db) in enumerate(((815339, 15115102, .15, .9, -12), (863684, 12152019, 1.18, 1.22, -13.6), (345273, 6207303, 0, .55, -14.6), (170487, 3046049, .27, .48, -14), (426739, 8031303, .07, .43, -11)), 1): out(f"bottle_burp{i}", BURP(n, user, a, d), db, 96, o=.12)
# now and then a really long one, as it was let out, never stretched: 1000kcirtap 323650 (a beer burp and the breath after), MisterDerp 321048 and 671209
for i, (n, user, a, d, db) in enumerate(((323650, 3284078, 0, 2.35, -18), (321048, 2210538, .37, 1.65, -15.3), (671209, 2210538, .33, 4.57, -14.2)), 1): out(f"bottle_burp_long{i}", BURP(n, user, a, d), db, 96, o=.3)
# reaching down for the next bottle: a real cloth rustle (Shamewap, Freesound 389681, CC0), only cut and levelled
out("bottle_reach", pk(flt(S(cloth, 4.6, .55), 200, 5200)), -27, 64, i=.03, o=.15)
out("bottle_catch", mix(.35, (pk(flt(load(GLS + "bfh1_glass_hit_02.ogg"), 200)), 0, .8), (pk(flt(load(BOT + "bottle-shake-03.flac"), 100)), 0, .6)), -17, 96, o=.1)
# the maps' bells, each one stroke of a real bell with its ring, at the speed it was recorded. A big church bell (Herz-Jesu Church Single Low Bell Close) and a small one (Single Small Bell Close 02),
# both the last stroke before it's left to die away, by JakobGille, CC0. A bronze temple bell (Sacred Bell at Byodo-In Temple 2) by Filmscore, CC BY 4.0. It hardly fades in 13 seconds, so it's turned down as it goes. For the cracked one, a spoon on a cast iron pan by itinerantmonk108, CC0
BELL = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "bell"), a, d), lo))
out("bell_church", BELL(693718, 4037248, 61.158, 12, 60), -13, 80, i=.002, o=5)
out("bell_chapel", BELL(693771, 4037248, 8.003, 7, 120), -14, 80, i=.002, o=3)
out("bell_temple", BELL(516052, 843915, 6.163, 13, 60) * decay(13 * SR, 7), -13, 80, i=.002, o=5)
out("bell_cracked", BELL(554175, 2397507, .234, .9, 150), -15, 80, i=.001, o=.35)
# the hanging lanterns: knocks on a real one (Percussion on an Old Electric Lantern) by f-r-a-g-i-l-e, CC0
for i, a in enumerate((23.862, 18.772, 33.122)): out(f"bell_lantern{i + 1}", BELL(506273, 8466114, a, .6, 200), -17, 72, i=.001, o=.2)
# the chandelier's strings shaken, a real one rattled by hand (Glass Chandelier Rattle) by PhilllChabbb, CC0, with the rumble of the room taken out
for i, (a, d, o) in enumerate(((12.15, 2.7, .5), (10.7, 2.4, 1), (17, 1.6, .5))): out(f"bell_crystal{i + 1}", BELL(345745, 4205952, a, d, 2000), -18, 80, i=.004, o=o)
# a chair on a ski lift: timbers rubbing (Two Barges Rubbing Against One-Another In Choppy Water) by ericnorcross81, CC0, without the water under them
for i, (a, d) in enumerate(((4.02, .75), (11.12, .6), (17.42, .55)), 1): out(f"bell_chair{i}", BELL(555134, 6970469, a, d, 380), -20, 80, i=.02, o=.25)
# a tram's gong, hammered the way the driver's pedal does it (tram bell.wav, a tram in Edinburgh) by AmazingRolo, CC0: three goes at it, at the speed they were recorded
for i, (a, d) in enumerate(((1.46, .8), (6.64, .85), (3.96, .8)), 1): out(f"bell_tram{i}", BELL(448366, 456, a, d, 250), -14, 80, i=.002, o=.2)
# a vending machine being shot, recordings at the speed they were made, all CC0. Three real windows going: Window break by 5plus5equalspatata, a hammer through a big pane by samueljustice00, window breaking by RangoAnimations.
# Full cans of soda set down hard on a counter by j1987, short ones for a knock on the shelf and long ones for the ground. And the clicks of a fluorescent tube by loganzsound
VEND = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "vending"), a, d), lo))
for i, (n, user, a, d) in enumerate(((648134, 13481362, .02, 2.4), (155620, 2123163, 1.0, 1.9), (613879, 5713695, .24, 1.9)), 1): out(f"pane_break{i}", VEND(n, user, a, d, 90), -9, 112, i=.001, o=.6)
for i, a in enumerate((3.893, 5.503, 34.103, 43.723), 1): out(f"can_clank{i}", VEND(829239, 367313, a, .24, 120), -19, 80, i=.001, o=.08)
for i, a in enumerate((45.183, 49.893, 52.293), 1): out(f"can_drop{i}", VEND(829239, 367313, a, .5, 100), -15, 80, i=.001, o=.15)
for i, a in enumerate((2.993, 7.763, 14.643), 1): out(f"tube_click{i}", VEND(875944, 16682330, a, .13, 400), -24, 64, i=.001, o=.05)
# things that come off when they're shot, recordings at the speed they were made, all CC0. Snow giving way and coming down (Snow - Collapse and fall) by Vrymaa, with snow thrown on cement (JM_IMPACT_01a and 01c) by Julien_Matthey for the slap as it lands.
# Icicles knocked off a rock face (Breaking icicles 4) by AugustSandberg, and pottery dropped on concrete (Clay Pottery Drop 'n' Break) by Kinoton
LOOSE = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "loose"), a, d), lo))
for i, (a, d) in enumerate(((15.46, .7), (43.32, .6), (52.4, .85)), 1): out(f"snow_slip{i}", LOOSE(775014, 13973196, a, d, 110), -21, 80, i=.02, o=.25)
for i, (a, d, slap, end) in enumerate(((39.62, 1.1, 167076, .9), (33.6, .8, 167080, .7), (46.32, .7, 167076, .9)), 1): out(f"snow_drop{i}", mix(1.2, (LOOSE(775014, 13973196, a, d, 60), 0, 1), (LOOSE(slap, 1535323, 0, end, 90), 0, .5)), -15, 80, i=.004, o=.3)
for i, (a, d) in enumerate(((5.12, .4), (7.85, .34), (9.16, .32), (10.62, .4)), 1): out(f"icicle_smash{i}", LOOSE(677718, 1934171, a, d, 250), -20, 80, i=.002, o=.12)
for i, (a, d) in enumerate(((2.93, .9), (.49, .6), (8.81, .8)), 1): out(f"pot_smash{i}", LOOSE(399080, 2247456, a, d, 90), -14, 96, i=.001, o=.2)
# a tree or a bush that's shot, one recording at the speed it was made (Plants or ferns - Manipulation & Hit) by Vrymaa, CC0: a real plant struck, with its leaves still rustling after
for i, (a, d, r) in enumerate(((18.13, .95, 8.0), (20.57, .55, 9.0), (14.57, .5, 7.7)), 1): out(f"leaf_burst{i}", mix(1.3, (LOOSE(770112, 13973196, a, d, 160), 0, 1), (fade(LOOSE(770112, 13973196, r, 1.1, 250), .25, .6), .15, .3)), -17, 80, i=.002, o=.35)
# water, all CC0 and at the speed they were made: real rounds going into it (S31-17 Bullets hitting water) by craigsmith, somebody wading (Wading in Shallow Water) by ryansitz, and somebody jumping into a pool (jump into water splash sound) by NIkhill Kumar
WATER = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "water"), a, d), lo))
for i, a in enumerate((.935, 4.185, 6.875, 8.535), 1): out(f"hit_water{i}", WATER(675947, 2524442, a, .62, 90), -15, 80, i=.002, o=.25)
for i, (a, d) in enumerate(((18.86, .55), (21.47, .5), (24.25, .6), (12.31, .42)), 1): out(f"wade{i}", WATER(342932, 5800259, a, d, 90), -20, 80, i=.004, o=.2)
out("plunge", WATER(320330, 1589106, 2.42, 1.7, 50), -15, 96, i=.004, o=1.0)
# a clapperboard, one real one (Clapboard sound) by uEffects, CC0
out("slate_clap", LOOSE(207867, 2901073, 0, .38, 120), -13, 96, i=.0004, o=.05)
# an airport's luggage, recordings at the speed they were made, both CC0. A belt running (Industrial Conveyor Belt) by Kinoton, in lengths that fade into each other for as long as it goes, and a suitcase let go on its wheels (Rolling suitcase 5) by Aurelon
BAG = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "finalcall"), a, d), lo))
for i, a in enumerate((6, 21, 52), 1): out(f"belt_run{i}", BAG(519027, 2247456, a, 4, 70), -24, 72, i=.9, o=1.1)
out("bag_roll", BAG(423702, 8455865, .2, 3.3, 90), -18, 80, i=.02, o=.6)
# steam let out of a real little locomotive (small steam locomotive hiss and honk) by Garuda1982, CC0, at the speed it was recorded: from where it's hardest to where it has nearly gone, without the rumble under it
out("steam_hiss", pk(flt(S(freesound(575649, 575, 2061858, "steam"), 26.05, 5.4), 260)), -20, 80, i=.006, o=2.6)
# a rudder knocked about on dry hinges, both CC0 and at the speed they were made: Metal Creak 1 by ingudios, and a wooden gate's wire (Creaking Metal Wire of Wooden Gate) by qubodup
for i, (n, user, a, d) in enumerate(((119465, 1819253, .08, .95), (861827, 71257, .08, 1.6), (861827, 71257, 1.76, .62)), 1): out(f"flap_creak{i}", LOOSE(n, user, a, d, 140), -19, 80, i=.01, o=.2)
# a bridge's cable that has been shot, both CC0 and at the speed they were made: a steel cable strung between two telephone poles, struck with a wrench (Laser_1.wav and laser_2.wav) by caleb7777. The high notes run along steel faster than the low ones, which is what bends it.
# One stroke for the hit, then others of the same cable, each further off, for what comes back as it goes from clamp to clamp. The game moves it along the cable while it plays
CABLE = lambda n, a, d: pk(flt(S(freesound(n, 367, 6545709, "cable"), a, d), 220))
for i, takes in enumerate((((367012, 13.945, .95), (367012, 5.39, .8), (367011, 20.43, .7), (367011, 4.455, .5)), ((367012, 3.715, .95), (367011, 19.85, .55), (367012, 19.035, .7), (367012, 13.945, .7)), ((367011, 20.43, .75), (367012, 13.945, .8), (367012, 3.715, .8), (367011, 19.85, .55))), 1): out(f"cable_twang{i}", mix(2.1, *((fade(CABLE(*q), .001, .2), at, g) for q, at, g in zip(takes, (0, .36, .82, 1.36), (1, .4, .2, .1)))), -16, 88, i=.001, o=.3)
# a dead escalator that's been shot, all real recordings, CC0 and at the speed they were made: it strains (metal crank groan) by kyles, a clunk off the end of a running gear (Running Gear) by Vurca starts each of its fits with a thud under it (Thuds, by Nic3_one), the long one grinds (Metallic Groan) by hinchinbrook over a ratchet's teeth (Plastic Grind Mechanism) by Joao_Janz,
# and a lift that stalls (Elevator Stalling 2) by maxmaxmaxmaxmaxmaxmax runs down under the end. `FITS` in src/game/fixtures.ts moves the steps in time with this
MALL = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "closingdown"), a, d), lo))
clank, teeth = MALL(315753, 3200265, 8.86, .6, 60), MALL(477630, 9961300, 0, 1.25, 120)
out("escalator_grind", mix(3.9, (clank, 0, .45), (fade(MALL(453333, 612689, .54, 1.0, 60), .08, .12), .06, .55), (clank, .98, 1.2), (clunk, 1.0, .9), (fade(MALL(496836, 9847211, 4.52, 1.35, 60), .01, .25), 1.55, .6), (teeth, 1.5, .4), (clank, 2.88, 1.3), (clunk, 2.9, 1.1), (fade(MALL(439435, 8080193, .52, 1.0, 70), .02, .7), 2.92, .4)), -15, 96, i=.002, o=.5)
# a shop dummy going over: a hollow plastic box dropped (hollow plastic box, dropped, and the second of them) by Lemato, CC0, at the speed it was recorded
for i, n in enumerate((697092, 697091), 1): out(f"dummy_drop{i}", MALL(n, 6944547, 0, .46, 60), -17, 80, i=.001, o=.08)
# a windmill's sails shoved round, and creaking as they turn, one real windmill (S30-12 Windmill turning and creaking) by craigsmith, CC0 and at the speed it was made
out("mill_jerk", LOOSE(675532, 2524442, 9.5, 1.4, 60), -17, 80, i=.004, o=.4)
for i, (a, d) in enumerate(((7.42, .95), (8.72, .68), (12.5, .75), (11.05, .9)), 1): out(f"mill_creak{i}", LOOSE(675532, 2524442, a, d, 60), -20, 80, i=.02, o=.2)
# shipping containers that are shot, and one that hangs groaning as it swings, all CC0 and at the speed they were made. Empty ones are a real steel water tank struck (Metal Water Tank Hits) by CHallSmith, and full ones a dead thud on metal (Metal thud) by DDT197.
# The groans are heavy steel giving (Metallic Groan) by hinchinbrook and (Long Metal creaking) by AyaDrevis
for i, (a, d) in enumerate(((36.14, 2.2), (42.3, 2.2), (19.28, 2.2)), 1): out(f"box_empty{i}", LOOSE(870788, 18412227, a, d, 45), -13, 96, i=.001, o=1.1)
for i, a in enumerate((.68, 2.62, 4.52), 1): out(f"box_full{i}", LOOSE(445775, 8292592, a, .7, 40), -14, 88, i=.001, o=.35)
for i, (n, user, a, d) in enumerate(((496836, 9847211, 1.55, 2.0), (878048, 14225658, 2.35, 2.3), (878048, 14225658, 7.6, 2.5)), 1): out(f"load_groan{i}", LOOSE(n, user, a, d, 60), -21, 80, i=.25, o=.9)
# cloth torn off a wall, both CC0 and at the speed they were made: a bed sheet ripped close to the microphone (Clothes - fabric - tear - rip - bedsheet - close) by ValentinPetiteau, and a flag thrown open (flap flag throw unfurl dramatically) by kyles for the drop
for i, (a, d) in enumerate(((17.1, .52), (13.38, .54), (8.98, .62)), 1): out(f"cloth_rip{i}", LOOSE(627626, 10443988, a, d, 120), -16, 80, i=.004, o=.12)
for i, (a, d) in enumerate(((1.18, 1.1), (2.85, 1.0)), 1): out(f"cloth_flap{i}", LOOSE(637534, 612689, a, d, 70), -19, 80, i=.03, o=.45)
# a neon sign that has been shot, buzzing until its last letter goes: a real sign (neon sign buzz hum frizzy mono3) by kyles, CC0, at the speed it was recorded
out("neon_buzz", flt(S(freesound(637729, 637, 612689, "lastorders"), 8, 4.4), 90), -25, 72, i=.004, o=2.4)

# Block Party, recordings at the speed they were made, all CC0. A rubber duck squeezed and let go (rubber duck -CsG-) by csaszi, which every duck on every map squeaks with. Two balloons popped, by Lukeo135 and belanhud.
# Change coming out of a machine with the rest of the arcade behind it (Arcade Change) by HarryPeeks, and a real hydrant opened onto the street (Fire Hydrant Flushing) by jdr3productions, which is turned down at the end as the water gives out
PARTY = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "party"), a, d), lo))
for i, (a, d) in enumerate(((.06, .6), (8.32, .48), (10.68, .92), (1.57, .5)), 1): out(f"bell_duck{i}", PARTY(350917, 1147184, a, d, 300), -13, 80, i=.004, o=.03)
for i, (n, user, a, d) in enumerate(((563197, 9271584, .0, .4), (537897, 11979494, .14, .4)), 1): out(f"balloon_pop{i}", PARTY(n, user, a, d, 90), -13, 96, i=.001, o=.12)
out("coin_spill", PARTY(242138, 2979316, 1.85, 4.75, 250), -16, 80, i=.01, o=.3)
out("hydrant", PARTY(637125, 6361379, 10, 8, 120), -20, 80, i=.08, o=2.2)
# the library, all CC0 and at the speed they were made. Pages: Paper Flutter by mickdow and Paper Fluttering by bbrocer. Books coming down: Falling Book by JGarc, with a slap of the same pages in it, since that one is nearly all thump.
# The orrery: a spring being wound (clockwork by ChemiCatz), then a clockwork motor running down (Clockwork motor by robindouglasjohnson). The clock has four faces, so its race is one clock (Small clock fast tick tock by TRP) four times over, each a little after the last: they come in one by one and drop out again
for i, (n, user, a, d) in enumerate(((320913, 2636846, 17.86, .75), (382654, 4297074, 13.17, .6), (382654, 4297074, 15.7, .9)), 1): out(f"page_burst{i}", LOOSE(n, user, a, d, 200), -19, 80, i=.003, o=.3)
for i, a in enumerate((18.29, 32.48, 41.08), 1): out(f"book_drop{i}", mix(.4, (LOOSE(427290, 6102266, a, .35, 60), 0, 1), (LOOSE(382654, 4297074, 13.28, .2, 300), 0, .3)), -17, 80, i=.001, o=.12)
out("clockwork", mix(7, (flt(LOOSE(586150, 59530, 3.55, 1.7, 200), None, 9000), 0, .8), (flt(LOOSE(698991, 4452941, 10, 6.8, 200), None, 7000) * np.interp(np.arange(int(6.8 * SR)) / SR, [0, .8, 2.5, 6.8], [0, 1, .8, 0])[:, None], .2, .5)), -21, 80, i=.002, o=.4)
out("clock_race", mix(6, *((LOOSE(574400, 97550, 10 + j * 7, 6 - 1.4 * j, 150), .02 + j * .775, 1) for j in range(4))), -19, 80, i=.002, o=.3)
# Night Shift, both CC0 and at the speed they were recorded. A real split-flap display (Split Flap Display) by ngruber: its start, run into the end of another go so that it stops when the picture does, then turned down for the one letter that can't make up its mind, and one last leaf for the title.
# And a subway train heard through the wall of an office (room tone large office +subway train passing heard through the wall or ceiling) by kyles, only its rumble, so that steps are still heard over it
FLAPS, METRO = freesound(261244, 261, 2736862, "annex"), freesound(451063, 451, 612689, "annex"); cut = lambda a, d, i, o: fade(S(FLAPS, a, d), i, o)
out("flap_board", flt(mix(5.7, (cut(64.4, 1.9, .004, .15), 0, 1), (cut(33.72, 2.0, .15, .12), 1.75, 1), (cut(41, 1.5, .1, .2), 3.55, .22), (cut(29.12, .22, .004, .1), 5.12, .8)), 120), -21, 80, i=.002, o=.1)
out("train_by", flt(S(METRO, 107.6, 6.4), 30, 400, 3), -29, 72, i=1.6, o=2.8)
# the dead, all CC0, people's own voices, at the speed they were recorded: moans (zombie sounds) and a titan's roar (zombie roar) by Thanra, and grunts as one swings (Zombie Vocals - Grunts) by lolamadeus
DEAD = lambda n, user, a, d, lo: pk(flt(S(freesound(n, n // 1000, user, "zombies"), a, d), lo))
for i, (a, d) in enumerate(((.05, 2.4), (11.9, 1.7), (14.26, 3.4), (32.0, 2.37)), 1): out(f"dead_moan{i}", DEAD(245466, 2534855, a, d, 80), -20, 80, i=.03, o=.3)
for i, (a, d) in enumerate(((3.27, .34), (9.64, .38), (14.61, .58), (22.0, .55)), 1): out(f"dead_grunt{i}", DEAD(181068, 544580, a, d, 80), -16, 80, i=.004, o=.08)
out("dead_roar", DEAD(245223, 2534855, 0, 3.95, 50), -15, 96, i=.01, o=.6)
# the last half-minute: a short zap as the title lands, a tesla coil's discharge crackling under the strikes, a Jacob's ladder's sizzle on top
zap, coil, rung = (pk(freesound(n, g, u, "electric")) for n, g, u in ((136542, 136, 1206321), (415960, 415, 6668765), (449013, 449, 1036771)))
# the zap by itself, for a live wire that's been hit
out("wire_zap", flt(mix(.6, (flt(S(zap, 0, .6), 150), 0, 1), (flt(S(coil, 9.25, .5), 400) * lvl(.5, [0, .05, .5], [0, 1, 0]), .06, .5)), hi=10000), -18, 80, o=.15)
out("finale", flt(mix(1.9, (flt(zap, 120), 0, .9), (flt(S(coil, 9.25, 1.7), 150) * lvl(1.7, [0, .03, .9, 1.7], [0, 1, .7, 0]), .04, .8), (flt(S(rung, 1.2, 1.5), 1500) * lvl(1.5, [0, .05, .8, 1.5], [0, 1, .6, 0]), .08, .5)), hi=9000), -21, 112, o=.4)
# the level-up: brass, then celesta and piano over it for sparkle, all recordings, built by its own script
if not ONLY or "levelup".startswith(ONLY): subprocess.run([sys.executable, "tools/audio/levelup_inst.py", "brass-sparkle", OUT + "levelup.webm"], check=True); meta["levelup"] = [1.44, "brass-sparkle"]
else: meta["levelup"] = "kept"
json.dump(sorted(meta), open("src/engine/cues.json", "w")); print(len(meta), "cues"); [print(k, v) for k, v in meta.items()]
