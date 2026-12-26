import { expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";
import { jumps } from "./jumps";

/** Wing to loader to podium, across the apron. The other half is the same in a mirror. */
await jumps("finalcall", [
  { name: "wing tip to the loader", from: [31.5, 3.2, 26], toward: "z-", edge: 19.4, lands: 3.1, past: 17 },
  { name: "loader to the podium roof", from: [31.5, 3.1, 16.8], toward: "z-", edge: 11.6, lands: 3.2, past: 9 },
  { name: "podium roof back to the loader", from: [31.5, 3.2, 1], toward: "z+", edge: 9, lands: 3.1, past: 11.6 },
]);

/** Up the outside of the tower with nothing but the walk key: a porch stair, the podium roof, four flights, round the deck and in. */
test("you can walk into the control tower from the apron", async () => {
  const world = new Collision(buildKit(await loadMap("finalcall")).soup), down = new Set<Action>(["forward"]), pad = { down, take: () => false, axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input;
  const flights = [0, 1, 2, 3].flatMap((i) => { const x = i % 2 ? 33.25 : 34.75, y = 3.2 + 3.45 * i, z = i % 2 ? 3.15 : -3.15; return [[x, y, z], [x, y + 3.45, -z]]; });
  for (const side of [-1, 1]) {
    const way = [[24, 0, side * 2.4], [30.5, 3.2, side * 2.4], [31.4, 3.2, -3.4], ...flights, [35.6, 17, -3], [34.95, 17, -1.1], [35.05, 17, 0], [38, 17, 0]].map((p) => new THREE.Vector3(...p)), p = new Player(world); let next = 1;
    p.spawn(way[0]!, -Math.PI / 2); for (let t = 0; t < 25 && next < way.length; t += 1 / 60) { const g = way[next]!; p.yaw = Math.atan2(p.pos.x - g.x, p.pos.z - g.z); p.update(1 / 60, pad, 0, 1); if (Math.hypot(p.pos.x - g.x, p.pos.z - g.z) < 0.3 && Math.abs(p.pos.y - g.y) < 1) next++; }
    expect(p.pos.toArray().map((n) => Math.round(n))).toEqual([38, 17, 0]);
  }
});
