import { expect, test } from "bun:test";
import * as THREE from "three";
import { Seen } from "../src/engine/seen";
import { Collision } from "../src/engine/world";
import { Bullets } from "../src/game/bullets";
import { GUNS } from "../src/game/config";
import { noTags, type Actor } from "../src/game/actor";
import { Fx } from "../src/game/fx";
import { unseen } from "../src/world/shapes";
import { Kit } from "../src/world/kit";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), IN = V(0, 0, -1), OUT = V(0, 0, 1);
const look = (k: Kit) => { const s = new Seen(); for (const { pos, idx } of k.batches.values()) s.add(pos, idx); return s; };
/** Where the holes are and how big, after one pistol round down -z from `at` at what `build` makes. */
function holes(build: (k: Kit) => void, at = V(0, 1, 5)) {
  const k = new Kit(); build(k); const world = new Collision(k.soup), fx = new Fx(world), me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor; fx.seen = look(k);
  const b = new Bullets(world, fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smoked: () => false } as unknown as ConstructorParameters<typeof Bullets>[4]); const gun = GUNS[0]!; b.fire({ origin: at, muzzle: at, dir: IN, speed: gun.velocity, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 30; i++) b.update(1 / 60);
  const { holes: m } = fx as unknown as { holes: THREE.InstancedMesh }, t = new THREE.Matrix4(), out: { p: THREE.Vector3; size: number }[] = []; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, t); const size = t.getMaxScaleOnAxis(); if (size > 1e-6) out.push({ p: new THREE.Vector3().setFromMatrixPosition(t), size }); } return out;
}

test("a round stopped by a box nobody can see leaves its hole on what's behind it", () => {
  const all = holes((k) => { unseen(k, () => k.slab("concrete", -1, 1, 0, 2, -1, 0)); k.slab("concrete", -1, 1, 0, 2, -5, -0.5, { solid: false }); }); expect(all.length).toBeGreaterThan(0); expect(all[0]!.p.z).toBeCloseTo(-0.494, 2);
});
test("with nothing to be seen there, there's no hole", () => { expect(holes((k) => unseen(k, () => k.slab("concrete", -1, 1, 0, 2, -9, 0)))).toEqual([]); });
test("a hole on a plain wall is where it always was, and as big", () => { const [h] = holes((k) => k.slab("concrete", -3, 3, -3, 3, -9, 0)); expect(h!.p.z).toBeCloseTo(0.006, 3); expect(h!.p.y).toBeGreaterThan(0.9); const [by] = holes((k) => k.slab("concrete", -0.05, 3, -3, 3, -9, 0)); expect(by!.size).toBeLessThan(h!.size * 0.8); });
test("a copy of a model is found where it stands, turned and scaled", () => {
  const k = new Kit(); k.slab("concrete", -1, 1, -1, 1, -1, 1); const s = new Seen(); for (const { pos, idx } of k.batches.values()) s.copy(s.add(pos, idx, false), new THREE.Matrix4().compose(V(10, 0, 0), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(2, 2, 2)));
  expect(s.meet(V(10, 0, 2.3), IN, 0.8)!.p.z).toBeCloseTo(2, 2); expect(s.meet(V(0, 0, 1), IN, 0.5)).toBeNull(); expect(s.land(V(10, 0, 2), OUT, 0.2)!.fits).toBe(1);
});

/** The scorch a frag leaves going off at `at`: where each part of it is and how big. */
function scorch(build: (k: Kit) => void, at = V(0, 0.1, 0)) { const k = new Kit(); build(k); const fx = new Fx(new Collision(k.soup)); fx.seen = look(k); fx.explode(at, 1); const { holes: m } = fx as unknown as { holes: THREE.InstancedMesh }, t = new THREE.Matrix4(), out: { p: THREE.Vector3; size: number }[] = []; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, t); const size = t.getMaxScaleOnAxis(); if (size > 1e-6) out.push({ p: new THREE.Vector3().setFromMatrixPosition(t), size }); } return out; }
test("a blast scorches the floor that's drawn, not the box that stopped it", () => { const all = scorch((k) => { unseen(k, () => k.slab("concrete", -5, 5, -1, 0, -5, 5)); k.slab("concrete", -5, 5, -2, -0.4, -5, 5, { solid: false }); }); expect(all.length).toBe(5); for (const s of all) { expect(s.p.y).toBeCloseTo(-0.39, 1); expect(s.size).toBeGreaterThanOrEqual(1); } });
test("a scorch doesn't hang over the edge of a narrow ledge", () => { const all = scorch((k) => k.slab("concrete", -5, 5, -1, 0, -0.35, 0.35)); expect(all.length).toBeGreaterThan(0); for (const s of all) expect(Math.abs(s.p.z) + s.size * 0.42).toBeLessThan(0.36); });
test("a scorch needs a floor somebody can see", () => { expect(scorch((k) => unseen(k, () => k.slab("concrete", -5, 5, -1, 0, -5, 5)))).toEqual([]); });
