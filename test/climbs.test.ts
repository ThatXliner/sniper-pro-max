import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Hit, Person } from "../src/game/actor";
import { noTags } from "../src/game/actor";
import type { Bot } from "../src/game/bots";
import type { Rig } from "../src/game/rig";
import { Horde } from "../src/game/zombies";
import { perches } from "../tools/perches";
import { field, type Field } from "../tools/zombies";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), STEP = 1 / 40, nobody = { setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false } as unknown as Rig;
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
});
