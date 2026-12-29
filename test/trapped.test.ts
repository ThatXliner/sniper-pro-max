import { describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";
import { loadMap } from "../src/world/build";
import { shutIn, trapped } from "../tools/trapped";

setDefaultTimeout(120_000);
/** Runs at a wall two metres off, holding jump and pressing it once you're near, on a floor with `build` on it, and says how it went. */
function climb(build: (k: Kit) => void, s = 1.5) {
  const k = new Kit(); k.slab("cobble", -20, 20, -1, 0, -20, 20); build(k); const world = new Collision(k.soup), p = new Player(world), down = new Set<Action>(["forward", "sprint", "jump"]), hit = new Set<Action>();
  const pad = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input; p.spawn(new THREE.Vector3(0, 0, 0), 0);
  let through = 0, top = 0, mantled = false; const was = new THREE.Vector3(), now = new THREE.Vector3(); for (let t = 0; t < s; t += 1 / 60) { if (p.pos.z < -0.8) hit.add("jump"); was.copy(p.pos).setY(p.pos.y + 0.5); p.update(1 / 60, pad, 0, 1); if (p.move.at === "mantle") mantled = true; if (world.crossed(was, now.copy(p.pos).setY(p.pos.y + 0.5))) through++; top = Math.max(top, p.pos.y); }
  return { p, world, through, top, mantled };
}

describe("nobody goes through anything solid", () => {
  test("a climb with nothing over it goes as it always did", () => { const r = climb((k) => k.slab("cobble", -5, 5, 0, 1.9, -8, -2)); expect(r.mantled).toBe(true); expect(r.top).toBeGreaterThan(1.85); expect(r.through).toBe(0); });
  test("you can't climb up through the ceiling you're under, onto the floor above", () => {
    const r = climb((k) => { k.slab("cobble", -5, 5, 0, 2.1, -8, -2); k.slab("cobble", -5, 5, 2.1, 2.2, -8, 6); }); expect(r.through).toBe(0); expect(r.top).toBeLessThan(2);
  });
  test("a lip that sticks out over you is something to climb round", () => { const r = climb((k) => { k.slab("cobble", -5, 5, 0, 1.9, -8, -2); k.slab("cobble", -5, 5, 1.9, 2.05, -8, -1.55); }); expect(r.mantled).toBe(true); expect(r.top).toBeGreaterThan(2); expect(r.through).toBe(0); });
  test("however they play on the rooftops, nobody comes through a surface or ends up shut in a roof", async () => { const r = trapped(await loadMap("paperlanterns"), 80, 3, 6); expect(r.through).toEqual([]); expect(r.shut).toEqual([]); });
  test("the check can tell a hollow from the open", () => { const { world } = climb((k) => { k.slab("cobble", 5, 9, 2.9, 3, 5, 9); k.slab("cobble", 5, 9, 0, 3, 5, 5.1); k.slab("cobble", 5, 9, 0, 3, 8.9, 9); k.slab("cobble", 5, 5.1, 0, 3, 5, 9); k.slab("cobble", 8.9, 9, 0, 3, 5, 9); }, 0.1); expect(shutIn(world, new THREE.Vector3(7, 1, 7))!.size).toBeGreaterThan(100); expect(shutIn(world, new THREE.Vector3(0, 1, 0))).toBeNull(); });
});
