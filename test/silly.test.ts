import { beforeAll, expect, test, setDefaultTimeout } from "bun:test";
import { existsSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground } from "../server/room";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { choose } from "../src/game/arsenal";
import { Bot, animate } from "../src/game/bots";
import { Bullets, wobble } from "../src/game/bullets";
import { PARTS, RIFLES, SIDEARMS, fitted, slotsOf, weaponOf, zeroLift, type Rifle } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import type { Input } from "../src/engine/input";
import { Player } from "../src/game/player";
import { Rig } from "../src/game/rig";
import { HOP, SHOVE, blinds, caught, heats } from "../src/game/throws";
import { MOST, TICKS, readUp, type Down, type V } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";

setDefaultTimeout(60_000);
let soldier: THREE.Object3D, ground: Ground;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; const def = await loadMap("souk"), collision = new Collision(buildKit(def).soup); ground = { def, collision, nav: new Nav(collision, def), soldier }; });
const potato = RIFLES.find((r) => r.id === "potato")!, paint = SIDEARMS.find((r) => r.id === "paintball")!, firework = SIDEARMS.find((r) => r.id === "firework")!, SILLY = [potato, paint, firework], EYE = new THREE.Vector3(0, 1.62, 0), UP = new THREE.Vector3(0, 1, 0);
/** Somebody standing `metres` away, facing you. */
function stand(metres: number, x = 0) { const b = new Bot(2, "b", 1, new Rig(soldier)); b.alive = true; b.pos.set(x, 0, -metres); b.yaw = Math.PI; animate(b, 1 / 60, () => {}); return b; }
const chest = (b: Bot) => b.rig.j.chest.clone().lerp(b.rig.j.pelvis, 0.3), face = (b: Bot) => b.rig.j.head.clone();
/** One shot at a point, allowing for the drop, and where it ended up. */
function pull(r: Rifle, at: THREE.Vector3, foes: Bot[] = [], walls = new Kit(), fps = 60) {
  walls.slab("sand", -60, 60, -2, 0, -90, 90); const world = new Collision(walls.soup), me = { id: 1, human: true, team: 0, alive: true, pos: new THREE.Vector3() } as unknown as Actor, hits: { who: Actor; zone: string; killed: boolean }[] = [], ends: { p: THREE.Vector3; n: THREE.Vector3; who: Actor | null }[] = []; let t = 0;
  const b = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => foes, () => new THREE.Vector3(0, 999, 0), { onHit: (_s, who, zone, _p, killed) => hits.push({ who, zone, killed }), onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const dir = at.clone().sub(EYE), far = dir.length(); dir.normalize(); dir.y += (r.drop * far) / (2 * r.velocity ** 2);
  b.fire({ origin: EYE, muzzle: EYE, dir, speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0, thrown: { at() {}, stick: (p, _, on) => ends.push({ p: p.clone(), n: on.n.clone(), who: on.who }) } });
  while (b.count && t < 6) { b.update(1 / fps); t += 1 / fps; } return { hits, ends, t, world };
}

test("a potato kills whoever it hits, wherever it hits them, and nobody else", () => {
  for (const m of [4, 12, 25]) for (const spot of [chest, face]) { const b = stand(m), { hits, ends } = pull(potato, spot(b), [b]); expect(hits).toMatchObject([{ who: b, killed: true }]); expect(ends).toMatchObject([{ who: b }]); }
  expect(potato.damage.limb).toBeGreaterThanOrEqual(100); const a = stand(6), b = stand(8); pull(potato, chest(a), [a, b]); expect(a.alive).toBe(false); expect(b.hp).toBe(100);
});
test("a potato that only lands close by hurts nobody and shoves them away from it", () => {
  const b = stand(8), { hits, ends, world } = pull(potato, new THREE.Vector3(1.2, 0, -8), [b]); expect(hits).toEqual([]); expect(b.hp).toBe(100); expect(ends.length).toBe(1); expect(ends[0]!.who).toBeNull();
  const near = caught(potato.throws!, ends[0]!.p, ends[0]!.n, [b], world); expect(near.length).toBe(1); expect(near[0]!.push.x).toBeLessThan(-0.7); expect(near[0]!.near).toBeGreaterThan(0.3); expect(caught(potato.throws!, ends[0]!.p, UP, [stand(12)], world)).toEqual([]);
});
test("a near potato moves you off your spot, and leaves you on your feet", () => {
  const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); const p = new Player(new Collision(k.soup)), keys = { down: new Set(), take: () => false, axis: () => 0 } as unknown as Input, run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, keys, 0, 1); }; p.spawn(new THREE.Vector3(), 0); run(0.3);
  p.knock(new THREE.Vector3(SHOVE * 0.6, 0, 0), HOP); run(1.2); expect(p.pos.x).toBeGreaterThan(0.5); expect(p.pos.x).toBeLessThan(3); expect(p.grounded).toBe(true); expect(p.vel.length()).toBeLessThan(1);
});
test("a potato is slow and high enough to see coming", () => { const { t } = pull(potato, new THREE.Vector3(0, 1.6, -30), [stand(30)]); expect(t).toBeGreaterThan(0.25); for (const r of RIFLES) if (r !== potato) expect(potato.velocity).toBeLessThan(r.velocity / 2); });

test("the fifth paintball kills and the fourth doesn't, wherever they land", () => {
  for (const spot of [chest, face]) { const b = stand(8); for (let i = 1; i <= 4; i++) { expect(pull(paint, spot(b), [b]).hits[0]).toMatchObject({ killed: false }); expect(b.hp).toBe(100 - 20 * i); } expect(pull(paint, spot(b), [b]).hits[0]).toMatchObject({ killed: true }); }
});
test("a paintball lands once, on the first thing in its way", () => {
  const wall = new Kit(); wall.slab("plaster", -5, 5, 0, 4, -5.02, -5); const b = stand(8), { hits, ends } = pull(paint, chest(b), [b], wall); expect(hits).toEqual([]); expect(ends.length).toBe(1); expect(ends[0]!.p.z).toBeCloseTo(-5, 1); expect(ends[0]!.n.z).toBeCloseTo(1, 3);
  const one = stand(4), two = stand(6); pull(paint, chest(one), [one, two]); expect([one.hp, two.hp]).toEqual([80, 100]);
});
test("only paint, and only in the face, blinds", () => { expect(blinds(paint.throws, true)).toBe(1); expect(blinds(paint.throws, false)).toBe(0); expect(blinds(potato.throws, true)).toBe(0); expect(blinds(firework.throws, true)).toBe(0); expect(blinds(undefined, true)).toBe(0); });

test("a firework never kills a healthy person, however close it goes off", () => {
  expect(MOST[firework.name]).toBeLessThanOrEqual(25); const b = stand(6), { hits, ends, world } = pull(firework, chest(b), [b]); expect(hits).toEqual([]); expect(ends.length).toBe(1);
  for (const at of [chest(b), face(b), b.pos.clone(), ends[0]!.p]) for (const c of caught(firework.throws!, at, UP, [b], world)) { expect(c.near).toBeLessThanOrEqual(1); expect(firework.damage.torso * c.near).toBeLessThanOrEqual(25); }
});
test("a firework catches people near it, less the farther off they are, and nobody behind a wall", () => {
  const at = new THREE.Vector3(0, 1.4, -10), open = new Collision((() => { const k = new Kit(); k.slab("sand", -60, 60, -2, 0, -90, 90); return k; })().soup), [close] = caught(firework.throws!, at, UP, [stand(11)], open), [far] = caught(firework.throws!, at, UP, [stand(15)], open); expect(close!.near).toBeGreaterThan(far!.near); expect(caught(firework.throws!, at, UP, [stand(18)], open)).toEqual([]);
  const k = new Kit(); k.slab("concrete", -9, 9, 0, 6, -12.2, -12); expect(caught(firework.throws!, at, UP, [stand(13)], new Collision(k.soup))).toEqual([]);
});
test("a firework with nothing in its way goes off by itself, in the same place at any frame rate", () => {
  const ends = [30, 60, 144].map((fps) => pull(firework, new THREE.Vector3(0, 30, -40), [], new Kit(), fps).ends[0]!.p); for (const p of ends) { expect(p.length()).toBeGreaterThan(40); expect(p.distanceTo(ends[0]!)).toBeLessThan(0.8); }
});
test("a firework wanders but still goes where it was sent", () => {
  const aim = new THREE.Vector3(0.3, 0.1, -0.9).normalize(); let most = 0; for (let t = 0; t < 1.4; t += 0.02) most = Math.max(most, wobble(aim, 2.4, t).angleTo(aim)); expect(THREE.MathUtils.radToDeg(most)).toBeGreaterThan(4); expect(THREE.MathUtils.radToDeg(most)).toBeLessThan(20);
});

test("the potato cannon goes in slot 1 and the other two in slot 2", () => { expect(RIFLES).toContain(potato); expect(SIDEARMS).not.toContain(potato); for (const r of [paint, firework]) { expect(SIDEARMS).toContain(r); expect(RIFLES).not.toContain(r); } });
test("nothing fits on them, bots never carry them, and others can see them", () => {
  for (const r of SILLY) { expect(slotsOf(r)).toEqual([]); for (const p of PARTS) expect(fitted(r, { [p.slot]: p.id })).toEqual(r); expect(weaponOf(r.id)).toBe(r); }
  for (let i = 0; i < 3000; i++) expect(SILLY.map((r) => r.id)).not.toContain(choose().id);
});
test("they have models, pictures and all their sounds", () => { for (const r of SILLY) for (const f of [`models/${r.id}.glb`, `ui/${r.id}.webp`]) expect(existsSync(`public/${f}`) || f).toBe(true); for (const n of ["shot_potato", "potato_hit1", "potato_hit2", "potato_in", "hairspray", "igniter", "shot_paint1", "shot_paint2", "shot_paint3", "paint_hit1", "paint_hit2", "paint_hit3", "lid_open", "lid_close", "paint_pour", "shot_firework", "whistle", "firework_burst", "rocket_in", "lighter"]) expect(existsSync(`public/audio/${n}.webm`) || n).toBe(true); });
test("a potato aimed level still lands on the mark at the distance its sight is set for", () => { const at = new THREE.Vector3(0, EYE.y, -potato.zero!), wall = new Kit(); wall.slab("plaster", -5, 5, 0, 4, at.z - 1, at.z); const { ends } = pull({ ...potato }, at, [], wall); expect(Math.abs(ends[0]!.p.y - EYE.y)).toBeLessThan(0.05); expect(zeroLift(potato)).toBeGreaterThan(0); });

/** A room with one person in it, and a bot from the other side kept standing in the street beside where the shot lands. The rest are far away. */
function room() {
  const r = new Room("t", ground), got: Down[] = [], g = r.join("a", (m) => got.push(m)); r.tick(1 / TICKS); r.hear(g, { t: "spawn", p: [0, -50, 0] }); const b = r.squad.bots.find((x) => x.team !== g.team)!, { x, z } = b.pos, ends = ground.def.lanes.flat().sort((p, q) => Math.hypot(q[0]! - x, q[2]! - z) - Math.hypot(p[0]! - x, p[2]! - z))[0]!, say = (m: unknown) => r.hear(g, readUp(JSON.stringify(m))!);
  const stand = (o: typeof b, u: number, v: number) => { o.pos.set(u, 0, v); o.feet?.place(o.pos, o.yaw); }, hold = () => { for (const o of r.squad.bots) stand(o, ends[0]!, ends[2]!); stand(b, x, z); b.hp = Math.max(b.hp, 1); }, wait = (s: number) => { for (let i = 0; i < s * TICKS; i++) { hold(); r.tick(1 / TICKS); } }; b.alive = true; b.hp = 100; wait(0.1); const beside = [0, 1, 2, 3, 4, 5, 6, 7].map((i): V => [b.pos.x + 0.6 * Math.cos(i * 0.785), b.pos.y + 0.3, b.pos.z + 0.6 * Math.sin(i * 0.785)]), chests = b.chest(new THREE.Vector3()), at = beside.find((p) => ground.collision.clear(new THREE.Vector3(...p).setY(p[1] + 0.12), chests))!.map((n) => Math.round(n * 100) / 100) as V;
  const throws = (w: Rifle) => say({ t: "shot", o: [at[0], 1.6, at[2] + 8], d: [0, 0, -1], speed: w.velocity, w: w.id, left: 5, drop: w.drop, quiet: false }), lands = (w: Rifle, p: V = at, on = 0, hot = false) => say({ t: "splat", w: w.id, p, n: [0, 1, 0], on, hot }), splats = () => got.filter((m) => m.t === "splat"); return { r, g, b, say, wait, throws, lands, splats, at, off: [at[0], 1, at[2] - 32] as V };
}
test("a live room says who a firework caught, whatever the shooter claims", () => {
  const { b, throws, lands, splats, at, g, wait } = room(); throws(firework); wait(0.2); lands(firework, at, 9999); expect(splats()).toEqual([{ t: "splat", id: g.id, w: "firework", p: at, n: [0, 1, 0], on: 0, lit: [b.id], hot: false }]);
  throws(paint); wait(0.2); lands(paint, at, b.id); expect(splats().at(-1)).toMatchObject({ on: b.id, lit: [] });
});
test("a live room lets each shot land once, and only where it could have got to", () => {
  const { throws, lands, splats, at, wait, off } = room(); lands(firework); expect(splats().length).toBe(0); throws(paint); wait(0.2); lands(firework); expect(splats().length).toBe(0); lands(paint); lands(paint); expect(splats().length).toBe(1);
  throws(firework); lands(firework, off); expect(splats().length).toBe(1); throws(firework); wait(1); lands(firework, off); expect(splats().length).toBe(2); throws(firework); wait(0.2); lands(firework, at); expect(splats().length).toBe(3);
});
test("in a live room a near potato knocks a bot off its aim without hurting it", () => { const { b, throws, lands, wait } = room(); throws(potato); wait(0.2); const going = () => (b.feet?.body ?? b).vel.clone(), was = going(); b.react = 0; b.focus.reset(0.1, 1); lands(potato); expect(b.hp).toBe(100); expect(b.focus.settled).toBe(0); expect(b.react).toBeGreaterThan(0.5); expect(going().distanceTo(was)).toBeGreaterThan(2); });
test("about one potato in ten comes out hot, and nothing else ever does", () => {
  let n = 0; for (let i = 0; i < 20000; i++) if (heats(potato.throws)) n++; expect(n / 20000).toBeGreaterThan(0.08); expect(n / 20000).toBeLessThan(0.12);
  for (const r of [paint, firework]) for (let i = 0; i < 500; i++) expect(heats(r.throws)).toBe(false);
});
test("a hot potato reaches people a cold one only lands near", () => {
  const b = stand(10), { ends, world } = pull(potato, new THREE.Vector3(4.5, 0, -10), [b]), { p, n } = ends[0]!; expect(caught(potato.throws!, p, n, [b], world)).toEqual([]);
  const hot = caught(potato.throws!, p, n, [b], world, true); expect(hot.length).toBe(1); expect(hot[0]!.near).toBeGreaterThan(0.1); expect(caught(potato.throws!, p, n, [stand(10, 12)], world, true)).toEqual([]);
});
test("a live room tells everybody a potato went off", () => { const { throws, lands, splats, wait } = room(); throws(potato); wait(0.2); lands(potato, undefined, 0, true); expect(splats().at(-1)).toMatchObject({ w: "potato", hot: true }); throws(potato); wait(0.2); lands(potato); expect(splats().at(-1)).toMatchObject({ hot: false }); });
test("in a live room paint in the face blinds a bot, and wears off", () => {
  const { r, b, say, wait } = room(), now = () => (r.squad as unknown as { now: number }).now, hit = (zone: string) => say({ t: "hit", v: b.id, life: b.life, zone, damage: 999, gun: paint.name, p: [0, 1, 0], n: [0, 0, 1] });
  hit("torso"); expect(b.hp).toBe(80); expect(b.blind).toBeLessThan(now()); hit("head"); expect(b.hp).toBe(60); expect(b.blind).toBeGreaterThan(now() + 0.8); expect(b.target).toBeNull(); wait(1.3); expect(b.blind).toBeLessThan(now());
});
test("a live room lets none of them do more than they can", () => { expect([MOST[potato.name], MOST[paint.name], MOST[firework.name]]).toEqual([200, 20, 25]); });
