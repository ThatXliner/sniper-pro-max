import { beforeAll, describe, expect, test, setDefaultTimeout } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { SNIPERS, choose, drillOf, scoped } from "../src/game/arsenal";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, PARTS, RIFLES, rapid, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { MAPS, buildKit } from "../src/world/build";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(60_000);

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ME = 1;
describe("what they carry", () => {
  test("only guns you can pick, with parts that exist", () => { for (let i = 0; i < 500; i++) { const h = choose({ snipers: 0 }); expect(RIFLES.some((r) => r.id === h.id)).toBe(true); for (const [slot, id] of Object.entries(h.parts)) expect(PARTS.some((p) => p.id === id && p.slot === slot)).toBe(true); } });
  test("no more scopes than allowed, and nobody rushes with one", () => { const keen = { id: "awp", parts: {}, paint: 0 }; for (let i = 0; i < 300; i++) { expect(scoped(choose({ snipers: SNIPERS, last: keen }))).toBe(false); expect(scoped(choose({ snipers: 0, push: true, last: keen }))).toBe(false); } });
  test("every gun turns up, and most keep theirs from one life to the next", () => { const seen = new Set<string>(); let kept = 0; for (let i = 0; i < 2000; i++) { const h = choose({ snipers: 0 }); seen.add(h.id); if (choose({ snipers: 0, last: h }) === h) kept++; } expect(seen.size).toBe(RIFLES.length); expect(kept / 2000).toBeGreaterThan(0.5); expect(kept / 2000).toBeLessThan(0.75); });
  test("no single round from a bot kills you, even in the head on sharp", () => { for (const r of RIFLES) for (const d of Object.values(DIFFICULTY)) expect(drillOf(r.id).round.damage.head * d.damage).toBeLessThan(90); });
  test("every scope gives you over a second's warning, and no rapid gun out-damages another", () => {
    for (const r of RIFLES) expect(drillOf(r.id).charge).toBe(rapid(r) ? 0 : 1.25);
    const pace = RIFLES.filter(rapid).map((r) => { const d = drillOf(r.id), n = (d.pull[0] + d.pull[1]) / 2, pulls = r.mag / n; return (r.mag * d.round.damage.torso) / (pulls * ((n - 1) * r.cycle + (d.rest[0] + d.rest[1]) / 2) + r.reload); }); expect(Math.max(...pace) - Math.min(...pace)).toBeLessThan(0.01);
  });
});

let soldier: THREE.Object3D; const worlds = new Map<string, { world: Collision; nav: Nav }>();
beforeAll(async () => {
  soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  for (const def of MAPS) { const world = new Collision(buildKit(def).soup); worlds.set(def.id, { world, nav: new Nav(world, v(...def.bounds.min), v(...def.bounds.max)) }); }
});
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
/** A match with one person in it who never gets hurt, on the spot given. */
function match(difficulty: Difficulty, at: THREE.Vector3, map = MAPS[0]!) {
  const { world, nav } = worlds.get(map.id)!, me = { id: ME, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: at.clone(), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
  const hooks: SquadHooks = { shot() {}, arm() {}, glint() {}, step() {}, smoked: () => false }, still = { impact() {}, trail() {} } as unknown as Fx;
  const bullets = new Bullets(world, still, () => squad.bots, () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, DIFFICULTY[difficulty], () => [me], bullets, hooks, () => new Bones(), [0, 8]);
  const run = (s: number, each: () => void = () => {}) => { for (let i = 0; i < s * 40; i++) { squad.update(1 / 40); bullets.update(1 / 40); each(); } };
  const kill = (b: Bot, from = me.pos) => { const was = me.pos.clone(); me.pos.copy(from); b.hurt({ zone: "torso", point: b.pos.clone(), dir: v(0, 0, -1), damage: 999, from: me, weapon: "Intervention", distance: 30, tags: null! }); me.pos.copy(was); };
  return { squad, me, run, kill };
}
const nest = v(...MAPS[0]!.lanes[0]![1]!);
test("never more scopes out than allowed, over a long match", () => { const m = match("sharp", nest); let most = 0; m.run(60, () => { most = Math.max(most, m.squad.bots.filter((b) => b.alive && scoped(b.held)).length); if (Math.random() < 0.05) { const b = m.squad.bots.find((x) => x.alive); if (b) m.kill(b, nest.clone().add(v(Math.random() * 60, 0, 0))); } }); expect(most).toBeLessThanOrEqual(SNIPERS); expect(most).toBeGreaterThan(0); });
test("a bot that has to reload does it behind cover or on the move", () => { const m = match("normal", nest); let still = 0, busy = 0; m.run(90, () => { for (const b of m.squad.bots) if (b.alive && b.reload > 0) { busy++; if (b.brain.do === "peek") still++; } }); expect(busy).toBeGreaterThan(0); expect(still / busy).toBeLessThan(0.05); });
for (const def of MAPS) test(`${def.id}: no bot freezes on an edge`, () => {
  const m = match("normal", v(...def.lanes[0]![1]!), def), last = new Map<Bot, { at: THREE.Vector3; t: number }>(); let worst = 0;
  m.run(90, () => { for (const b of m.squad.bots) { const l = last.get(b); if (!b.alive || b.brain.do === "hide" || b.brain.do === "peek" || !l || l.at.distanceTo(b.pos) > 0.4) { last.set(b, { at: b.pos.clone(), t: 0 }); continue; } l.t += 1 / 40; worst = Math.max(worst, l.t); } }); expect(worst).toBeLessThan(6);
});
