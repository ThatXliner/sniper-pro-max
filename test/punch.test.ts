import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Audio } from "../src/engine/audio";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bot, animate, collapse } from "../src/game/bots";
import type { Settings } from "../src/game/config";
import { Fx } from "../src/game/fx";
import { Bite, FEEL, Punch, Thump, type Blow } from "../src/game/punch";
import { Reel } from "../src/game/reel";
import { JOINTS, Rig } from "../src/game/rig";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit } from "../src/world/build";
import { MAPS } from "./originals";

const V = THREE.Vector3, D = 1 / 60, way = new V(0, 0, -1), you = { human: true, pos: new V(0, 1.6, 0) } as unknown as Actor, BLOWS = Object.keys(FEEL) as Blow[];
let soldier: THREE.Object3D, world: Collision;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; world = new Collision(buildKit(MAPS.find((m) => m.id === "souk")!).soup); });
function scene() { const b = new Bot(2, "b", 1, new Rig(soldier)); b.alive = true; b.pos.set(0, 40, -10); b.yaw = Math.PI; for (let i = 0; i < 30; i++) animate(b, D, () => {}); const fx = new Fx(world); return { b, fx, punch: new Punch(fx) }; }
const joints = (b: Bot) => JOINTS.map((n) => b.rig.j[n].clone()), hurt = (b: Bot, zone: "head" | "torso", damage: number) => b.hurt({ zone, point: b.chest(new V()), dir: way, damage, from: you, weapon: "AWP", distance: 10, tags: noTags() });

test("a headshot kill is the biggest thing there is, and a body hit the smallest, in every way", () => {
  for (const k of ["flash", "swell", "hold", "streaks", "crown", "thump"] as const) { for (const b of BLOWS) { if (b !== "pop") expect(FEEL.pop[k]).toBeGreaterThan(FEEL[b][k]); expect(FEEL.body[k]).toBeLessThanOrEqual(FEEL[b][k]); } }
  expect(FEEL.pop.whack![1]).toBeGreaterThan(FEEL.kill.whack![1]); expect(FEEL.kill.whack![1]).toBeGreaterThan(FEEL.body.whack![1]);
});

test("with camera shake at 0 a hit doesn't move the view at all, and it does at 1", () => { const t = new Thump(); let most = 0; t.hit(1); for (let i = 0; i < 60; i++) { expect(Math.abs(t.roll(0))).toBe(0); expect(t.wide(0)).toBe(0); most = Math.max(most, Math.abs(t.roll(1))); t.update(D); } expect(most).toBeGreaterThan(0.005); expect(t.roll(1)).toBe(0); expect(t.wide(1)).toBe(0); });
test("what a hit does to the view never pushes it off your aim", () => { const t = new Thump(), aim = (roll: number) => new V(0, 0, -1).applyEuler(new THREE.Euler(0.3, 1.1, roll, "YXZ")), was = aim(0); t.hit(1); for (let i = 0; i < 40; i++) { expect(aim(t.roll(1)).distanceTo(was)).toBeLessThan(1e-9); t.update(D); } });

test("somebody who lives through it stays exactly where they stand, and leans the way the hit went", () => {
  const { b, punch } = scene(), pos = b.pos.clone(), vel = b.vel.clone(), hp = b.hp, was = joints(b), flat = b.flinch; punch.land(b, b.chest(new V()), way, "head", 0xffffff, 10, true); animate(b, D, () => {});
  const now = joints(b), moved = (n: (typeof JOINTS)[number]) => now[JOINTS.indexOf(n)]!.clone().sub(was[JOINTS.indexOf(n)]!); expect(b.pos).toEqual(pos); expect(b.vel).toEqual(vel); expect(b.hp).toBe(hp); expect(b.flinch).toBeCloseTo(flat, 5); expect(b.hang).toBe(0);
  expect(moved("head").dot(way)).toBeGreaterThan(0.05); for (const n of JOINTS) expect(moved(n).length()).toBeLessThan(0.35);
  for (let i = 0; i < 90; i++) { punch.update(D); animate(b, D, () => {}); } expect(b.rig.shove.length()).toBe(0); JOINTS.forEach((n, i) => expect(b.rig.j[n].distanceTo(was[i]!)).toBeLessThan(0.06));
});
test("what you can hit is where it's drawn, leaning or not", () => { const { b, punch } = scene(); punch.land(b, b.chest(new V()), way, "head", 0xffffff, 10, false); animate(b, D, () => {}); const at = b.head(new V()), side = new V(3, 0, 0), shot = b.trace(at.clone().add(side), at.clone().sub(side), 0); expect(shot?.zone).toBe("head"); const foot = b.pos.clone().setY(at.y + 0.5); expect(b.trace(foot.clone().add(side), foot.clone().sub(side), 0)).toBeNull(); });

test("an automatic doesn't make anybody strobe: one flash, and dark again while it goes on", () => {
  const { b, punch } = scene(), shown: number[] = [], own = (punch as unknown as { struck: Map<Bot, { lit: number }> }).struck; let flashes = 0, was = Infinity;
  for (let i = 0; i < 60; i++) { if (i % 5 === 0) punch.land(b, b.chest(new V()), way, "body", 0xffffff, 10, false); const lit = own.get(b)?.lit ?? Infinity; if (lit < was) flashes++; was = lit; shown.push(lit); punch.update(D); } expect(flashes).toBeLessThanOrEqual(3); expect(shown.filter((l) => l < 0.08).length).toBeLessThan(20);
});

test("whoever you kill hangs for a few frames and only then falls, and flies the way the hit went", () => {
  const { b, punch } = scene(); expect(hurt(b, "head", 500)).toBe(true); punch.land(b, b.chest(new V()), way, "pop", 0xffffff, 10, true); const was = joints(b), from = b.rig.j.pelvis.clone(); let held = 0;
  while (held < 30) { collapse(b, D, world); if (joints(b).some((j, i) => j.distanceTo(was[i]!) > 1e-6)) break; held++; } expect(held).toBeGreaterThanOrEqual(4); expect(held).toBeLessThanOrEqual(6);
  for (let i = 0; i < 20; i++) collapse(b, D, world); expect(b.rig.j.pelvis.clone().sub(from).dot(way)).toBeGreaterThan(0.3);
});
test("a new life starts clean", () => { const { b, punch } = scene(); punch.land(b, b.chest(new V()), way, "body", 0xffffff, 10, false); b.life++; punch.update(D); expect(b.rig.shove.length()).toBe(0); });

test("a blade is seen to stick where it bit, and has caught up before long", () => { const t = new Bite(); t.land(0.066); for (let i = 0; i < 4; i++) t.update(D, 0.4); expect(t.at(0.5)).toBeLessThan(0.36); for (let i = 0; i < 40; i++) t.update(D, 0.4); expect(t.at(0.9)).toBeCloseTo(0.9, 2); });

test("a clip keeps every hit and plays it back the same", async () => {
  const { b, punch, fx } = scene(), vm = { bump() {} }, me = new Proxy({ x: 0, y: 0, z: 0, tall: 1.78, fov: 60, flags: FLAG.alive } as Me, { get: (m, k) => (m as unknown as Record<string | symbol, number>)[k] ?? 0 }), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => [b.rig]); reel.begin("souk", 7); reel.tape.watch({ fx, punch, vm }); const p = b.chest(new V());
  for (let i = 0; i < 240; i++) { reel.tick(D); if (i === 120) { punch.land(b, p, way, "pop", 0xff1f52, 42, true); vm.bump.call(vm); (vm as unknown as { bump(k: number): void }).bump(0.5); } reel.frame(me, [b], false); } reel.keep();
  const { events } = read(await unpack(await pack(reel.takes[0]!.roll))), hit = events.filter((e) => e.op === "punch.land"); expect(hit).toHaveLength(1); const [who, at, to, blow, hex, far, sparks] = hit[0]!.args as [number, THREE.Vector3, THREE.Vector3, Blow, number, number, boolean]; expect(who).toBe(0); expect(at.distanceTo(p)).toBeLessThan(0.01); expect(to.distanceTo(way)).toBeLessThan(0.01); expect([blow, hex, far, !!sparks]).toEqual(["pop", 0xff1f52, 42, true]);
  expect(events.filter((e) => e.op === "vm.bump").at(-1)!.args[0]).toBeCloseTo(0.5, 3); /* what it threw comes from the hit itself, so it isn't in there a second time */ expect(events.some((e) => e.op === "fx.emit")).toBe(false);
});
test("slow motion plays the same hang and the same flight, only over more frames", () => {
  const run = (dt: number) => { const { b, punch } = scene(), body = (punch as unknown as { struck: Map<Bot, { lit: number; t: number }> }).struck; punch.land(b, b.chest(new V()), way, "head", 0xffffff, 10, false); const seen: number[] = []; for (let t = 0, n = 0; t < 0.3 - 1e-9; t += dt) { punch.update(dt); if (++n % Math.round(D / dt) === 0) seen.push(b.rig.shove.length()); } expect(body.size).toBeLessThanOrEqual(1); return seen; };
  const a = run(D), b = run(D / 4); expect(a.length).toBeGreaterThan(10); a.forEach((k, i) => expect(b[i]!).toBeCloseTo(k, 5));
});
