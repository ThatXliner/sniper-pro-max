import type { MusicId } from "./music";

/** Where a map's music sits, so the player's own songs can lean toward it: how intense it is from 0 (calm) to 1, and a few words that describe how it sounds. */
export interface Vibe { intensity: number; prompts: readonly string[] }
/** The maps' music, a run's and the menu's. */
export type VibeId = MusicId;
/** By music, so a playlist for a score and its vibe are found by the same name. Changing a prompt means running `bun tools/vibe-prompts.ts`. */
export const VIBES: Record<VibeId, Vibe> = {
  menu: { intensity: 0.4, prompts: ["relaxed instrumental lounge jazz", "soft melodic electronic music"] },
  annex: { intensity: 0.53, prompts: ["dark downtempo electronic beat with atmospheric pads and restrained drums", "brooding instrumental electronica with a pulsing arpeggio"] },
  lastorders: { intensity: 0.55, prompts: ["instrumental 1980s synthwave with analog keyboards and drum machines", "retro electronic dance music with pulsing synthesizer bass"] },
  bigear: { intensity: 0.4, prompts: ["eerie ambient space music", "alien synth drones"] },
  readingroom: { intensity: 0.28, prompts: ["quiet solo classical piano with delicate flowing arpeggios", "gentle baroque keyboard music played softly on a grand piano"] },
  curtaincall: { intensity: 0.42, prompts: ["elegant European classical chamber music with strings and piano", "expressive solo classical piano recital with flowing melodic phrases"] },
  evensong: { intensity: 0.33, prompts: ["solemn romantic classical piano with soft resonant chords", "slow contemplative solo piano classical music"] },
  dunes: { intensity: 0.5, prompts: ["instrumental Middle Eastern desert music with oud and hand drums", "sparse cinematic western desert music with plucked strings"] },
  freighter: { intensity: 0.62, prompts: ["dark industrial instrumental with low mechanical percussion", "tense electronic soundtrack with heavy drums and brooding bass"] },
  quarry: { intensity: 0.55, prompts: ["driving instrumental rock with a gritty electric guitar riff", "instrumental action music with rhythmic guitar and drums"] },
  rooftops: { intensity: 0.45, prompts: ["jazzy spy music with a walking bass line and syncopated percussion", "groovy instrumental jazz funk with brushed drums and guitar"] },
  siege: { intensity: 0.57, prompts: ["dramatic classical orchestra with marching drums and low brass", "medieval instrumental folk and orchestral strings"] },
  alpine: { intensity: 0.4, prompts: ["spacious melodic ambient instrumental with soft piano and slow synth pads", "calm atmospheric instrumental with a sparse gentle pulse"] },
  country: { intensity: 0.38, prompts: ["quiet acoustic instrumental folk with soft guitar and piano", "pastoral instrumental music with a warm gentle melody"] },
  coast: { intensity: 0.4, prompts: ["relaxed bossa nova with acoustic guitar and light Latin percussion", "laid-back instrumental lounge jazz with warm saxophone"] },
  harbor: { intensity: 0.4, prompts: ["moody slow instrumental jazz with a lone saxophone and soft drums", "sparse dark ambient soundtrack with low drifting tones"] },
  fairground: { intensity: 0.5, prompts: ["playful comedy instrumental with bouncy electronic synths and a jaunty drum machine", "light instrumental swing jazz with brushed drums and an upbeat bassline"] },
  lanterns: { intensity: 0.4, prompts: ["gentle East Asian instrumental music with plucked zither and wooden flute", "soft melodic acoustic music with light percussion"] },
  ruins: { intensity: 0.42, prompts: ["eerie low ambient drones and slow hand percussion in an ancient temple", "dark ritual percussion and sparse atmospheric instrumental"] },
  zombies: { intensity: 0.65, prompts: ["heroic orchestral action music with strings brass and battle drums", "cinematic adventure music building into a triumphant theme"] },
  zombiesLate: { intensity: 0.73, prompts: ["ominous dark cinematic trailer music with relentless pounding percussion", "heavy suspenseful orchestral music with low brass and distorted bass"] },
  armory: { intensity: 0.5, prompts: ["quirky playful electronic music with a bouncy bassline and drum machine", "lighthearted electronic shop music with retro synthesizers"] },
  souk: { intensity: 0.52, prompts: ["arabic music with percussion and oud", "busy middle eastern market music"] },
};

/** What the player says a song is, which beats anything the game works out. */
export type Mood = "calm" | "mixed" | "intense";
export const MOODS: Record<Mood, number> = { calm: 0.15, mixed: 0.5, intense: 0.85 };
/** The mood a song's intensity reads as, for showing what the game heard. */
export const moodOf = (intensity: number): Mood => (intensity < 0.38 ? "calm" : intensity > 0.62 ? "intense" : "mixed");

/** What the light listen measures, all from one mono copy of the song. */
export interface Features {
  /** overall loudness, dBFS RMS */ loud: number;
  /** how much the loudness moves, the spread of 20 ms frames in dB */ swing: number;
  /** the beat, in beats a minute, and how clearly there is one, 0 to 1 */ bpm: number; pulse: number;
  /** hits a second */ busy: number;
  /** where the sound's weight sits, Hz: low and soft to high and bright */ bright: number;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const FRAME = 0.02;
/** Measures a song, given as mono samples at `rate`. Cheap: a few passes over the samples, no FFT. */
export function listen(x: Float32Array, rate: number): Features {
  const hop = Math.max(1, Math.round(rate * FRAME)), n = Math.floor(x.length / hop), fps = rate / hop;
  const db = new Float32Array(n); let all = 0, slope = 0;
  for (let f = 0; f < n; f++) { let e = 0; for (let i = f * hop, end = i + hop; i < end; i++) { const v = x[i]!; e += v * v; const d = v - (x[i - 1] ?? v); slope += d * d; } all += e; db[f] = 10 * Math.log10(e / hop + 1e-12); }
  const loud = 10 * Math.log10(all / Math.max(1, n * hop) + 1e-12);
  // brightness: the ratio of the signal's slope to the signal is its spectrum's weighted frequency
  const bright = all > 0 ? (rate / (2 * Math.PI)) * Math.sqrt(slope / all) : 0;
  // the spread ignores silence: anything 50 dB under the loudest frame
  let top = -Infinity; for (const v of db) top = Math.max(top, v);
  const heard = [...db].filter((v) => v > top - 50), mean = heard.reduce((a, b) => a + b, 0) / Math.max(1, heard.length);
  const swing = Math.sqrt(heard.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, heard.length));
  // onsets: how much louder each frame is than the one before, past a decibel, so ripple in a held note isn't a beat
  const on = new Float32Array(n); for (let f = 1; f < n; f++) on[f] = Math.max(0, db[f]! - db[f - 1]! - 1);
  let om = 0; for (const v of on) om += v; om /= Math.max(1, n); let os = 0; for (const v of on) os += (v - om) ** 2; os = Math.sqrt(os / Math.max(1, n));
  let hits = 0; for (let f = 1; f < n - 1; f++) if (on[f]! > om + os && on[f]! > 2 && on[f]! >= on[f - 1]! && on[f]! > on[f + 1]!) hits++;
  const busy = hits / Math.max(1e-9, n / fps);
  // tempo: the onsets lined up against themselves, 60 to 180 beats a minute, leaning toward 120 to settle doubles and halves
  const c = on.map((v) => v - om), at = (lag: number) => { let s = 0; for (let f = lag; f < n; f++) s += c[f]! * c[f - lag]!; return s; }, zero = at(0);
  const lo = Math.floor((60 * fps) / 180), hi = Math.min(n - 1, Math.ceil((60 * fps) / 60)), acf: number[] = [];
  for (let lag = 0; lag <= hi; lag++) acf.push(lag >= lo - 1 ? at(lag) : 0);
  let best = -1, bestScore = -Infinity;
  for (let lag = lo; lag < hi; lag++) { if (acf[lag]! < acf[lag - 1]! || acf[lag]! < acf[lag + 1]!) continue; const w = Math.exp(-0.5 * Math.log2((60 * fps) / lag / 120) ** 2); if (acf[lag]! * w > bestScore) { bestScore = acf[lag]! * w; best = lag; } }
  if (best < 0 || zero <= 0) return { loud, swing, bpm: 0, pulse: 0, busy, bright };
  const [a, b, d] = [acf[best - 1]!, acf[best]!, acf[best + 1]!], bend = a - 2 * b + d ? (0.5 * (a - d)) / (a - 2 * b + d) : 0;
  // a clear beat stands out from the lags around it; a slow swell lines up with itself at every lag and has none
  let floor = Infinity; for (let lag = lo; lag < hi; lag++) floor = Math.min(floor, acf[lag]!);
  return { loud, swing, bpm: (60 * fps) / (best + bend), pulse: clamp((b - floor) / zero), busy, bright };
}

/** From calm (0) to intense (1). Loud, fast, busy, bright and squashed flat all read as intense. Brightness counts from 150 Hz, where bass-heavy songs sit, to 2.4 kHz, where noise does. */
export function intensity(f: Features) {
  const loud = clamp((f.loud + 28) / 18), tempo = clamp(f.pulse / 0.3) * clamp((f.bpm - 70) / 100), bright = clamp(Math.log2(Math.max(1, f.bright) / 150) / 4), busy = clamp(f.busy / 5), steady = clamp(1 - (f.swing - 3) / 12);
  return clamp(0.3 * loud + 0.2 * tempo + 0.15 * bright + 0.2 * busy + 0.15 * steady);
}

/** What's known about a song for matching it to a map. */
export interface Heard { id: number; mood?: Mood; intensity?: number; /** what the sound model made of it, unit length */ sound?: Float32Array }
/** Each map's prompts, as the sound model's text side reads them. */
export type Prompts = Record<string, Float32Array>;

const near = (a: number, b: number) => Math.exp(-(((a - b) / 0.25) ** 2));
const dot = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!; return s; };
/** How well each song fits a map, 0 to 1. A mood the player set wins over everything. Otherwise the sound model's ranking among the songs it has heard, blended with intensity, or intensity alone. A song nobody has measured sits in the middle. */
export function fits(songs: readonly Heard[], vibe: VibeId, prompts?: Prompts | null): Map<number, number> {
  const v = VIBES[vibe], out = new Map<number, number>(), words = prompts ? v.prompts.map((p) => prompts[p]).filter((p) => p !== undefined) : [];
  const like = new Map<number, number>();
  if (words.length) for (const s of songs) if (s.sound && !s.mood) like.set(s.id, words.reduce((a, w) => a + dot(s.sound!, w), 0) / words.length);
  const ls = [...like.values()], lo = Math.min(...ls), hi = Math.max(...ls);
  for (const s of songs) {
    const level = s.mood ? MOODS[s.mood] : s.intensity, light = level === undefined ? 0.5 : near(level, v.intensity), sound = like.get(s.id);
    out.set(s.id, sound === undefined ? light : 0.7 * (hi > lo ? (sound - lo) / (hi - lo) : 1) + 0.3 * light);
  }
  return out;
}
