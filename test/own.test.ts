import { expect, test } from "bun:test";
import { level, measure, slotFor } from "../src/engine/own";

const RATE = 48000, tone = (seconds: number, size: number, lead = 0) => Float32Array.from({ length: (seconds + lead) * RATE }, (_, i) => (i < lead * RATE ? 0 : size * Math.sin((i * 2 * Math.PI * 1000) / RATE)));
const played = (c: Float32Array[]) => { const m = measure(c, RATE); return m.loud * level(m, "kill"); };

test("quiet and loud files of the same sound end up equally loud", () => expect(played([tone(0.4, 0.4)])).toBeCloseTo(played([tone(0.4, 0.9)]), 4));
test("silence before the sound doesn't make it louder", () => expect(played([tone(0.4, 0.5, 1)])).toBeCloseTo(played([tone(0.4, 0.5)]), 3));
test("a stereo file is as loud as the same file in mono", () => expect(played([tone(0.4, 0.5), tone(0.4, 0.5)])).toBeCloseTo(played([tone(0.4, 0.5)]), 5));
test("a tiny click is never pushed past full scale", () => { const click = new Float32Array(RATE / 10); click[100] = 0.9; const m = measure([click], RATE); expect(m.peak * level(m, "mark")).toBeLessThanOrEqual(1); });
test("a file with nothing in it stays finite", () => expect(Number.isFinite(level(measure([new Float32Array(100)], RATE), "ding"))).toBe(true));
test("a file finds its place by its name", () => expect(["1 hit marker.wav", "2 kill.wav", "3 Headshot Kill.wav", "boom.mp3"].map(slotFor)).toEqual(["mark", "kill", "ding", null]));
test("a headshot plays clearly louder than a body kill, however loud the files are", () => { const m = measure([tone(0.4, 0.2)], RATE); expect(level(m, "ding") / level(m, "kill")).toBeGreaterThan(1.4); });

import { isSong, Lean } from "../src/engine/mymusic";
import { fits, intensity, listen, MOODS, moodOf, VIBES, vibeOf, type Heard } from "../src/engine/vibe";
import prompts from "../src/engine/prompts.json";

/** A seeded random, so a test fails the same way twice. */
const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const run = (lean: Lean, ids: number[], picks: number, fit: (id: number) => number = () => 1) => Array.from({ length: picks }, () => lean.take(ids, fit)!);
test("your music: songs that fit the map come up more often, but every song plays and none repeats back to back", () => {
  const ids = [1, 2, 3, 4, 5], got = run(new Lean(seeded(7)), ids, 5000, (id) => (id === 1 ? 1 : 0)), count = (id: number) => got.filter((x) => x === id).length;
  for (const id of [2, 3, 4, 5]) expect(count(1)).toBeGreaterThan(2 * count(id));
  for (let i = 1; i < got.length; i++) expect(got[i]).not.toBe(got[i - 1]);
  // a song that fits worst still never sits out more than a few times the library's size
  for (const id of ids) { let gap = 0, worst = 0; for (const x of got) { gap = x === id ? 0 : gap + 1; worst = Math.max(worst, gap); } expect(worst).toBeLessThanOrEqual(4 * ids.length); }
});
test("your music: with nothing to go on, every song comes up about as often", () => {
  const ids = [1, 2, 3, 4], got = run(new Lean(seeded(3)), ids, 4000);
  for (const id of ids) expect(got.filter((x) => x === id).length).toBeGreaterThan(800);
});
test("your music: one song repeats, none gives nothing, a removed song is dropped", () => {
  const s = new Lean(); expect(s.take([])).toBeNull(); expect(s.take([7])).toBe(7); expect(s.take([7])).toBe(7);
  const t = new Lean(seeded(1)); for (let i = 0; i < 20; i++) expect(t.take([2, 3])).not.toBe(1);
});
test("your music: audio files are taken by type or extension", () => expect([{ name: "a.mp3", type: "" }, { name: "b", type: "audio/ogg" }, { name: "c.png", type: "image/png" }].map(isSong)).toEqual([true, true, false]));

const R = 12000;
const make = (seconds: number, f: (t: number) => number) => Float32Array.from({ length: seconds * R }, (_, i) => f(i / R));
/** white noise from a seeded random */
const noise = (() => { const r = seeded(11); return () => r() * 2 - 1; })();
/** a soft low hum swelling slowly in and out */
const pad = (size = 0.05) => make(20, (t) => size * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.1 * t)) * Math.sin(2 * Math.PI * 220 * t));
/** loud noise hits on a beat, over a noise bed */
const drums = (bpm: number, size = 0.8) => make(20, (t) => { const since = t % (60 / bpm); return size * (0.25 + Math.exp(-since * 18)) * noise(); });
/** clicks on a beat and nothing else */
const clicks = (bpm: number) => make(20, (t) => (t % (60 / bpm) < 0.01 ? 0.8 * noise() : 0));
test("your music: a soft slow hum is calm, loud fast drums are intense", () => {
  expect(intensity(listen(pad(), R))).toBeLessThan(0.3); expect(moodOf(intensity(listen(pad(), R)))).toBe("calm");
  expect(intensity(listen(drums(150), R))).toBeGreaterThan(0.7); expect(moodOf(intensity(listen(drums(150), R)))).toBe("intense");
});
test("your music: the beat is found", () => { for (const bpm of [90, 120, 150]) expect(listen(clicks(bpm), R).bpm).toBeCloseTo(bpm, -1); });
test("your music: louder, faster and brighter each read as more intense", () => {
  const at = (x: Float32Array) => intensity(listen(x, R));
  expect(at(drums(150, 0.8))).toBeGreaterThan(at(drums(150, 0.08)));
  expect(at(drums(170))).toBeGreaterThan(at(drums(80)));
  expect(at(make(20, (t) => 0.3 * Math.sin(2 * Math.PI * 3000 * t)))).toBeGreaterThan(at(make(20, (t) => 0.3 * Math.sin(2 * Math.PI * 200 * t))));
});
test("your music: silence measures without breaking", () => { const f = listen(new Float32Array(R * 5), R); for (const v of Object.values(f)) expect(Number.isFinite(v)).toBe(true); expect(Number.isFinite(intensity(f))).toBe(true); });

const unit = (v: number[]) => { const n = Math.hypot(...v); return Float32Array.from(v, (x) => x / n); };
test("your music: songs near the map's intensity fit it best", () => {
  const songs: Heard[] = [{ id: 1, intensity: 0.1 }, { id: 2, intensity: 0.85 }, { id: 3 }], f = fits(songs, "rooftops");
  expect(f.get(2)!).toBeGreaterThan(f.get(1)!); expect(fits(songs, "menu").get(1)!).toBeGreaterThan(fits(songs, "menu").get(2)!); expect(f.get(3)).toBe(0.5);
});
test("your music: your own tag beats what the game heard, and the sound model too", () => {
  const p = { a: unit([1, 0]), b: unit([0, 1]) }, at = (vibe: "rooftops" | "menu", songs: Heard[]) => fits(songs, vibe, { ...p, ...Object.fromEntries(VIBES[vibe].prompts.map((w) => [w, vibe === "rooftops" ? p.a : p.b])) });
  // the model hears song 1 as a perfect rooftops song and the light listen agrees, but the player called it calm
  const songs: Heard[] = [{ id: 1, intensity: 0.9, sound: p.a, mood: "calm" }, { id: 2, intensity: 0.9, sound: p.a }, { id: 3, intensity: 0.2, sound: p.b }];
  const f = at("rooftops", songs); expect(f.get(1)!).toBeLessThan(f.get(2)!); expect(f.get(1)!).toBeCloseTo(fits([{ id: 1, mood: "calm" }], "rooftops").get(1)!, 6);
  // and the sound model beats the light listen when they disagree
  const g = at("rooftops", [{ id: 1, intensity: 0.1, sound: p.a }, { id: 2, intensity: 0.85, sound: p.b }]); expect(g.get(1)!).toBeGreaterThan(g.get(2)!);
  expect(Object.keys(MOODS)).toEqual(["calm", "mixed", "intense"]);
});
test("your music: a map's music finds its vibe, and every vibe's words are read ahead", () => {
  expect([vibeOf("music_souk"), vibeOf("music_menu"), vibeOf("music_nothing")]).toEqual(["souk", "menu", "menu"]);
  for (const v of Object.values(VIBES)) for (const w of v.prompts) expect(prompts.prompts).toHaveProperty([w]);
});
