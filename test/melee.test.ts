import { expect, test } from "bun:test";
import { KNIVES, RIFLES, weaponOf } from "../src/game/config";
import { Swing, blunt } from "../src/game/melee";
import { TWINS, beatenBy, bestAt, pairs, paysWith, sluggish } from "../tools/melee";

const knife = (id: string) => KNIVES.find((k) => k.id === id)!;
type Foe = { b: string };
/** Plays a swing frame by frame, `arcs` saying who is in the arc at each moment (as a fraction of the swing). Returns who was hit and when. */
function play(id: string, arcs: (t: number) => string[], fps = 60) {
  const k = knife(id), s = new Swing<string>(k), hits: [string, number][] = [], dt = 1 / fps / k.swing; let t = 0, was = 0;
  for (let i = 0; t < 1; i++) {
    t = Math.min(1.5, (i + 1) * dt); if (s.live(was, t)) for (const f of s.take(arcs(t).map((b): Foe => ({ b })))) hits.push([f.b, t]);
    was = t;
  }
  return hits;
}

test("a KA-BAR stabs the moment you press, and everything else only once it has been drawn back and starts forward", () => {
  expect(new Swing<string>(knife("kabar")).live(0, 0)).toBe(true);
  for (const k of [...KNIVES, RIFLES.find((r) => r.id === "musket")!.flint!.bayonet]) if (k.id !== "kabar") { expect(k.window[0]).toBeGreaterThan(0.15); expect(new Swing<string>(k).live(0, 0.1)).toBe(false); }
});
test("a KA-BAR pays for killing from the front in one stab by having to get close: only the bottle, which breaks, reaches less", () => {
  const kabar = knife("kabar"), oneStab = KNIVES.filter((k) => k.front >= 100);
  for (const k of oneStab) if (k.id !== "kabar" && !k.breaks) expect(k.reach).toBeGreaterThan(kabar.reach);
  expect(knife("bottle").reach).toBeLessThan(kabar.reach);
});
test("the arc is shut before its window opens and after it closes", () => {
  const s = new Swing<string>(knife("bat")), [open, close] = knife("bat").window;
  expect(s.live(0, open - 0.01)).toBe(false); expect(s.live(0, open)).toBe(true); expect(s.live(close - 0.01, close + 0.05)).toBe(true); expect(s.live(close + 0.001, close + 0.05)).toBe(false);
});
test("a target that walks into the arc halfway through the swing is hit", () => { for (const k of KNIVES) { const [open, close] = k.window, mid = (open + close) / 2; expect(play(k.id, (t) => (t >= mid ? ["a"] : [])).map(([b]) => b)).toEqual(["a"]); } });
test("a target that comes too late, after the arc has closed, is missed", () => { for (const k of KNIVES) expect(play(k.id, (t) => (t > k.window[1] + 0.1 ? ["a"] : []))).toEqual([]); });
test("a target is hit only once per swing, however many frames it stays in the arc", () => { for (const k of KNIVES) for (const fps of [30, 60, 240]) expect(play(k.id, () => ["a"], fps).filter(([b]) => b === "a")).toHaveLength(1); });
test("a weapon that doesn't cleave is done once it connects, and doesn't go on to someone who steps in after", () => {
  const solo = KNIVES.filter((k) => !k.cleave); expect(solo.length).toBeGreaterThan(0);
  for (const k of solo) expect(play(k.id, (t) => (t < k.window[1] / 2 ? ["a"] : ["a", "b"])).map(([b]) => b)).toEqual(["a"]);
});
test("a non-cleaving weapon takes the nearest of two in the arc", () => { const s = new Swing<string>(knife("kabar")); expect(s.take([{ b: "near" }, { b: "far" }]).map((f) => f.b)).toEqual(["near"]); expect(s.live(0, 0.1)).toBe(false); });
test("a cleaving weapon hits everyone in the arc, and whoever steps in later, each once", () => {
  for (const id of ["kukri", "bat", "hockey_stick"]) expect(play(id, (t) => (t < 0.4 ? ["a", "b"] : ["a", "b", "c"])).map(([b]) => b).sort()).toEqual(["a", "b", "c"]);
});
test("each swing starts clean", () => { const a = new Swing<string>(knife("kukri")), b = new Swing<string>(knife("kukri")); expect(a.take([{ b: "x" }])).toHaveLength(1); expect(b.take([{ b: "x" }])).toHaveLength(1); });
test("a window is a real part of the swing, and a knife stays out longer than the single frame it used to", () => { for (const k of KNIVES) { expect(k.window[0]).toBeGreaterThanOrEqual(0); expect(k.window[1]).toBeLessThanOrEqual(1); expect(k.window[1] - k.window[0]).toBeGreaterThan(0.25); } });

test("the machete reaches past every other blade and stays open longer than any other weapon", () => {
  const m = knife("machete"), len = (k: typeof m) => k.window[1] - k.window[0];
  for (const id of ["kabar", "karambit", "kukri"]) expect(m.reach).toBeGreaterThan(knife(id).reach);
  for (const k of KNIVES) if (k !== m) expect(len(m)).toBeGreaterThan(len(k));
});
test("a hammer ends it at the head and not in one anywhere else; a bat and a stick sweep", () => {
  const h = knife("hammer"); expect(h.head).toBeGreaterThanOrEqual(100); expect(h.front).toBeLessThan(100); expect(h.back).toBeGreaterThanOrEqual(100);
  for (const id of ["bat", "hockey_stick"]) expect(knife(id).cleave).toBe(true); expect(knife("bat").swing).toBeGreaterThan(knife("kukri").swing);
});
test("a hockey stick pushes whoever it hits", () => { expect(knife("hockey_stick").push).toBeGreaterThan(0); for (const k of KNIVES) if (k.id !== "hockey_stick") expect(k.push ?? 0).toBe(0); });
test("blunt things sound blunt, blades keep the knife's hit, and everything new has a swing of its own", () => { for (const k of KNIVES) { if (blunt(k)) expect(k.sound?.hit).not.toBe("knife_hit"); if (k.sound) expect(k.sound.swing).not.toBe("knife_swing"); } for (const id of ["machete", "bat", "hammer", "hockey_stick"]) expect(knife(id).sound).toBeDefined(); });
test("nothing is faster in the air than a bayonet is far, and every weapon can be picked up by what it is", () => {
  const bayonet = RIFLES.find((r) => r.id === "musket")!.flint!.bayonet; expect(bayonet.window[0]).toBeLessThan(bayonet.window[1]);
  for (const k of KNIVES) { expect(weaponOf(k.id)?.blade).toBe(k); expect(k.back).toBeGreaterThanOrEqual(Math.max(k.front, k.head ?? 0)); }
});

test("every weapon in the knife slot is the one to pick for something, and pays for it somewhere", () => { for (const k of KNIVES) { expect([k.id, bestAt(k).length]).not.toEqual([k.id, 0]); expect([k.id, paysWith(k).length]).not.toEqual([k.id, 0]); } });
test("no weapon in the knife slot is a twin of another, or beaten by one on every count", () => {
  for (const p of pairs()) expect([p.a.id, p.b.id, p.d >= TWINS]).toEqual([p.a.id, p.b.id, true]);
  for (const k of KNIVES) expect([k.id, beatenBy(k).map((o) => o.id)]).toEqual([k.id, []]);
});
test("pulling the knife never slows you down, and nothing takes long to swing", () => { expect(sluggish()).toEqual([]); });
test("the karambit runs fastest of all; the bat is the heaviest to carry", () => { const by = [...KNIVES].sort((a, b) => b.move - a.move); expect(by[0]!.id).toBe("karambit"); expect(by.at(-1)!.id).toBe("bat"); });
