import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { Bot, animate } from "../src/game/bots";
import { Fx } from "../src/game/fx";
import { Rig } from "../src/game/rig";
import { Tethers } from "../src/game/tether";
import { buildKit } from "../src/world/build";
import { MAPS } from "./originals";

const V = THREE.Vector3, D = 1 / 60;
let soldier: THREE.Object3D, world: Collision;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; world = new Collision(buildKit(MAPS.find((m) => m.id === "souk")!).soup); });
function scene() { const b = new Bot(2, "b", 1, new Rig(soldier)); b.alive = true; b.pos.set(0, 40, -10); b.vel.set(0, 8, -14); for (let i = 0; i < 30; i++) animate(b, D, () => {}); const fx = new Fx(world); return { b, fx, tethers: new Tethers(fx) }; }
/** Rope pieces showing: its pole and its claw. */
const showing = (t: Tethers) => t.group.children.flatMap((g) => g.children).filter((o) => o.visible).length;
const rope = (t: Tethers) => t.group.children[0]!.children[0] as THREE.Mesh;

test("a hook puts a rope on somebody from their hand to what it bit, and letting go takes it away", () => {
  const { b, tethers } = scene(), to = new V(5, 50, -30); expect(showing(tethers)).toBe(0);
  tethers.hook(b, to); expect(tethers.has(b)).toBe(true); expect(showing(tethers)).toBe(2); expect(rope(tethers).position.distanceTo(b.rig.j.wrL)).toBeLessThan(1e-6); expect(rope(tethers).scale.y).toBeCloseTo(b.rig.j.wrL.distanceTo(to), 5);
  b.pos.x += 3; for (let i = 0; i < 5; i++) animate(b, D, () => {}); tethers.update(D); expect(rope(tethers).position.distanceTo(b.rig.j.wrL)).toBeLessThan(1e-6);
  tethers.unhook(b, 0); expect(tethers.has(b)).toBe(false); expect(showing(tethers)).toBe(0);
});
test("letting go early vents gas as big as the throw, and a rope with no throw behind it vents none", () => {
  const { b, fx, tethers } = scene(), puffs = () => { let n = 0; const emit = fx.emit.bind(fx); fx.emit = (o) => { n++; emit(o); }; return () => n; };
  const none = puffs(); tethers.hook(b, new V(5, 50, -30)); expect(tethers.unhook(b, 0.02)).toBe(false); expect(none()).toBe(0);
  const some = puffs(); tethers.hook(b, new V(5, 50, -30)); expect(tethers.unhook(b, 1)).toBe(true); expect(some()).toBeGreaterThan(20);
  // nobody was on a rope, so there's nothing to let go of
  expect(tethers.unhook(b, 1)).toBe(false);
});
test("a rope doesn't outlive the one who held it, or a hook's longest hold, and a body that leaves takes its rope", () => {
  const { b, tethers } = scene(); tethers.hook(b, new V(5, 50, -30)); b.alive = false; tethers.update(D); expect(showing(tethers)).toBe(0); expect(tethers.unhook(b, 1)).toBe(false);
  b.alive = true; tethers.hook(b, new V(5, 50, -30)); for (let i = 0; i < 60 * 3; i++) tethers.update(D); expect(tethers.has(b)).toBe(true); for (let i = 0; i < 60; i++) tethers.update(D); expect(tethers.has(b)).toBe(false);
  tethers.hook(b, new V(1, 2, 3)); tethers.free(b); expect(tethers.group.children.length).toBe(0); expect(tethers.has(b)).toBe(false);
});
test("hooking somewhere else moves the rope, and the frame costs no new objects", () => {
  const { b, tethers } = scene(); tethers.hook(b, new V(5, 50, -30)); tethers.hook(b, new V(-8, 60, 4)); expect(tethers.group.children.length).toBe(1); expect(tethers.group.children[0]!.children[1]!.position.toArray()).toEqual([-8, 60, 4]);
  const kids = tethers.group.children[0]!.children.length; for (let i = 0; i < 100; i++) tethers.update(D); expect(tethers.group.children[0]!.children.length).toBe(kids);
});
