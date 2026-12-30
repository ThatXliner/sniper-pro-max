import { expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";
import type { V3 } from "../src/world/parts/forms";

/** Doors that once opened onto a rail, a wall, a bench or a desk: a step inside each one, and the way out of it. */
const DOORS: Record<string, [from: V3, dx: number, dz: number][]> = {
  stacked: [[[17.4, 9, 5], 1, 0], [[20.6, 9, 5], -1, 0]], goatpath: [[[6.85, 0, 11.2], 0, 1]], boxcanyon: [[[18, 4.8, 96.8], 0, -1]],
  crossingguard: [[[-11.8, 2.9, 17], 1, 0], [[-8.2, 3.7, 17], -1, 0], [[11.8, 6.1, 17], -1, 0]], blockparty: [[[-18, 3.4, 65], 0, 1], [[-27, 6.7, 65], 0, 1]],
  longwayround: [[[15.6, 2.4, -48.2], 0, -1]], offseason: [[[-23.3, 0.2, 8.2], 0, 1], [[0, 0.2, 53.4], 0, -1]], staredown: [[[-16.3, 0, 64], 0, 1]], viaduct: [[[-38.5, 4.6, 69.2], 0, 1]], harvest: [[[-6, 2.4, -68.2], 0, -1]],
};
for (const [id, doors] of Object.entries(DOORS)) test(`${id}: you can walk straight through its doors`, async () => {
  const world = new Collision(buildKit(await loadMap(id)).soup), down = new Set<Action>(["forward"]), pad = { down, take: () => false, axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input;
  for (const [[x, y, z], dx, dz] of doors) {
    const p = new Player(world); p.place(new THREE.Vector3(x, y + 0.05, z), Math.atan2(-dx, -dz), 0); let far = 0;
    for (let i = 0; i < 120; i++) { p.update(1 / 60, pad, 0, 1); far = Math.max(far, (p.pos.x - x) * dx + (p.pos.z - z) * dz); }
    expect(far, `from ${x}, ${z}`).toBeGreaterThan(3);
  }
}, 60_000);
