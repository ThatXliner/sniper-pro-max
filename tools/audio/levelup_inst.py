"""Builds the level-up chime from one sampled instrument: a grace note on the root, then the 3rd, 5th, major 7th and the root up an octave struck together 70 ms later, the top root ringing out last.
Run: uv run --with numpy --with scipy python tools/audio/levelup_inst.py <piano|celesta|blend|brass|brass-sparkle> <out.webm>
The brass is VSCO 2 CE (CC0, https://github.com/sgossner/VSCO-2-CE), the piano VCSL's Steinway B (CC0, https://github.com/sgossner/VCSL) and the celesta Macsat-Rd's (Freesound, CC0), each fetched once into assets-src. A note the instrument wasn't sampled at is its nearest real note resampled by a semitone, as any sampler does. The kick and timpani under the chord are sgossner's (CC0), as for the glockenspiel in build.py."""
import subprocess, sys, os, urllib.parse, numpy as np
from fractions import Fraction
from scipy.signal import butter, sosfilt, resample_poly
SR, SRC, LAND = 48000, "assets-src/", .36
VCSL = "https://raw.githubusercontent.com/sgossner/VCSL/master/"
KIND = {"piano": "Chordophones/Zithers/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_%s_vl3_rr1.wav"}
# (sample, semitones up) for the grace note, then the 3rd, 5th, major 7th and the root an octave up, in B flat, which keeps the headshot ding's D and A sharp inside the chord. Only the celesta and piano are used, as the sparkle over the brass
CHORDS = {"piano": [("A#4", 0), [("D5", 0), ("E5", 1), ("G#5", 1), ("A#5", 0)]], "celesta": [("A#", 0), [("D", 0), ("F", 0), ("G#", 1), ("G#", 2)]]}
FREESOUND = {"celesta": (7287741, {"A#": 420490, "D": 420492, "F": 420495, "G#": 420498})}
def fetch(url, path):
    if not os.path.exists(path): os.makedirs(os.path.dirname(path), exist_ok=True); subprocess.run(["curl", "-sfL", "-o", path, url], check=True)
    return path
def load(f, ch=2):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
def sample(kind, note, up, cents=0):
    up += cents / 100
    if kind in FREESOUND: user, ids = FREESOUND[kind]; n = ids[note]; x = load(fetch(f"https://cdn.freesound.org/previews/{n // 1000}/{n}_{user}-hq.mp3", f"{SRC}chime/{n}.mp3"))
    else: p = KIND[kind] % note; x = load(fetch(VCSL + urllib.parse.quote(p), SRC + "vcsl/" + os.path.basename(p)))
    if up: r = Fraction(2 ** (up / 12)).limit_denominator(1000); x = resample_poly(x, r.denominator, r.numerator, axis=0)
    m = np.abs(x).max(1); return x[int(np.argmax(m > .2 * m.max())):]
pk = lambda x, p=1.0: x * (p / (np.abs(x).max() + 1e-9))
def lvl(L, t, v): return np.interp(np.arange(int(L * SR)) / SR, t, v)[:, None]
def flt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, "highpass", fs=SR, output="sos"), x, axis=0)
    if hi: x = sosfilt(butter(o, hi, "lowpass", fs=SR, output="sos"), x, axis=0)
    return x
def held(x, ring): x = pk(x[:int(ring * SR)]); return x * lvl(len(x) / SR, [0, ring * .3, ring], [1, .45, 0])[:len(x)]
def mix(L, *parts):
    o = np.zeros((int(L * SR), 2))
    for x, at, g in parts: s = int(at * SR); m = min(len(x), len(o) - s); o[s:s + m] += x[:m] * g
    return o
def strike(x): m = np.abs(x).max(1); return x[int(np.argmax(m > .2 * m.max())):]
def render(kind, cents=0):
    """the chime as float stereo, levelled so its loudest 50 ms sits at -19"""
    grace, notes = CHORDS[kind]; fs = lambda n: fetch(f"https://cdn.freesound.org/previews/{n // 1000}/{n}_2475994-hq.mp3", f"{SRC}chime/{n}.mp3")
    kick, timp = (strike(load(fs(n))) for n in (373379, 373935))
    thump = flt(pk(kick[:int(.5 * SR)]), 45, 220) * lvl(.5, [0, .3, .5], [1, .5, 0]); boom = flt(pk(timp[:int(.45 * SR)]), 60, 420) * lvl(.45, [0, .05, .45], [1, .6, 0])
    gains = (.5, .55, .6); roll = .003
    parts = [(held(sample(kind, *grace, cents), .12), LAND - .07, .4)] + [(held(sample(kind, *n, cents), .5), LAND + i * roll, g) for i, (n, g) in enumerate(zip(notes[:3], gains))] + [(pk(sample(kind, *notes[3], cents)), LAND + 3 * roll, 1.0), (thump, LAND, .5), (boom, LAND, .3)]
    return level(mix(1.44, *parts))
def level(x):
    n, m = int(.0004 * SR), int(.6 * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 2
    w = int(.05 * SR); e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(w) / w, "same").max()); return x * (10 ** (-19 / 20) / e)
VSCO = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/"
def f0(x, near):
    """the strongest peak within 60 cents of `near` (a midi number) in the first 0.6 s after the onset, as a midi number"""
    y = x[:int(.6 * SR)].mean(1); n = 1 << 18; s = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); fr = np.fft.rfftfreq(n, 1 / SR); m = 440 * 2 ** ((near - 69) / 12); ok = abs(1200 * np.log2(np.maximum(fr, 1) / m)) < 60
    return 12 * np.log2(fr[ok][s[ok].argmax()] / 440) + 69
def brass(path, midi, fill=0):
    """a VSCO brass note resampled to the exact pitch `midi` (`fill` semitones above the note the file is) (equal temperament, A = 440). Their trombone and horn run 25 to 45 cents flat, so every note is tuned by its measured pitch, never by more than 2 semitones"""
    x = strike(load(fetch(VSCO + urllib.parse.quote(path), SRC + "vsco/" + os.path.basename(path)))); up = midi - f0(x, round(midi - fill)); assert abs(up) <= 2, (path, up)
    r = Fraction(2 ** (up / 12)).limit_denominator(2000); return resample_poly(x, r.denominator, r.numerator, axis=0), up
TR, TB, HN = "Brass/Trumpet/%s/Sum_SHTrumpet_%s_%s_v3_rr1.wav", "Brass/Tenor Trombone/stac/tenortbn_stac_%s_v3_rr1.wav", "Brass/F Horn/sus/MOHorn_sus_%s_v3_1.wav"
def render_brass():
    """a trumpet pickup, F then D, rising into B flat major struck at .36 s: trombones and trumpets staccato for the punch, horns and trumpets sustained for the body, trumpets on top with the high B flat held longest. The notes are named as the files are, which sound an octave (trumpet) or two (horn) higher"""
    fs = lambda n: fetch(f"https://cdn.freesound.org/previews/{n // 1000}/{n}_2475994-hq.mp3", f"{SRC}chime/{n}.mp3")
    kick, timp = (strike(load(fs(n))) for n in (373379, 373935))
    thump = flt(pk(kick[:int(.5 * SR)]), 45, 220) * lvl(.5, [0, .3, .5], [1, .5, 0]); boom = flt(pk(timp[:int(.45 * SR)]), 60, 420) * lvl(.45, [0, .05, .45], [1, .6, 0])
    parts = []; roll = .003
    for at, name, midi in ((LAND - .14, "F3", 65), (LAND - .07, "D4", 74)): parts.append((held(brass(TR % ("stac", "stac", name), midi)[0], .2), at, 1.3))
    for i, (tb, hn, tr, tm, hm, rm) in enumerate((("A#2", "A#1", "A#3", 58, 58, 70), ("D3", "D2", "D4", 62, 62, 74), ("F3", "F2", "F4", 65, 65, 77))):
        at = LAND + i * roll
        parts += [(held(brass(TB % tb, tm)[0], .35), at, .5), (held(brass(HN % hn, hm)[0], .8), at, .45), (held(brass(TR % ("stac", "stac", tr), rm)[0], .3), at, .75), (held(brass(TR % ("sus", "sus", tr), rm)[0], .8), at, .5)]
    at = LAND + 3 * roll; parts += [(held(brass(TR % ("stac", "stac", "A4"), 82, 1)[0], .3), at, 1.0), (pk(brass(TR % ("sus", "sus", "A4"), 82, 1)[0]), at, .9), (thump, LAND, .5), (boom, LAND, .3)]
    return level(mix(1.44, *parts))
def blend(cents=0):
    c, p = .6 * render("celesta", -13 + cents), .4 * render("piano", cents); rms = lambda x, a, b: np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean())
    # the two ring at the same pitch, so their phase decides whether the tail adds or cancels. Shift the piano by up to 2 ms, which keeps the onsets together, to the shift where the tail is fullest without costing the attack more than 1 dB
    cands = []
    for d in range(-96, 97, 2):
        q = np.roll(p, d, axis=0); t = c + q; cands.append((d, rms(t, .8, 1.3), rms(t, .36, .42)))
    best = max(a for _, _, a in cands); d = max((v for v in cands if v[2] > best * .89), key=lambda v: v[1])[0]; print("piano shifted", round(d / SR * 1000, 2), "ms")
    return level(c + np.roll(p, d, axis=0))
def sparkle():
    """the brass with the celesta and piano blend doubled over it at a third of its strength. The blend is tuned up 10 cents to the brass (the Steinway runs flat) and shifted up to 2 ms to the phase where the top notes add"""
    b, s = render_brass(), .35 * blend(10); rms = lambda x, a, c: np.sqrt((x[int(a * SR):int(c * SR)] ** 2).mean()); cands = []
    for d in range(-96, 97, 2): t = b + np.roll(s, d, axis=0); cands.append((d, rms(t, .8, 1.3), rms(t, .36, .42)))
    best = max(a for _, _, a in cands); d = max((v for v in cands if v[2] > best * .89), key=lambda v: v[1])[0]; print("sparkle shifted", round(d / SR * 1000, 2), "ms")
    return level(b + np.roll(s, d, axis=0))
def main(kind, dest):
    # "blend": the celesta's attack and sparkle over the piano's body, the same notes at the same times, 60/40 at the attack, the piano's sustain carrying the tail. The Steinway samples run about 10 cents flat and the celesta's about 3 sharp, so the celesta is tuned down 13 cents (a sampler's resample) or the two beat against each other. Both are levelled alone first, then the sum is levelled again
    x = blend() if kind == "blend" else render_brass() if kind == "brass" else sparkle() if kind == "brass-sparkle" else render(kind); p = np.abs(x).max()
    if p > .89: x = np.tanh(x / .89) * .89 if p < .89 * 3 else np.tanh(x / p * 2.2) * .89
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libopus", "-b:a", "96k", dest], input=x.astype(np.float32).tobytes(), check=True)
    print(kind, round(len(x) / SR, 2), "s, peak", round(20 * np.log10(np.abs(x).max()), 1), "dBFS")
if __name__ == "__main__": main(*sys.argv[1:3])
