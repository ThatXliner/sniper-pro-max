import { beforeAll, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { noTags, type Actor, type ShotTags } from "../src/game/actor";
import { choose } from "../src/game/arsenal";
import { Bot, animate } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { LINGER, Tracker } from "../src/game/tracker";
import { cleanHeld, readUp } from "../src/net/protocol";
import { KNIVES, PARTS, RAMROD, RIFLES, fitted, gap, holdover, loadSettings, slotsOf, tuned, weaponOf, zeroLift } from "../src/game/config";
import { COCKED, DRILL, Flintlock, RODDED, during } from "../src/game/flintlock";
import type { Fx } from "../src/game/fx";
import { Powder } from "../src/game/powder";
import { Range } from "../src/game/recoil";
import { Rig } from "../src/game/rig";
import { aimFor, aimMark, holdAt } from "../src/game/aimpoint";
import { Score } from "../src/game/score";
import { MOST } from "../src/net/protocol";
import { Kit } from "../src/world/kit";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const musket = RIFLES.find((r) => r.id === "musket")!, { wander, hang, bayonet } = musket.flint!, EYE = new THREE.Vector3(0, 1.62, 0), rad = THREE.MathUtils.degToRad;
/** Somebody standing `metres` away, facing you. */
function stand(metres: number, id = 2) { const b = new Bot(id, `b${id}`, 1, new Rig(soldier)); b.alive = true; b.pos.set(0, 0, -metres); b.yaw = Math.PI; animate(b, 1 / 60, () => {}); return b; }
const chest = (b: Bot) => b.rig.j.chest.clone().lerp(b.rig.j.pelvis, 0.3);
/** Lets one ball or ramrod go at a point and waits for it to land. `off` is degrees sideways and up. */
function loose(r: typeof musket | typeof RAMROD, at: THREE.Vector3, foes: Bot[], { off = [0, 0], walls = new Kit() }: { off?: [number, number]; walls?: Kit } = {}) {
  const hits: { who: Actor; killed: boolean; tags: ShotTags; weapon: string }[] = [], stuck: THREE.Vector3[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: new THREE.Vector3() } as unknown as Actor; let steps = 0;
  walls.slab("concrete", -60, 60, -2, -1, -90, 90);
  const b = new Bullets(new Collision(walls.soup), { impact() {}, trail() {} } as unknown as Fx, () => foes, () => new THREE.Vector3(0, 999, 0), { onHit: (s, who, _z, _p, killed) => hits.push({ who, killed, tags: s.tags, weapon: s.gun.name }), onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const dir = at.clone().sub(EYE).normalize(); dir.x += Math.tan(rad(off[0])); dir.y += Math.tan(rad(off[1])) + zeroLift(r);
  b.fire({ origin: EYE, muzzle: EYE, dir, speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: { ...noTags(), ...(r === RAMROD ? { by: "ramrod" as const } : {}) }, color: 0, ...(r === RAMROD ? { thrown: { at: () => steps++, stick: (p: THREE.Vector3) => stuck.push(p.clone()) } } : {}) });
  for (let i = 0; i < 300 && b.count; i++) b.update(1 / 60); return { hits, stuck, steps };
}
/** The share of well-aimed shots that kill, with the ball landing evenly all over the circle it wanders in. */
function odds(metres: number) { const n = 400; let kills = 0; for (let i = 0; i < n; i++) { const b = stand(metres), at = chest(b), k = wander * Math.sqrt((i + 0.5) / n), a = i * 2.39996; at.y += Math.tan(holdover(musket, metres)) * metres; if (loose(musket, at, [b], { off: [Math.cos(a) * k, Math.sin(a) * k] }).hits[0]?.killed) kills++; } return kills / n; }

test("one ball kills anywhere on the body at any range, and nearly kills through a limb", () => {
  for (const m of [3, 25, 60, 90]) { const b = stand(m), at = chest(b); at.y += Math.tan(holdover(musket, m)) * m; expect(loose(musket, at, [b]).hits[0]).toMatchObject({ killed: true, weapon: "Brown Bess" }); }
  expect(musket.damage.limb).toBeLessThan(100); expect(musket.damage.limb).toBeGreaterThan(80);
});
test("aimed perfectly it's sure inside a room, likely at 25 m, a coin toss at 50 m and a prayer at 90 m", () => {
  expect(odds(6)).toBe(1); expect(odds(10)).toBeGreaterThan(0.97); const likely = odds(25); expect(likely).toBeGreaterThan(0.8); expect(likely).toBeLessThan(0.95); const toss = odds(50); expect(toss).toBeGreaterThan(0.35); expect(toss).toBeLessThan(0.65); const prayer = odds(90); expect(prayer).toBeGreaterThan(0.1); expect(prayer).toBeLessThan(0.3);
}, 30_000);
test("the ball wanders as far with the gun at your shoulder as anywhere else", () => {
  let s = 7; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647, off = (aimed: boolean) => Array.from({ length: 300 }, () => { const g = new Range(musket, aimed, rand); g.step(1 / 60, true); const [h] = g.holes; return Math.hypot(h!.up, h!.right); });
  const aimed = Math.max(...off(true)); expect(aimed).toBeGreaterThan(wander * 0.9); expect(aimed).toBeLessThanOrEqual(wander); expect(Math.max(...off(false))).toBeGreaterThan(wander * 1.5);
});

test("the shot leaves a moment after the pan flashes, and only once", () => {
  for (const fps of [30, 60, 144]) { const lock = new Flintlock(); expect(lock.pull(null, true, hang)).toBe("ball"); expect(lock.lit).toBe(true); let t = 0, out: string | null = null; while (!out && t < 1) { t += 1 / fps; out = lock.burn(1 / fps); expect(lock.pull(null, true, hang) && t < hang - 1 / fps).toBeFalsy(); if (out) lock.douse(); } expect(out).toBe("ball"); expect(t).toBeGreaterThan(hang - 1e-6); expect(t).toBeLessThan(hang + 1 / fps + 1e-6); expect(lock.burn(1)).toBeNull(); }
});
test("dying between the flash and the shot keeps it from going off", () => { const lock = new Flintlock(); lock.pull(null, true, hang); lock.douse(); expect(lock.burn(1)).toBeNull(); });

test("a drill that was stopped picks up at the step it was on, and firing starts it over", () => {
  const lock = new Flintlock(); expect(lock.from).toBe(0);
  for (const { step, end } of DRILL) { const [start] = during(step); for (const t of [start, (start + end) / 2, end - 1e-6]) { lock.drill(t); expect(lock.from).toBeCloseTo(start, 6); } }
  lock.drill(COCKED); expect(lock.from).toBe(0); lock.drill(0.6); lock.pull(0.6, true, hang); lock.burn(1); expect(lock.from).toBe(0);
});
test("stopping never costs more than two seconds of the six", () => { for (const { step } of DRILL) { const [a, b] = during(step); expect(b).toBeGreaterThan(a); expect((b - a) * musket.reload).toBeLessThan(2); } expect(gap(musket)).toBeGreaterThan(5); expect(gap(musket)).toBeLessThan(6.3); });
test("only a new pull while the ramrod is down the barrel sends the ramrod", () => {
  const mid = (RODDED[0] + RODDED[1]) / 2, pull = (t: number, fresh: boolean) => new Flintlock().pull(t, fresh, hang);
  expect(pull(mid, true)).toBe("ramrod"); expect(pull(mid, false)).toBeNull(); for (const t of [0, 0.2, RODDED[0] - 0.01, RODDED[1], COCKED - 0.01]) for (const fresh of [true, false]) expect(pull(t, fresh)).toBeNull(); expect(pull(COCKED, false)).toBe("ball");
  const lock = new Flintlock(); lock.pull(mid, true, hang); expect(lock.burn(hang / 2)).toBeNull(); expect(lock.burn(hang)).toBe("ramrod");
});

test("the ramrod is slower than any bullet, kills everyone in its way and stays in the wall behind them", () => {
  for (const r of RIFLES.filter((q) => !q.throws)) expect(RAMROD.velocity).toBeLessThan(r.velocity);
  const wall = new Kit(); wall.slab("concrete", -5, 5, 0, 4, -16, -15); const a = stand(8), b = stand(10, 3), { hits, stuck, steps } = loose(RAMROD, chest(a), [a, b], { walls: wall });
  expect(hits.map((h) => [h.who, h.killed, h.weapon])).toEqual([[a, true, "Ramrod"], [b, true, "Ramrod"]]); expect(stuck.length).toBe(1); expect(stuck[0]!.z).toBeCloseTo(-15, 2); expect(steps).toBeGreaterThan(4); for (const d of Object.values(RAMROD.damage)) expect(d).toBeGreaterThanOrEqual(100);
});
test("a ramrod or bayonet kill has an award of its own and leaves your accuracy alone", () => {
  const kill = (by: ShotTags["by"], weapon: string) => { const s = new Score(), tags = { ...noTags(), ...(by ? { by } : {}) }; s.hit(tags, weapon); return { s, says: s.kill({ zone: "torso", distance: 12, tags, revenge: false, saved: false, weapon }, 0).awards.map((a) => a.text) }; };
  const rod = kill("ramrod", "Ramrod"); expect(rod.says).toContain("Fired the ramrod"); expect(rod.s.hits).toBe(0); expect(rod.s.guns).toMatchObject({ Ramrod: { kills: 1, heads: 0, shots: 0, hits: 0 } }); expect(kill("bayonet", "Bayonet").says).toEqual(["Bayoneted"]); expect(kill("blast", "Frag").says).toEqual(["Blown up"]); expect(kill(undefined, "Brown Bess").says).toEqual(["Kill"]);
});
test("the bayonet reaches farther than any knife, is slower, and kills", () => { for (const k of KNIVES) { expect(bayonet.reach).toBeGreaterThan(k.reach); expect(bayonet.swing).toBeGreaterThan(k.swing); } expect(bayonet.front).toBeGreaterThanOrEqual(100); });

test("a sight choice and one slot underneath, where only a laser or the tracker fits, whatever was saved; tuning keeps its flint", () => {
  expect(slotsOf(musket).map((s) => s.slot)).toEqual(["optic", "under"]);
  for (const p of PARTS) { const q = fitted(musket, { [p.slot]: p.id }); if (p.id === "laser" || p.id === "tracker" || p.id === "noirons") expect(q).not.toEqual(musket); else expect(q).toEqual(musket); }
  for (const id of ["laser", "tracker"]) { const q = fitted(musket, { under: id }); expect(q.flint).toEqual(musket.flint!); expect(q.damage).toEqual(musket.damage); expect(q.velocity).toBe(musket.velocity); expect(q.drop).toBe(musket.drop); }
  expect(fitted(musket, { under: "laser" }).laser).toBe(true); expect(fitted(musket, { under: "tracker" }).tracker).toBe(true); expect(fitted(musket, { under: "tracker" }).laser).toBeUndefined();
  expect(tuned(fitted(musket, { under: "tracker" }), { cycle: 2 }).flint).toEqual(musket.flint!);
});
test("taking the irons off changes how it looks and nothing else, with or without the tracker, and keeps the irons by default", () => {
  expect(fitted(musket, { optic: "noirons" })).toEqual({ ...musket, bare: true }); expect(fitted(musket, { optic: "noirons", under: "tracker" })).toEqual({ ...fitted(musket, { under: "tracker" }), bare: true });
  expect(fitted(musket, { under: "tracker" }).bare).toBeUndefined(); expect(fitted(musket, {}).bare).toBeUndefined();
  for (const r of RIFLES.filter((r) => r.id !== "musket")) expect(fitted(r, { optic: "noirons" }).bare).toBeUndefined();
});
test("a Bess saved before the sight choice comes back with its irons, and one saved without them keeps that", () => {
  const load = (parts: object) => { const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => JSON.stringify({ loadouts: [{ rifle: "musket", parts, knife: "kabar", nade: "frag" }], pick: 0 }) } as unknown as Storage; try { return loadSettings().loadouts.find((l) => l.rifle === "musket")!.parts; } finally { globalThis.localStorage = was; } };
  expect(load({ under: "tracker" })).toEqual({ under: "tracker" }); expect(fitted(musket, load({ under: "tracker" })).bare).toBeUndefined(); expect(load({ optic: "noirons", under: "laser" })).toEqual({ optic: "noirons", under: "laser" });
});
test("the tracker has a cost, and goes on no other gun", () => { expect(fitted(musket, { under: "tracker" }).ads).toBeGreaterThan(musket.ads); expect(fitted(musket, { under: "tracker" }).kick).toBeGreaterThan(musket.kick); for (const r of RIFLES.filter((r) => r.id !== "musket")) expect(fitted(r, { under: "tracker" }).tracker).toBeUndefined(); });
test("a musket's tracker and sight choice survive the network and a bad part doesn't", () => {
  const send = (parts: object) => cleanHeld({ id: "musket", parts, paint: musket.paint }).parts;
  expect(send({ under: "tracker" })).toEqual({ under: "tracker" }); expect(send({ under: "laser" })).toEqual({ under: "laser" }); expect(send({ under: "bipod", optic: "acog", mag: "extended", muzzle: "brake" })).toEqual({});
  expect(cleanHeld({ id: "awp", parts: { under: "tracker" }, paint: 0 }).parts).toEqual({});
  const up = readUp(JSON.stringify({ t: "hold", held: { id: "musket", parts: { under: "tracker" }, paint: musket.paint } }))!; expect((up as { held: { parts: object } }).held.parts).toEqual({ under: "tracker" });
  expect(send({ optic: "noirons", under: "laser" })).toEqual({ optic: "noirons", under: "laser" }); expect(send({ optic: "irons" })).toEqual({}); expect(cleanHeld({ id: "awp", parts: { optic: "noirons" }, paint: 0 }).parts).toEqual({});
  const bare = readUp(JSON.stringify({ t: "hold", held: { id: "musket", parts: { optic: "noirons", under: "tracker" }, paint: musket.paint } }))!; expect((bare as { held: { parts: object } }).held.parts).toEqual({ optic: "noirons", under: "tracker" });
});
test("the tracker writes down the flight, ending where the ball came down", () => {
  const k = new Kit(); k.slab("concrete", -20, 20, -90, 20, -61, -60);
  const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, r = fitted(musket, { under: "tracker" }), b = new Bullets(new Collision(k.soup), { impact() {}, trail() {}, peck() {} } as unknown as Fx, () => [], () => new THREE.Vector3(), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const o = new THREE.Vector3(), aim = new THREE.Vector3(0, 0, -1), tr = new Tracker(), run = tr.follow(o, aim); let done = 0;
  b.fire({ origin: o, muzzle: o, dir: aim, speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0, trace: { path: run.path, done: () => { done++; run.done(); } } });
  for (let i = 0; i < 600 && b.count; i++) b.update(1 / 60);
  const end = run.path[run.path.length - 1]!, metres = o.distanceTo(end), low = -end.y; expect(done).toBe(1); expect(tr.group.children.length).toBe(1); expect(metres).toBeGreaterThan(55); expect(metres).toBeLessThan(61); expect(low).toBeCloseTo(0.5 * r.drop * (metres / r.velocity) ** 2, 0);
  expect(run.path.every((p, i) => i === 0 || p.y <= run.path[i - 1]!.y + 1e-9)).toBe(true);
  tr.update(LINGER + 1, o); expect(tr.group.children.length).toBe(0);
});
test("a gun without the tracker draws nothing", () => { const tr = new Tracker(); expect(tr.group.children.length).toBe(0); });
test("its smoke clears by itself and uses none of the slots grenades do", () => {
  const slots = Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 0, 0)), thick = new Float32Array(9).fill(1), powder = new Powder(new Collision(new Kit().soup), slots.slice(6), thick, 6), near = new THREE.Vector3(0, 1.6, 0), far = new THREE.Vector3(0, 1.6, -20);
  powder.puff(new THREE.Vector3(0, 1.5, -1), new THREE.Vector3(0, 0, -1)); for (let i = 0; i < 30; i++) powder.update(1 / 60); expect(powder.hides(near, far)).toBe(true); expect(powder.hides(near, new THREE.Vector3(20, 1.6, 0))).toBe(false); expect(slots.slice(0, 6).every((s) => s.w === 0)).toBe(true);
  for (let i = 0; i < 360; i++) powder.update(1 / 60); expect(powder.hides(near, far)).toBe(false); expect(slots.every((s) => s.w === 0)).toBe(true);
});
test("bots never carry one", () => { for (let i = 0; i < 3000; i++) expect(choose().id).not.toBe("musket"); });
test("others can see it, and a server lets it do no more than it does", () => { expect(weaponOf("musket")).toBe(musket); expect([MOST["Brown Bess"], MOST.Ramrod, MOST.Bayonet]).toEqual([300, 300, 240]); });
test("it has a model, a picture and all its sounds", () => { for (const f of ["models/musket.glb", "ui/musket.webp", ...["shot_musket", "flint", "bite", "prime", "frizzen", "pour", "rod_out", "rod_ram1", "rod_home", "cock", "rod_fly", "rod_land"].map((n) => `audio/${n}.webm`)]) expect(existsSync(`public/${f}`) || f).toBe(true); });

/** Fires one ball the way a real shot leaves when you aim along `aim`, wander off, at a bot that keeps walking at `pace` m/s sideways. The zone it hit, or null. */
function shoot(world: Collision, foe: Bot, aim: THREE.Vector3, pace = 0) {
  const zones: string[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: new THREE.Vector3() } as unknown as Actor;
  const b = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit: (_s, _who, zone) => zones.push(zone), onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const right = new THREE.Vector3().crossVectors(aim, new THREE.Vector3(0, 1, 0)).normalize(), dir = aim.clone().addScaledVector(new THREE.Vector3().crossVectors(right, aim), zeroLift(musket)).normalize();
  b.fire({ origin: EYE, muzzle: EYE, dir, speed: musket.velocity, drop: musket.drop, power: musket.power, from: me, gun: musket, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 600 && b.count; i++) { foe.pos.x += pace / 60; animate(foe, 1 / 60, () => {}); b.update(1 / 60); }
  return zones[0] ?? null;
}
const openGround = () => { const walls = new Kit(); walls.slab("concrete", -200, 200, -2, -1, -300, 300); return new Collision(walls.soup); };

test("firing along the tracker's aim puts the ball through a still head, at any range or height", () => {
  const fit = fitted(musket, { under: "tracker" }), world = openGround(); expect(fit.tracker).toBe(true);
  for (const metres of [20, 50, 90]) for (const up of [0, 1.2, -0.8]) {
    const foe = stand(metres); foe.pos.y = up; animate(foe, 1 / 60, () => {}); const sol = aimFor(EYE, foe.head(new THREE.Vector3()), foe.vel, fit)!;
    expect(sol).not.toBeNull(); expect(shoot(world, foe, sol.dir)).toBe("head");
    expect(foe.rig.j.head.y).toBeGreaterThan(0); // the model is standing there
  }
});
test("and leads one that walks sideways at a steady pace", () => {
  const fit = fitted(musket, { under: "tracker" }), world = openGround();
  for (const [metres, pace] of [[30, 2.5], [60, -3], [90, 3.5]] as const) {
    const foe = stand(metres); foe.vel.set(pace, 0, 0); const sol = aimFor(EYE, foe.head(new THREE.Vector3()), foe.vel, fit)!;
    expect(sol.time).toBeGreaterThan(metres / musket.velocity * 0.99); expect(Math.sign(sol.at.x)).toBe(Math.sign(pace));
    expect(shoot(world, foe, sol.dir, pace)).toBe("head");
  }
});
test("the aim is higher the further off the head is, and sits at the head up close", () => {
  const fit = fitted(musket, { under: "tracker" }), angle = (m: number) => { const foe = stand(m), h = foe.head(new THREE.Vector3()), sol = aimFor(EYE, h, foe.vel, fit)!; return Math.asin(sol.dir.y) - Math.atan2(h.y - EYE.y, m); };
  expect(angle(90)).toBeGreaterThan(angle(20)); expect(angle(20)).toBeGreaterThan(-0.01);
});

test("Sonar's head mark sits over the head by as much as that gun's round falls", () => {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9); cam.position.copy(EYE); cam.updateMatrixWorld();
  const rise = (r: typeof musket, m: number) => { const h = stand(m).head(new THREE.Vector3()); return holdAt(cam, EYE, h, new THREE.Vector3(), r)!.y - h.y; };
  for (const r of [musket, RIFLES.find((g) => g.id === "scout")!]) for (const m of [40, 90]) expect(rise(r, m)).toBeCloseTo(Math.tan(holdover(r, m)) * m, 1);
  expect(rise(musket, 90)).toBeGreaterThan(rise(musket, 40));
});

test("a marker is for the enemy you're looking at: not a teammate, not one behind a wall, not one behind you or off to the side", () => {
  const fit = fitted(musket, { under: "tracker" }), cam = new THREE.PerspectiveCamera(50, 16 / 9); cam.position.copy(EYE); cam.updateMatrixWorld();
  const open = openGround(), walled = new Kit(); walled.slab("concrete", -200, 200, -2, -1, -300, 300); walled.slab("concrete", -5, 5, 0, 6, -31, -30);
  const wall = new Collision(walled.soup), foe = stand(60), behind = stand(-20, 4), far = stand(200, 5);
  const mark = (w: Collision, foes: ReturnType<typeof stand>[], team = 0) => aimMark(w, cam, EYE, foes, team, fit, 150);
  expect(mark(open, [foe])).not.toBeNull();
  expect(mark(open, [foe], 1)).toBeNull(); // foe is on team 1, so to a team 1 shooter it is a teammate
  expect(mark(open, [behind, far])).toBeNull();
  expect(mark(wall, [foe])).toBeNull();
  expect(aimMark(open, cam, EYE, [foe], 0, fit, 150, () => true)).toBeNull(); // in smoke you can't see through
  const aside = (x: number, id: number) => { const b = stand(60, id); b.pos.x = x; animate(b, 1 / 60, () => {}); return b; };
  expect(mark(open, [aside(60, 6)])).toBeNull(); expect(mark(open, [aside(8, 8)])).toBeNull(); // 45° and about 7.5° off the crosshair
  const dead = stand(60, 7); dead.alive = false; expect(mark(open, [dead])).toBeNull();
  const at = mark(open, [foe])!; expect(at.y).toBeGreaterThan(foe.head(new THREE.Vector3()).y); // held over the head, for the drop
  // with two in view, only the one nearer the crosshair gets it
  const near = aside(0.5, 9), wide = aside(3, 10); expect(mark(open, [wide, near])!.x).toBeCloseTo(mark(open, [near])!.x, 6); expect(mark(open, [near, wide])!.x).toBeCloseTo(mark(open, [near])!.x, 6);
});
