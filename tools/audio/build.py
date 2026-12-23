"""Mixes the game's sound cues out of CC0 recordings (assets-src) plus a little synthesis.
Run: uv run --with numpy --with scipy python tools/audio/build.py [names to write, all when left out]"""
import subprocess, glob, os, sys, json, numpy as np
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

meta = {}; ONLY = tuple(sys.argv[1:])
def out(name, x, lufs, br=112, i=.0004, o=.05, peak=.89):
    """short cues are levelled by their loudest 50 ms, which is what the ear judges them by"""
    if ONLY and not name.startswith(ONLY): meta[name] = "kept"; return
    x = fade(x, i, o); w = int(.05 * SR); e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(w) / w, "same").max()); x = x * (10 ** (lufs / 20) / (e + 1e-9))
    p = np.abs(x).max()
    if p > peak: x = np.tanh(x / peak * 1.0) * peak if p < peak * 3 else np.tanh(x / p * 2.2) * peak
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libopus", "-b:a", f"{br}k", f"{OUT}{name}.webm"], input=x.astype(np.float32).tobytes(), check=True)
    meta[name] = [round(len(x) / SR, 2), round(20 * np.log10(np.abs(x).max()), 1)]

def shot(name, body, crack, k, low, L=2.5, thump=(130, 42), tail=.5, lufs=-7.5, tone=1.0, dr=2.2):
    b = drive(pk(flt(pitch(body, k), 45)), dr); c = pk(flt(pitch(crack, k * 1.04), 900)); n = int(.02 * SR)
    snap = noise(.02, 1800, 14000) * decay(n, .0035)
    dry = mix(1.3, (b * decay(len(b), .22), 0, .8), (c * decay(len(c), .07), 0, .55 * tone), (pk(snap), 0, .5 * tone), (sub(*thump, .5, .11), .002, .95 * low))
    out(name, wet(drive(dry, 1.5), STREET, tail), lufs)
g = lambda p, a, d=1.4: load(GUN + p, a, d)
shot("shot_heavy", g("Tikka/W_24P.wav", .745), g("Tikka/W_29P.wav", .565), .88, 1.0, tail=.62, lufs=-6.5)
shot("shot_light", g("Savage 10 .300 Blackout/T_17P.wav", .855), g("Savage 10 .300 Blackout/T_27P.wav", .945), 1.08, .45, thump=(170, 62), tail=.32, lufs=-9.5, dr=1.6)
shot("shot_wood", g("Mosin Nagant/M_26P.wav", 1.135), g("Mosin Nagant/M_21P.wav", 1.025), .96, .85, tail=.6, lufs=-7)
shot("shot_semi", g("AR-15/D_24P.wav", .545), g("AR-15/D_32P.wav", .695), .97, .6, thump=(150, 55), tail=.4, lufs=-8)
shot("shot_fifty", g("1917/B_16P.wav", .595), g("Arisaka/E_18P.wav", .355), .66, 1.5, thump=(105, 31), tail=.85, lufs=-5.5, dr=3)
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

# hits: the reason the game exists
# Freesound recordings, all CC0, fetched the first time they're needed
HITS = {"ping": "219/219024_4056007", "anvil": "270/270589_3094998", "celery": "574/574752_6970469", "pineapple": "385/385963_4705955", "neck": "144/144159_394245"}
def rec(n):
    p = f"{SRC}hits/{n}.mp3"; os.makedirs(SRC + "hits", exist_ok=True)
    if not os.path.exists(p): subprocess.run(["curl", "-sfA", "asset-fetch", "-o", p, f"https://cdn.freesound.org/previews/{HITS[n]}-hq.mp3"], check=True)
    return load(p)
def frm(x, th=.25): """drops the quiet before the hit""" ; e = np.abs(x).max(1); return x[max(0, int(np.argmax(e > th * e.max())) - 48):]
ht = [load(f"{BFH}bfh1_hit_{i}.ogg") for i in ("03", "07", "11")]; anvil, ping, celery = frm(rec("anvil")), frm(rec("ping")), rec("celery")
crack = [frm(S(celery, a, .22)) for a in (.58, 1.2, 3.88)]; wetc = [frm(rec("pineapple")), frm(S(rec("neck"), .24, .3)), frm(pitch(rec("pineapple"), 1.18))]
t = lambda x, d: pk(x[:int(d * SR)]) * decay(min(len(x), int(d * SR)), d * .4)
for i in range(3):
    # a dry crack with nothing under 500 Hz, so the gun keeps the low end and this cuts through over it
    out(f"head{i + 1}", wet(mix(.3, (t(flt(pitch(crack[i], 1.15), 700), .11), 0, 1.3), (pk(noise(.012, 2500, 12000)), 0, .75), (t(flt(pitch(anvil, .72 + .03 * i), 1500), .09), .004, .8), (t(flt(wetc[i], 500, 8000), .16), .016, .8)), room, .05), -12, o=.03)
    out(f"body{i + 1}", wet(mix(.4, (drive(sub(190, 58, .18, .055), 2.2), 0, .95), (t(flt(ht[i], None, 3200), .16), 0, .8), (t(flt(wetc[i], 250, 3600), .16), .012, .4), (pk(noise(.008, 1200, 6000)), 0, .3)), room, .1), -11.5)
# The answer to a hit, in three steps close together: a click, a crunch 30 ms behind it, then for a headshot one high note that swells out of the crunch and rings on.
# The ping is one struck piece of metal, slowed until its three loudest tones sit on D, A and F sharp, so a chain of kills climbs in tune.
def hold(x, h, t): T = np.arange(len(x)) / SR; return x * np.where(T < h, 1, np.exp(-(T - h) / t))[:, None]
def swell(f, L, rise, t): T = np.arange(int(L * SR)) / SR; return (np.sin(2 * np.pi * f * T) * np.where(T < rise, np.minimum(T / rise, 1) ** 2.2, np.exp(-(T - rise) / t)))[:, None].repeat(2, 1)
hiss = lambda L, lo, hi, h, t: pk(hold(noise(L, lo, hi), h, t))
grit = lambda lo, mid, h, t: [(hiss(.3, lo, mid, h, t), 0, .9), (hiss(.3, mid, 9500, h * .9, t), 0, 1.0), (pk(flt(crack[1], 300, 9000))[:int(.14 * SR)], 0, .8), (pk(flt(wetc[0], 300, 7000))[:int(.14 * SR)], .02, .85)]
glitter = lambda at, g: [(swell(f, .12, .004, .025), at + a + k * .19, g * .5 ** k) for k in range(3) for f, a in ((10548, 0), (9397, .04))]
click = drive(pk(mix(.02, (hiss(.014, 250, 1500, .008, .002), 0, .9), (hiss(.014, 2500, 16000, .008, .002), 0, .7), (t(flt(pitch(anvil, .72), 500), .014), 0, .6))), 3)
K = 2349.3 / 6360
out("mark", click, -17, i=.0002, o=.002)
out("kill", wet(mix(1, (click, 0, .9), (drive(sub(95, 34, .32, .07), 1.8), .04, .5), (pk(mix(.3, *grit(200, 2400, .07, .025))), .045, 1.0), (swell(1975.5, .9, .14, .1), .1, .014), (swell(3729.3, .9, .16, .12), .1, .014), *glitter(.2, .03)), room, .04), -12.5, o=.1)
# "crunch" and "ding" are one headshot in two files, because only the note climbs with a streak
out("crunch", wet(mix(.4, (click, 0, 1.1), (pk(mix(.3, *grit(300, 2600, .095, .023), (sub(120, 52, .05, .015), 0, .6))), .03, 1.15)), room, .03), -13.5)
out("ding", wet(mix(1, (pk(hold(flt(pitch(ping, K), 700)[:int(.6 * SR)], .08, .04)), .03, .12), (swell(2349.3, .9, .15, .085), .03, .3), (swell(2960, .4, .09, .03), .03, .14), (swell(4434.9, .4, .08, .04), .03, .12), (swell(3729.3, .9, .16, .12), .03, .018), *glitter(.255, .04)), room, .03), -14.5, o=.1)
out("tick", mix(.16, (t(flt(pitch(anvil, .72), 1500), .1), 0, .75), (pk(noise(.004, 3000, 12000)), 0, .4)), -17)
NOTE = lambda s: 293.66 * 2 ** (s / 12)
CH = {"multi2": (0, 7, 12), "multi3": (3, 10, 15), "multi4": (5, 12, 17, 20), "multi5": (7, 14, 19, 22), "multi6": (10, 17, 22, 26, 29)}
for j, (n, ch) in enumerate(CH.items()):
    L = 1.1 + j * .22; saw = lambda f, L: flt(sum(np.sin(2 * np.pi * f * h * (np.arange(int(L * SR)) / SR) * d) / h for h in range(1, 9) for d in (.997, 1.003))[:, None].repeat(2, 1), 120, 1800 + j * 700)
    parts = [(saw(NOTE(s) / 2, L) * decay(int(L * SR), .26 + j * .06), i * .045, .16) for i, s in enumerate(ch)] + [(bell(NOTE(s) * 2, L, .34), i * .045, .16) for i, s in enumerate(ch)]
    out(n, wet(mix(L + .4, *parts, (drive(sub(150, 38, .7, .16 + j * .03), 2), 0, .5 + j * .08), (pk(flt(noise(.5, 3000, 12000))) * decay(int(.5 * SR), .09), 0, .05 + .02 * j)), STREET, .3), -15 + j * .6, o=.3)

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
# powers: a sonar ping with a long tail, two heartbeats under a rising rush of air, a gust that throws you
T = np.arange(int(1.6 * SR)) / SR; ping = (np.sin(2 * np.pi * (1180 * T + 30 * np.exp(-T * 14))) * np.exp(-T / .34) * (1 - np.exp(-T * 400)))[:, None].repeat(2, 1); out("power_pulse", wet(mix(1.9, (ping, 0, .7), (bell(590, 1.2, .3), 0, .3), (sub(210, 60, .4, .12), 0, .8), (flt(noise(.7, 900, 5000) * decay(int(.7 * SR), .16), 900), .02, .10)), FAR, .8), -18, o=.4)
U = np.linspace(0, 1, int(.62 * SR))[:, None]; out("power_rush", wet(mix(1.25, (drive(sub(120, 46, .22, .07), 2), 0, .9), (drive(sub(140, 50, .3, .09), 2), .2, 1), (flt(rng.normal(size=(int(.62 * SR), 2)), 700, 7000) * U ** 2.4 * (1 - U) ** .25, 0, .22), (pitch(sw(4), 1.25), .5, .7), (pk(load(f"{BFH}bfh1_metal_hit_03.ogg"))[:int(.12 * SR)], .2, .12)), room, .25), -17, o=.2)
W = np.linspace(0, 1, int(.85 * SR))[:, None]; out("power_updraft", wet(mix(1.3, (drive(sub(150, 40, .35, .1), 2), 0, .8), (pitch(sw(2), .55), 0, .9), (flt(rng.normal(size=(int(.85 * SR), 2)), 180, 2600) * np.sin(np.pi * W ** .45) ** 1.6, 0, .32), (flt(rng.normal(size=(int(.85 * SR), 2)), 2600, 9000) * np.sin(np.pi * W ** .3) ** 3, .03, .07)), STREET, .35), -17, o=.3)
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
    p = subprocess.run(["ffmpeg", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); i = float(p.split("I:")[-1].split("LUFS")[0]); x = np.tanh(x * 10 ** ((lufs - i) / 20))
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
q = g("Savage 10 .300 Blackout/T_17P.wav", .855); q = flt(pk(pitch(q, .95)), 60, 2100) * decay(len(pitch(q, .95)), .06)
out("shot_quiet", wet(mix(.8, (drive(q, 2), 0, .8), (sub(150, 60, .16, .05), 0, .6), (noise(.12, 900, 5200) * decay(int(.12 * SR), .03), .004, .16), (pk(a) * .5, .015, .35)), room, .2), -13.5, 96)
def rapid(name, takes, k, low, thump, lufs, tone=1.0, tail=.2, dr=2.0, rattle=.0):
    """Automatic fire: short and tight, because the next shot is already on its way. One cue per take, so held fire never repeats itself."""
    for i, (body, crack) in enumerate(takes):
        b = drive(pk(flt(pitch(body, k), 55)), dr); c = pk(flt(pitch(crack, k * 1.04), 1100)); snap = noise(.016, 1800, 14000) * decay(int(.016 * SR), .003)
        dry = mix(.8, (b * decay(len(b), .085), 0, .85), (c * decay(len(c), .035), 0, .6 * tone), (pk(snap), 0, .5 * tone), (sub(*thump, .3, .06), .001, low), (pk(a), .02, rattle))
        out(f"{name}{i + 1}", wet(drive(dry, 1.6), STREET[:int(.9 * SR)], tail)[:int(1.3 * SR)], lufs, o=.3)
AK, AR, PP = (lambda f, at: g(f, at, .7)), lambda f, at: g(f"AR-15/{f}", at, .7), lambda at: g("PPSh/P_30P.wav", at, .5)
rapid("shot_ak", [(AK("AK-47/C_31P.wav", .35), AK("AK-47/C_28P.wav", .605)), (AK("AK-47/C_31P.wav", 4.41), AK("AK-47/C_28P.wav", 3.25)), (AK("AK-47/C_31P.wav", .35), AK("AK-47/C_28P.wav", 6.015))], .94, 1.0, (135, 46), -8, tail=.26, dr=2.6)
rapid("shot_burst", [(AR("D_24P.wav", .54), AR("D_32P.wav", .695)), (AR("D_24P.wav", 3.905), AR("D_32P.wav", 5.64)), (AR("D_32P.wav", .695), AR("D_24P.wav", 3.905))], 1.1, .5, (175, 70), -9.5, tone=1.25, dr=1.7)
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
# stepping through the dark: a breath drawn in backwards over a sinking tone, cut off right as you leave
V = T2(.46); draw = (V / .46)[:, None] ** 2.2 * np.interp(V, [0, .43, .46], [1, 1, 0])[:, None]
out("veil", wet(mix(.7, (flt(pk(rng.normal(size=(len(V), 2))), 220, 2400) * draw, 0, .5), (np.sin(2 * np.pi * np.cumsum(150 - 95 * V / .46) / SR)[:, None].repeat(2, 1) * draw, 0, .8), (mix(.46, (pk(pitch(sw(2), .5)), 0, 1))[::-1] * draw, 0, .5), (mix(.46, (bell(1174.7, .4, .12), 0, 1))[::-1] * draw, 0, .12)), room, .3), -18, o=.12)
json.dump(sorted(meta), open("src/engine/cues.json", "w")); print(len(meta), "cues"); [print(k, v) for k, v in meta.items()]
