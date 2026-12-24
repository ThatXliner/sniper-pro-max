import { beforeAll, describe, expect, test, setDefaultTimeout } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { SNIPERS, choose, drillOf, scoped } from "../src/game/arsenal";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, NADES, PARTS, RIFLES, rapid, type Difficulty, type NadeId } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Haunts, SPOT } from "../src/game/haunts";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { MAPS, buildKit } from "../src/world/build";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(60_000);

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ME = 1;
describe("what they remember of your spot", () => {
  const nest = v(0, 0, 0), victim = v(0, 0, -30), wait = (h: Haunts, s: number) => { for (let t = 0; t < s; t += 0.1) h.update(0.1); };
  const farm = (n: number, patience = 4) => { const h = new Haunts(patience); for (let i = 0; i < n; i++) h.killed(ME, nest, victim); return h; };
  test("a few kills are free, then it builds with the streak", () => { const heat = [1, 2, 3, 4, 5, 6, 7, 12].map((n) => farm(n).heat(ME)); expect(heat.slice(0, 3)).toEqual([0, 0, 0]); expect(heat[3]).toBeGreaterThan(0); for (let i = 4; i < 7; i++) expect(heat[i]!).toBeGreaterThan(heat[i - 1]!); expect(heat[7]).toBe(1); });
  test("it cools off once nobody hears from you", () => { const h = farm(6), was = h.heat(ME); wait(h, 5); expect(h.heat(ME)).toBe(was); wait(h, 12); expect(h.heat(ME)).toBeLessThan(was); wait(h, 40); expect(h.of(ME)).toBeUndefined(); });
  test("shots heard from the spot keep it fresh", () => { const h = farm(6); for (let i = 0; i < 10; i++) { wait(h, 5); h.sign(ME, v(2, 0, 1)); } expect(h.heat(ME)).toBe(farm(6).heat(ME)); });
  test("being noticed somewhere else ends it, and so does killing from there", () => { const a = farm(9), b = farm(9); a.sign(ME, v(SPOT + 1, 0, 0)); expect(a.heat(ME)).toBe(0); b.killed(ME, v(0, 0, SPOT + 5), victim); expect(b.heat(ME)).toBe(0); expect(b.of(ME)!.kills).toBe(1); });
  test("it knows which way you've been shooting, and one person's spot isn't another's", () => { const h = farm(5); expect(h.of(ME)!.watch.z).toBeCloseTo(-1, 5); expect(h.heat(2)).toBe(0); });
});

describe("what they carry", () => {
  test("only guns you can pick, with parts that exist", () => { for (let i = 0; i < 500; i++) { const h = choose({ snipers: 0 }); expect(RIFLES.some((r) => r.id === h.id)).toBe(true); for (const [slot, id] of Object.entries(h.parts)) expect(PARTS.some((p) => p.id === id && p.slot === slot)).toBe(true); } });
  test("no more scopes than allowed, and nobody rushes with one", () => { const keen = { id: "awp", parts: {}, paint: 0 }; for (let i = 0; i < 300; i++) { expect(scoped(choose({ snipers: SNIPERS, last: keen }))).toBe(false); expect(scoped(choose({ snipers: 0, push: true, last: keen }))).toBe(false); } });
  test("every gun turns up, and most keep theirs from one life to the next", () => { const seen = new Set<string>(); let kept = 0; for (let i = 0; i < 2000; i++) { const h = choose({ snipers: 0 }); seen.add(h.id); if (choose({ snipers: 0, last: h }) === h) kept++; } expect([...seen].sort()).toEqual(RIFLES.filter((r) => !r.flint && !r.throws).map((r) => r.id).sort()); expect(kept / 2000).toBeGreaterThan(0.5); expect(kept / 2000).toBeLessThan(0.75); });
  test("no single round from a bot kills you, even in the head on sharp", () => { for (const r of RIFLES) for (const d of Object.values(DIFFICULTY)) expect(drillOf(r.id).round.damage.head * d.damage).toBeLessThan(90); });
  test("every scope gives you over a second's warning, and no rapid gun out-damages another", () => {
    for (const r of RIFLES) expect(drillOf(r.id).charge).toBe(rapid(r) ? 0 : 1.25);
    const pace = RIFLES.filter(rapid).map((r) => { const d = drillOf(r.id), n = (d.pull[0] + d.pull[1]) / 2, pulls = r.mag / n; return (r.mag * d.round.damage.torso) / (pulls * ((n - 1) * r.cycle + (d.rest[0] + d.rest[1]) / 2) + r.reload); }); expect(Math.max(...pace) - Math.min(...pace)).toBeLessThan(0.01);
  });
});

let soldier: THREE.Object3D; const worlds = new Map<string, { world: Collision; nav: Nav }>();
beforeAll(async () => {
  soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  for (const def of MAPS) { const world = new Collision(buildKit(def).soup); worlds.set(def.id, { world, nav: new Nav(world, def) }); }
});
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
/** A match with one person in it who never gets hurt, on the spot given. */
function match(difficulty: Difficulty, at: THREE.Vector3, map = MAPS[0]!) {
  const { world, nav } = worlds.get(map.id)!, thrown: NadeId[] = [], me = { id: ME, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: at.clone(), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
  const hooks: SquadHooks = { shot() {}, arm() {}, nade: (_b, _n, kind) => thrown.push(kind), burst() {}, glint() {}, step() {}, smoked: () => false }, still = { impact() {}, trail() {} } as unknown as Fx;
  const bullets = new Bullets(world, still, () => squad.bots, () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, DIFFICULTY[difficulty], () => [me], bullets, hooks, () => new Bones(), [0, 8]);
  const run = (s: number, each: () => void = () => {}) => { for (let i = 0; i < s * 40; i++) { squad.update(1 / 40); bullets.update(1 / 40); each(); } };
  const kill = (b: Bot, from = me.pos) => { const was = me.pos.clone(); me.pos.copy(from); b.hurt({ zone: "torso", point: b.pos.clone(), dir: v(0, 0, -1), damage: 999, from: me, weapon: "Intervention", distance: 30, tags: null! }); me.pos.copy(was); };
  const coming = () => squad.bots.filter((b) => b.alive && b.brain.do === "travel" && b.brain.after !== undefined);
  return { squad, me, run, kill, coming, thrown, farm: (n: number) => { for (let i = 0; i < n; i++) { run(0.6); const b = squad.bots.find((x) => x.alive); if (b) kill(b); } } };
}
const nest = v(...MAPS[0]!.lanes[0]![1]!);
describe("a camper's spot", () => {
  for (const d of ["chill", "normal", "sharp"] as const) test(`${d}: they come round to it, but only ${DIFFICULTY[d].push} at a time`, () => {
    const m = match(d, nest); m.run(3); expect(m.coming().length).toBe(0); m.farm(DIFFICULTY[d].camp + 5); /* whoever is already on the way set off before the clock starts */ let most = 0, ever = new Set<Bot>(m.coming()), sent: number[] = [], t = 0;
    m.run(25, () => { t += 1 / 40; m.squad.haunts[1].sign(ME, nest); const now = m.coming(); most = Math.max(most, now.length); for (const b of now) if (!ever.has(b)) { ever.add(b); sent.push(t); } }); expect(ever.size).toBeGreaterThan(0); expect(most).toBeLessThanOrEqual(DIFFICULTY[d].push); for (let i = 1; i < sent.length; i++) expect(sent[i]! - sent[i - 1]!).toBeGreaterThan(DIFFICULTY[d].rally - 0.1);
  });
  test("they go to where you were, not where you slipped off to, then give up", () => {
    const m = match("normal", nest); m.run(3); m.farm(9); expect(m.squad.haunts[1].heat(ME)).toBeGreaterThan(0.5); m.me.pos.set(0, -40, 0); m.run(1.5); const h = m.squad.haunts[1].of(ME)!; expect(h.at.distanceTo(nest)).toBeLessThan(1);
    for (const b of m.coming()) expect((b.brain as { path: THREE.Vector3[] }).path.at(-1)!.distanceTo(nest)).toBeLessThan(3); m.run(45); expect(m.squad.haunts[1].of(ME)).toBeUndefined(); expect(m.coming().length).toBe(0);
  });
  test("dying clears it", () => { const m = match("sharp", nest); m.run(3); m.farm(9); m.me.alive = false; m.run(0.1); expect(m.squad.haunts[1].of(ME)).toBeUndefined(); });
  test("someone killed by a grenade doesn't know where it came from", () => { const m = match("normal", nest); m.run(3); for (let i = 0; i < 8; i++) { m.run(0.6); m.squad.bots.find((x) => x.alive)?.hurt({ zone: "torso", point: nest, dir: v(0, 1, 0), damage: 999, from: m.me, weapon: NADES.frag.name, distance: 9, tags: null! }); } expect(m.squad.haunts[1].of(ME)).toBeUndefined(); });
  test("braindead bots only ever throw smoke", () => { const m = match("braindead", nest); m.run(3); m.farm(12); m.run(60, () => m.squad.haunts[1].sign(ME, nest)); expect(m.thrown.every((k) => k === "smoke")).toBe(true); });
});
test("a bot that loses you watches where you were, not where you are", () => {
  const m = match("sharp", nest); let looked = 0, right = 0, cheated = 0; const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
  for (let i = 0; i < 70; i++) {
    m.me.pos.copy(nest); m.run(4); const knew = m.squad.bots.filter((b) => b.alive && b.seen), away = nest.clone().add(v(0, -60, i % 2 ? 45 : -45)); m.me.pos.copy(away); m.run(3);
    for (const b of knew) if (b.alive && Math.hypot(b.vel.x, b.vel.z) < 0.5 && b.pos.distanceTo(nest) > 6) { looked++; if (off(b, nest) < 0.6) right++; if (off(b, away) < 0.25 && off(b, nest) > 0.6) cheated++; }
  } expect(looked).toBeGreaterThan(20); expect(right / looked).toBeGreaterThan(0.8); /* a few face any given way by chance */ expect(cheated / looked).toBeLessThan(0.05);
});
test("a hit from behind makes it look round or run, not carry on", () => {
  let hit = 0, did = 0; for (let i = 0; i < 25; i++) { const m = match("sharp", v(0, -60, 0)); m.run(5); for (const b of m.squad.bots.filter((x) => x.alive && !x.target)) { const back = b.pos.clone().add(v(Math.sin(b.yaw) * 15, 1, Math.cos(b.yaw) * 15)), was = b.pos.clone(); m.me.pos.copy(back); b.hurt({ zone: "limb", point: b.pos.clone(), dir: v(0, 0, -1), damage: 30, from: m.me, weapon: "Intervention", distance: 15, tags: null! }); m.me.pos.set(0, -60, 0); m.run(0.8); hit++; const a = Math.atan2(-(back.x - b.pos.x), -(back.z - b.pos.z)) - b.yaw; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1 || (b.brain.do === "travel" && b.brain.bolt) || b.brain.do === "hide" || b.pos.distanceTo(was) > 3.5) did++; break; } }
  expect(hit).toBeGreaterThan(15); expect(did / hit).toBeGreaterThan(0.75);
});
test("one that meets you in the open dodges or takes cover, and the chill ones don't", () => {
  const share = (d: Difficulty) => { const m = match(d, nest); let met = 0, moved = 0, dodged = false; const was = new Map<Bot, string>(); m.run(120, () => { for (const b of m.squad.bots) { const now = b.alive ? `${b.brain.do}${b.brain.do === "travel" && b.brain.bolt ? "!" : ""}` : "dead"; if (b.alive && b.fresh === false && was.get(b) === "travel+" && b.seen) { met++; if (now === "duel" || now === "travel!") moved++; } if (now === "duel" || now === "travel!") dodged = true; was.set(b, b.fresh && now === "travel" && b.seen ? "travel+" : now); } if (Math.random() < 0.02) { const b = m.squad.bots.find((x) => x.alive); if (b) m.kill(b); } }); return { share: moved / met, dodged }; };
  const sharp = share("sharp"), old = share("chill"); expect(sharp.share).toBeGreaterThan(0.75); expect(old.dodged).toBe(false);
});
test("sitting ducks never fire a round or throw anything", () => { const m = match("ducks", nest), full = () => m.squad.bots.every((b) => !b.alive || b.mag === b.gun.mag); m.run(10); m.farm(12); m.run(60, () => expect(full()).toBe(true)); expect(m.thrown.length).toBe(0); expect(m.coming().length).toBe(0); });
test("never more scopes out than allowed, over a long match", () => { const m = match("sharp", nest); let most = 0; m.run(60, () => { most = Math.max(most, m.squad.bots.filter((b) => b.alive && scoped(b.held)).length); if (Math.random() < 0.05) { const b = m.squad.bots.find((x) => x.alive); if (b) m.kill(b, nest.clone().add(v(Math.random() * 60, 0, 0))); } }); expect(most).toBeLessThanOrEqual(SNIPERS); expect(most).toBeGreaterThan(0); });
test("a bot that has to reload does it behind cover or on the move", () => { const m = match("normal", nest); let still = 0, busy = 0; m.run(90, () => { for (const b of m.squad.bots) if (b.alive && b.reload > 0) { busy++; if (b.brain.do === "peek") still++; } }); expect(busy).toBeGreaterThan(0); expect(still / busy).toBeLessThan(0.05); });
for (const def of MAPS) test(`${def.id}: no bot freezes on an edge`, () => {
  const m = match("normal", v(...def.lanes[0]![1]!), def), last = new Map<Bot, { at: THREE.Vector3; t: number }>(); let worst = 0;
  m.run(90, () => { for (const b of m.squad.bots) { const l = last.get(b); if (!b.alive || b.brain.do === "hide" || b.brain.do === "peek" || !l || l.at.distanceTo(b.pos) > 0.4) { last.set(b, { at: b.pos.clone(), t: 0 }); continue; } l.t += 1 / 40; worst = Math.max(worst, l.t); } }); expect(worst).toBeLessThan(6);
});
