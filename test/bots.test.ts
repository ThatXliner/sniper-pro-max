import { afterEach, beforeAll, beforeEach, describe, expect, test, setDefaultTimeout } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/collision";
import type { Person } from "../src/game/actor";
import { choose, scoped } from "../src/game/arsenal";
import { Squad, animate, type Bot, type SquadHooks } from "../src/game/bots";
import type { Cue } from "../src/game/manner";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, LEVELS, LOBBY, fightOf, own, seasoned, NADES, PARTS, RIFLES, earshot, fitted, weaponOf, zeroLift, type BotSkill, type Difficulty, type NadeId } from "../src/game/config";
import { AIMED, hip } from "../src/game/recoil";
import { WALK } from "../src/game/player";
import type { Fx } from "../src/game/fx";
import { Haunts, SPOT } from "../src/game/haunts";
import { fly } from "../src/game/lob";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { MAPS } from "./originals";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(180_000);

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ME = 1;
// Reuse the same seeded function throughout the suite so nested trials only reset its state.
let randomState = 1;
const random = () => {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
  return randomState / 2 ** 32;
};
function seeded<T>(seed: number, go: () => T): T {
  const was = randomState;
  randomState = seed;
  try { return go(); } finally { randomState = was; }
}
const rand = Math.random;
beforeEach(() => { randomState = 1; Math.random = random; });
afterEach(() => { Math.random = rand; });
describe("what they remember of your spot", () => {
  const nest = v(0, 0, 0), victim = v(0, 0, -30), wait = (h: Haunts, s: number) => { for (let t = 0; t < s; t += 0.1) h.update(0.1); };
  const farm = (n: number, patience = 4) => { const h = new Haunts(patience); for (let i = 0; i < n; i++) h.killed(ME, nest, victim); return h; };
  test("a few kills are free, then it builds with the streak", () => { const heat = [1, 2, 3, 4, 5, 6, 7, 12].map((n) => farm(n).heat(ME)); expect(heat.slice(0, 3)).toEqual([0, 0, 0]); expect(heat[3]).toBeGreaterThan(0); for (let i = 4; i < 7; i++) expect(heat[i]!).toBeGreaterThan(heat[i - 1]!); expect(heat[7]).toBe(1); });
  test("it cools off once nobody hears from you", () => { const h = farm(6), was = h.heat(ME); wait(h, 15); expect(h.heat(ME)).toBe(was); wait(h, 15); expect(h.heat(ME)).toBeLessThan(was); wait(h, 90); expect(h.of(ME)).toBeUndefined(); });
  test("shots heard from the spot keep it fresh", () => { const h = farm(6); for (let i = 0; i < 10; i++) { wait(h, 5); h.sign(ME, v(2, 0, 1)); } expect(h.heat(ME)).toBe(farm(6).heat(ME)); });
  test("being noticed somewhere else ends it; killing from somewhere else moves it there, streak and all", () => { const a = farm(9), b = farm(9), there = v(0, 0, SPOT + 5); a.sign(ME, v(SPOT + 1, 0, 0)); expect(a.heat(ME)).toBe(0); b.killed(ME, there, victim); expect(b.of(ME)!.at.distanceTo(there)).toBe(0); expect(b.of(ME)!.kills).toBe(1); expect(b.heat(ME)).toBe(farm(10).heat(ME)); });
  test("with personal revenge, several kills from different spots don't make one spot hot", () => {
    const h = new Haunts(2, false);
    for (let i = 0; i < 6; i++) h.killed(ME, v(i * (SPOT + 1), 0, 0), victim);
    expect(h.heat(ME)).toBe(0);
    h.killed(ME, v(5 * (SPOT + 1), 0, 0), victim);
    expect(h.heat(ME)).toBeGreaterThan(0);
  });
  test("a shot heard from far off, a few metres out, is still you on the spot", () => { const h = farm(6), was = h.heat(ME); h.sign(ME, v(SPOT + 4, 0, 0), 6); expect(h.heat(ME)).toBe(was); });
  test("dying ends your streak, but they remember the spot in case you come back to it", () => { const h = new Haunts(4); for (let i = 0; i < 3; i++) h.killed(ME, nest, victim); for (let i = 0; i < 6; i++) h.killed(ME, v(200, 0, 0), victim); h.died(ME); expect(h.of(ME)!.kills).toBe(6); const back = new Haunts(4); for (let i = 0; i < 6; i++) back.killed(ME, nest, victim); back.died(ME); expect(back.heat(ME)).toBe(farm(6).heat(ME)); });
  test("every shot more heard from the spot makes them surer of it, and surer where", () => {
    // guesses scattered round you, as a far ear makes them
    const h = new Haunts(2), off = (k: number) => v(Math.cos(k * 2.399) * 5, 0, Math.sin(k * 2.399) * 5), heats: number[] = [], miss: number[] = [];
    for (let k = 0; k < 12; k++) { h.heard(ME, nest.clone().add(off(k)), victim.clone().sub(nest), 8); heats.push(h.heat(ME)); miss.push(h.of(ME)!.at.distanceTo(nest)); }
    for (let k = 1; k < 12; k++) expect(heats[k]!).toBeGreaterThanOrEqual(heats[k - 1]!); expect(heats[11]!).toBeGreaterThan(0); expect(miss[0]).toBeCloseTo(5, 5); expect(miss[11]!).toBeLessThan(1.5);
    // a magazine sprayed from one spot is one burst of noise, not a camper
    const spray = new Haunts(2); for (let k = 0; k < 30; k++) spray.heard(ME, nest, victim.clone().sub(nest), 8, 0.1); expect(spray.heat(ME)).toBe(0);
  });
  test("it knows which way you've been shooting, and one person's spot isn't another's", () => { const h = farm(5); expect(h.of(ME)!.watch.z).toBeCloseTo(-1, 5); expect(h.heat(2)).toBe(0); });
});

describe("what they fire", () => {
  for (const d of LEVELS.filter((l) => DIFFICULTY[l].shoots)) test(`${d}: a bot's round is its gun's round, the same as yours`, () => {
    const m = match(d, nest); m.run(40); expect(m.rounds.length).toBeGreaterThan(0);
    for (const o of m.rounds) { const g = (o.from as Bot).gun; expect(o).toMatchObject({ speed: g.velocity, drop: g.drop, power: g.power, gun: g }); expect(o.gun.damage).toBe(g.damage); }
  });
  test("sitting ducks never fire", () => { const m = match("ducks", nest); m.run(40); expect(m.rounds.length).toBe(0); });
  test("a bot's round leaves along its view, inside the spread its gun has right then", () => {
    const m = match("normal", nest), seen = v(0, 0, 0); let n = 0; const fire = m.squad["bullets"].fire.bind(m.squad["bullets"]);
    m.squad["bullets"].fire = (o) => { const b = o.from as Bot, g = b.gun, k = b.gait; n++; expect(o.origin.distanceTo(b.rig.j.head)).toBeLessThan(1e-6); expect(o.dir.angleTo(b.view(seen, 0))).toBeLessThanOrEqual((hip(g, k, b.ads) * (b.ads > AIMED ? 0 : 1) + (g.flint?.wander ?? 0) + b.kick.heat) * (Math.PI / 180) + zeroLift(g) + 0.01); fire(o); };
    m.run(60); expect(n).toBeGreaterThan(20);
  });
  test("from the hip on the move a bot's rounds go as wide as yours would with that gun", () => {
    const m = match("chill", away, MAPS[0], [0, 0]), b = m.squad.put(1, nest, 0), seen = v(0, 0, 0), fire = (m.squad as unknown as { fire(b: Bot): void }).fire.bind(m.squad);
    for (const id of ["ak47", "scout", "awp"]) {
      b.wear({ id, parts: {}, paint: 0 }); const g = weaponOf(id)!; b.vel.set(4, 0, 0); b.feet!.body.vel.set(4, 0, 0); b.ads = 0; b.target = m.me; let most = 0;
      for (let i = 0; i < 400; i++) { b.kick.reset(); b.mag = 9; fire(b); most = Math.max(most, m.rounds.at(-1)!.dir.angleTo(b.view(seen, 0))); }
      const yours = hip(g, { airborne: false, sliding: false, speed: 4 }, 0) * (Math.PI / 180); expect(most).toBeLessThanOrEqual(yours + zeroLift(g) + 0.01); expect(most).toBeGreaterThan(yours * 0.9);
    }
  });
  test("bots on your side aim just like the ones against you", () => {
    const rand = Math.random; Math.random = () => 0.5;
    try {
      const { nav, world } = worlds.get(MAPS[0]!.id)!, at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!); let a = -1, b = -1;
      for (let i = 0; i < nav.x.length && b < 0; i += 7) { const j = nav.nearest(at(i).add(v(22, 0, 0)), 0.3); if (j >= 0 && Math.abs(nav.y[j]! - nav.y[i]!) < 0.01 && world.clear(at(i).add(v(0, 1.4, 0)), at(j).add(v(0, 1.4, 0))) && world.clear(at(i).add(v(0, 0.5, 0)), at(j).add(v(0, 0.5, 0)))) { a = i; b = j; } }
      expect(b).toBeGreaterThan(-1);
      const m = match("promax", away, MAPS[0], [0, 0], { ...DIFFICULTY.promax, moves: [] }), ours = m.squad.put(0, at(a), -Math.PI / 2), theirs = m.squad.put(1, at(b), Math.PI / 2), first = new Map<Bot, { t: number; off: number }>();
      /* each watches where the other stands, or they would be sweeping their views each its own way */ for (const o of [ours, theirs]) { o.wear({ id: "ak47", parts: {}, paint: 0 }); o.mind = { at: (o === ours ? theirs : ours).pos.clone(), until: 99 }; }
      m.run(4, () => { for (const r of m.rounds) { const o = r.from as Bot; if (!first.has(o)) first.set(o, { t: m.clock.t, off: r.dir.angleTo((o === ours ? theirs : ours).chest(v(0, 0, 0)).sub(r.origin).normalize()) }); } });
      const x = first.get(ours)!, y = first.get(theirs)!; expect(x).toBeDefined(); expect(y).toBeDefined(); expect(Math.abs(x.t - y.t)).toBeLessThan(0.03); expect(Math.abs(x.off - y.off)).toBeLessThan(0.003);
    } finally { Math.random = rand; }
  });
});

describe("what they carry", () => {
  test("only guns you can pick, with parts that exist", () => { for (let i = 0; i < 500; i++) { const h = choose(); expect(RIFLES.some((r) => r.id === h.id)).toBe(true); for (const [slot, id] of Object.entries(h.parts)) expect(PARTS.some((p) => p.id === id && p.slot === slot)).toBe(true); } });
  test("it's a sniper game: most fresh picks are scoped", () => { let n = 0; for (let i = 0; i < 2000; i++) if (scoped(choose())) n++; expect(n / 2000).toBeGreaterThan(0.6); });
  test("every gun turns up, and most keep theirs from one life to the next", () => { const seen = new Set<string>(); let kept = 0; for (let i = 0; i < 2000; i++) { const h = choose(); seen.add(h.id); if (choose({ last: h }) === h) kept++; } expect([...seen].sort()).toEqual(RIFLES.filter((r) => !r.flint && !r.throws).map((r) => r.id).sort()); expect(kept / 2000).toBeGreaterThan(0.5); expect(kept / 2000).toBeLessThan(0.75); });
});

let soldier: THREE.Object3D; const worlds = new Map<string, { world: Collision; nav: Nav }>();
beforeAll(async () => {
  soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  for (const def of MAPS) { const world = new Collision(buildKit(def).soup); worlds.set(def.id, { world, nav: new Nav(world, def) }); }
});
const noDraw = () => {};
class Bones extends Rig {
  constructor() {
    super(soldier);
    // Keep gait, joints and shot origins. The scene bones are only used for drawing.
    this["core"] = noDraw;
    this["bone"] = noDraw;
    this["arms"] = noDraw;
    this["hands"] = noDraw;
    this["put"] = noDraw;
  }
  override setVisible() { this.root.visible = false; }
  override startRagdoll() {}
}
/** A match with one person in it who never gets hurt, on the spot given. `seen` false hides their body and leaves the rest. */
function match(difficulty: Difficulty, at: THREE.Vector3, map = MAPS[0]!, sizes: [number, number] = [0, 8], skill: BotSkill = DIFFICULTY[difficulty], lobby: { skill: BotSkill; share: number }[] = []) {
  const { world, nav } = worlds.get(map.id)!, thrown: NadeId[] = [], nades: { b: Bot; n: number; kind: NadeId; p: THREE.Vector3; lands: THREE.Vector3; t: number; gone?: number }[] = [], cues: { b: Bot; kind: Cue; at: THREE.Vector3; t: number }[] = [], shots: { b: Bot; t: number }[] = [], hits: { b: Bot; v: Bot }[] = [], there = { seen: true }, y = (up: number) => (there.seen ? me.pos.y + up : -60), clock = { t: 0 }, me = { id: ME, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: at.clone(), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(y(1.62)), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(y(1.17)), trace: () => null, hurt: () => false } as unknown as Person;
  const hooks: SquadHooks = { shot: (b) => shots.push({ b, t: clock.t }), arm() {}, nade: (b, n, kind, p, vel) => {
    thrown.push(kind);
    const q = p.clone(), u = vel.clone();
    let landing: THREE.Vector3 | undefined;
    nades.push({ b, n, kind, p, t: clock.t, get lands() {
      if (landing) return landing;
      for (let i = 0; i < 200; i++) {
        const floor = fly(world, q, u, 1 / 40);
        if (floor) return landing = floor;
      }
      return landing = q;
    } });
  }, burst: (_b, n) => { nades.find((g) => g.n === n)!.gone = clock.t; }, hit: (b, o) => hits.push({ b, v: o }), cue: (b, kind, from) => cues.push({ b, kind, at: from.clone(), t: clock.t }), step() {}, smoked: () => false }, still = { impact() {}, trail() {} } as unknown as Fx;
  const people = [me], ear = v(0, -999, 0);
  const bullets = new Bullets(world, still, () => squad.bots, () => ear, { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, skill, () => people, bullets, hooks, () => new Bones(), sizes, "one side", lobby), rounds: Parameters<Bullets["fire"]>[0][] = [], fire = bullets.fire.bind(bullets); bullets.fire = (o) => { rounds.push(o); fire(o); };
  const run = (s: number, each?: () => boolean | void) => {
    // The player cannot be hit in this fixture. With a single bot team the rounds
    // still leave the gun, but nothing their flight does can feed back into the match.
    const opposed = squad.bots.some((b) => b.team === 0) && squad.bots.some((b) => b.team === 1);
    for (let i = 0; i < s * 40; i++) {
      clock.t += 1 / 40;
      squad.update(1 / 40);
      if (opposed) bullets.update(1 / 40);
      else if (bullets.count) bullets.clear();
      if (each?.() === true) return true;
    }
    return false;
  };
  const kill = (b: Bot, from = me.pos) => { const was = me.pos.clone(); me.pos.copy(from); b.hurt({ zone: "torso", point: b.pos.clone(), dir: v(0, 0, -1), damage: 999, from: me, weapon: "Intervention", distance: 30, tags: null! }); me.pos.copy(was); };
  const coming = () => squad.bots.filter((b) => b.alive && b.brain.do === "travel" && b.brain.after !== undefined);
  return { squad, me, rounds, run, kill, coming, thrown, nades, cues, shots, hits, there, clock, world, nav, farm: (n: number) => { for (let i = 0; i < n; i++) { run(0.6); const b = squad.bots.find((x) => x.alive); if (b) kill(b); } } };
}
const nest = v(...MAPS[0]!.lanes[0]![1]!);
test("Pro Max reports travel locally twice, losing precision and keeping the original time", () => seeded(77, () => {
  const m = match("promax", nest, MAPS[0], [0, 0]);
  m.there.seen = false;
  const put = (x: number) => m.squad.put(1, v(0, 0, x - 30), 0);
  const source = put(0), near = put(20), far = put(40), outside = put(60), solo = put(10);
  solo.skill = DIFFICULTY.sweaty;
  m.run(0.1);
  const at = m.me.pos.clone();
  m.squad["call"](source, m.me, at);
  m.me.pos.x += 40;
  expect(near.report).toBeNull();
  expect(m.run(1.3, () => !!near.report)).toBe(true);
  expect(near.report!.at.distanceTo(at)).toBeCloseTo(1);
  expect(far.report).toBeNull();
  m.run(1.3);
  expect(far.report!.at.distanceTo(at)).toBeGreaterThan(2.9);
  expect(far.report!.t).toBe(near.report!.t);
  expect(m.squad["word"](far, m.me.id)?.seen).toBeFalsy();
  expect(solo.report).toBeNull();
  m.run(1.3);
  expect(outside.report).toBeNull();
  m.run(4);
  expect(near.report).toBeNull();
  expect(far.report).toBeNull();
}));

test("an experienced bot checks both sides of an empty last-known position, then moves on", () => seeded(50, () => {
  const m = match("sweaty", nest, MAPS[0], [0, 1]);
  const b = m.squad.enemies[0]!;
  m.there.seen = false;
  m.run(3);
  const clue = b.pos.clone().add(v(0, 0, 0.1));
  b.lost = { at: clue, until: 10 };
  b.brain = { do: "travel", path: [], i: 0, post: null, stuck: 0, hunt: clue };
  m.run(1 / 40);
  expect(b.brain).toMatchObject({ do: "search" });
  expect(b.lost).toBeNull();
  m.run(0.75);
  const first = b.yaw;
  m.run(0.75);
  expect(b.brain).toMatchObject({ do: "search" });
  expect(Math.cos(b.yaw - first)).toBeLessThan(0.7);
  m.run(0.2);
  expect(b.brain).not.toMatchObject({ do: "search" });
}));
describe("a camper's spot", () => {
  test("only the victim goes back after one death, until there's word the camper moved", () => {
    const skill = { ...DIFFICULTY.normal, spite: 1, fight: 1, mixed: undefined };
    const m = match("normal", nest, MAPS[0], [0, 4], skill);
    m.there.seen = false;
    m.run(3);
    const [victim, ...mates] = m.squad.enemies;
    m.kill(victim!);
    const there = nest.clone().add(v(25, 0, 0));
    m.me.pos.copy(there);
    expect(m.run(6, () => m.coming().includes(victim!))).toBe(true);
    const br = victim!.brain;
    expect(br.do).toBe("travel");
    if (br.do !== "travel") return;
    expect(br.revenge?.at.toArray()).toEqual(nest.toArray());
    expect(br.path.at(-1)!.distanceTo(nest)).toBeLessThan(6);
    expect(mates.every((b) => !b.grudge && !m.coming().includes(b))).toBe(true);
    victim!.sighting = { who: m.me, at: there, going: v(0, 0, 0), t: m.clock.t, seen: true };
    m.run(1 / 40);
    expect(victim!.grudge).toBeNull();
    expect(m.coming()).toHaveLength(0);
  });
  for (const d of ["chill", "normal", "sharp"] as const) test(`${d}: they come round to it, but only ${DIFFICULTY[d].push} at a time`, () => seeded(1, () => {
    // seeded, and over eight matches. Now and then all of them are trading shots with you from their posts the whole time, and nobody leaves to come round: one match in about seventy
    let came = 0; for (let k = 0; k < 8; k++) {
      const m = match(d, nest, MAPS[0], [0, 5]); m.run(3); expect(m.coming().length).toBe(0); m.farm(DIFFICULTY[d].camp + 5); /* whoever is already on the way set off before the clock starts */ let most = 0, ever = new Set<Bot>(m.coming()), sent: number[] = [], t = 0;
      m.run(25, () => { t += 1 / 40; m.squad.haunts[1].sign(ME, nest); const now = m.coming(); most = Math.max(most, now.length); for (const b of now) if (!ever.has(b)) { ever.add(b); sent.push(t); } }); if (ever.size) came++; expect(most).toBeLessThanOrEqual(DIFFICULTY[d].push); for (let i = 1; i < sent.length; i++) expect(sent[i]! - sent[i - 1]!).toBeGreaterThan(DIFFICULTY[d].rally - 0.1);
    } expect(came).toBeGreaterThanOrEqual(6);
  }));
  test("they go to where you were, not where you slipped off to, then give up", () => {
    const m = match("normal", nest); m.run(3); m.farm(9); expect(m.squad.haunts[1].heat(ME)).toBeGreaterThan(0.5); m.me.pos.set(0, -40, 0); let looked = false; m.run(1.5, () => { looked ||= !m.squad.haunts[1].of(ME) && m.squad.bots.some((b) => b.alive && b.pos.distanceTo(nest) < 16); }); /* a quick one may have been there already and found nobody */ const h = m.squad.haunts[1].of(ME); if (h) expect(h.at.distanceTo(nest)).toBeLessThan(1); else expect(looked).toBe(true);
    for (const b of m.coming()) expect((b.brain as { path: THREE.Vector3[] }).path.at(-1)!.distanceTo(nest)).toBeLessThan(3); m.run(45); expect(m.squad.haunts[1].of(ME)).toBeUndefined(); expect(m.coming().length).toBe(0);
  });
  test("dying ends the streak, but they still know the spot until it goes quiet", () => { const m = match("sharp", nest); m.run(3); m.farm(9); m.me.alive = false; m.run(0.1); expect(m.squad.haunts[1].of(ME)).toBeDefined(); expect(until(m, 120, () => !m.squad.haunts[1].of(ME))).toBe(true); });
  test("someone killed by a grenade doesn't know where it came from", () => { const m = match("normal", nest); m.run(3); for (let i = 0; i < 8; i++) { m.run(0.6); m.squad.bots.find((x) => x.alive)?.hurt({ zone: "torso", point: nest, dir: v(0, 1, 0), damage: 999, from: m.me, weapon: NADES.frag.name, distance: 9, tags: null! }); } expect(m.squad.haunts[1].of(ME)).toBeUndefined(); });
  test("braindead bots only ever throw smoke", () => { const m = match("braindead", nest); m.run(3); m.farm(12); m.run(60, () => m.squad.haunts[1].sign(ME, nest)); expect(m.thrown.every((k) => k === "smoke")).toBe(true); });
});
test("a roaming bot recovers on the player's heal schedule, starting over after another hit", () => {
  const m = match("normal", away, MAPS[0], [0, 1]);
  m.there.seen = false;
  m.run(1);
  const b = m.squad.enemies[0]!, hit = () => b.hurt({ zone: "torso", point: b.pos, dir: v(0, 0, -1), damage: 20, from: m.me, weapon: "Intervention", distance: 30, tags: null! });
  hit(); m.run(4);
  expect(b.hp).toBe(80);
  hit(); m.run(4);
  expect(b.hp).toBe(60);
  m.run(2);
  expect(b.hp).toBeGreaterThan(60);
  m.run(10);
  expect(b.hp).toBe(100);
});
test("a bot that loses you watches where you were, not where you are", () => {
  const m = match("sharp", nest, MAPS[0], [0, 4]); let looked = 0, right = 0, cheated = 0; const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
  for (let i = 0; i < 70; i++) {
    m.me.pos.copy(nest); m.run(4); const knew = m.squad.bots.filter((b) => b.alive && b.seen), away = nest.clone().add(v(0, -60, i % 2 ? 45 : -45)); m.me.pos.copy(away); m.run(3);
    for (const b of knew) if (b.alive && Math.hypot(b.vel.x, b.vel.z) < 0.5 && b.pos.distanceTo(nest) > 6) { looked++; if (off(b, nest) < 0.6) right++; if (off(b, away) < 0.25 && off(b, nest) > 0.6) cheated++; }
  } expect(looked).toBeGreaterThan(20); expect(right / looked).toBeGreaterThan(0.8); /* a few face any given way by chance */ expect(cheated / looked).toBeLessThan(0.05);
});
test("a hit from behind makes it look round or run, not carry on", () => {
  let hit = 0, did = 0;
  for (let i = 0; i < 25; i++) {
    const { m, b } = quietPost("sharp");
    if (!b.alive || b.target) continue;
    const back = b.pos.clone().add(v(Math.sin(b.yaw) * 15, 1, Math.cos(b.yaw) * 15)), was = b.pos.clone();
    m.me.pos.copy(back);
    b.hurt({ zone: "limb", point: b.pos.clone(), dir: v(0, 0, -1), damage: 30, from: m.me, weapon: "Intervention", distance: 15, tags: null! });
    m.me.pos.copy(away);
    m.run(0.8);
    hit++;
    const angle = Math.atan2(-(back.x - b.pos.x), -(back.z - b.pos.z)) - b.yaw;
    if (Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) < 1 ||
        (b.brain.do === "travel" && b.brain.bolt) || b.brain.do === "hide" || b.pos.distanceTo(was) > 3.5) did++;
  }
  expect(hit).toBeGreaterThan(15);
  expect(did / hit).toBeGreaterThan(0.75);
});
test("one that meets you in the open dodges or takes cover, and the chill ones don't, with each level up doing it more", () => {
  // Start on a clear route so each trial measures an encounter. Fleeing in panic does not count.
  const def = MAPS[0]!, { nav, world } = worlds.get(def.id)!;
  const lanes: { start: THREE.Vector3; goal: THREE.Vector3; player: THREE.Vector3; yaw: number }[] = [];
  for (let i = 0; i < nav.size && lanes.length < 24; i += 13) {
    const start = v(nav.x[i]!, nav.y[i]!, nav.z[i]!);
    const angle = i * 2.399, dir = v(Math.cos(angle), 0, Math.sin(angle));
    const goal = start.clone().addScaledVector(dir, 16);
    const player = start.clone().addScaledVector(dir, 20 + lanes.length % 5);
    const floor = nav.floor(player);
    if (floor === null || Math.abs(floor - start.y) > 0.4 || !nav.open(start, goal)) continue;
    player.y = floor;
    if (![0.5, 1.2, 1.6].every((height) =>
      world.clear(start.clone().setY(start.y + height), player.clone().setY(player.y + height)))) continue;
    lanes.push({ start, goal, player, yaw: Math.atan2(-dir.x, -dir.z) });
  }
  expect(lanes).toHaveLength(24);
  const share = (d: Difficulty) => {
    let met = 0, moved = 0, dodged = false;
    for (const seed of SEEDS) seeded(seed, () => {
      for (const { start, goal, player, yaw } of lanes) {
        const m = match(d, player, def, [0, 0]), b = m.squad.put(1, start, yaw);
        b.home = null;
        b.brain = { do: "travel", path: [goal], i: 0, post: null, stuck: 0, walk: true };
        let wasFresh = false;
        until(m, 3, () => {
          const br = b.brain;
          const dodging = br.do === "duel" || (br.do === "travel" && !!br.bolt && !br.scared);
          dodged ||= dodging;
          const metNow = wasFresh && !b.fresh && b.seen;
          if (metNow) {
            met++;
            if (dodging) moved++;
          }
          wasFresh = b.fresh && br.do === "travel" && !dodging && b.seen;
          return metNow;
        });
      }
    });
    return { met, share: moved / met, dodged };
  };
  const at = Object.fromEntries((["chill", "normal", "sharp", "sweaty", "promax"] as const).map((d) => [d, share(d)])) as Record<"chill" | "normal" | "sharp" | "sweaty" | "promax", ReturnType<typeof share>>;
  // Chill never dodges, and gets met so seldom out in the open that there's hardly a share to count
  expect(at.chill.dodged).toBe(false); expect(at.chill.met ? at.chill.share : 0).toBeLessThan(0.1);
  // the share climbs a level at a time, with room between each so a match more or less can't swap two: Normal ~57%, Sharp ~74%, Sweaty and Pro Max every time
  for (const d of ["normal", "sharp", "sweaty"] as const) expect(at[d].met).toBeGreaterThan(100);
  expect(at.sharp.share).toBeGreaterThan(at.normal.share + 0.08); expect(at.sweaty.share).toBeGreaterThan(at.sharp.share + 0.1); expect(at.promax.share).toBeGreaterThanOrEqual(at.sweaty.share);
  // Sharp sits about halfway between Normal and Sweaty (54cc8ff1), not near either end
  const mid = (at.normal.share + at.sweaty.share) / 2; expect(Math.abs(at.sharp.share - mid)).toBeLessThan(0.15);
  // and still dodges most of the time it meets you in the open
  expect(at.sharp.share).toBeGreaterThan(0.6);
});
test("more nerve never means less fight, including mixed public lobbies", () => {
  for (const skill of [DIFFICULTY.normal, DIFFICULTY.sharp]) {
    for (let level = 1; level <= GROWN; level++) {
      const current = seasoned(skill, level);
      const fights = Array.from({ length: 101 }, (_, i) => own(current, i / 100).fight);
      expect(fights).toEqual(fights.toSorted((a, b) => a - b));
    }
  }
  const lobby = LOBBY.map(({ level, share }) => ({ skill: DIFFICULTY[level], share }));
  const { squad } = match("normal", away, MAPS[0], [0, 0], DIFFICULTY.normal, lobby);
  const fights = Array.from({ length: 100 }, (_, i) => squad["deal"](i / 100, 1).fight);
  expect(fights).toEqual(fights.toSorted((a, b) => a - b));
});
test("normal bots aren't all alike: some never dodge, most dodge half-heartedly, and a few are sweats who know every move", () => {
  for (const [level, calm, sweaty] of [[1, 0.25, 0.1], [GROWN, 0.15, 0.2]] as const) {
    const n = seasoned(DIFFICULTY.normal, level), bots = Array.from({ length: 1000 }, (_, i) => own(n, i / 1000)), share = (f: (s: BotSkill) => boolean) => bots.filter(f).length / bots.length, fancy = (s: BotSkill) => s.moves.includes("chain") && s.moves.includes("hop");
    expect(share((s) => s.fight === 0)).toBeCloseTo(calm, 2); expect(share((s) => s.fight > 0.9)).toBeCloseTo(sweaty, 2); expect(share((s) => s.fight > 0 && s.fight < DIFFICULTY.sharp.fight * 0.75)).toBeCloseTo(1 - calm - sweaty, 2);
    // the sweats are the ones with the moves, and nobody else has them
    expect(bots.every((s) => fancy(s) === s.fight > 0.9)).toBe(true);
  }
  for (const d of LEVELS.filter((l) => !DIFFICULTY[l].mixed)) { expect(own(DIFFICULTY[d], 0.7)).toBe(DIFFICULTY[d]); expect(fightOf(DIFFICULTY[d], 0.7)).toBe(DIFFICULTY[d].fight); }
});
test("only some sharp bots know the fancy moves, more as you level up, and every sweaty one does", () => {
  const knows = (s: BotSkill, level: number) => { const n = seasoned(s, level); return Array.from({ length: 1000 }, (_, i) => own(n, i / 1000)).filter((o) => ["chain", "hop", "round", "across", "wall"].every((t) => o.moves.includes(t as never))).length / 1000; };
  expect(knows(DIFFICULTY.sharp, 1)).toBeCloseTo(0.3, 2); expect(knows(DIFFICULTY.sharp, GROWN)).toBeCloseTo(0.5, 2); expect(knows(DIFFICULTY.sweaty, 1)).toBe(1); expect(knows(DIFFICULTY.promax, 1)).toBe(1); expect(knows(DIFFICULTY.chill, 1)).toBe(0);
});
test("chill bots take their scoped shots standing still", () => {
  const moving = (d: Difficulty) => { const m = match(d, nest); let shots = 0, ran = 0, seen = 0; m.run(60, () => { for (const { b } of m.shots.slice(seen)) if (scoped(b.held)) { shots++; if (Math.hypot(b.vel.x, b.vel.z) > 1) ran++; } seen = m.shots.length; if (Math.random() < 0.02) { const b = m.squad.bots.find((x) => x.alive); if (b) { m.squad.heard(m.me, m.me.eye(v(0, 0, 0)), b.chest(v(0, 0, 0)).sub(m.me.eye(v(0, 0, 0))).normalize(), 40, 0.95); if (Math.random() < 0.5) m.kill(b); } } }); return { shots, ran }; };
  // seeded, over enough matches to count. Now and then one sets off just as its trigger goes, about one shot in 700. They only come for you because they hear you shoot
  let shots = 0, ran = 0; for (let i = 1; i <= 6; i++) { const r = seeded(i, () => moving("chill")); shots += r.shots; ran += r.ran; } expect(shots).toBeGreaterThan(300); expect(ran / shots).toBeLessThan(0.01);
});
test("a calm bot strafes to its own beat, and a sweaty one breaks it", () => {
  const wander = (d: Difficulty, fight: number) => seeded(1, () => {
    const m = match(d, nest, MAPS[0], [0, 0]);
    const b = m.squad.put(1, nest.clone().add(v(0, 0, 10)), 0);
    b.skill = { ...b.skill, fight };
    b.target = m.me;
    b.seen = true;
    const duel = { do: "duel" as const, until: 30, side: 1 as 1 | -1, flip: 0, low: false };
    b.brain = duel;
    const gaps: number[] = [];
    for (let i = 0; i < 12; i++) {
      m.squad["now"] = duel.flip + 1 / 40;
      m.squad["act"](b, 1 / 40);
      gaps.push(duel.flip - m.squad["now"]);
    }
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    return Math.max(...gaps.map((gap) => Math.abs(gap / mean - 1)));
  });
  expect(wander("normal", 0.5)).toBeLessThan(0.1);
  expect(wander("sweaty", DIFFICULTY.sweaty.fight)).toBeGreaterThan(0.15);
});
test("normal and sharp go easier on you until the cap, and a level never catches the one above it", () => {
  const { normal, sharp, sweaty } = DIFFICULTY, top = (s: BotSkill) => seasoned(s, GROWN);
  for (const s of LEVELS.map((l) => DIFFICULTY[l])) { expect(seasoned(s, 1)).toEqual(s); expect(seasoned(s, GROWN + 50)).toEqual(top(s)); }
  expect(top(normal).steady).toBeLessThan(normal.steady); expect(top(normal).steady).toBeGreaterThan(sharp.steady); expect(top(sharp).steady).toBeLessThan(sharp.steady); expect(top(sharp).steady).toBeGreaterThan(sweaty.steady); expect(DIFFICULTY.chill.steady).toBe(1); expect(top(normal).react).toBeLessThan(normal.react); expect(top(sharp).craft!.punish).toBeGreaterThan(sharp.craft!.punish); expect(seasoned(normal, 15).react).toBeLessThan(normal.react); expect(seasoned(normal, 15).react).toBeGreaterThan(top(normal).react);
  expect(top(normal).react).toBeGreaterThan(sharp.react); expect(top(normal).aim).toBeGreaterThan(sharp.aim); expect(top(normal).settle).toBeGreaterThan(sharp.settle); expect(top(normal).sure).toBeGreaterThan(sharp.sure); expect(top(normal).lag).toBeGreaterThan(sharp.lag); expect(top(normal).turn).toBeLessThan(sharp.turn); expect(top(normal).mixed!.high).toBeLessThan(sharp.fight);
  const ts = top(sharp); expect(ts.react).toBeGreaterThan(sweaty.react); expect(ts.lag).toBeGreaterThan(sweaty.lag); expect(ts.turn).toBeLessThan(sweaty.turn); expect(ts.listen).toBeLessThan(sweaty.listen); for (const k of ["bait", "punish", "leap", "read", "hold", "track"] as const) expect(ts.craft![k]).toBeLessThan(sweaty.craft![k]); expect(LEVELS.filter((l) => DIFFICULTY[l].craft?.teamwork)).toEqual(["promax"]);
  for (const l of ["ducks", "braindead", "chill", "sweaty", "promax"] as const) expect(top(DIFFICULTY[l])).toEqual(DIFFICULTY[l]);
});
test("from Normal up each level is about one notch harder than the last, with no cliff between two of them", () => {
  // the rungs a player climbs: Normal and Sharp as they start and once grown, then Sweaty and Pro Max
  const rungs = [seasoned(DIFFICULTY.normal, 1), seasoned(DIFFICULTY.normal, GROWN), seasoned(DIFFICULTY.sharp, 1), seasoned(DIFFICULTY.sharp, GROWN), DIFFICULTY.sweaty, DIFFICULTY.promax];
  // how hard its bots fight on average, over every nerve: what decides how often they stand still out in the open
  const fight = (s: BotSkill) => Array.from({ length: 1000 }, (_, i) => fightOf(s, i / 1000)).reduce((a, f) => a + f, 0) / 1000;
  // each harder the higher it goes, and no single step more than a third or so of the whole climb
  for (const [what, of] of [["fight", fight], ["moving shots", (s: BotSkill) => 1 - s.steady], ["aim", (s: BotSkill) => -s.aim], ["settle", (s: BotSkill) => -s.settle], ["sure", (s: BotSkill) => -s.sure], ["lag", (s: BotSkill) => -s.lag], ["react", (s: BotSkill) => -s.react]] as const) {
    const xs = rungs.map(of), span = xs.at(-1)! - xs[0]!;
    for (let i = 1; i < xs.length; i++) { expect(xs[i]! - xs[i - 1]! >= -1e-9 ? what : `${what} drops at ${i}`).toBe(what); expect((xs[i]! - xs[i - 1]!) / span <= 0.4 ? what : `${what} cliff at ${i}`).toBe(what); }
  }
});
test("sitting ducks never fire a round or throw anything", () => { const m = match("ducks", nest), full = () => m.squad.bots.every((b) => !b.alive || b.mag === b.gun.mag); m.run(10); m.farm(12); m.run(60, () => expect(full()).toBe(true)); expect(m.thrown.length).toBe(0); expect(m.coming().length).toBe(0); });
test("a bot that has to reload does it behind cover or on the move", () => { const m = match("normal", nest); let still = 0, busy = 0; m.run(90, () => { for (const b of m.squad.bots) if (b.alive && b.reload > 0) { busy++; if (b.brain.do === "peek") still++; } }); expect(busy).toBeGreaterThan(0); expect(still / busy).toBeLessThan(0.05); });
for (const def of MAPS) test(`${def.id}: no bot freezes on an edge`, () => {
  const m = match("normal", v(...def.lanes[0]![1]!), def, [0, 4]), last = new Map<Bot, { at: THREE.Vector3; t: number }>(); let worst = 0;
  m.run(90, () => { for (const b of m.squad.bots) { const l = last.get(b); if (!b.alive || b.brain.do === "hide" || b.brain.do === "peek" || /* standing to trade shots with somebody in view is meant */ b.seen || !l || l.at.distanceTo(b.pos) > 0.4) { last.set(b, { at: b.pos.clone(), t: 0 }); continue; } l.t += 1 / 40; worst = Math.max(worst, l.t); } }); expect(worst).toBeLessThan(6);
});
test("one sent along the side of the crashed plane on Dunes doesn't stand leaning on its curve", () => {
  // the hull bulges out over the sand, so what the body meets there faces down and counts as a ceiling
  const def = MAPS.find((d) => d.id === "dunes")!, m = match("chill", v(0, -60, 0), def); m.run(3); const b = m.squad.bots.find((x) => x.alive)!, from = v(-33.63, 0.38, 3.99);
  b.pos.copy(from); b.feet!.place(from, b.yaw); b.brain = { do: "travel", path: [v(-39.5, 0.23, -5.5), v(-41.5, 0.25, -4.5)], i: 0, post: null, stuck: 0 };
  expect(until(m, 5, () => !b.alive || b.pos.distanceTo(from) > 0.4)).toBe(true);
});

describe("what they know", () => {
  test("one looking away never notices somebody still and quiet behind it, and soon notices them in front", () => {
    const def = MAPS[0]!, { world, nav } = worlds.get(def.id)!, open = (p: THREE.Vector3) => [-10, 10].every((dz) => world.clear(p.clone().setY(p.y + 1.6), p.clone().setY(p.y + 1.6).add(v(0, 0, dz))) && nav.floor(p.clone().add(v(0, 0, dz))) !== null);
    let at: THREE.Vector3 | undefined; for (let i = 0; i < nav.x.length && !at; i += 7) { const p = v(nav.x[i]!, nav.y[i]!, nav.z[i]!); if (open(p)) at = p; }
    // it faces down -z, so +z is behind it
    for (const [dz, seen] of [[10, false], [-10, true]] as const) for (const d of ["chill", "promax"] as const) { const m = match(d, away, def, [0, 0]), b = m.squad.put(1, at!, 0); m.me.pos.copy(at!).add(v(0, 0, dz)); let saw = false; m.run(8, () => { saw ||= b.target === m.me; }); expect(saw).toBe(seen); }
  });
  test("with no word of you, where they set off for doesn't depend on where you are", () => {
    for (const id of ["souk", "annex"]) { const def = MAPS.find((x) => x.id === id)!, lane = def.lanes[0]!.map((p) => v(...p)).sort((a, b) => a.z - b.z), A = lane.at(-1)!, B = lane.find((p) => p.z > -25)!;
      /** how far up the map, on average, their plans end in the first 40 seconds, with you hidden at `at`. Seeded the same both times, so anything that heeds where you are is all that can tell them apart */
      const ends = (at: THREE.Vector3) => seeded(1, () => { const zs: number[] = []; for (let i = 0; i < 4; i++) { const m = match("normal", at, def, [0, 4]); m.there.seen = false; const had = new Set<object>(); m.run(40, () => { for (const b of m.squad.enemies) { const br = b.brain; if (!b.alive || had.has(br)) continue; had.add(br); if (br.do === "travel" && !br.hunt && br.after === undefined && !br.bolt && br.path.length) zs.push(br.path.at(-1)!.z); } }); } expect(zs.length).toBeGreaterThan(40); return zs.reduce((a, z) => a + z, 0) / zs.length; });
      // they used to follow you there: the ends moved 30 to 50 m with you
      expect(A.z - B.z).toBeGreaterThan(40); expect(Math.abs(ends(A) - ends(B))).toBeLessThan(8); }
  });
});

/** Levels that play with their heads, and the ones that don't. */
const CLEVER = ["sharp", "sweaty", "promax"] as const, PLAIN = LEVELS.filter((d) => !DIFFICULTY[d].craft), away = v(0, -60, 0);
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
/** Plays until something happens, or gives up. */
const until = (m: ReturnType<typeof match>, seconds: number, happens: () => boolean) => m.run(seconds, happens);
for (const d of LEVELS) test(`${d}: they only ever get about on foot, camped on and shot at or not`, () => {
  const m = match(d, nest, MAPS[0], [2, 4]), last = new Map<Bot, { at: THREE.Vector3; life: number }>(), from = nest.clone().setY(nest.y + 1.6); let far = 0; m.run(3); m.farm(7);
  m.run(60, () => {
    if (Math.random() < 0.05) m.squad.haunts[1].sign(ME, nest); if (Math.random() < 0.05) { const b = m.squad.enemies.find((x) => x.alive && m.world.clear(from, x.chest(v(0, 0, 0)))); if (b) m.squad.heard(m.me, from, b.chest(v(0, 0, 0)).add(v(0, 0.8, 0)).sub(from).normalize(), 40, 0.95); }
    for (const b of m.squad.bots) { const l = last.get(b); if (b.alive && l?.life === b.life) far = Math.max(far, flat(b.pos, l.at)); if (b.alive) last.set(b, { at: b.pos.clone(), life: b.life }); else last.delete(b); }
  }); expect(far).toBeGreaterThan(0.05); /* one that can't get back starts a new life, so nothing jumps within one */ expect(far).toBeLessThan(1.5);
});
test("the .50s are heard from farther off than other guns, and nothing is heard through a suppressor", () => {
  const gun = (id: string, ...parts: string[]) => fitted(RIFLES.find((r) => r.id === id)!, Object.fromEntries(parts.map((p) => ["muzzle", p]))), far = (r: ReturnType<typeof gun>) => earshot(r, r.suppressed);
  expect([far(gun("scout")), far(gun("barrett")), far(gun("bfg50")), far(gun("bfg50", "suppressor"))]).toEqual([40, 60, 80, 0]);
  const m = match("sharp", away); m.run(3); let turned = 0;
  for (const b of m.squad.enemies.filter((x) => x.alive && !x.target)) for (const r of [gun("scout"), gun("barrett"), gun("bfg50"), gun("bfg50", "suppressor")]) for (const metres of [5, 35, 55, 75, 95]) {
    b.nextLook = 9; m.squad.heard(m.me, b.chest(v(0, 0, 0)).add(v(0, metres, 0)), v(0, 1, 0), far(r), r.cycle); expect(b.nextLook === 0).toBe(metres < far(r)); turned++;
  }
  expect(turned).toBeGreaterThan(0);
});
describe("playing clever", () => {
  test("only the top three levels do any of it, and the rest only wait for their own smoke", () => {
    expect(PLAIN).toEqual(["ducks", "braindead", "chill", "normal"]);
    for (const d of PLAIN) { const m = match(d, nest, MAPS[0], [2, 4]), smoked = (b: Bot) => m.nades.some((g) => g.b === b && g.kind === "smoke" && m.clock.t - g.t < 6); m.run(45, () => { for (const b of m.squad.bots) if (b.alive && (b.cook || b.brain.do === "bait" || (b.brain.do === "travel" && (b.brain.rush || (b.brain.hold && b.brain.hold > m.clock.t && !smoked(b)))))) throw new Error(`${d}: ${b.brain.do}${b.brain.do === "travel" && b.brain.rush ? " rush" : ""}`); if (Math.random() < 0.05) m.squad.reloading(m.me); if (Math.random() < 0.03) { const b = m.squad.enemies.find((x) => x.alive); if (b) m.kill(b); } }); expect(m.cues.filter((c) => c.kind === "pin").length).toBe(0); expect(m.nades.filter((g) => g.b.team === 0 && g.kind !== "smoke").length).toBe(0); }
  });
  for (const d of CLEVER) test(`${d}: nobody fires sooner than its ${DIFFICULTY[d].lag} s reaction after seeing you, however loud your gun`, () => {
    const m = match(d, nest), since = new Map<Bot, number>(), last = new Map<Bot, number>(), took: number[] = []; m.me.notice = -0.22; let counted = 0;
    for (let i = 0; i < 90; i++) { m.there.seen = i % 3 < 2; m.run(0.7, () => {
      for (; counted < m.shots.length; counted++) { const s = m.shots[counted]!; if (s.b.seen && since.has(s.b)) { took.push(s.t - since.get(s.b)!); since.delete(s.b); } }
      for (const b of m.squad.bots) { const sees = b.alive && b.seen; if (sees && !(m.clock.t - last.get(b)! < 0.3)) since.set(b, m.clock.t); if (sees) last.set(b, m.clock.t); else if (!b.alive) { since.delete(b); last.delete(b); } }
    }); } expect(took.length).toBeGreaterThan(20); expect(Math.min(...took)).toBeGreaterThanOrEqual(DIFFICULTY[d].lag - 1e-6); if (d !== "sharp") expect(Math.min(...took)).toBeLessThan(0.35);
  });
  for (const d of CLEVER) test(`${d}: never two frags at you at once, and each lies there long enough to leave`, () => {
    const { craft, ...rest } = DIFFICULTY[d], m = match(d, nest, MAPS[0], [0, 8], { ...rest, craft: { ...craft!, gap: 0 } }), down = new Map<number, number>(); let most = 0, near = 0;
    for (let i = 0; i < 40; i++) { m.there.seen = i % 2 === 0; m.run(m.there.seen ? 1.2 : 3.5, () => { const live = m.nades.filter((g) => g.kind === "frag" && g.gone === undefined && flat(g.lands, m.me.pos) < NADES.frag.radius); most = Math.max(most, live.length); for (const g of m.nades) if (g.kind === "frag" && !down.has(g.n) && g.p.distanceTo(g.lands) < 0.6) down.set(g.n, m.clock.t); }); }
    for (const g of m.nades) if (g.kind === "frag" && g.gone !== undefined && down.has(g.n)) { near++; expect(g.gone - down.get(g.n)!).toBeGreaterThan(1); } expect(near).toBeGreaterThan(4); expect(most).toBe(1);
  });
  test("a Normal bot's frags are a rookie's: most lie there a good while, some go wide", () => {
    // thrown by hand at you, so only the throw itself is under test
    // most go the moment the pin is out and burn the whole fuse after the throw; the rest are held, to land late. How long each lies once down hangs on how far it flew too, and that split sat right on the old 2.2 s mark
    const FUSE_WHOLE = NADES.frag.fuse - 0.1;
    const m = match("normal", nest, MAPS[0], [0, 0]), down = new Map<number, number>();
    const at = placesToThrow().reduce((a, p) => Math.abs(flat(p, nest) - 16) < Math.abs(flat(a, nest) - 16) ? p : a);
    const b = m.squad.put(1, at, Math.atan2(at.x - nest.x, at.z - nest.z));
    const lob = m.squad["lob"].bind(m.squad);
    for (let i = 0; i < 160; i++) { lob(b, { kind: "frag", to: nest.clone() }); m.run(5, () => { for (const g of m.nades) if (!down.has(g.n) && g.p.distanceTo(g.lands) < 0.6) down.set(g.n, m.clock.t); }); }
    const frags = m.nades.filter((g) => g.kind === "frag" && g.b === b && g.gone !== undefined && down.has(g.n)), lie = frags.map((g) => g.gone! - down.get(g.n)!), wide = frags.filter((g) => flat(g.lands, nest) > 3.5).length;
    expect(frags.length).toBeGreaterThan(30); expect(Math.min(...lie)).toBeGreaterThan(1.2); expect(frags.filter((g) => g.gone! - g.t > FUSE_WHOLE).length / frags.length).toBeGreaterThan(0.6); expect(lie.filter((t) => t < 2.2).length).toBeGreaterThan(5); expect(wide / frags.length).toBeGreaterThan(0.15); expect(wide / frags.length).toBeLessThan(0.5);
  });
  let throwingSpots: THREE.Vector3[] | undefined;
  const placesToThrow = () => {
    if (throwingSpots) return throwingSpots;
    const { nav, world } = worlds.get(MAPS[0]!.id)!, spots: THREE.Vector3[] = [];
    for (let i = 0; i < nav.size && spots.length < 16; i += 23) {
      const at = v(nav.x[i]!, nav.y[i]!, nav.z[i]!);
      const distance = flat(nest, at);
      if (distance < 12 || distance > 27 || Math.abs(nest.y - at.y) > 3) continue;
      if (spots.some((spot) => flat(spot, at) < 2)) continue;
      if (world.clear(at.clone().setY(at.y + 1.6), nest.clone().setY(nest.y + 1.2))) spots.push(at);
    }
    expect(spots).toHaveLength(16);
    return throwingSpots = spots;
  };
  for (const d of CLEVER) test(`${d}: they throw where they saw you go, and nowhere if nobody has seen or heard you`, () => {
    const unseen = match(d, away);
    unseen.run(60);
    expect(unseen.thrown.length).toBe(0);
    let frags = 0, near = 0, nearest = 99;
    for (const seed of SEEDS) seeded(seed, () => {
      for (const at of placesToThrow()) {
        const m = match(d, nest, MAPS[0], [0, 0]);
        m.there.seen = false;
        const b = m.squad.put(1, at, Math.atan2(at.x - nest.x, at.z - nest.z));
        m.run(1.5);
        expect(m.thrown).toHaveLength(0);
        m.there.seen = true;
        if (!until(m, 1.5, () => b.seen)) continue;
        m.there.seen = false;
        m.me.pos.copy(nest).add(v(0, 0, 40));
        m.run(7);
        for (const g of m.nades) {
          frags++;
          if (flat(g.lands, nest) < 9) near++;
          nearest = Math.min(nearest, flat(g.lands, m.me.pos));
        }
      }
    });
    expect(nearest).toBeGreaterThan(15); expect(frags).toBeGreaterThan(8); expect(near / frags).toBeGreaterThan(0.7);
  });
  for (const d of CLEVER) test(`${d}: your own side throws too, in a match with nobody else in it`, () => {
    const m = match(d, away, MAPS[0], [7, 9]);
    let checked = 0, thrown = 0;
    expect(until(m, 240, () => {
      for (; checked < m.nades.length; checked++) {
        const g = m.nades[checked]!;
        if (g.b.team === 0 && g.kind === "frag") thrown++;
      }
      return thrown > 2;
    })).toBe(true);
  });
  test("a bot's frag hurts the other side's bots and leaves its own alone", () => {
    const m = match("sweaty", away, MAPS[0], [0, 0]);
    const thrower = m.squad.put(0, nest.clone().add(v(0, 0, -16)), Math.PI);
    const ally = m.squad.put(0, nest.clone().add(v(-1, 0, 0)), 0);
    const enemy = m.squad.put(1, nest.clone().add(v(1, 0, 0)), 0);
    for (const b of [thrower, ally, enemy]) b.blind = 10;
    expect(m.squad["lob"](thrower, { kind: "frag", to: nest })).toBe(true);
    const frag = m.nades[0]!;
    expect(until(m, 6, () => frag.gone !== undefined)).toBe(true);
    for (const b of [ally, enemy]) {
      expect(frag.lands.distanceTo(b.pos)).toBeLessThan(NADES.frag.radius);
      expect(m.world.clear(frag.lands.clone().add(v(0, 0.3, 0)), b.chest(v(0, 0, 0)))).toBe(true);
    }
    expect(m.hits.some((h) => h.b === thrower && h.v === enemy)).toBe(true);
    expect(m.hits.every((h) => h.b.team !== h.v.team)).toBe(true);
  });
  test("smoke goes down before they cross a street you've been killing on", () => {
    const def = MAPS[0]!, { nav, world } = worlds.get(def.id)!, eye = nest.clone().add(v(0, 1.5, 0));
    let tried = 0, waited = 0, between = 0;
    for (const crossing of placesToThrow()) {
      for (const angle of [0, 1.2, 2.4, 3.6, 4.8, 6]) {
        if (tried >= 60 || waited >= 30) break;
        const side = crossing.clone().add(v(10 * Math.cos(angle), 0, 10 * Math.sin(angle)));
        const j = nav.nearest(side, 2);
        if (j < 0) continue;
        const start = v(nav.x[j]!, nav.y[j]!, nav.z[j]!);
        if (world.clear(eye, start.clone().add(v(0, 1.2, 0)))) continue;
        const path = nav.path(start, crossing);
        if (!path?.length || path.reduce((sum, at, i) => sum + at.distanceTo(path[i - 1] ?? start), 0) > 18) continue;
        tried++;

        const m = match("sweaty", nest, def, [0, 0]);
        m.there.seen = false;
        const b = m.squad.put(1, start, Math.atan2(start.x - crossing.x, start.z - crossing.z));
        b.home = null;
        b.brain = { do: "travel", path, i: 0, post: null, stuck: 0 };
        const h = m.squad.haunts[1];
        for (let i = 0; i < 5; i++) h.killed(ME, nest, crossing);
        const watch = h.of(ME)!.watch;
        until(m, 2, () => {
          const g = m.nades.at(-1);
          if (g?.kind !== "smoke" || b.brain.do !== "travel" || !b.brain.hold) return false;
          waited++;
          const direction = g.lands.clone().sub(nest).setY(0).normalize();
          if (direction.dot(watch) > 0.7 && !world.clear(eye, b.pos.clone().add(v(0, 1.2, 0)))) between++;
          return true;
        });
      }
    }
    expect(waited).toBeGreaterThan(20); expect(between / waited).toBeGreaterThan(0.5);
  });
  /** Somebody showing a shoulder, and the shot they wanted. */
  const baited = (cycle: number) => { for (let i = 0; i < 12; i++) { const m = match("sweaty", nest); let b: Bot | undefined; if (!until(m, 60, () => !!(b = m.squad.bots.find((x) => x.alive && x.brain.do === "bait")))) continue; const post = (b!.brain as { post: { peek: number[] } }).post, from = nest.clone().setY(nest.y + 1.6); m.run(0.2); if (b!.brain.do !== "bait") continue; m.squad.heard(m.me, from, b!.chest(v(0, 0, 0)).add(v(0, 0.9, 0)).sub(from).normalize(), 40, cycle); return { m, b: b!, post, swung: until(m, 0.4, () => b!.brain.do === "peek") }; } throw new Error("nobody ever tried it"); };
  // seeded, and tried on a few seeds, since who baits and when is a roll of the dice
  test("a shoulder draws your shot, then they swing out before a bolt is worked", () => { for (const k of [1, 2, 3]) { const s = seeded(k, () => baited(0.95)); expect(s.swung).toBe(true); expect((s.b.brain as { keen?: boolean }).keen).toBe(true); } });
  test("they don't swing into a gun that's still firing", () => { for (const k of [1, 2, 3]) expect(seeded(k, () => baited(0.1)).swung).toBe(false); });
  test("the shoulder is all there is to see", () => { let shown = 0, head = 0; const m = match("promax", nest); m.run(150, () => { for (const b of m.squad.bots) if (b.alive && b.brain.do === "bait" && !b.brain.taken && m.clock.t > 0 && b.pos.distanceTo(b.brain.at) < 0.15) { shown++; if (m.world.clear(m.me.eye(v(0, 0, 0)), b.brain.at.clone().setY(b.pos.y + 1.35))) head++; } }); expect(shown).toBeGreaterThan(0); expect(head / shown).toBeLessThan(0.1); });
  test("drop one and somebody near and free comes straight for you", () => {
    const [n, came] = seeded(1, () => tradeTrials("promax", 50));
    const [solo, followed] = seeded(1, () => tradeTrials("sweaty", 20));
    expect(solo).toBeGreaterThan(4);
    expect(followed).toBe(0);
    expect(n).toBeGreaterThan(20);
    expect(came / n).toBeGreaterThan(0.7);
  });
  test("work a bolt in view of their cover and they step out together, but not into a gun that's still firing", () => {
    const def = MAPS[0]!, { world } = worlds.get(def.id)!, eye = nest.clone().add(v(0, 1.5, 0));
    const posts = def.posts.filter((post) => {
      const at = v(...post.peek).add(v(0, 1.5, 0));
      return at.distanceTo(eye) > 9 && at.distanceTo(eye) < 23 && world.clear(eye, at);
    });
    expect(posts.length).toBeGreaterThan(2);
    const out = (d: Difficulty, cycle: number, enough = Infinity, tries = 25) => {
      let most = 0;
      for (let i = 0; i < tries && most < enough; i++) {
        const m = match(d, nest, def, [0, 0]);
        m.there.seen = false;
        for (let j = 0; j < 3; j++) {
          const post = posts[(i * 3 + j) % posts.length]!, b = m.squad.put(1, v(...post.cover), 0);
          b.home = null;
          b.brain = { do: "hide", post, until: 99 };
        }
        m.squad.heard(m.me, nest.clone().add(v(0, 1.6, 0)), v(0, 1, 0), 40, cycle);
        most = Math.max(most, m.squad.bots.filter((b) => b.brain.do === "peek" && b.brain.keen).length);
      }
      return most;
    };
    expect(out("promax", 0.95, 2, 150)).toBeGreaterThan(1); expect(out("sweaty", 0.95, 2, 25)).toBe(1); expect(out("promax", 0.1)).toBe(0); expect(out("normal", 0.95)).toBe(0);
  });
  test("reload where they can hear it and they push, and across the map they don't", () => {
    let near = 0, came = 0;
    for (let i = 0; i < 20; i++) {
      const { m, b } = quietPost("sweaty"), n = m.nav.nearest(b.pos.clone().add(v(5, 0, 5)));
      m.me.pos.set(m.nav.x[n]!, m.nav.y[n]!, m.nav.z[n]!);
      m.squad.reloading(m.me);
      near++;
      if (b.brain.do === "travel" && b.brain.rush && b.brain.hunt!.distanceTo(m.me.pos) < 3.5) came++;
    }
    expect(came / near).toBeGreaterThan(0.6);
    const { m, b } = quietPost("sweaty");
    m.squad.reloading(m.me);
    expect(b.brain.do === "travel" && b.brain.rush).toBe(false);
  });
  for (const d of CLEVER) test(`${d}: some come out sliding and some jumping, and they land where they can stand`, () => { const m = match(d, nest); let low = 9, high = 0; m.run(60, () => { for (const b of m.squad.bots) if (b.alive) { const g = m.nav.floor(b.pos); if (g === null) continue; const h = b.head(v(0, 0, 0)).y - g; low = Math.min(low, h); high = Math.max(high, h); } }); expect(m.cues.some((c) => c.kind === "slide")).toBe(true); expect(m.cues.some((c) => c.kind === "jump")).toBe(true); expect(high - low).toBeGreaterThan(0.8); });
  test("while one has you in its sights another comes round", () => {
    const pairs = (d: Difficulty, enough: number) => {
      let frames = 0;
      for (const seed of [1, 2, 3]) {
        const found = seeded(seed, () => {
          for (let i = 0; i < 8; i++) {
            const m = match(d, nest);
            if (until(m, 12, () => {
              const bots = m.squad.bots;
              const pair = m.squad["duo"][1];
              if (pair?.pin.seen && pair.pin.target === m.me && bots.includes(pair.move) && pair.move.brain.do === "travel" && pair.move.brain.rush) frames++;
              return frames >= enough;
            })) return true;
          }
          return false;
        });
        if (found) break;
      }
      return frames;
    };
    expect(pairs("promax", 21)).toBeGreaterThan(20);
    expect(pairs("sweaty", Infinity)).toBe(0);
    expect(pairs("normal", Infinity)).toBe(0);
  });
  test("step out where Pro Max was watching and it's half way to a good shot already, and Normal starts from nothing", () => {
    const best = (d: Difficulty) => { const m = match(d, nest), had = new Map<Bot, boolean>(); let heat = 0; for (let i = 0; i < 40; i++) { m.there.seen = i % 2 === 0; m.run(i % 2 ? 1.6 : 0.6, () => { for (const b of m.squad.enemies) { const has = b.alive && !!b.target; if (has && !had.get(b)) heat = Math.max(heat, b.focus.settled); had.set(b, has); } }); } return heat; };
    expect(best("promax")).toBeGreaterThan(0.7); expect(best("normal")).toBeLessThan(0.1);
  });
  /** When a bot first turns toward somebody moving behind a wall. */
  const noticed = (d: Difficulty, speed: number, waits = [0.5], n = 30) => seeded(1, () => {
    let near = 0;
    const turned = waits.map(() => 0), wait = Math.max(...waits);
    for (let i = 0; i < n; i++) {
      const def = MAPS[0]!, { nav } = worlds.get(def.id)!;
      const cell = Math.floor(Math.random() * nav.size);
      if (nav.region[cell] !== nav.main) continue;
      const at = v(nav.x[cell]!, nav.y[cell]!, nav.z[cell]!);
      const m = match(d, away, def, [0, 0]);
      m.there.seen = false;
      const b = m.squad.put(1, at, Math.random() * Math.PI * 2);
      m.me.pos.copy(b.pos).add(v(6, 0, 6));
      m.me.vel.set(speed, 0, 0);
      near++;
      let heardAt = Infinity, steps = 0;
      until(m, wait, () => {
        steps++;
        if (!b.mind || b.mind.at.distanceTo(m.me.pos) >= 6) return false;
        heardAt = steps / 40;
        return true;
      });
      for (const [k, window] of waits.entries()) if (heardAt <= window) turned[k]!++;
    }
    expect(near).toBeGreaterThan(n / 2);
    return turned.map((count) => count / near);
  });
  test("Pro Max hears a sprint close by at once, and nobody hears a walk", () => { expect(noticed("promax", 7.2)[0]!).toBeGreaterThan(0.8); expect(noticed("promax", 5.2)[0]).toBe(0); });
  // Keep sixty trials per rate. The same trials report both observation windows.
  test("a sprint close by is heard now and then at first, Sharp sooner than Chill, and kept up for a few seconds it is heard at every level that listens; Braindead never, and nobody hears a walk", () => {
    const [sharpEarly, sharpLate] = noticed("sharp", 7.2, [1, 4], 60), [chillEarly, chillLate] = noticed("chill", 7.2, [1, 4], 60);
    expect(sharpEarly!).toBeLessThan(0.9); expect(chillEarly!).toBeLessThan(sharpEarly!);
    expect(sharpLate!).toBeGreaterThan(0.9); expect(chillLate!).toBeGreaterThan(0.9);
    expect(noticed("braindead", 7.2, [8])[0]).toBe(0); expect(noticed("sharp", 5.2, [4])[0]).toBe(0);
  }, 600_000);
});

// a wall stands from the waist to over the head. A climb carries the body in over the ledge it's climbing, as it does yours, so that doesn't count
describe("walls", () => {
  const ROUND = Array.from({ length: 8 }, (_, i) => v(Math.cos((i * Math.PI) / 4), 0, Math.sin((i * Math.PI) / 4)));
  for (const [map, d] of [["annex", "braindead"], ["annex", "sweaty"], ["souk", "sweaty"], ["rooftops", "chill"]] as const) test(`${map}, ${d}: nobody walks into or through one`, () => {
    const def = MAPS.find((x) => x.id === map)!, m = match(d, v(...def.lanes[0]![1]!), def), last = new Map<Bot, { p: THREE.Vector3; life: number }>(), through: string[] = [];
    m.run(45, () => {
      if (Math.round(m.clock.t * 40) % 400 === 0) { const b = m.squad.bots.find((x) => x.alive); if (b) m.kill(b); }
      for (const b of m.squad.bots) { const was = last.get(b); last.set(b, { p: b.pos.clone(), life: b.life }); if (!b.alive || !was || was.life !== b.life || Math.abs(b.pos.y - was.p.y) > 0.3 || b.move === "mantle") continue;
        const y = Math.max(b.pos.y, was.p.y), LIFTS = [0.9, 1.6]; if (LIFTS.every((h) => !m.world.clear(v(was.p.x, y + h, was.p.z), v(b.pos.x, y + h, b.pos.z)))) through.push(`${b.brain.do} ${b.pos.toArray().map((n) => n.toFixed(2))}`);
        else if (ROUND.some((r) => LIFTS.every((h) => m.world.cast(v(b.pos.x, y + h, b.pos.z), r, 0.2)))) through.push(`${b.brain.do} in a wall at ${b.pos.toArray().map((n) => n.toFixed(2))}`); }
    });
    expect(through).toEqual([]);
  });
});

test("chill bots hold their spots: they stand still for over a quarter of the match", () => {
  const m = match("chill", nest); let still = 0, n = 0; const last = new Map<Bot, THREE.Vector3>();
  m.run(150, () => { for (const b of m.squad.bots) { if (!b.alive) { last.delete(b); continue; } const l = last.get(b); if (l) { const d = Math.hypot(b.pos.x - l.x, b.pos.z - l.z); if (d < 2) { n++; if (d < 0.01) still++; } } last.set(b, b.pos.clone()); } if (Math.random() < 0.01) { const b = m.squad.bots.find((x) => x.alive); if (b) m.kill(b); } });
  // they used to stand for about a fifth of it
  expect(still / n).toBeGreaterThan(0.26);
});

let sharpTrace: { worst: number; baited: boolean } | undefined;
function sharpMatch() {
  return sharpTrace ??= seeded(1, () => {
    const m = match("sharp", nest), last = new Map<Bot, { at: THREE.Vector3; t: number }>();
    let worst = 0;
    m.run(60, () => {
      for (const b of m.squad.bots) {
        const l = last.get(b);
        if (!b.alive || b.brain.do === "hide" || b.brain.do === "peek" || !l || l.at.distanceTo(b.pos) > 0.4) {
          last.set(b, { at: b.pos.clone(), t: 0 });
          continue;
        }
        l.t += 1 / 40;
        worst = Math.max(worst, l.t);
      }
    });
    m.run(60);
    const baited = until(m, 30, () => m.squad.bots.some((b) => b.brain.do === "bait"));
    return { worst, baited };
  });
}

test("nobody freezes", () => { expect(sharpMatch().worst).toBeLessThan(6); });

describe("a match with nobody in it", () => {
  /** Two sides of bots and no person anywhere, as watching one is. */
  const empty = (d: Difficulty, def = MAPS[0]!) => {
    const { world, nav } = worlds.get(def.id)!, kills: [number, number] = [0, 0], still = { impact() {}, trail() {} } as unknown as Fx, hooks: SquadHooks = { shot() {}, arm() {}, nade() {}, burst() {}, hit: (b, _o, killed) => { if (killed) kills[b.team]++; }, cue() {}, step() {}, smoked: () => false };
    const nobody: Person[] = [], ear = v(0, -999, 0);
    const bullets = new Bullets(world, still, () => squad.bots, () => ear, { onHit: (b, _v, _z, _p, killed) => { if (killed) kills[b.from.team]++; }, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(def, world, nav, DIFFICULTY[d], () => nobody, bullets, hooks, () => new Bones(), [5, 5], "nobody");
    const run = (s: number, done?: () => boolean) => {
      for (let i = 0; i < s * 40; i++) {
        squad.update(1 / 40);
        bullets.update(1 / 40);
        if (done?.()) return;
      }
    };
    return { squad, kills, run };
  };
  for (const def of MAPS.slice(0, 2)) test(`${def.id}: both sides go and find each other, and the kills keep coming on both`, () => {
    const m = empty("sweaty", def); let half: [number, number] = [0, 0];
    m.run(90); half = [...m.kills];
    m.run(90, () => m.kills.every((n) => n > 2) && m.kills[0] + m.kills[1] - half[0] - half[1] > 3);
    expect(half[0] + half[1]).toBeGreaterThan(3); expect(m.kills[0]).toBeGreaterThan(2); expect(m.kills[1]).toBeGreaterThan(2);
    // it doesn't stall once the first fights are over
    expect(m.kills[0] + m.kills[1] - half[0] - half[1]).toBeGreaterThan(3);
  });
  test("a bot's round lands on another as hard as yours would, where in an ordinary match it lands a third as hard", () => {
    const hit = (m: { squad: Squad }) => { const [a, b] = [m.squad.bots.find((o) => o.team === 0)!, m.squad.bots.find((o) => o.team === 1)!]; b.alive = true; b.hp = 100; b.hurt({ zone: "torso", point: b.pos.clone(), dir: v(0, 0, -1), damage: 30, from: a, weapon: "AK-47", distance: 20, tags: null! }); return 100 - b.hp; };
    expect(hit(empty("sweaty"))).toBeCloseTo(30, 5); expect(hit(match("sweaty", away, MAPS[0], [6, 8]))).toBeCloseTo(30 * 0.34, 5);
  });
  test("each side hears the other's guns as it would yours", () => {
    const m = empty("sweaty"); m.run(3); const [a, b] = [m.squad.bots.find((o) => o.team === 0 && o.alive)!, m.squad.bots.find((o) => o.team === 1 && o.alive)!];
    b.nextLook = 9; b.target = null; a.pos.copy(b.pos).add(v(0, 0, 20)); a.feet!.place(a.pos, a.yaw); animate(a, 0, () => {}); a.mag = 9; a.cool = a.draw = 0;
    (m.squad as unknown as { fire(b: Bot): void }).fire(a); expect(b.nextLook).toBe(0);
  });
});

describe("a lobby", () => {
  test("an open live game is mostly Normal players with a few sweats on each side", () => {
    const lobby = LOBBY.map(({ level, share }) => ({ skill: DIFFICULTY[level], share })); let sweats = 0, all = 0;
    for (let i = 0; i < 12; i++) { const m = match("normal", away, MAPS[0], [8, 8], DIFFICULTY.normal, lobby); for (const t of [0, 1]) { const side = m.squad.bots.filter((b) => b.team === t), n = side.filter((b) => b.skill === DIFFICULTY.sweaty).length; expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); expect(side.filter((b) => b.skill !== DIFFICULTY.sweaty).every((b) => b.skill.react === DIFFICULTY.normal.react)).toBe(true); sweats += n; all += side.length; } }
    expect(sweats / all).toBeGreaterThan(0.15); expect(sweats / all).toBeLessThan(0.25);
  });
});

/** The quickest a bot facing you down a clear line `metres` long gets a round off, over a few tries, you standing still. Looking `aside` radians off you instead, it's the median from when it picks you out. */
const firstShot = (d: Difficulty, metres: number, tries = 6, aside = 0) => {
  const def = MAPS.find((x) => x.id === "dunes")!, { world, nav } = worlds.get(def.id)!, at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!), took: number[] = [];
  for (let i = 0, n = 0; i < nav.x.length && n < tries; i += 13) {
    const a = at(i), ang = (i * 2.399) % 6.283, j = nav.nearest(a.clone().add(v(Math.cos(ang) * metres, 0, Math.sin(ang) * metres)), 0.5); if (j < 0) continue; const b = at(j);
    if (Math.abs(a.y - b.y) > 3 || Math.abs(a.distanceTo(b) - metres) > metres * 0.15 || ![0.5, 1.2, 1.6].every((h) => world.clear(a.clone().setY(a.y + 1.6), b.clone().setY(b.y + h)))) continue; n++;
    const m = match(d, b, def, [0, 0]), yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)) + (n % 2 ? aside : -aside), o = m.squad.put(1, a, yaw); o.wear({ id: "ak47", parts: {}, paint: 0 });
    // its eyes are on a spot just behind you, so it isn't expecting you where you are, or off to one side
    o.mind = { at: aside ? a.clone().add(v(-Math.sin(yaw) * 40, 0, -Math.cos(yaw) * 40)) : b.clone().add(b.clone().sub(a).setY(0).normalize().multiplyScalar(7)), until: 99 };
    // it has been looking about for a while before you show
    m.there.seen = false; m.run(1.5); m.there.seen = true; let from = m.clock.t; if (aside && !until(m, 8, () => o.target === m.me)) continue; from = aside ? m.clock.t : from; took.push(until(m, 8, () => m.shots.length > 0) ? m.clock.t - from : 9);
  } return took.sort((x, y) => x - y)[Math.floor(took.length / 2)]!;
};
describe("when they shoot", () => {
  test("one staring at you starts shooting about as soon as a person would, near or far", () => {
    expect(firstShot("normal", 10)).toBeLessThan(1.6); expect(firstShot("normal", 25)).toBeLessThan(2); expect(firstShot("normal", 45)).toBeLessThan(3);
  });
  test("one that has to turn to you fires soon after it picks you out, and far off it doesn't wait for a perfect picture", () => {
    expect(firstShot("normal", 70)).toBeLessThan(1.9);
    for (const [metres, most] of [[25, 1.3], [45, 1.4], [70, 1.6]] as const) expect(firstShot("normal", metres, 8, 0.7)).toBeLessThan(most);
  });
  test("a better level shoots sooner", () => { const at = (d: Difficulty) => firstShot(d, 30); expect(at("sweaty")).toBeLessThan(at("normal")); expect(at("normal")).toBeLessThan(at("chill")); });
});

describe("smoke", () => {
  /** One standing still facing -z on open ground, alone. */
  const lone = (d: Difficulty) => {
    const def = MAPS[0]!, { world, nav } = worlds.get(def.id)!, open = (p: THREE.Vector3) => [-9, 9].every((dz) => world.clear(p.clone().setY(p.y + 1.6), p.clone().setY(p.y + 1).add(v(0, 0, dz))) && nav.floor(p.clone().add(v(0, 0, dz))) !== null);
    let at: THREE.Vector3 | undefined; for (let i = 0; i < nav.x.length && !at; i += 7) { const p = v(nav.x[i]!, nav.y[i]!, nav.z[i]!); if (open(p)) at = p; }
    const m = match(d, away, def, [0, 0]), b = m.squad.put(1, at!, 0); m.run(0.5); return { m, b, at: at! };
  };
  test("a witnessed death, a hit and a near miss build on each other", () => {
    const { m, b, at } = lone("normal");
    const mate = m.squad.put(1, at.clone().add(v(0, 0, -6)), 0);
    m.kill(mate); m.run(0.025);
    const witnessed = b.fear.level;
    expect(witnessed).toBeGreaterThan(0);
    b.hurt({ zone: "torso", point: b.pos, dir: v(0, 0, 1), damage: 10, from: m.me, weapon: "Intervention", distance: 30, tags: null! });
    const hit = b.fear.level;
    expect(hit).toBeGreaterThan(witnessed);
    const from = b.chest(v(0, 0, 0)).add(v(0, 0.35, -4));
    m.squad.heard(m.me, from, v(0, 0, 1), 0, 0.1);
    expect(b.fear.level).toBeGreaterThan(hit);
  });
  test("smoke going up in front of them, or popping close behind, gets watched; far behind them it doesn't", () => {
    for (const [dz, noticed] of [[-9, true], [9, true], [40, false]] as const) { const { m, b, at } = lone("normal"), cloud = at.clone().add(v(0, 0, dz)); m.squad.fog(cloud, 0); m.run(0.6); expect([dz, !!b.mind && b.mind.at.distanceTo(cloud) < 6]).toEqual([dz, noticed]); }
  });
  test("its own side's smoke means nothing to it", () => { const { m, b, at } = lone("normal"); m.squad.fog(at.clone().add(v(0, 0, -9)), 1); expect(b.mind).toBe(null); });
  test("sharper bots put rounds into a smoke they saw go up, and Normal ones only watch it", () => {
    const fired = (d: Difficulty) => { let n = 0; for (let i = 0; i < 8; i++) { const { m, at } = lone(d), cloud = at.clone().add(v(0, 0, -9)); m.squad.fog(cloud, 0); m.run(3); n += m.rounds.filter((r) => r.dir.z < -0.8).length; } return n; };
    expect(fired("sweaty")).toBeGreaterThan(3); expect(fired("normal")).toBe(0);
  });
  describe("a teammate going down", () => {
    /** Of one facing -z with a mate dropping 6 m off, `aside` in the corner of its eye or `behind` it, shot from behind it so it isn't looking at the shooter either, and nobody saying a word: the share that turned toward the shot or went looking. */
    const noticed = (d: Difficulty, where: "aside" | "behind") => {
      let n = 0, did = 0;
      for (let i = 0; i < 30; i++) {
        const { m, b, at } = lone(d), spot = at.clone().add(where === "aside" ? v(-2.6, 0, -6) : v(0, 0, 6)), y = m.nav.floor(spot); if (y === null || !m.world.clear(at.clone().setY(at.y + 1.6), spot.clone().setY(y + 1.2))) continue;
        (m.squad as unknown as { say(go: () => void): void }).say = () => {}; const mate = m.squad.put(1, spot.setY(y), 0), from = at.clone().add(v(6, 0, 24)), was = b.mind; m.run(0.3); n++;
        m.kill(mate, from); let looked = false; m.run(2, () => { looked ||= b.mind !== was && !!b.mind && b.mind.at.distanceTo(from) < 10; }); if (looked) did++;
      } expect(n).toBeGreaterThan(20); return did / n;
    };
    /** The same share over 120 drops, thirty from each of four seeds: one seed's thirty put a sweat anywhere from 0.03 to 0.2 */
    const often = (d: Difficulty, where: "aside" | "behind") => [1, 2, 3, 4].reduce((all, sd) => all + seeded(sd, () => noticed(d, where)), 0) / 4;
    test("one it saw drop out of the corner of its eye: a Chill bot misses it now and then, a sweat hardly ever", () => { const chill = often("chill", "aside"), sweaty = often("sweaty", "aside"); expect(1 - chill).toBeGreaterThan(0.35); expect(1 - chill).toBeLessThan(0.85); expect(1 - sweaty).toBeLessThan(0.15); });
    test("one that dropped behind its back it doesn't know of from the death alone", () => { expect(noticed("sweaty", "behind")).toBe(0); });
  });
  test("only Pro Max calls out smoke to someone who missed it", () => {
    for (const d of ["sweaty", "promax"] as const) {
      const { m, at } = lone(d), o = m.squad.put(1, at.clone().add(v(0, 0, 15)), Math.PI), cloud = at.clone().add(v(0, 0, -9));
      expect(o.pos.distanceTo(cloud)).toBeGreaterThan(21);
      m.squad.fog(cloud, 0); expect(o.mind).toBe(null); m.run(1.3);
      expect(!!o.mind && o.mind.at.distanceTo(cloud) < 1).toBe(d === "promax");
    }
  });
  test("normal bots put smoke down now and then of their own accord, and never two too close together", () => {
    const smokes = (d: Difficulty) => { const m = match(d, nest, MAPS[0], [3, 5]); m.run(150, () => { if (Math.random() < 0.02) { const b = m.squad.enemies.find((x) => x.alive); if (b) m.kill(b); } }); for (const t of [0, 1]) { const ts = m.nades.filter((g) => g.b.team === t).map((g) => g.t); for (let i = 1; i < ts.length; i++) expect(ts[i]! - ts[i - 1]!).toBeGreaterThan(14.9); } return m.nades.filter((g) => g.kind === "smoke").length; };
    const n = smokes("normal"); expect(n).toBeGreaterThan(0); /* the kills all come from one spot, which draws smoke of its own, so about four a minute across both sides at most */ expect(n).toBeLessThan(12);
  });
});

describe("how they get about", () => {
  /** The share of the time they spend going somewhere that they run, with nobody about. */
  const running = (d: Difficulty, skill: BotSkill = DIFFICULTY[d]) => { const m = match(d, away, MAPS[0], [0, 4], skill); m.there.seen = false; let run = 0, moving = 0; m.run(90, () => { for (const b of m.squad.bots) { const s = Math.hypot(b.vel.x, b.vel.z); if (!b.alive || s < 0.5) continue; moving++; if (s > WALK * 1.1) run++; } }); return run / moving; };
  test("with nobody about, Normal bots mostly walk and the sweaty ones run", () => { expect(running("normal")).toBeLessThan(0.45); expect(running("normal", seasoned(DIFFICULTY.normal, GROWN))).toBeLessThan(0.45); expect(running("sweaty")).toBeGreaterThan(0.6); });
  test("a street away, only the sweaty Normal bots stop and dance", () => {
    const def = MAPS.find((x) => x.id === "dunes")!, m = match("normal", v(...def.lanes[0]![1]!), def, [0, 5], seasoned(DIFFICULTY.normal, GROWN)), was = new Map<Bot, string>(), far: number[] = [], reach = Math.sqrt(def.wide?.reach ?? 1) * 26;
    m.run(120, () => { for (const b of m.squad.bots) { if (b.alive && b.brain.do === "duel" && was.get(b) !== "duel" && b.skill.fight < 0.9) far.push(b.pos.distanceTo(m.me.pos)); was.set(b, b.alive ? b.brain.do : "dead"); } if (Math.random() < 0.01) { const b = m.squad.bots.find((x) => x.alive); if (b) m.kill(b); } });
    expect(far.filter((d) => d > reach + 3)).toEqual([]);
  });
  test("with nobody about, one with nothing to do doesn't stand about: holding an angle is something to do", () => {
    const m = match("normal", away, MAPS[0], [0, 8]), still = new Map<Bot, number>(); m.there.seen = false; let worst = 0;
    m.run(120, () => { for (const b of m.squad.bots) { const open = b.alive && !b.target && (b.brain.do === "travel" || b.brain.do === "think") && Math.hypot(b.vel.x, b.vel.z) < 0.3, s = open ? (still.get(b) ?? 0) + 1 / 40 : 0; still.set(b, s); worst = Math.max(worst, s); } });
    expect(worst).toBeLessThan(6);
  });
});

describe("sharp bots play alone", () => {
  test("they never show a shoulder to draw a shot", () => { expect(sharpMatch().baited).toBe(false); });
  test("drop one and nobody comes for you for it", () => {
    const [n, came] = tradeTrials("sharp", 12);
    expect(n).toBeGreaterThan(4);
    expect(came).toBe(0);
  });
  test("but they do come for a reload they hear", () => {
    let near = 0, came = 0;
    for (let i = 0; i < 20; i++) {
      const { m, b } = quietPost("sharp"), n = m.nav.nearest(b.pos.clone().add(v(5, 0, 5)));
      m.me.pos.set(m.nav.x[n]!, m.nav.y[n]!, m.nav.z[n]!);
      m.squad.reloading(m.me);
      near++;
      if (b.brain.do === "travel" && b.brain.rush) came++;
    }
    expect(came / near).toBeGreaterThan(0.2);
  });
});


test("a place just off the edge of the map has its nearest floor by it, never across the map", () => {
  for (const def of MAPS.slice(0, 6)) { const { nav } = worlds.get(def.id)!; let w = 0; for (let i = 1; i < nav.x.length; i++) if (nav.x[i]! < nav.x[w]!) w = i;
    for (const out of [0.6, 1, 2.5]) { const p = v(nav.x[w]! - out, nav.y[w]!, nav.z[w]!), j = nav.nearest(p, 6); if (j >= 0) expect(Math.hypot(nav.x[j]! - p.x, nav.z[j]! - p.z)).toBeLessThan(out + 3.5); } }
});
/** An unaware bot settled on a map post, ready for just the sound under test. */
function quietPost(d: Difficulty) {
  const def = MAPS[0]!, post = def.posts[Math.floor(Math.random() * def.posts.length)]!;
  const m = match(d, away, def, [0, 0]);
  m.there.seen = false;
  const b = m.squad.put(1, v(...post.cover), Math.random() * 2 * Math.PI);
  b.home = null;
  b.brain = { do: "peek", post, at: b.pos.clone(), low: !!post.crouch, until: 99 };
  m.run(0.5);
  return { m, b };
}

test("a cautious bot cuts a peek short and waits behind cover before trying again", () => {
  const { m, b } = quietPost("normal");
  if (b.brain.do !== "peek") throw new Error("expected a quiet peek");
  b.brain.until = m.clock.t + 0.3 * b.skill.peek;
  b.chase = true;
  for (let i = 0; i < 3; i++) b.fear.feel("hit");
  m.run(0.1);
  expect(b.chase).toBe(false);
  expect(b.brain.do as string).toBe("hide");
  m.run(0.8);
  expect(b.brain.do as string).toBe("hide");
  m.run(0.5);
  expect(b.brain.do as string).toBe("peek");
});

/** A death in front of a free teammate close enough to act on it. */
function tradeTrials(d: Difficulty, trials: number) {
  const def = MAPS[0]!;
  let tried = 0, came = 0;
  for (let i = 0; i < trials; i++) {
    const { m, b } = quietPost(d);
    const from = b.pos.clone().add(v(5, 0, 16)), cell = m.nav.nearest(from);
    m.me.pos.set(m.nav.x[cell]!, m.nav.y[cell]!, m.nav.z[cell]!);
    const posts = def.posts.filter((p) => {
      const distance = b.pos.distanceTo(v(...p.cover));
      return distance > 4 && distance < 22;
    });
    if (!posts.length) continue;
    const post = posts[Math.floor(Math.random() * posts.length)]!;
    const mate = m.squad.put(1, v(...post.cover), 0);
    mate.home = null;
    mate.brain = { do: "hide", post, until: 99 };
    tried++;
    m.kill(b);
    m.run(1.3);
    const br = mate.brain as Bot["brain"];
    if ((br.do === "travel" && br.rush && br.hunt && br.hunt.distanceTo(m.me.pos) < 1) ||
        (br.do === "peek" && br.keen)) came++;
  }
  return [tried, came] as const;
}

describe("a shot close by", () => {
  /** Of bots that hadn't seen anybody, how many did something in the time after a shot 8 m off that its level takes to look round, a second for a sweat and nearer three for the slowest, looking round, or turning well round toward it, at any point in it counting, and how many of those got moving. */
  const startledByLevel = new Map<Difficulty, { did: number; moved: number }>();
  const startled = (d: Difficulty) => {
    const previous = startledByLevel.get(d);
    if (previous) return previous;
    const result = seeded(1, () => {
      let n = 0, did = 0, moved = 0; const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
      for (let i = 0; i < 24; i++) {
        const { m, b } = quietPost(d); if (!b.alive || b.target || b.mind) continue; n++;
        const ang = i * 2.399, from = b.pos.clone().add(v(Math.cos(ang) * 8, 1.5, Math.sin(ang) * 8)), was = b.brain; m.squad.heard(m.me, from, from.clone().sub(b.pos).setY(0).normalize(), 40, 0.95); const was0 = off(b, from); let looked = false; m.run(1 + 2 * DIFFICULTY[d].flick, () => { looked ||= off(b, from) < Math.max(0.7, was0 - 1); });
        const br = b.brain, going = br !== was && br.do === "travel" && (!!br.bolt || !!br.hunt); if (going) moved++; if (going || b.chase || (was.do === "peek" && br.do === "hide") || looked) did++;
      }
      expect(n).toBeGreaterThan(16);
      return { did: did / n, moved: moved / n };
    });
    startledByLevel.set(d, result);
    return result;
  };
  for (const d of LEVELS.filter((l) => DIFFICULTY[l].shoots)) test(`${d}: always gets a reaction it acts on, as quick as it looks round`, () => { const s = startled(d); expect(s.did).toBeGreaterThan(0.85); if (!DIFFICULTY[d].fight) expect(s.moved).toBe(0); });
  test("a shot from out of its view a street off turns it to look, at any level that shoots, unless it's running flat out", () => {
    for (const d of ["braindead", "normal"] as const) { let n = 0, looked = 0; const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
      for (let i = 0; i < 16; i++) {
        const { m, b } = quietPost(d); if (!b.alive || b.target || b.mind || b.flick || b.feet?.heading != null) continue; n++;
        const ang = b.yaw + (i % 2 ? 2.6 : -2.6), from = b.pos.clone().add(v(-Math.sin(ang) * 22, 1.5, -Math.cos(ang) * 22)); m.squad.heard(m.me, from, from.clone().sub(b.pos).setY(0).normalize(), 40, 0.95);
        if (until(m, 1 + 2 * DIFFICULTY[d].flick, () => off(b, from) < 0.5)) looked++;
      } expect(n).toBeGreaterThan(10); expect(looked / n).toBeGreaterThan(0.85); }
  });
  test("the braver ones get moving more often than Normal ones do", () => { expect(startled("sweaty").moved).toBeGreaterThan(startled("normal").moved); });
});

describe("looking round", () => {
  /** A shot 8 m behind a bot that hadn't seen anybody: the median seconds until it faces where it came from, and the median radians it swings past that before pulling back. Those that set off running first are left out, as they look where they're going. */
  const round = (d: Difficulty, seed = 1) => seeded(seed, () => {
    const took: number[] = [], past: number[] = []; const side = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); };
    for (let i = 0; i < 60; i++) {
      const { m, b } = quietPost(d); if (!b.alive || b.target || b.mind || b.brain.do === "travel") continue;
      const from = b.pos.clone().add(v(Math.sin(b.yaw) * 8, 1.5, Math.cos(b.yaw) * 8).applyAxisAngle(v(0, 1, 0), (i % 2 ? 1 : -1) * 0.5)), t0 = m.clock.t, s0 = Math.sign(side(b, from)); let at = -1, most = 0, ran = false;
      m.squad.heard(m.me, from, from.clone().sub(b.pos).setY(0).normalize(), 40, 0.95);
      m.run(2.5, () => { const o = side(b, from), t = m.clock.t - t0; ran ||= at < 0 && b.feet?.heading != null; if (at < 0 && Math.abs(o) < 0.35) at = t; if (Math.sign(o) === -s0 && (at < 0 || t < at + 0.4) && b.feet?.heading == null) most = Math.max(most, Math.abs(o)); }); if (at >= 0 && !ran) { took.push(at); past.push(most); }
    } expect(took.length).toBeGreaterThan(15); const mid = (xs: number[]) => xs.sort((x, y) => x - y)[Math.floor(xs.length / 2)]!; return { took: mid(took), past: mid(past) };
  });
  // seeded, and over enough bots that any seed clears these
  test("a sweat snaps round to a shot behind it; a Normal one looks round slower and swings further past", () => { const sweaty = round("sweaty"), normal = round("normal"); expect(normal.took).toBeGreaterThan(sweaty.took + 0.3); expect(normal.past).toBeGreaterThan(sweaty.past * 2); expect(normal.past).toBeGreaterThan(0.15); });
});
describe("rounds going past", () => {
  /** Of bots that hadn't seen anybody and weren't running flat out, the share that looked toward a far-off shooter, or got moving because of it, in the 1.5 s after `n` rounds went past them, 0.8 m off. */
  const turned = (d: Difficulty, n: number) => {
    let tried = 0, looked = 0; const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
    for (let i = 0; i < 24; i++) {
      const { m, b } = quietPost(d); if (!b.alive || b.target || b.mind || b.feet?.heading != null) continue; tried++;
      const ang = i * 2.399, dir = v(Math.cos(ang), 0, Math.sin(ang)), from = b.chest(v(0, 0, 0)).addScaledVector(dir, -60).add(v(-dir.z * 0.8, 0, dir.x * 0.8));
      const was = b.brain; for (let k = 0; k < n; k++) { m.squad.heard(m.me, from, b.chest(v(0, 0, 0)).add(v(-dir.z * 0.8, 0, dir.x * 0.8)).sub(from).normalize(), 40, 0.95); m.run(0.3); }
      const was0 = off(b, from); let saw = false; m.run(1.5, () => { saw ||= off(b, from) < Math.max(0.8, was0 - 1); }); const br = b.brain; if (saw || (br !== was && br.do === "travel" && (!!br.bolt || !!br.hunt)) || b.chase) looked++;
    } expect(tried).toBeGreaterThan(16); return looked / tried;
  };
  test("a round cracking past its head from far off turns it to look, at any level that shoots, unless it's running flat out", () => { for (const d of ["braindead", "chill", "normal"] as const) expect(turned(d, 1)).toBeGreaterThan(0.85); expect(turned("normal", 3)).toBeGreaterThan(0.85); });
});

describe("running past one", () => {
  /** Goes past bots 1.5 m off: head on as one runs down the street at you, or along behind the back of one standing looking away. The shares that fought (fired by 3 s after you passed), ran for it first, or never noticed you, and the median seconds from passing it, as it would be standing still, to the first round. */
  const pass = (d: Difficulty, how: "at" | "back", speed: number, lanes = 48, seed = 1) => seeded(seed, () => {
    const def = MAPS[0]!, { world, nav } = worlds.get(def.id)!, RUN = 14, at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!), took: number[] = []; let n = 0, fought = 0, fled = 0, missed = 0;
    for (let i = 0; i < nav.x.length && n < lanes; i += 7) {
      const a = at(i), ang = (i * 2.399) % 6.283, dir = v(Math.cos(ang), 0, Math.sin(ang)), side = v(-dir.z, 0, dir.x).multiplyScalar(1.5); let ok = true;
      for (let k = -RUN; k <= RUN && ok; k += 1) { const p = a.clone().add(side).addScaledVector(dir, k), y = nav.floor(p); ok = y !== null && Math.abs(y - a.y) < 0.4 && world.clear(a.clone().setY(a.y + 1.5), p.clone().setY(a.y + 1.5)); } if (!ok) continue; n++;
      const m = match(d, away, def, [0, 0]), b = m.squad.put(1, a, how === "back" ? Math.atan2(side.x, side.z) : Math.atan2(-dir.x, -dir.z)); b.wear({ id: "ak47", parts: {}, paint: 0 });
      m.there.seen = false; m.run(1.5); if (how === "back") b.mind = { at: a.clone().addScaledVector(side, -40), until: 99 }; else { b.home = null; b.brain = { do: "travel", path: [a.clone().addScaledVector(dir, RUN)], i: 0, post: null, stuck: 0 }; }
      const way = how === "back" ? dir.clone() : dir.clone().negate(), from = a.clone().add(side).addScaledVector(way, -RUN), t0 = m.clock.t, watched = b.mind; m.me.pos.copy(from); m.me.vel.copy(way).multiplyScalar(speed); m.there.seen = true;
      let ran = false, noticed = false;
      until(m, 2 * RUN / speed + 3, () => { if (m.me.pos.distanceTo(from) < RUN * 2) m.me.pos.addScaledVector(m.me.vel, 1 / 40); else m.me.vel.set(0, 0, 0); noticed ||= !!b.target || b.mind !== watched; ran ||= !m.shots.length && b.brain.do === "travel" && !!b.brain.scared; return ran || m.shots.length > 0; });
      if (ran) fled++; else if (m.shots.length) { fought++; took.push(m.shots[0]!.t - t0 - RUN / speed); } else if (!noticed) missed++;
    } expect(n).toBeGreaterThan(lanes * 0.6); return { fought: fought / n, fled: fled / n, missed: missed / n, after: took.sort((x, y) => x - y)[Math.floor(took.length / 2)] ?? 9 };
  });
  // seeded, and past enough bots that any seed clears these
  test("sprint along behind one's back and a sweat turns and fires at once, a Normal one only after a lazy look round", () => { const sweaty = pass("sweaty", "back", 7), normal = pass("normal", "back", 7); expect(sweaty.fought).toBeGreaterThan(0.8); expect(normal.fought).toBeGreaterThan(0.4); expect(normal.after).toBeGreaterThan(sweaty.after + 0.8); });
  test("walk along behind one's back and it never knows you were there", () => { expect(pass("normal", "back", 4.5).missed).toBeGreaterThan(0.8); });
  test("run head on past one with a round in its gun and it turns on you at any level that shoots, Chill included", () => { const chill = pass("chill", "at", 7), sweaty = pass("sweaty", "at", 7); expect(chill.fled).toBe(0); expect(chill.fought).toBeGreaterThan(0.7); expect(sweaty.fled).toBe(0); });
  /** Sprints 6 m behind bots walking away down a long open stretch, for up to `secs`. The shares that ran for cover, turned and fired, or never noticed. */
  const chase = (d: Difficulty, secs = 6, lanes = 40) => seeded(3, () => {
    const def = MAPS[0]!, { world, nav } = worlds.get(def.id)!, at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!), L = 30; let n = 0, ran = 0, fought = 0, missed = 0;
    for (let i = 0; i < nav.x.length && n < lanes; i += 5) {
      const a = at(i), ang = (i * 2.399) % 6.283, dir = v(Math.cos(ang), 0, Math.sin(ang)); let ok = true;
      for (let k = -8; k <= L && ok; k += 1) { const p = a.clone().addScaledVector(dir, k), y = nav.floor(p); ok = y !== null && Math.abs(y - a.y) < 0.4 && world.clear(a.clone().setY(a.y + 1.5), p.clone().setY(a.y + 1.5)); } if (!ok) continue; n++;
      const m = match(d, away, def, [0, 0]), b = m.squad.put(1, a, Math.atan2(-dir.x, -dir.z)); b.wear({ id: "ak47", parts: {}, paint: 0 });
      m.there.seen = false; m.run(0.5); b.home = null; b.brain = { do: "travel", path: [a.clone().addScaledVector(dir, L)], i: 0, post: null, stuck: 0, walk: true }; const was = b.brain; m.there.seen = true;
      let r = false; const shots = m.shots.length;
      until(m, secs, () => { m.me.pos.copy(b.pos).addScaledVector(dir, -6); m.me.vel.copy(dir).multiplyScalar(7); r ||= b.brain !== was && b.brain.do === "travel" && !!b.brain.bolt; return r || m.shots.length > shots; });
      if (r) ran++; else if (m.shots.length > shots || b.target === m.me) fought++; else missed++;
    } expect(n).toBeGreaterThan(lanes * 0.5); return { ran: ran / n, fought: fought / n, missed: missed / n };
  });
  test("chase one from behind for a while and it hears you: most run for cover, some turn and fight, at Chill and Normal alike", () => { for (const d of ["chill", "normal"] as const) { const c = chase(d); expect(c.missed).toBeLessThan(0.15); expect(c.ran).toBeGreaterThan(c.fought); expect(c.fought).toBeGreaterThan(0.1); } });
  test("sprint along behind a Chill one's back and it notices and fights back", () => { const chill = pass("chill", "back", 7); expect(chill.missed).toBeLessThan(0.2); expect(chill.fought).toBeGreaterThan(0.4); });
});
