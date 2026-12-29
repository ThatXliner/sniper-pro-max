import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision, type Block, type Nearby } from "../src/engine/collision";
import { loadMap } from "../src/world/build";
import { run, state, tries } from "../tools/mantle-cost";

/** What `nearby` stands in for: every ray asked of the whole map. */
function whole(this: Collision): Nearby { return { meets: (o, d, far) => !!this.cast(o, d, far, 0, true), first: (o, d, far) => this.cast(o, d, far, 0, true), crosses: (a, b) => !!this.crossed(a, b) }; }
const quick = Collision.prototype.nearby;
const seen = (h: { point: THREE.Vector3; normal: THREE.Vector3 }) => [...h.point.toArray(), ...h.normal.toArray()];

test("vaults and climbs come out the same to the last bit with the rays asked of the nearby map as of the whole map", async () => {
  let asked = 0, mantles = 0;
  for (const id of ["killhouse", "rooftops", "greenstone"]) {
    const t = tries(await loadMap(id), 60, 7), trace = (fast: boolean) => { const out: string[] = []; Collision.prototype.nearby = fast ? function (this: Collision, box) { asked++; return quick.call(this, box); } : whole; try { run(t, (_, p) => { out.push(state(p)); if (fast && p.move.at === "mantle") mantles++; }); } finally { Collision.prototype.nearby = quick; } return out; };
    const slow = trace(false), fast = trace(true); expect(fast.length).toBe(slow.length);
    for (let i = 0; i < slow.length; i++) if (fast[i] !== slow[i]) expect(`${id} update ${i}: ${fast[i]}`).toBe(`${id} update ${i}: ${slow[i]}`);
  }
  // it was asked, and some of what it was asked about ended in a climb
  expect(asked).toBeGreaterThan(100); expect(mantles).toBeGreaterThan(10);
}, 120_000);

test("each ray inside the box gets the whole map's answer, things standing on it and clip volumes included", async () => {
  for (const id of ["killhouse", "rooftops"]) {
    const { world, starts } = tries(await loadMap(id), 40, 3), o = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(); let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [n, s] of starts.entries()) {
      // a standing wall at every other spot, a stride ahead
      const block: Block = { x: s.at.x - Math.sin(s.yaw), y: s.at.y, z: s.at.z - Math.cos(s.yaw), ux: Math.cos(s.yaw), uz: -Math.sin(s.yaw), wide: 0.6, deep: 0.1, tall: 1.2, surface: "wood" }; if (n % 2) world.blocks.push(block);
      const box = new THREE.Box3(s.at.clone().addScalar(-1.5), s.at.clone().addScalar(1.5)); box.max.y += 2; const near = world.nearby(box), pick = (v: THREE.Vector3) => v.set(THREE.MathUtils.lerp(box.min.x, box.max.x, r()), THREE.MathUtils.lerp(box.min.y, box.max.y, r()), THREE.MathUtils.lerp(box.min.z, box.max.z, r()));
      for (let k = 0; k < 200; k++) {
        pick(o); pick(q); d.subVectors(q, o); const far = d.length() * (k % 5 ? 1 : 1.5); d.normalize(); if (k % 3 === 0) d.set(0, -1, 0);
        expect(near.meets(o, d, far)).toBe(!!world.cast(o, d, far, 0, true)); const a = near.first(o, d, far), b = world.cast(o, d, far, 0, true);
        expect(a && seen(a)).toEqual(b && seen(b)); expect(near.crosses(o, q)).toBe(!!world.crossed(o, q));
      }
      world.blocks.length = 0;
    }
  }
}, 120_000);
