import { expect, test } from "bun:test";
import * as THREE from "three";
import { indoors } from "../src/engine/indoors";
import { Collision } from "../src/engine/world";
import { buildKit, loadMap, stamp } from "../src/world/build";
import { Kit } from "../src/world/kit";

const bounds = { min: [-20, -1, -20] as [number, number, number], max: [20, 20, 20] as [number, number, number] };
/** A pane 1.2 by 1.4 facing +z, with whatever else `more` puts round it. */
const glass = (more: (k: Kit) => void, id: "pane" | "winWarm" = "pane") => { const k = new Kit(); k.box(id, 0, 1, 0, 1.2, 1.4, 0.03, { solid: false }); more(k); return indoors(k, new Collision(k.soup), bounds).idx.length / 6; };
const floor = (k: Kit) => k.slab("cobble", -20, 20, -0.5, 0, -20, 20), wall = (k: Kit) => k.slab("blocks", -3, 3, 0, 4, -0.4, -0.05);

test("glass on a wall out of doors gets a room, lit or not", () => { expect(glass((k) => { floor(k); wall(k); })).toBe(1); expect(glass((k) => { floor(k); wall(k); }, "winWarm")).toBe(1); });
test("glass somebody could look or shoot through doesn't", () => {
  expect(glass(floor)).toBe(0);
  // the wall only covers part of it
  expect(glass((k) => { floor(k); k.slab("blocks", -3, 0.2, 0, 4, -0.4, -0.05); })).toBe(0);
  // a room people can be in, well behind it
  expect(glass((k) => { floor(k); k.slab("blocks", -3, 3, 0, 4, -4, -3.6); })).toBe(0);
});
test("a screen on a wall indoors doesn't", () => expect(glass((k) => { floor(k); wall(k); k.slab("blocks", -20, 20, 5, 5.3, -20, 20); for (const s of [-1, 1]) { k.slab("blocks", s * 19, s * 20, 0, 5, -20, 20); k.slab("blocks", -20, 20, 0, 5, s * 19, s * 20); } })).toBe(0));

test("on the maps, every room has a solid wall right behind its glass, and nothing solid changes", async () => {
  for (const id of ["highwater", "rooftops", "lastorders"]) {
    const def = await loadMap(id), k = buildKit(def), was = stamp(k), world = new Collision(k.soup), r = indoors(k, world, def.bounds), { min, max } = def.bounds; let within = 0;
    expect(stamp(k)).toBe(was);
    for (let i = 0; i < r.pos.length; i += 12) {
      const at = [0, 1, 2].map((a) => (r.pos[i + a]! + r.pos[i + 6 + a]!) / 2), n = new THREE.Vector3().fromArray(r.nor, i); if (at[0]! < min[0] || at[0]! > max[0] || at[2]! < min[2] || at[2]! > max[2]) continue; within++;
      if (!world.cast(new THREE.Vector3(...at).addScaledVector(n, 0.02), n.clone().negate(), 0.36)) throw new Error(`${id}: open behind the glass at ${at.map((v) => v.toFixed(1))}`);
    }
    expect(within).toBeGreaterThan(50);
  }
}, 300_000);
