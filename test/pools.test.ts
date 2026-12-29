import { describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { PHYSICS, type Physics } from "../src/game/config";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";

setDefaultTimeout(60_000);
/** A pool people can get to. `reach` is how far from its middle you're out of it on every side, and `jump` is for one with a wall or stones round it. */
interface Pool { name: string; map: string; at: readonly [x: number, z: number]; water: number; deep: number; reach: readonly [x: number, z: number]; jump?: boolean }
const POOLS: Pool[] = [
  { name: "the bath house", map: "paperlanterns", at: [20.4, 22.9], water: 0.34, deep: 0.74, reach: [2, 3.1] },
  { name: "the other bath house", map: "paperlanterns", at: [-20.4, -22.9], water: 0.34, deep: 0.74, reach: [2, 3.1] },
  { name: "the garden pond", map: "paperlanterns", at: [22.4, 35.3], water: -0.08, deep: 0.5, reach: [2.4, 2.4], jump: true },
  { name: "the villa's pool", map: "harvest", at: [30, 53.5], water: 6.08, deep: 0.74, reach: [4.7, 3.2] },
  { name: "the oasis", map: "longwayround", at: [-14, -67], water: 0.26, deep: 0.7, reach: [4.3, 4.3], jump: true },
  { name: "the tiled fountain", map: "longwayround", at: [-34.4, -21], water: 0.59, deep: 0.2, reach: [2, 1.4], jump: true },
  { name: "the well", map: "longwayround", at: [-31, 30], water: 0.63, deep: 0.23, reach: [1.6, 1.6], jump: true },
  { name: "the fountain", map: "viaduct", at: [33.9, 27.6], water: 0.53, deep: 0.3, reach: [2.6, 1.8], jump: true },
  { name: "the spring", map: "staredown", at: [-8, 77.4], water: 0.545, deep: 0.26, reach: [1.6, 1.6], jump: true },
  { name: "the paddling pool", map: "rooftops", at: [4.2, 4.8], water: 6.25, deep: 0.19, reach: [1.3, 1.3], jump: true },
  { name: "the park fountain", map: "blockparty", at: [48.6, 24], water: 0.62, deep: 0.42, reach: [5.4, 4.8] },
  { name: "the other park fountain", map: "blockparty", at: [-48.6, -24], water: 0.62, deep: 0.42, reach: [5.4, 4.8] },
  { name: "the bowl over it", map: "blockparty", at: [48.1, 23], water: 2.17, deep: 0.09, reach: [2.9, 1.8], jump: true },
  { name: "the duck tank", map: "blockparty", at: [-20.3, 17.5], water: 0.67, deep: 0.3, reach: [1.1, 1.1], jump: true },
];
const SIDES = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4), DOWN = new THREE.Vector3(0, -1, 0);
const keys = (down: Set<Action>, jump = false) => ({ down, take: (a: Action) => jump && a === "jump", axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) }) as unknown as Input;

for (const p of POOLS) describe(`${p.name} on ${p.map}`, () => {
  const [x, z] = p.at, load = async () => { const def = await loadMap(p.map), world = new Collision(buildKit(def).soup); return { def, world }; }, out = (q: THREE.Vector3) => Math.abs(q.x - x) > p.reach[0] || Math.abs(q.z - z) > p.reach[1];
  const wade = (world: Collision, physics: Physics = "core") => { const w = new Player(world, physics); w.spawn(new THREE.Vector3(x, p.water + 0.1, z), 0); for (let t = 0; t < 1; t += 1 / 60) w.update(1 / 60, keys(new Set()), 0, 1); return w; };
  test("you sink in it, and not so far that anybody crouching is out of sight", async () => {
    const { world } = await load(), w = wade(world), deep = p.water - w.pos.y; expect(deep).toBeGreaterThan(p.deep); expect(deep).toBeLessThan(0.8);
  });
  // jump pressed on every frame, or tapped now and then: under Core, a jump straight off each landing from a standstill never gets going
  test("you can get out on every side, under either physics", async () => {
    const { world } = await load(), leaves = (physics: Physics, yaw: number, every: number) => { const w = wade(world, physics); w.yaw = yaw; let n = 0; for (; n < 240 && !out(w.pos); n++) w.update(1 / 60, keys(new Set<Action>(["forward"]), !!p.jump && n % every === 0), 0, 1); return out(w.pos); };
    for (const physics of PHYSICS) for (const yaw of SIDES) expect({ physics, yaw, out: leaves(physics, yaw, 1) || leaves(physics, yaw, 21) }).toEqual({ physics, yaw, out: true });
  });
  test("a bot that's in it knows the way out, and nothing lies over the water", async () => {
    const { def, world } = await load(), nav = new Nav(world, def), home = new THREE.Vector3(...def.spawns[0]![0]!); expect(nav.path(new THREE.Vector3(x, p.water - p.deep, z), home)).not.toBeNull(); expect(world.cast(new THREE.Vector3(x, p.water + 0.5, z), DOWN, 2)!.distance).toBeGreaterThan(p.deep + 0.5);
  });
});

test("a bathtub on Block Party is too narrow to stand down in, and never holds on to whoever lands in it", async () => {
  const world = new Collision(buildKit(await loadMap("blockparty")).soup);
  for (const s of [1, -1]) for (const along of [-0.5, 0, 0.5]) { const w = new Player(world); w.spawn(new THREE.Vector3(s * -31.12, 4.1, s * (57.85 + along)), 0); for (let t = 0; t < 1; t += 1 / 60) w.update(1 / 60, keys(new Set()), 0, 1); expect(w.pos.y).toBeGreaterThan(3.75); w.yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2; let t = 0; for (; t < 2 && w.pos.y > 3.5; t += 1 / 60) w.update(1 / 60, keys(new Set<Action>(["forward"]), true), 0, 1); expect({ s, along, y: w.pos.y < 3.5 }).toEqual({ s, along, y: true }); }
});
