import { describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { newContact } from "../src/engine/collision";
import type { Person } from "../src/game/actor";
import { BASES } from "../src/game/bases";
import type { Rig } from "../src/game/rig";
import { WORKS, Works, isWall } from "../src/game/works";
import { BREEDS, Horde } from "../src/game/zombies";
import { field } from "../tools/zombies";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), STEP = 1 / 30, WALLED = Object.keys(BASES).filter((m) => BASES[m]!.wards.some((w) => w.wall));
const nobody = () => ({ setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false }) as unknown as Rig;
/** A place with somebody in the middle of it whom nothing can kill and who never fires a shot. */
const open = async (map: string) => {
  const f = await field(map), pos = f.nav.footing(V(...f.base.core), 3), me = { id: 1, name: "You", team: 0, human: true, alive: true, down: false, pos, vel: V(0, 0, 0), head: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.6), chest: (o: THREE.Vector3) => o.copy(pos).setY(pos.y + 1.2), hurt: () => false } as unknown as Person;
  let seed = 1; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647, h = new Horde(f.base, f.world.apart(), f.nav, () => [me], nobody, undefined, roll, false), w = new Works(f.base, h.wards, h), walls = h.wards.list.flatMap((q, i) => (q.plan.wall ? [i] : [])), full = (i: number) => h.wards.list[i]!.full;
  const play = (s: number, each: () => void = () => {}) => { for (let t = 0; t < s; t += STEP) { h.update(STEP); each(); } };
  /** Every gate barred with the best there is, and the fight of wave `n` about to begin. */
  const fight = (n: number) => { w.plots.forEach((p, i) => { if (p.kind === "barricade") { h.wards.build(i, 4000); h.wards.set(i, 4000); } }); h.wave = n - 1; h.phase = { at: "rest", left: 0 }; };
  return { f, me, h, w, walls, full, play, fight };
};
/** Which weak places anybody small has gone through. */
const crossings = (h: Horde, walls: number[]) => { const side = new Map<string, number>(), out: number[] = []; return { out, look: () => { for (const z of h.bots) if (z.alive && !BREEDS[h.kindOf(z)].giant) for (const i of walls) { const b = h.wards.list[i]!.block, a = (z.pos.x - b.x) * b.ux + (z.pos.z - b.z) * b.uz, c = (z.pos.z - b.z) * b.ux - (z.pos.x - b.x) * b.uz, k = `${z.id} ${i}`; if (Math.abs(a) > b.wide || Math.abs(c) > b.deep + 1 || z.pos.y > 1.5) { side.delete(k); continue; } const was = side.get(k); if (was && was !== Math.sign(c)) out.push(i); side.set(k, Math.sign(c)); } } }; };

describe("walls that wear down", () => {
  test("every weak place is a hole in the map with wall either side of it, and is walked through once it's open", async () => {
    for (const m of WALLED) { const { base, world, nav } = await field(m); for (const { id, at: [x, , z], yaw, wide, wall } of base.wards) { if (!wall) continue; const nx = Math.sin(yaw), nz = Math.cos(yaw), ux = Math.cos(yaw), uz = -Math.sin(yaw), D = wall.deep + 1.6, clear = (u: number) => world.clear(V(x + ux * u + nx * D, 1.2, z + uz * u + nz * D), V(x + ux * u - nx * D, 1.2, z + uz * u - nz * D), -1, 0);
      expect([-0.8, 0, 0.8].map(clear), `${m} ${id}`).toEqual([true, true, true]); expect([-wide - 0.5, wide + 0.5].map(clear), `${m} ${id}`).toEqual([false, false]); expect(nav.straight(nav.nearest(V(x + nx * D, 0, z + nz * D)), nav.nearest(V(x - nx * D, 0, z - nz * D))), `${m} ${id}`).toBe(true); } }
  });
  test("a standing one lets nobody through, and one that has given does", async () => {
    for (const m of ["drawbridge-ring", "drawbridge-stone"]) { const a = await open(m), shut = crossings(a.h, a.walls); a.fight(10); a.play(90, shut.look); expect(shut.out, m).toEqual([]); const b = await open(m), holes = crossings(b.h, b.walls); b.fight(10); for (const i of b.walls) b.h.wards.set(i, 0); b.play(90, holes.look); expect(holes.out.length, m).toBeGreaterThan(20); }
  });
  test("the walk over a standing one is as open as any other, so nobody is out of reach up there", async () => {
    let over = 0; for (const m of WALLED) { const { h, f: { nav }, walls } = await open(m); for (const i of walls) { const { at, block: b } = h.wards.list[i]!; for (let c = 0; c < nav.size; c++) { const x = nav.x[c]! - at.x, z = nav.z[c]! - at.z; if (Math.abs(x * b.ux + z * b.uz) > b.wide || Math.abs(z * b.ux - x * b.uz) > b.deep) continue; const top = nav.y[c]! > at.y + 1.5; over += +top; const toll = h.wards.toll(nav.x[c]!, nav.z[c]!, nav.y[c]!); expect(top ? toll === 1 : toll > 1000, `${m} ${i}`).toBe(true); } } }
    expect(over).toBeGreaterThan(20); const { h, f, me } = await open("drawbridge-walls"); me.pos.copy(f.nav.footing(V(...f.base.perch), 3)); h.wave = 9; h.phase = { at: "rest", left: 0 }; let near = Infinity; for (let t = 0; t < 150 && near > 2; t += STEP) { h.update(STEP); for (const z of h.bots) if (z.alive && !BREEDS[h.kindOf(z)].giant) near = Math.min(near, z.pos.distanceTo(me.pos)); } expect(near).toBeLessThan(2);
  });
  test("whoever is in the hole when it's made good is let out of it, one of you or one of them", async () => {
    for (const m of ["drawbridge-ring", "drawbridge-stone"]) { const { h, f, walls } = await open(m), world = f.world.apart(); for (const i of walls) { const { at, block: b } = h.wards.list[i]!, p = V(at.x + b.ux * 0.7, 0.02, at.z + b.uz * 0.7), hit = newContact(); world.blocks = [b]; for (let k = 0; k < 20; k++) world.capsule(p, 0.34, 1.8, hit); expect(Math.abs((p.z - at.z) * b.ux - (p.x - at.x) * b.uz), `${m} ${i}`).toBeGreaterThan(b.deep); }
      const i = walls[0]!, { at, block: b } = h.wards.list[i]!; h.wards.set(i, 0); h.phase = { at: "rest", left: 1e6 }; h.update(STEP); const z = h.raise("walker", h.nav.footing(at, 2))!; h.wards.set(i, 1e9); let out = 0; for (let t = 0; t < 40 && !out; t += STEP) { h.update(STEP); if (Math.hypot(z.pos.x - at.x, z.pos.z - at.z) > b.deep + 2) out = t; } expect(out, m).toBeGreaterThan(0); }
  });
  test("a wave nobody fires at takes a little off a wall, however many of them there are, and the quiet gives nothing back", async () => {
    const { h, walls, full, play, fight } = await open("drawbridge-ring"); fight(12); play(120); const worst = Math.min(...walls.map((i) => h.wards.list[i]!.hp / full(i))); expect(worst).toBeLessThan(0.95); expect(worst).toBeGreaterThan(0.4); const was = walls.map((i) => h.wards.list[i]!.hp); h.wards.mend(); expect(walls.map((i) => h.wards.list[i]!.hp)).toEqual(was);
  });
  test("one can be repaired from inside for a share of its price, and asks for nothing while it's whole", async () => {
    const { h, w, walls, full } = await open("drawbridge-stone"), i = walls[2]!, inside = w.plots[i]!.at.clone().setX(w.plots[i]!.at.x + 1.8), price = WORKS.stone.tiers[0]!.price; expect(w.near(inside)).not.toBe(i); expect(w.job(i)).toBeNull();
    h.wards.set(i, 0); expect(w.near(inside)).toBe(i); expect(w.job(i)).toMatchObject({ what: "repair", price: price / 2 }); h.wards.set(i, full(i) / 2); expect(w.job(i)!.price).toBe(price / 4); w.money = price; expect(w.build(i, 1, "repair", 1)).toBe(true); expect(w.money).toBe(price * 0.75); expect(h.wards.list[i]!.hp).toBe(full(i));
  });
  test("a wall stays as worn when a run is put down or the place grows round it, and a new one starts whole", async () => {
    const a = await open("drawbridge-ring"), i = a.walls[0]!, left = 0.3; a.h.wards.set(i, a.full(i) * left); a.h.wards.set(a.walls[1]!, 0); const b = await open("drawbridge-ring"); b.w.restore(JSON.parse(JSON.stringify(a.w.kept))); expect(b.h.wards.list.map((q) => q.hp)).toEqual(a.h.wards.list.map((q) => q.hp));
    const share = () => Object.fromEntries(a.h.wards.list.flatMap((q) => (q.plan.wall ? [[q.plan.id, q.hp / q.full]] : []))), { money } = a.w; a.w.resite(BASES["drawbridge-fort"]!); expect(share()["logs-front-w"]).toBeCloseTo(left); expect(share()["logs-front-e"]).toBe(0); a.w.resite(BASES["drawbridge-front"]!); expect(new Set(Object.values(share()))).toEqual(new Set([1])); expect(a.w.money).toBe(money);
    expect(a.w.plots.some((p) => isWall(p.kind))).toBe(true); a.w.resite(BASES["drawbridge-moat"]!); expect(a.w.plots.some((p) => isWall(p.kind))).toBe(false);
  });
  test("a friend's screen has the same walls as the run it's in", async () => { const a = await open("drawbridge-ring"), b = await open("drawbridge-ring"); a.h.wards.set(a.walls[1]!, 0); a.h.wards.hurt(a.walls[0]!, 1234); b.w.adopt(a.w.now, a.h.wards.list.map((q) => Math.round(q.hp))); expect(b.h.wards.list.map((q) => q.hp)).toEqual(a.h.wards.list.map((q) => q.hp)); expect(b.h.wards.standing(b.walls[1]!)).toBe(false); });
});
