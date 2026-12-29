import { expect, test } from "bun:test";
import * as THREE from "three";
import type { Input } from "../src/engine/input";
import { Collision } from "../src/engine/collision";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";

const pad = (keys: string[]) => { const down = new Set(keys); return { down, take: () => false, axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input; };
const world = async (id: string) => new Collision(buildKit(await loadMap(id)).soup), at = (p: readonly number[]) => new THREE.Vector3(...(p as [number, number, number]));
const run = (p: Player, s: number, keys: string[] = []) => { const i = pad(keys); for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, i, 0, 1); };

test("whoever ends up inside a wall is put back where they stood", async () => {
  const w = await world("greenstone"), room: [number, number, number] = [20.6, 0.1, 22.5];
  // the end wall of the long house, where somebody got stuck, and the walls round it
  for (const inside of [[19.58, 0.07, 27.1], [21, 0.07, 27.15], [25, 0.07, 27.15], [18.35, 0.07, 21], [22.2, 0.07, 17.85], [26.65, 0.07, 23]]) {
    const p = new Player(w); p.spawn(at(room), 0); run(p, 0.5); const stood = p.pos.clone(); p.pos.copy(at(inside)); run(p, 0.5);
    expect(p.pos.distanceTo(stood)).toBeLessThan(0.1); const from = p.pos.clone(); run(p, 0.5, ["forward"]); expect(p.pos.distanceTo(from)).toBeGreaterThan(1);
  }
});

test("walking in and out of a house never moves you", async () => {
  const w = await world("greenstone"); for (const [from, yaw] of [[[15, 0.1, 22.5], -Math.PI / 2], [[24.4, 0.1, 15], Math.PI], [[20.6, 0.1, 25], -Math.PI / 2]] as const) {
    const p = new Player(w); p.spawn(at(from), yaw); let far = 0; const was = p.pos.clone(), i = pad(["forward", "sprint"]); for (let t = 0; t < 2; t += 1 / 60) { was.copy(p.pos); p.update(1 / 60, i, 0, 1); far = Math.max(far, was.distanceTo(p.pos)); }
    expect(far).toBeLessThan(0.5); expect(p.pos.distanceTo(at(from))).toBeGreaterThan(1);
  }
});
