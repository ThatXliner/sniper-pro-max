import { afterAll, beforeEach, expect, mock, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Pipeline } from "../src/engine/pipeline";
import type { Fx } from "../src/game/fx";
import { NADE_GAP, NADES, type NadeId } from "../src/game/config";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";
const models = { ...(await import("../src/game/models")) }; mock.module("../src/game/models", () => ({ loadGear: async () => ({ nade: () => new THREE.Object3D() }) }));
afterAll(() => { mock.module("../src/game/models", () => models); }); // it would stay for every test after these
const { Gadgets } = await import("../src/game/gadgets");

const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); k.slab("cobble", -10, 10, 0, 6, -31, -30); const world = new Collision(k.soup), hand = new THREE.Vector3();
let p: Player, g: InstanceType<typeof Gadgets>, now = 0, went: { kind: NadeId; at: THREE.Vector3; t: number; cooked: number }[] = [];
const step = (s: number) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) { g.update(1 / 60, p, hand); now += 1 / 60; } };
beforeEach(() => {
  p = new Player(world); p.spawn(new THREE.Vector3(0, 0, 0), 0); now = 0; went = [];
  g = new Gadgets(world, { room: new Float32Array(400), smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, "none"); g.onBlast = (kind, at, cooked) => went.push({ kind, at, t: now, cooked });
});
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

test("a frag goes off four seconds after its pin, however long you cooked it", () => {
  g.pull("frag", p); step(2.5); g.toss(p); expect(went.length).toBe(0); step(1.4); expect(went.length).toBe(0); step(0.2);
  expect(went.length).toBe(1); expect(went[0]!.t).toBeCloseTo(4, 0); expect(went[0]!.cooked).toBeCloseTo(2.5, 1); expect(went[0]!.at.z).toBeLessThan(-5);
});
test("holding it too long blows up in your hand", () => { g.pull("frag", p); step(4.1); expect(went.length).toBe(1); expect(went[0]!.at.distanceTo(p.eyePos())).toBeLessThan(1); expect(g.cooking).toBeNull(); });
test("dying with the pin out drops it at your feet", () => { g.pull("frag", p); step(1); g.toss(p, true); step(3.2); expect(went.length).toBe(1); expect(Math.hypot(went[0]!.at.x, went[0]!.at.z)).toBeLessThan(2); });
test("an impact grenade goes off on the wall it hits", () => { p.pos.z = -18; p.pitch = 0.12; g.pull("impact", p); g.toss(p); step(2.5); expect(went.length).toBe(1); expect(went[0]!.at.z).toBeCloseTo(-30, 0); expect(went[0]!.t).toBeLessThan(2.5); });
test("you run out, then they refill one at a time", () => { for (let i = 0; i < NADES.frag.carry; i++) { expect(g.pull("frag", p)).toBe(true); g.toss(p); step(NADE_GAP); } expect(g.pull("frag", p)).toBe(false); step(NADES.frag.refill + 0.1); expect(g.pockets.frag.n).toBe(1); });
test("right after a throw, the next pin stays in for a moment", () => { g.pull("smoke", p); g.toss(p); expect(g.pull("smoke", p)).toBe(false); expect(g.pull("frag", p)).toBe(false); step(NADE_GAP); expect(g.pull("smoke", p)).toBe(true); expect(g.pockets.smoke.n).toBe(NADES.smoke.carry - 2); });
test("smoke hides you across a street but not from someone beside you in it", () => {
  p.pitch = -0.6; g.pull("smoke", p); g.toss(p); step(2.2); const c = (g as unknown as { smoke: { clouds: { at: THREE.Vector3 }[] } }).smoke.clouds[0]!.at, eye = c.clone();
  expect(g.blocks(eye.clone().add(v(0, 0, 14)), eye.clone().add(v(0, 0, -14)))).toBe(true); expect(g.blocks(eye.clone().add(v(12, 0, 14)), eye.clone().add(v(12, 0, -14)))).toBe(false);
  expect(g.blocks(eye, eye.clone().add(v(0, 0, 3)))).toBe(false); expect(g.blocks(eye, eye.clone().add(v(0, 0, 9)))).toBe(true); step(17); expect(g.blocks(eye.clone().add(v(0, 0, 14)), eye.clone().add(v(0, 0, -14)))).toBe(false);
});
/** Rides a rope to something high up that walks, and says how long you hung there and how far from the hook. */
const hang = (jump = Infinity) => {
  const at = v(0, 14, -25); let far = 0, held = 0; g.become("grapple"); g.grips = () => ({ point: at.clone(), on: 7, carry: (o) => o.copy(at) }); p.pitch = 0.5; g.useTool(p);
  for (let t = 0; t < 7; t += 1 / 60) {
    at.x += 2.3 / 60; g.update(1 / 60, p, hand); const { move } = p; if (move.at === "hook" && move.hung !== undefined) { held = move.hung; if (held > 0.4) far = Math.max(far, p.eyePos().distanceTo(at)); if (held > jump) p.releaseHook(true); }
    p.update(1 / 60, null, 0, 1); if (held && p.move.at !== "hook") break;
  }
  return { far, held };
};
test("with the rope in on something that walks you hang there, near enough to cut, for a few seconds", () => { const { far, held } = hang(); expect(far).toBeLessThan(2.2); expect(held).toBeGreaterThan(2.5); expect(held).toBeLessThan(3.5); });
test("a jump throws you off it sooner", () => { expect(hang(1).held).toBeLessThan(1.2); expect(p.vel.y).toBeGreaterThan(5); });
test("a hook in something that walks goes with it, and pulls you to where it has got to", () => {
  const at = v(0, 14, -25); let moved = 0; g.become("grapple"); g.grips = () => ({ point: at.clone(), on: 7, carry: (o) => o.copy(at) }); p.pitch = 0.5; g.useTool(p); expect(g.held?.on).toBe(7);
  for (let t = 0; t < 1.6; t += 1 / 60) { at.x += 4 / 60; moved += 4 / 60; g.update(1 / 60, p, hand); p.update(1 / 60, null, 0, 1); if (p.move.at === "hook") expect(p.move.to.distanceTo(at)).toBeLessThan(0.2); }
  expect(moved).toBeGreaterThan(5); expect(p.pos.x).toBeGreaterThan(1.5); expect(p.pos.y).toBeGreaterThan(5); p.releaseHook(true); g.update(1 / 60, p, hand); expect(g.held).toBeNull();
});
