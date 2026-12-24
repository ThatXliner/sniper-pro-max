import { expect, test } from "bun:test";
import { noTags, type ShotTags } from "../src/game/actor";
import { AFTER, BEFORE, Clipper, LONGEST, judge, pick, spill, type Clip, type Moment } from "../src/game/moments";

const shot = (at: number, o: { chain?: number; run?: number; hops?: number; head?: boolean; distance?: number; weapon?: string } = {}, tags: Partial<ShotTags> = {}): Moment => ({ at, hops: o.hops ?? 0, kill: { zone: o.head ? "head" : "torso", distance: o.distance ?? 20, tags: { ...noTags(), ...tags }, revenge: false, saved: false, weapon: o.weapon ?? "AWP", chain: o.chain ?? 1, run: o.run ?? 1 } });
const hop = (at: number, hops: number): Moment => ({ at, hops });
/** Plays moments through at 60 frames a second, the way a match would. */
const play = (all: Moment[], growing: (t: number) => boolean = () => false, long = 60) => { const out: Clip[] = [], c = new Clipper((k) => out.push(k)), left = [...all]; for (let t = 0; t < long; t += 1 / 60) { while (left[0] && left[0].at <= t) c.add(left.shift()!); c.tick(t, growing(t)); } return out; };
const worth = (...m: Moment[]) => judge(m).worth, called = (...m: Moment[]) => judge(m).caption;

test("a plain kill isn't worth a clip, and a double kill is", () => { expect(play([shot(10)])).toEqual([]); const [c, ...rest] = play([shot(10), shot(12, { chain: 2 })]); expect(rest).toEqual([]); expect(c!.caption).toBe("Double kill"); });
test("a clip starts before the first kill and runs on after the last", () => { const [c] = play([shot(10), shot(12, { chain: 2 })]); expect(c!.from).toBeCloseTo(10 - BEFORE); expect(c!.to).toBeCloseTo(12 + AFTER); });
test("a five-kill run is one clip", () => { const all = play([1, 2, 3, 4, 5].map((chain) => shot(8 + chain * 3, { chain }))); expect(all.map((c) => c.caption)).toEqual(["Mega kill"]); });
test("a run kept alive by a slow reload is still one clip", () => { const kills = [shot(10), shot(17, { chain: 2 }), shot(24, { chain: 3 })]; expect(play(kills, (t) => t > 10 && t < 25)).toHaveLength(1); expect(play(kills, (t) => t > 10 && t < 25)[0]!.caption).toBe("Triple kill"); });
test("moments far apart get a clip each, and the clips don't overlap", () => { const all = play([shot(10), shot(12, { chain: 2 }), shot(20), shot(21, { chain: 2 })]); expect(all).toHaveLength(2); expect(all[1]!.from).toBeGreaterThanOrEqual(all[0]!.to); });
test("a very long run keeps its end", () => { const [c] = play(Array.from({ length: 12 }, (_, i) => shot(10 + i * 3, { chain: i + 1 }))); expect(c!.to - c!.from).toBeCloseTo(LONGEST); expect(c!.to).toBeCloseTo(43 + AFTER); expect(c!.caption).toBe("Go outside"); });

test("one plain hop off a wall is nothing, and neither are two", () => { expect(play([hop(10, 1)])).toEqual([]); expect(play([hop(10, 1), hop(10.6, 2)])).toEqual([]); });
test("a run of wall jumps is a clip, and a longer one is a better clip", () => { const [c] = play([1, 2, 3, 4].map((n) => hop(9 + n * 0.6, n))); expect(c!.caption).toBe("4 wall jumps"); expect(worth(hop(1, 6))).toBeGreaterThan(worth(hop(1, 3))); });
test("a wall jump into a kill counts for a lot, even just one", () => { expect(worth(shot(10, { hops: 1 }))).toBeGreaterThan(worth(shot(10), shot(12, { chain: 2 }))); expect(worth(shot(10, { hops: 1 }))).toBeGreaterThan(worth(hop(10, 5))); });
test("captions say what happened, best part first", () => {
  expect(called(shot(1, { hops: 1, head: true, distance: 84 }))).toBe("Wall jump, 84 m headshot"); expect(called(shot(1), shot(2, { chain: 2 }), shot(3, { chain: 3 }))).toBe("Triple kill");
  expect(called(shot(1, { distance: 12 }, { by: "ramrod" }))).toBe("Fired the ramrod"); expect(called(shot(1, { head: true }, { eye: true }))).toBe("Shot your eye out, headshot"); expect(called(shot(1, {}, { walls: 1 }))).toBe("Through the wall"); expect(called(shot(1, { distance: 40 }, { scoped: false }))).toBe("No scope"); expect(called(shot(1, { weapon: "Potato cannon" }))).toBe("Mashed");
});

test("bigger multi-kills are worth more, all the way up", () => { const by = [2, 3, 4, 5, 6, 8].map((n) => worth(...Array.from({ length: n }, (_, i) => shot(i, { chain: i + 1 })))); expect([...by].sort((a, b) => a - b)).toEqual(by); expect(new Set(by).size).toBe(by.length); });
test("the winning kill makes a clip out of a plain one", () => { const out: Clip[] = [], c = new Clipper((k) => out.push(k)); c.add(shot(10)); c.won(); expect(c.finish(10.5)).toBe(false); expect(c.finish(10 + AFTER)).toBe(true); expect(out.map((k) => k.caption)).toEqual(["Winning kill"]); });
test("leaving in the middle keeps what there was", () => { const out: Clip[] = [], c = new Clipper((k) => out.push(k)); c.add(shot(10)); c.add(shot(11, { chain: 2 })); c.stop(11.4); expect(out[0]!.to).toBeCloseTo(11.4); c.tick(99); expect(out).toHaveLength(1); });
test("the caption never gives away what's still to come", () => { const c = new Clipper(() => {}); c.add(shot(10)); expect(c.caption(10.1)).toBe(""); c.add(shot(11, { chain: 2 })); expect(c.caption(11.1)).toBe("Double kill"); c.add(shot(12, { chain: 3 })); expect(c.caption(12.1)).toBe("Triple kill"); expect(c.caption(12 + AFTER + 0.1)).toBe(""); });

const clip = (id: string, w: number, kind: string, from: number, long = 6) => ({ id, worth: w, kind, from, to: from + long }), ids = (l: { id: string }[]) => l.map((c) => c.id);
test("a reel mixes things up instead of showing five of the same", () => { const all = [100, 98, 96, 94, 92].map((w, i) => clip(`triple${i}`, w, "multi", i * 10)); const got = ids(pick([...all, clip("wall", 60, "wall jump", 60), clip("long", 55, "shot", 70)], 4, 60)); expect(got).toContain("wall"); expect(got).toContain("long"); expect(got).toContain("triple0"); });
test("a reel plays in the order things happened", () => expect(ids(pick([clip("b", 50, "x", 20), clip("a", 40, "y", 5), clip("c", 90, "z", 40)], 5, 60))).toEqual(["a", "b", "c"]));
test("a reel stays short, but one long clip is always allowed", () => { expect(ids(pick([clip("best", 90, "x", 0, 20), clip("long", 80, "y", 30, 20), clip("short", 40, "z", 60, 5)], 5, 30))).toEqual(["best", "short"]); expect(pick([clip("only", 90, "x", 0, 20)], 5, 10)).toHaveLength(1); });

const kept = (id: string, worth: number, when: number, mine = false) => ({ id, worth, bytes: 10, when, mine }), out = (all: ReturnType<typeof kept>[], room: number) => { const l = spill(all, room); return l && ids(l); };
test("a full shelf drops the weakest, and the older of two equals", () => { const all = [kept("strong", 90, 1), kept("old", 40, 1), kept("new", 40, 2), kept("weak", 30, 9)]; expect(out(all, 40)).toEqual([]); expect(out(all, 30)).toEqual(["weak"]); expect(out(all, 25)).toEqual(["weak", "old"]); });
test("a new clip weaker than everything on a full shelf doesn't push anything out", () => expect(out([kept("a", 90, 1), kept("b", 80, 2), kept("new", 40, 3)], 20)).toEqual(["new"]));
test("what you recorded yourself is never what goes", () => { const all = [kept("mine", 0, 1, true), kept("great", 200, 2), kept("good", 90, 3)]; expect(out(all, 20)).toEqual(["good"]); expect(out(all, 10)).toEqual(["good", "great"]); expect(out([kept("mine", 0, 1, true), kept("also mine", 0, 2, true)], 10)).toBeNull(); });
