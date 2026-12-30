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

import { isSong, Shuffle } from "../src/engine/mymusic";
test("your music: every song plays once per round and none repeats back to back", () => {
  const ids = [1, 2, 3, 4], s = new Shuffle(); let last = -1;
  for (let round = 0; round < 50; round++) { const got = ids.map(() => s.take(ids)!); expect([...got].sort()).toEqual(ids); expect(got[0]).not.toBe(last); last = got[3]!; }
});
test("your music: one song repeats, none gives nothing, a removed song is dropped from the round", () => {
  const s = new Shuffle(); expect(s.take([])).toBeNull(); expect(s.take([7])).toBe(7); expect(s.take([7])).toBe(7);
  const t = new Shuffle(() => 0); t.take([1, 2, 3]); expect(t.take([2, 3])).not.toBe(1);
});
test("your music: audio files are taken by type or extension", () => expect([{ name: "a.mp3", type: "" }, { name: "b", type: "audio/ogg" }, { name: "c.png", type: "image/png" }].map(isSong)).toEqual([true, true, false]));
