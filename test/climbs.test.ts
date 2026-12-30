import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Block } from "../src/engine/world";
import type { Hit, Person } from "../src/game/actor";
import { noTags } from "../src/game/actor";
import type { Bot } from "../src/game/bots";
import type { Rig } from "../src/game/rig";
import { DIRECTOR, Horde, type ZombieKind } from "../src/game/zombies";
import { perches } from "../tools/perches";
import { field, type Field } from "../tools/zombies";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), STEP = 1 / 40, LATE = DIRECTOR.plateau, nobody = { setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false } as unknown as Rig;
let f: Field; beforeAll(async () => { f = await field(); });
/** Somebody who stands there and takes it. */
const stander = (at: THREE.Vector3) => { const p = { id: 1, name: "You", team: 0, human: true, alive: true, down: false, took: 0, pos: at.clone(), vel: V(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.62), head: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.62), chest: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.2), trace: () => null, hurt: (h: Hit) => { p.took += h.damage; return false; } }; return p as typeof p & Person; };
const run = (who: Person, wave: number) => { const h = new Horde(f.base, f.world.apart(), f.nav, () => [who], () => nobody, undefined, () => 0.5, false); h.phase = { at: "rest", left: Infinity }; h.wave = wave; return h; };
const play = (h: Horde, seconds: number, until: () => boolean = () => false) => { for (let t = 0; t < seconds; t += STEP) { h.update(STEP); if (until()) return t; } return Infinity; };
const shoot = (z: Bot, by: Person, damage: number) => z.hurt({ zone: "torso", point: z.pos.clone(), dir: V(0, 0, 1), damage, from: by, weapon: "Scout", distance: 10, tags: noTags() });

describe("nowhere is out of reach", () => {
  test("every place somebody could stand can be walked or climbed to", async () => { const all = await perches("drawbridge", 1); expect(all.length).toBeGreaterThan(15000); expect(all.filter((p) => p.by === "none").map((p) => p.at.toArray())).toEqual([]); });
  test("a walker of the first wave gets at somebody on a roof, a tower and a wall", async () => {
    const all = (await perches("drawbridge", 3)).filter((p) => p.by === "climb" && p.at.y > 6); expect(all.length).toBeGreaterThan(10);
    for (const { at } of all.filter((_, i) => i % 5 === 0)) { const p = stander(at), h = run(p, 1), w = h.climbs.ways.up(at)[0]!; h.raise("walker", h.nav.footing(w.foot.clone().add(V(3, 0, 3)), 20)); expect(play(h, 400, () => p.took > 0)).toBeLessThan(400); }
  });
  test("a hit makes one lose its grip, and it has to start again from the ground", async () => {
    const ways = run(stander(V(0, 0, 21)), 1).climbs.ways, at = (await perches("drawbridge", 3)).find((p) => p.by === "climb" && ways.up(p.at).every((w) => w.over - w.foot.y > 5))!.at, p = stander(at), h = run(p, 1), z = h.raise("walker", ways.up(at)[0]!.foot)!; let from = 0;
    expect(play(h, 200, () => { if (!h.climbs.busy(z)) from = z.pos.y; return z.pos.y > from + 3; })).toBeLessThan(200);
    const high = z.pos.y; expect(shoot(z, p, 30)).toBe(false); play(h, 1.5); expect(z.alive).toBe(true); expect(z.pos.y).toBeLessThan(high - 2.5);
  });
  test("one knocked onto a ledge gets up and comes on", () => {
    const p = stander(V(16, 9.48, 20)), h = run(p, 3), z = h.raise("bomber", V(15.58, 0, 23.8))!; let came = false; expect(play(h, 60, () => h.climbs.busy(z) && z.pos.y > 4)).toBeLessThan(60);
    z.pos.set(15.58, 5.4, 26.33); h.climbs.drop(z, V(0, 0, 0)); play(h, 120, () => (came = !z.alive)); expect(came).toBe(true);
  });
  test("a titan finds its way up the stairs to the perch, wherever it comes at them from", () => {
    for (const [x, y] of [[10.5, 4.3], [9.2, 3.4], [10.1, 5], [12, 4]] as const) { const p = stander(V(23.25, 7, 0.25)), h = run(p, 12); for (let i = 0; i < h.wards.list.length; i++) h.wards.set(i, 0); h.raise("titan", h.nav.footing(V(x, 0, y), 3)); expect(play(h, 90, () => p.took > 0)).toBeLessThan(90); }
  });
  test("a wall put up or taken down is climbed as it stands", () => {
    const at = V(0, 3, -60), p = stander(at), h = run(p, 1), world = (h as unknown as { world: Field["world"] }).world, low = h.nav.footing(V(0, 0, -60), 8), wall: Block = { x: 0, y: low.y, z: -60, ux: 1, uz: 0, wide: 1.5, deep: 1.5, tall: 5, surface: "castle", team: 0 }; p.pos.copy(low);
    world.blocks.push(wall); world.stir(); p.pos.set(0, low.y + 5, -60); h.raise("walker", h.nav.footing(V(6, 0, -60), 8)); expect(play(h, 60, () => p.took > 0)).toBeLessThan(60);
    world.blocks.splice(world.blocks.indexOf(wall), 1); world.stir(); p.pos.copy(low); p.took = 0; for (const z of h.bots) if (z.alive) z.pos.copy(h.nav.footing(V(6, 0, -60), 8)), h.climbs.forget(z); expect(play(h, 60, () => p.took > 0)).toBeLessThan(60); expect(h.climbs.goals.length).toBe(1);
  });
});

describe("learning", () => {
  const dies = (h: Horde, x: number, z: number, n: number) => { for (let i = 0; i < n; i++) h.wits.mark(x, z); };
  test("late on, ground where a lot of them died looks worse to them, and is forgotten in time", () => { const h = run(stander(V(0, 0, 21)), LATE); dies(h, 5, -30, 10); h.wits.update(0); expect(h.wits.toll(5, -30)).toBeGreaterThan(3); expect(h.wits.toll(30, -30)).toBe(1); for (let t = 0; t < 300; t += 1) h.wits.update(1); expect(h.wits.toll(5, -30)).toBe(1); });
  test("early on they never learn", () => { const h = run(stander(V(0, 0, 21)), 2); dies(h, 5, -30, 10); h.wits.update(0); expect(h.wits.toll(5, -30)).toBe(1); });
  test("they come another way once enough have died on the first", () => {
    const walk = (deaths: boolean) => { const p = stander(V(0, 0, 21)), h = run(p, LATE), z = h.raise("titan" as ZombieKind, h.nav.footing(V(0, 0, -70), 8))!, by: THREE.Vector3[] = []; if (deaths) for (let x = -6; x <= 6; x += 4) for (let at = -50; at < -20; at += 4) dies(h, x, at, 12); play(h, 14, () => { by.push(z.pos.clone()); return false; }); return Math.max(...by.map((v) => Math.abs(v.x))); };
    expect(walk(true)).toBeGreaterThan(walk(false) + 4);
  });
  test("somebody nobody has fired from gives nothing away: they only know where their own fell", () => { const h = run(stander(V(0, 0, 21)), LATE); h.wits.update(60); for (const [x, z] of [[0, 21], [0, 0], [22, 1]]) expect(h.wits.toll(x!, z!)).toBe(1); });
});
