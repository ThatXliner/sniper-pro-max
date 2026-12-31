import { describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Person } from "../src/game/actor";
import { baseOf, HOME, RUINS, siteOf, sitesOf } from "../src/game/bases";
import type { Rig } from "../src/game/rig";
import { readRun, newest, readSlots, Runs, SLOTS, type Saved } from "../src/game/runs";
import { STAGE, WORKS, Works, isWall } from "../src/game/works";
import { Horde, LULL } from "../src/game/zombies";
import { field } from "../tools/zombies";

setDefaultTimeout(120_000);
const shelf = (text: string | null = null) => { const kept = new Map(text === null ? [] : [["sniper-pro-max-runs", text]]); return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }; };
const score = { kills: 40, heads: 30, shots: 60, hits: 44, longest: 120 }, run = (o: Partial<Saved> = {}): Saved => ({ site: "drawbridge-camp", wave: 3, clock: 300, killed: 40, works: { money: 250, built: [["gate", 1, 0.5]], gear: [] }, score, at: 1000, ...o });
const nobody = () => ({ setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false }) as unknown as Rig;
/** A bare place with somebody standing in it. */
const open = async (map: string) => {
  const f = await field(map), base = baseOf(map)!, me = { id: 1, team: 0, human: true, alive: true, down: false, pos: new THREE.Vector3(0, 0, 24), vel: new THREE.Vector3(), head: (o: THREE.Vector3) => o.set(0, 1.6, 24), chest: (o: THREE.Vector3) => o.set(0, 1.2, 24), hurt: () => false } as unknown as Person;
  const h = new Horde(base, f.world.apart(), f.nav, () => [me], nobody, undefined, () => 0.5, false); return { h, w: new Works(base, h.wards, h) };
};

describe("runs you put down", () => {
  test("each slot keeps its own, and emptying one leaves the others", () => {
    const store = shelf(), r = new Runs(store); expect(r.all).toEqual(Array(SLOTS).fill(null)); expect(r.latest).toBe(0); expect(r.empty).toBe(0);
    r.put(0, run()); r.put(2, run({ at: 2000, wave: 9 })); const later = new Runs(store); expect(later.all[0]!.wave).toBe(3); expect(later.latest).toBe(2); expect(later.empty).toBe(1);
    later.put(2, null); expect(later.all).toEqual([run(), null, null]); later.put(1, run()); later.put(2, run()); expect(later.empty).toBe(-1); later.put(-1, run({ wave: 50 })); expect(later.all.map((x) => x!.wave)).toEqual([3, 3, 3]);
  });
  test("what can't be read is an empty slot", () => {
    for (const text of ["", "{", "7", "null", JSON.stringify([{ site: "souk" }, { ...run(), site: "souk" }, { ...run(), wave: "x" }]), JSON.stringify([{ ...run(), works: { money: 1, built: [[1]], gear: [] } }])]) expect(new Runs(shelf(text)).all).toEqual([null, null, null]);
    const blocked = new Runs({ getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } }); blocked.put(0, run()); expect(blocked.all[0]).toBeNull();
  });
  test("a place comes back as it was left, with the next wave the one after", async () => {
    const a = await open("drawbridge"), up = (id: string, to: number) => { const i = a.h.wards.list.findIndex((q) => q.plan.id === id); a.w.money = 1e6; a.h.wave = 99; while (a.w.levels[i]! < to) expect(a.w.build(i, a.w.levels[i]!, a.w.job(i)!.what, 1)).toBe(true); return i; };
    up("flag", WORKS.flag.tiers.length); const gate = up("gate", 2); up("sentry-yard", 3); a.h.wards.set(gate, a.h.wards.list[gate]!.full * 0.4); a.w.money = 777;
    const b = await open("drawbridge"); b.w.restore(JSON.parse(JSON.stringify(a.w.kept))); b.h.resume(12, 900, 500);
    expect(b.w.money).toBe(777); expect(b.w.levels).toEqual(a.w.levels); expect(b.h.wards.list.map((w) => [w.hp, w.full])).toEqual(a.h.wards.list.map((w) => [w.hp, w.full])); expect(b.h.wards.stout).toBe(a.h.wards.stout); expect(b.h.place).toBe(STAGE.stronghold);
    b.h.update(LULL - 1); expect(b.h.wave).toBe(12); for (let t = 0; t < 2; t += 0.05) b.h.update(0.05); expect(b.h.wave).toBe(13);
  });
  test("the next step that was paid for but isn't up yet still goes up", async () => {
    const { w } = await open("drawbridge-camp"); w.restore({ money: 0, built: [["flag", 1, 1], ["gone", 2, 1]], gear: [] }); expect(w.due).toBe("drawbridge-logs"); expect(WORKS.flag.tiers[w.raised - 1]!.name).toBe("Log front");
  });
  test("worn walls, holes in them and what was built at a ruin all come back, at every step", async () => {
    for (const map of sitesOf(HOME)) {
      const site = siteOf(map, RUINS), a = await open(site); a.h.wave = 99; a.w.money = 1e6; a.w.plots.forEach((p, i) => { if (p.kind !== "flag" && a.w.job(i)) a.w.build(i, a.w.levels[i]!, a.w.job(i)!.what, 1); }); const walls = a.w.plots.flatMap((p, i) => (isWall(p.kind) ? [i] : [])); walls.forEach((i, k) => a.h.wards.set(i, k % 2 ? 0 : a.h.wards.list[i]!.full * 0.3));
      const got = readRun(JSON.parse(JSON.stringify(run({ site, works: a.w.kept })))); expect(got?.site).toBe(site); expect(got!.works).toEqual(JSON.parse(JSON.stringify(a.w.kept))); const b = await open(got!.site); b.w.restore(got!.works); expect(b.w.levels).toEqual(a.w.levels); const hps = (h: Horde) => h.wards.list.map((w) => +w.hp.toFixed(3)); expect(hps(b.h)).toEqual(hps(a.h)); expect(b.w.levels[b.w.plots.findIndex((_, i) => b.h.wards.list[i]!.plan.id === "gun-farm")]).toBe(1);
    }
  });
  test("a run can be put down and picked up at every step, with ruins repaired and with one only just paid for", async () => {
    for (const site of [...sitesOf(HOME), siteOf("drawbridge-camp", ["farm"]), siteOf("drawbridge-moat", RUINS)]) {
      const store = shelf(), a = await open(site); a.w.money = 1e5; a.w.plots.forEach((p, i) => { if (p.kind !== "flag" && a.w.job(i)) a.w.build(i, a.w.levels[i]!, a.w.job(i)?.what ?? "build", 1); });
      new Runs(store).put(1, run({ site, works: a.w.kept })); const kept = new Runs(store).all[1]!; expect(kept.site).toBe(site); const b = await open(kept.site); b.w.restore(kept.works); expect(b.w.levels).toEqual(a.w.levels); expect(b.w.money).toBe(a.w.money); expect(b.w.due).toBe(a.w.due); expect(b.w.stage).toBe(baseOf(site)!.stage);
      const whole = siteOf(site.split("+")[0]!, RUINS); expect(b.w.due).toBe(whole === site ? null : whole);
    }
    expect(new Runs(shelf(JSON.stringify([run({ site: "drawbridge-camp+moon" }), run({ site: "drawbridge-camp+farm+tower" })]))).all).toEqual([null, null, null]);
  });
  test("a run from when friends had a place of their own moves to a free one, or waits for one", () => {
    const old = (n: number) => JSON.stringify([...Array.from({ length: SLOTS }, (_, i) => (i < n ? run({ wave: i + 1 }) : null)), run({ wave: 7 })]), waves = (r: Runs) => r.all.map((x) => x?.wave ?? 0);
    const one = shelf(old(1)); expect(waves(new Runs(one))).toEqual([1, 7, 0]); const r = new Runs(one); r.put(1, null); expect(waves(new Runs(one))).toEqual([1, 0, 0]);
    const full = shelf(old(SLOTS)), f = new Runs(full); expect(waves(f)).toEqual([1, 2, 3]); f.put(0, run({ wave: 4 })); expect(waves(new Runs(full))).toEqual([4, 2, 3]); f.put(1, null); expect(waves(new Runs(full))).toEqual([4, 7, 3]); expect(waves(new Runs(full))).toEqual([4, 7, 3]);
  });
  test("of two copies the later wins, and a cleared place stays clear", () => {
    const old = readSlots([run({ wave: 3, at: 100 }), run({ wave: 5, at: 900 })]), now = readSlots([{ at: 200 }, run({ wave: 4, at: 300 }), run({ at: 50 })]);
    for (const m of [newest(old, now), newest(now, old)]) expect(m).toEqual([{ at: 200 }, run({ wave: 5, at: 900 }), run({ at: 50 })]);
  });
  test("going on with a run beats the copy it came from, even on a computer whose clock is behind", () => { const r = new Runs(shelf()); r.put(0, run({ wave: 3, at: 5000 })); const copy = r.slots; r.put(0, run({ wave: 4, at: 1000 })); expect(r.merge(copy)).toBe(false); expect(r.all[0]!.wave).toBe(4); });
  test("a run nobody could have saved isn't taken", () => { for (const bad of [run({ wave: 1.5 }), run({ wave: 1e9 }), run({ works: { money: 1, built: [["gate", 0.5, 1]] } }), run({ works: { money: 1, built: [["gate", 1, 9]] } })]) expect(readSlots([bad])[0]).toBeNull(); });
});
