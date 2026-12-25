import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { noTags, type Actor, type ShotTags } from "../src/game/actor";
import { Bot, animate } from "../src/game/bots";
import { Bullets, fan } from "../src/game/bullets";
import { scriptFor } from "../src/game/acts";
import { PISTOL, RIFLES, SIDEARMS, blastOf, harm, shotOf, through, toKill, ttk, weaponOf, zeroLift, type Rifle } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { pattern } from "../src/game/recoil";
import { BREAK, READY, SEAT, canShoot } from "../src/game/reload";
import { Rig } from "../src/game/rig";
import { Score } from "../src/game/score";
import { MOST, readUp } from "../src/net/protocol";
import { hits } from "../src/ui/loadout";
import { Kit } from "../src/world/kit";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const gun = (id: string) => SIDEARMS.find((r) => r.id === id)!, shotgun = gun("r870"), coach = gun("coach"), deagle = gun("deagle");
const EYE = new THREE.Vector3(0, 1.62, 0);
/** Somebody standing `metres` away, facing you. */
function stand(metres: number, x = 0, id = 2) { const b = new Bot(id, `b${id}`, 1, new Rig(soldier)); b.alive = true; b.pos.set(x, 0, -metres); b.yaw = Math.PI; animate(b, 1 / 60, () => {}); return b; }
const chest = (b: Bot) => b.rig.j.chest.clone().lerp(b.rig.j.pelvis, 0.3), head = (b: Bot) => b.head(new THREE.Vector3());

/** Pulls the trigger once at a point and lets everything land. */
function pull(r: Rifle, at: THREE.Vector3, foes: Bot[], walls = new Kit(), fps = 60) {
  const hits: { who: Actor; zone: string; killed: boolean; tags: ShotTags }[] = [], marks: THREE.Vector3[] = [], score = new Score(), me = { id: 1, human: true, team: 0, alive: true, pos: new THREE.Vector3() } as unknown as Actor;
  // something has to be in the world for rays to look at
  walls.slab("concrete", -60, 60, -2, -1, -90, 90);
  const fx = { impact: (p: THREE.Vector3) => marks.push(p.clone()), trail() {} } as unknown as Fx;
  const b = new Bullets(new Collision(walls.soup), fx, () => foes, () => new THREE.Vector3(0, 999, 0), { onHit: (s, who, zone, _p, killed) => { hits.push({ who, zone, killed, tags: s.tags }); score.hit(s.tags, s.gun.name); }, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const dir = at.clone().sub(EYE).normalize(); dir.y += zeroLift(r); score.shot(r.name);
  b.fire({ origin: EYE, muzzle: EYE, dir, speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 2 * fps; i++) b.update(1 / fps);
  return { hits, marks, score };
}
/** Trigger pulls it takes to put somebody down, and never more than nine. */
function pulls(r: Rifle, metres: number, at = chest) { const b = stand(metres); let n = 0; while (b.alive && n < 9) { pull(r, at(b), [b]); n++; } return n; }
/** The worst of a few tries, since pellets never fly quite the same way twice. */
const tries = (f: () => number) => Array.from({ length: 12 }, f);

test("the shotgun kills with one good shot up to 10 m, needs two at 18 m and three or more at 25 m, and is no use across a street", () => {
  for (const m of [2, 5, 8]) expect(Math.max(...tries(() => pulls(shotgun, m)))).toBe(1); expect(tries(() => pulls(shotgun, 10)).filter((n) => n === 1).length).toBeGreaterThan(9); { const n = tries(() => pulls(shotgun, 18)).sort((a, b) => a - b); expect(n[6]).toBe(2); }
  { const n = tries(() => pulls(shotgun, 25)); expect(Math.min(...n)).toBeGreaterThan(1); expect(Math.max(...n)).toBeLessThan(7); }
  for (const m of [45, 60]) expect(Math.min(...tries(() => pulls(shotgun, m)))).toBeGreaterThan(3);
});
test("one pull of the shotgun is one shot and at most one hit, however many pellets land", () => {
  for (const fps of [30, 60, 144]) for (const m of [1.5, 4.3, 6.7, 9, 13, 18]) for (const at of [chest, head]) {
    const b = stand(m), { hits, score } = pull(shotgun, at(b), [b], new Kit(), fps); expect(hits.length).toBe(1); expect(score.shots).toBe(1); expect(score.hits).toBe(1); expect(score.accuracy).toBe(1);
  }
  const miss = pull(shotgun, new THREE.Vector3(5, 1.5, -10), [stand(10)]); expect(miss.hits.length).toBe(0); expect(miss.score.accuracy).toBe(0);
});
test("the damage shown for the shotgun is a whole shell, and close to what really lands", () => {
  for (const [at, zone] of [[chest, "torso"], [head, "head"]] as const) for (const m of [3, 8, 12, 15, 20, 30]) {
    let sum = 0; for (let i = 0; i < 240; i++) { const b = stand(m); b.hp = 1000; pull(shotgun, at(b), [b]); sum += 1000 - b.hp; } const real = sum / 240, said = harm(shotgun, zone, m); expect(Math.abs(said - real)).toBeLessThan(Math.max(8, real * 0.2));
  }
  expect(harm(PISTOL, "torso", 10)).toBe(52); expect(hits(shotgun)).toBe(1); expect(hits(shotgun, 12)).toBe(1); expect(hits(shotgun, 20)).toBeGreaterThan(1);
});
test("two people caught by one shell are two people hit but still one shot that landed", () => {
  const a = stand(9, -0.2, 2), b = stand(9, 0.2, 3), { hits, score } = pull(shotgun, new THREE.Vector3(0, 1.2, -9), [a, b]);
  expect(new Set(hits.map((h) => h.who)).size).toBe(2); expect(hits.length).toBe(2); expect(score.hits).toBe(1); expect(hits.map((h) => h.tags.bodies)).toEqual([0, 1]);
});
test("a rifle round through two people is one shot that landed too", () => { const { hits, score } = pull(RIFLES[0]!, chest(stand(8)), [stand(8), stand(10, 0, 3)]); expect(hits.length).toBe(2); expect(score.hits).toBe(1); });
test("three pellets in the head make it a headshot, and a shot at the body isn't one", () => {
  for (let i = 0; i < 12; i++) { const a = stand(7), b = stand(7); expect(pull(shotgun, head(a), [a]).hits[0]).toMatchObject({ zone: "head", killed: true }); expect(pull(shotgun, chest(b), [b]).hits[0]).toMatchObject({ zone: "torso", killed: true }); }
});
test("a wall stops every pellet, and each leaves its own mark", () => {
  const wall = new Kit(); wall.slab("concrete", -5, 5, 0, 4, -4, -3.8); const b = stand(8), { hits, marks } = pull(shotgun, chest(b), [b], wall); expect(hits.length).toBe(0); expect(b.hp).toBe(100);
  expect(marks.length).toBe(shotgun.pellets!.count); for (const p of marks) expect(p.z).toBeCloseTo(-3.8, 2); expect(new Set(marks.map((p) => p.x.toFixed(3))).size).toBeGreaterThan(5);
});
test("a shell makes a hole for every pellet, all inside its cone", () => {
  const p = pattern(shotgun, true); expect(p.length).toBe(shotgun.pellets!.count); for (const h of p) expect(Math.hypot(h.up, h.right)).toBeLessThan(shotgun.pellets!.cone);
  const all = fan(new THREE.Vector3(0, 0, -1), shotgun.pellets!); expect(all.length).toBe(shotgun.pellets!.count); for (const d of all) expect(THREE.MathUtils.radToDeg(d.angleTo(new THREE.Vector3(0, 0, -1)))).toBeLessThanOrEqual(shotgun.pellets!.cone + 1e-6);
});
test("half a wall stops half the pellets", () => {
  const mean = (half: boolean) => { let sum = 0; for (let i = 0; i < 40; i++) { const wall = new Kit(); if (half) wall.slab("concrete", 0, 5, 0, 4, -7, -6.8); const b = stand(7.6); b.hp = 1000; const { hits, marks } = pull(shotgun, chest(b).setX(0), [b], wall); expect(hits.length).toBe(1); if (half) expect(marks.length).toBeGreaterThan(1); sum += 1000 - b.hp; } return sum / 40; };
  const share = mean(true) / mean(false); expect(share).toBeGreaterThan(0.35); expect(share).toBeLessThan(0.65);
});
test("every sidearm has a model, a picture and a sound", () => { for (const r of SIDEARMS) for (const f of [`models/${r.model}.glb`, `ui/${r.id}.webp`, `audio/${r.sound.shot}.webm`]) expect(existsSync(`public/${f}`) || existsSync(`public/${f.replace(".webm", "1.webm")}`) || f).toBe(true); });
test("sidearms stay off the rifle rack but others can see them", () => {
  for (const r of SIDEARMS) { expect(RIFLES).not.toContain(r); expect(weaponOf(r.id)).toBe(r); expect(readUp(JSON.stringify({ t: "hold", held: { id: r.id, parts: { optic: "acog" }, paint: 1 } }))).toEqual({ t: "hold", held: { id: r.id, parts: {}, paint: r.paint } }); }
  // everything in one shell can land on one head
  expect(MOST[shotgun.name]).toBe(shotgun.damage.head * shotgun.pellets!.count);
});
describe("Desert Eagle: the .50 pistol that hits hard and goes through cover", () => {
  test("the Desert Eagle takes one to the head and two to the body, at any distance you'd use it", () => { for (const m of [3, 10, 20, 35]) { expect(pulls(deagle, m, head)).toBe(1); expect(pulls(deagle, m)).toBe(2); } });
  test("it gets through more wall than any other sidearm, as much as the Mosin, and two to the body still kill behind 10 cm of stone that stops the P38", () => {
    for (const r of SIDEARMS) if (r !== deagle) expect(r.power).toBeLessThan(deagle.power); expect(deagle.power).toBeGreaterThanOrEqual(RIFLES.find((r) => r.id === "mosin")!.power);
    expect(2 * harm(deagle, "torso", 10) * through(1, deagle.power)).toBeGreaterThanOrEqual(100); expect(PISTOL.power).toBeLessThan(1);
  });
  test("every round hits harder than the P38's and two to the legs kill, but it's slower to follow up and kicks far more", () => {
    for (const m of [5, 20, 40, 60]) expect(harm(deagle, "torso", m)).toBeGreaterThan(harm(PISTOL, "torso", m)); expect(toKill(deagle, "limb", 0)).toBe(2); expect(toKill(PISTOL, "limb", 0)).toBeGreaterThan(2);
    expect(deagle.cycle).toBeGreaterThan(PISTOL.cycle * 2); expect(deagle.kick).toBeGreaterThan(PISTOL.kick * 3);
  });
  test("one to the head kills farther off than with the P38", () => { const far = (r: Rifle) => Array.from({ length: 300 }, (_, m) => m).filter((m) => toKill(r, "head", m) === 1).at(-1)!; expect(far(deagle)).toBeGreaterThan(far(PISTOL)); });
});

describe("Walther P38: the quick little pistol for when plan A runs dry", () => {
  test("it kills a body sooner than the Desert Eagle at any range", () => { for (const m of [0, 10, 20, 40, 60]) expect(ttk(PISTOL, "torso", m)).toBeLessThan(ttk(deagle, "torso", m)); });
  test("it fades with distance like the Desert Eagle, so neither kills a head across the map, and both drop more than any sniper but the Sharps", () => {
    for (const r of [PISTOL, deagle]) { expect(toKill(r, "head", 20)).toBe(1); expect(toKill(r, "head", 90)).toBeGreaterThan(1); }
    for (const r of RIFLES.filter((q) => q.scope !== "none" && q.id !== "sharps")) for (const p of [PISTOL, deagle]) expect(p.velocity).toBeLessThan(r.velocity);
  });
});
test("the coach gun puts somebody down with one barrel up close, beats the pump there, and is worse than it past mid range", () => {
  for (const m of [2, 5, 8]) expect(Math.max(...tries(() => pulls(coach, m)))).toBe(1);
  for (const m of [3, 6, 9]) expect(harm(coach, "torso", m)).toBeGreaterThan(harm(shotgun, "torso", m));
  for (const m of [18, 25, 40]) expect(harm(coach, "torso", m)).toBeLessThan(harm(shotgun, "torso", m));
  for (const m of [45, 60]) expect(Math.min(...tries(() => pulls(coach, m)))).toBeGreaterThan(5);
});
test("one pull of the coach gun is one barrel: one shot and at most one hit", () => { for (const m of [2, 5, 9]) { const b = stand(m), { hits, score } = pull(coach, chest(b), [b]); expect(hits.length).toBe(1); expect(score.shots).toBe(1); expect(score.hits).toBe(1); } expect(coach.action).toBe("break"); expect(coach.mag).toBe(2); expect(coach.pellets!.count).toBeGreaterThan(shotgun.pellets!.count); });
test("the coach gun is opened, emptied, fed a shell a barrel and shut in that order, and can't be fired while it lies open", () => {
  const order = [BREAK.open, ...BREAK.out, ...BREAK.in, BREAK.shut, READY]; expect(order).toEqual([...order].sort((a, b) => a - b)); expect(new Set(order).size).toBe(order.length); expect<number>(BREAK.in.length).toBe(coach.mag); expect<number>(BREAK.in.at(-1)!).toBe(SEAT); expect<number>(BREAK.out.length).toBe(coach.mag);
  for (const t of [0, BREAK.open, SEAT, BREAK.shut]) expect(canShoot(t, false)).toBe(false);
  const s = scriptFor(coach, "reload", coach.reload); expect(s.bolt!(0)[0]).toBe(0); for (const t of [...BREAK.out, ...BREAK.in]) expect(s.bolt!(t)[0]).toBe(1); expect(s.bolt!(1)[0]).toBe(0);
  expect(s.shows).toHaveLength(coach.mag); expect(scriptFor(coach, "bolt", 0.1).bolt).toBeUndefined();
});

test("fire both barrels at once and the coach gun hits about twice as hard up close, in one shot that kills, and spends both shells", () => {
  const both = blastOf(coach)!, ids = new Set(RIFLES.concat(SIDEARMS).map((r) => r.id)); expect(both).toBeDefined(); expect(ids.has(both.id)).toBe(false); expect(weaponOf(both.id)).toBe(both); expect(both.name).toBe(coach.name);
  for (const m of [2, 5, 8]) { const ratio = harm(both, "torso", m) / harm(coach, "torso", m); expect(ratio).toBeGreaterThan(1.9); expect(ratio).toBeLessThan(2.1); }
  for (const m of [3, 5]) { const b = stand(m), { hits, score } = pull(both, chest(b), [b]); expect(hits.length).toBe(1); expect(hits[0]!.killed).toBe(true); expect(score.shots).toBe(1); expect(score.hits).toBe(1); }
  expect(both.kick).toBeCloseTo(coach.kick * coach.mag); expect(both.sound.stack).toBe(coach.mag);
  expect(harm(both, "torso", 5)).toBeGreaterThan(Math.max(...RIFLES.map((r) => harm(r, "torso", 5))));
  expect(shotOf(coach, true, 2)).toEqual({ gun: both, spent: 2 }); expect(shotOf(coach, true, 2).spent).toBe(coach.mag);
});
test("one barrel is still what the coach gun fires unless both are asked for and loaded", () => {
  expect(shotOf(coach, false, 2)).toEqual({ gun: coach, spent: 1 }); expect(shotOf(coach, true, 1)).toEqual({ gun: coach, spent: 1 });
  for (const r of [shotgun, deagle, ...RIFLES]) { expect(blastOf(r)).toBeUndefined(); expect(shotOf(r, true, r.mag)).toEqual({ gun: r, spent: 1 }); }
});
test("the server allows a hit as big as both barrels of the coach gun", () => {
  expect(MOST[coach.name]).toBe(coach.damage.head * coach.pellets!.count * coach.mag);
});
