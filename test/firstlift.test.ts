import { expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import type { Physics } from "../src/game/config";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";
import { jumps } from "./jumps";

/** The painted takeoffs on the south side. The north side is the same in a mirror. */
await jumps("firstlift", [
  { name: "station onto the first bench", from: [2.65, 14.3, 83], toward: "z-", edge: 78, lands: 13.6, past: 75.6 },
  { name: "lift tower onto the next bench", from: [2.65, 13.6, 39.8], toward: "z-", edge: 36, lands: 12.8, past: 33.8 },
  { name: "hut roof onto the first bench", from: [2.65, 11.9, 1], toward: "z+", edge: 6, lands: 11.7, past: 8 },
  { name: "top roof of the hamlet to the middle one", from: [26, 15.6, 74], toward: "z-", edge: 66.5, lands: 13.7, past: 62.5 },
  { name: "middle roof to the bottom one", from: [25.8, 13.8, 59], toward: "z-", edge: 51.5, lands: 10.7, past: 47.5 },
]);

/** Runs the whole lift, bench to bench, without touching the snow. */
function ride(world: Collision, from: [number, number, number], south: boolean, to: number, physics: Physics) {
  const down = new Set<Action>(["forward", "sprint"]), hit = new Set<Action>(), pad = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input, p = new Player(world, physics), g = south ? -1 : 1, ray = new THREE.Vector3(0, -1, 0); p.spawn(new THREE.Vector3(...from), south ? 0 : Math.PI);
  let low = Infinity;
  for (let t = 0; t < 40 && (to - p.pos.z) * g > 0; t += 1 / 60) {
    const ground = p.move.at === "ground" || p.move.at === "slide", over = world.cast(new THREE.Vector3(p.pos.x, p.pos.y + 0.3, p.pos.z + g * 0.45), ray, 1.2);
    if (ground && !over) { hit.add("jump"); down.add("jump"); } else if (p.vel.y < 0) down.delete("jump");
    p.update(1 / 60, pad, 0, 1); low = Math.min(low, p.pos.y);
  }
  return { low, z: p.pos.z };
}
for (const physics of ["core", "current"] as const) test(`the lift can be run from one lodge to the other (${physics})`, async () => {
  const world = new Collision(buildKit(await loadMap("firstlift")).soup);
  for (const x of [2.65, -2.65]) { const a = ride(world, [x, 14.3, 83], true, 8, physics), b = ride(world, [x, 11.9, 4.5], false, 80, physics); console.log({ x, physics, down: a, up: b }); for (const r of [a, b]) expect(r.low).toBeGreaterThan(9.5); expect(a.z).toBeLessThan(8.1); expect(b.z).toBeGreaterThan(79.9); }
}, 60_000);
