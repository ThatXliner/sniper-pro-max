import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Action, Input } from "../src/engine/input";
import { Player } from "../src/game/player";
import { buildKit, MAPS } from "../src/world/build";
import { Kit } from "../src/world/kit";

const pad = () => {
  const down = new Set<Action>(), hit = new Set<Action>();
  return { down, hit, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: Action) { hit.add(a); down.add(a); } };
};
type Pad = ReturnType<typeof pad>;
const run = (p: Player, i: Pad, s: number, each?: () => void) => { for (let t = 0; t < s; t += 1 / 60) { p.update(1 / 60, i as unknown as Input, 0, 1); each?.(); } };

let world: Collision;
beforeAll(() => {
  const k = new Kit();
  k.slab("cobble", -60, 60, -1, 0, -60, 60);
  k.slab("cobble", 20, 24, 0, 1.6, -4, 4); // ledge
  k.stairs("blocks", -20, 0, 0, "x-", 3, 6, 4); k.slab("blocks", -32, -26, 0, 4, -3, 3);
  k.slab("cobble", 5, 6, 0, 6, -60, -8); // wall for running on, faces x=5
  world = new Collision(k.soup);
});
const at = (x: number, y: number, z: number, yaw = 0) => { const p = new Player(world); p.spawn(new THREE.Vector3(x, y, z), yaw); run(p, pad(), 0.3); return p; };

describe("movement", () => {
  test("sprinting settles at sprint speed on the floor", () => { const p = at(0, 0, 40), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 1); expect(p.speed).toBeCloseTo(8.3, 0); expect(Math.abs(p.pos.y)).toBeLessThan(0.03); });
  test("sliding is faster than sprinting, and jumping out keeps the speed", () => {
    const p = at(0, 0, 40), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 0.6); i.tap("slide"); run(p, i, 0.1); expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(10.5);
    i.tap("jump"); run(p, i, 0.3); expect(p.move.at).toBe("air"); expect(p.speed).toBeGreaterThan(10);
  });
  test("diving early in a jump goes higher than a plain jump", () => {
    const peak = (dive: boolean) => { const p = at(0, 0, 40), i = pad(); let y = 0; i.down.add("forward").add("sprint"); run(p, i, 0.5); i.tap("jump"); run(p, i, 0.1); if (dive) i.tap("slide"); run(p, i, 0.7, () => (y = Math.max(y, p.pos.y))); return y; };
    expect(peak(false)).toBeGreaterThan(1); expect(peak(true)).toBeGreaterThan(peak(false) + 0.3);
  });
  test("holding jump into a chest-high ledge climbs it", () => { const p = at(18.5, 0, 0, -Math.PI / 2), i = pad(); i.down.add("forward"); i.tap("jump"); run(p, i, 1); expect(p.pos.y).toBeCloseTo(1.6, 1); expect(p.pos.x).toBeGreaterThan(20); });
  test("stairs can be sprinted up", () => { const p = at(-17, 0, 0, Math.PI / 2), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 1.5); expect(p.pos.y).toBeGreaterThan(3.9); });
  test("wall running only happens with flow legs", () => {
    const go = (legs: "classic" | "flow") => { const p = at(2.6, 0, -14), i = pad(); p.legs = legs; let ran = false; i.down.add("forward").add("sprint").add("right"); run(p, i, 0.4); i.tap("jump"); run(p, i, 1.0, () => (ran ||= p.move.at === "wall")); return ran; };
    expect(go("classic")).toBe(false); expect(go("flow")).toBe(true);
  });
  const hopping = (each: (p: Player, i: Pad, t: number) => void, seconds = 4) => { const p = at(0, 0, 50), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 0.6); i.tap("slide"); run(p, i, 0.1); i.down.delete("slide"); i.tap("jump"); let t = 0; run(p, i, seconds, () => each(p, i, (t += 1 / 60))); return p; };
  test("holding jump chains hops without losing the slide's speed", () => {
    let landings = 0; const p = hopping((q) => { q.onEvent = (e) => { if (e === "land") landings++; }; });
    expect(landings).toBeGreaterThan(3); expect(p.speed).toBeGreaterThan(10.5);
  });
  test("letting go of jump ends the hops and friction takes the speed back", () => { const p = hopping((_, i, t) => { if (t > 1) i.down.delete("jump"); }); expect(p.move.at).toBe("ground"); expect(p.speed).toBeLessThan(9); });
  test("turning into a strafe gains speed, holding it straight doesn't", () => {
    const go = (turn: number) => hopping((q, i) => { i.down.delete("forward"); i.down.add("left"); q.yaw += turn / 60; }, 3).speed;
    expect(go(1.4)).toBeGreaterThan(go(0) + 1); expect(go(3.5)).toBeGreaterThanOrEqual(go(0) - 0.1);
  });
  test("speed has a ceiling however you chain slides, dives, and hops", () => {
    let top = 0; hopping((q, i, t) => { if (Math.round(t * 60) % 14 === 0) i.tap("slide"); i.down.delete("forward"); i.down.add("left"); q.yaw += 1.4 / 60; top = Math.max(top, q.speed); }, 12); expect(top).toBeLessThan(15);
  });
  test("blink stops at walls instead of passing through", () => { const p = at(0, 0, -20, -Math.PI / 2); p.blink(9); expect(p.pos.x).toBeLessThan(4.8); expect(p.pos.x).toBeGreaterThan(4); });
});

for (const def of MAPS) test(`${def.id}: a random walk never falls out of the world`, () => {
  const w = new Collision(buildKit(def).soup);
  for (let s = 0; s < 6; s++) {
    const p = new Player(w), sp = def.spawns[s % 2 as 0 | 1][s % 6]!; p.legs = "flow"; p.spawn(new THREE.Vector3(...sp), s); let seed = s * 77 + 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const i = pad(); i.down.add("forward").add("sprint");
    for (let n = 0; n < 60; n++) { p.yaw += (rnd() - 0.5) * 2.4; if (rnd() < 0.5) i.tap("jump"); if (rnd() < 0.4) i.tap("slide"); if (rnd() < 0.2) p.blink(9); run(p, i, 0.4); i.down.delete("jump"); i.down.delete("slide"); }
    expect(p.pos.y).toBeGreaterThan(-0.2); expect(p.pos.x).toBeGreaterThan(def.bounds.min[0]); expect(p.pos.x).toBeLessThan(def.bounds.max[0]); expect(Math.abs(p.pos.z)).toBeLessThan(56);
  }
});
