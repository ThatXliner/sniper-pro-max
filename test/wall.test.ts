import { afterAll, beforeAll, beforeEach, expect, mock, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground } from "../server/room";
import type { Pipeline } from "../src/engine/pipeline";
import { Collision, newContact } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets, needed } from "../src/game/bullets";
import { characterOf } from "../src/game/characters";
import { NADES, blastAt, harm, loadSettings, toolOf, weaponOf } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { step } from "../src/game/lob";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import type { Rig } from "../src/game/rig";
import { Tape, read } from "../src/game/tape";
import { WALL, Walls, plan, spot, type Chip } from "../src/game/wall";
import { TICKS, readUp, type Down } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
const models = { ...(await import("../src/game/models")) }; mock.module("../src/game/models", () => ({ loadGear: async () => ({ nade: () => new THREE.Object3D() }) }));
afterAll(() => { mock.module("../src/game/models", () => models); }); // it would stay for every test after these
const { Gadgets } = await import("../src/game/gadgets");

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), fx = { puff() {}, emit() {}, impact() {}, trail() {}, peck() {}, bead() {}, roll() {} } as unknown as Fx, pipe = { room: new Float32Array(400), smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline;
// open ground, a house wall at z = -30, a ledge to the east that drops away, and a low roof to the west
const k = new Kit(); k.slab("cobble", -60, 20, -1, 0, -60, 60); k.slab("cobble", -10, 10, 0, 6, -31, -30); k.slab("cobble", -40, -30, 2, 2.2, -5, 5);
const map = new Collision(k.soup); let world: Collision, walls: Walls, broke: [number, string][];
beforeEach(() => { world = map.apart(); broke = []; walls = new Walls(world, (_, i, __, why) => broke.push([i, why])); });
const tick = (s: number, each: () => void = () => {}) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) { walls.update(1 / 60); each(); } };
/** A wall across the way somebody at the origin looking down -z sees it, ten metres off. */
const up = () => { const w = walls.raise("1:1", v(0, 0, -10), 0)!; tick(WALL.rise + 0.05); return w; };
const pad = (...held: string[]) => { const down = new Set(held); return { down, hit: new Set<string>(), take: () => false, axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) }; };
const rifle = (id: string) => weaponOf(id)!, me = { id: 1, human: true, team: 0, alive: true, pos: v(0, 0, 0) } as unknown as Actor;
const shoot = (gun = rifle("awp"), o = v(0, 1.5, 0), d = v(0, 0, -1)) => {
  const chips: Chip[] = [], b = new Bullets(world, fx, () => [], () => v(0, -99, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, onBlock: (blk, damage) => { const c = walls.hurt(blk, damage); if (c) chips.push(c); } });
  let far = 0; b.fire({ origin: o, muzzle: o, dir: d, speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0, thrown: undefined }); for (let i = 0; i < 30 && b.count; i++) b.update(1 / 60); far = b.count; return { chips, flying: far };
};

test("it stands eight metres wide and three tall across your view, a part at a time", () => {
  const w = up(); expect(w.parts.filter((q) => q).length).toBe(WALL.parts); expect(WALL.parts * WALL.wide * 2).toBe(8);
  for (const x of [-3.9, -2, 0, 2, 3.9]) expect(world.cast(v(x, 1.5, 0), v(0, 0, -1), 50)!.distance).toBeCloseTo(10 - WALL.deep, 2);
  expect(world.cast(v(4.2, 1.5, 0), v(0, 0, -1), 50)!.distance).toBeCloseTo(30, 1); expect(world.cast(v(0, 2.9, 0), v(0, 0, -1), 50)!.block).toBeDefined(); expect(world.cast(v(0, 3.1, 0), v(0, 0, -1), 50)!.block).toBeUndefined();
});
test("turned, it still faces whoever raised it", () => { walls.raise("1:1", v(-20, 0, 0), Math.PI / 2); tick(WALL.rise + 0.1); expect(world.cast(v(0, 1, 3.5), v(-1, 0, 0), 50)!.distance).toBeCloseTo(20 - WALL.deep, 2); expect(world.cast(v(0, 1, 4.5), v(-1, 0, 0), 50)).toBeNull(); });
test("it slams up middle first, and can only be shot and seen over for that moment", () => { const w = walls.raise("1:1", v(0, 0, -10), 0)!; expect(w.parts[0]!.block.tall).toBeLessThan(0.1); expect(world.clear(v(0, 1.7, 0), v(0, 1.7, -20))).toBe(true); tick(0.1); expect(w.parts[1]!.block.tall).toBeGreaterThan(w.parts[0]!.block.tall + 0.5); tick(WALL.rise - 0.1); expect(world.clear(v(0, 1.7, 0), v(0, 1.7, -20))).toBe(false); expect(w.parts.map((q) => q!.block.tall)).toEqual(Array(WALL.parts).fill(WALL.tall)); expect(WALL.rise).toBeLessThan(1); });
test("anyone planning a way through hears about it again once it's tall enough to stop them", () => { walls.raise("1:1", v(0, 0, -10), 0); const told = world.stirred; tick(WALL.rise); expect(world.stirred).toBe(told + 1); expect(world.clear(v(0, 0.9, 0), v(0, 0.9, -20))).toBe(false); });
test("nobody sees through it, from either side, and the map alone never knew it was there", () => {
  const a = v(0, 1.6, 0), b = v(0, 1.6, -20); expect(world.clear(a, b)).toBe(true); up(); expect(world.clear(a, b)).toBe(false); expect(world.clear(b, a)).toBe(false); expect(world.clear(a, v(0, 5, -20))).toBe(true); expect(world.bare.clear(a, b)).toBe(true); expect(map.clear(a, b)).toBe(true);
});
test("you can't walk through it, round the end is fine, and it gives way when it melts", () => {
  up(); const walk = (x: number, secs: number) => { const p = new Player(world); p.spawn(v(x, 0, -4), 0); for (let t = 0; t < secs; t += 1 / 60) p.update(1 / 60, pad("forward") as never, 0, 1); return p.pos.z; };
  expect(walk(0, 3)).toBeGreaterThan(-10 + WALL.deep); expect(walk(2.5, 3)).toBeGreaterThan(-10 + WALL.deep); expect(walk(6, 3)).toBeLessThan(-12); tick(WALL.life); expect(walk(0, 3)).toBeLessThan(-12);
});
test("one that comes up under you lifts you onto it", () => {
  const p = new Player(world); p.spawn(v(-1, 0, -10), 0); walls.raise("1:1", v(0, 0, -10), 0);
  tick(WALL.rise + 0.5, () => p.update(1 / 60, pad() as never, 0, 1)); expect(p.pos.y).toBeCloseTo(WALL.tall, 1); expect(p.grounded).toBe(true);
});
test("its top is wide enough to stand on off the middle and walk along", () => {
  const p = new Player(world); p.spawn(v(-1, 0, -10 + 0.4), 0); walls.raise("1:1", v(0, 0, -10), 0);
  tick(WALL.rise + 0.5, () => p.update(1 / 60, pad() as never, 0, 1)); expect(p.pos.y).toBeCloseTo(WALL.tall, 1);
  tick(0.6, () => p.update(1 / 60, pad("right") as never, 0, 1)); expect(p.pos.x).toBeGreaterThan(0.5); expect(p.pos.y).toBeCloseTo(WALL.tall, 1); expect(p.grounded).toBe(true);
});
test("a body pressed against its side is pushed straight back out", () => { up(); const p = v(0, 0, -10 + WALL.deep + 0.1), c = world.capsule(p, 0.35, 1.78, newContact()); expect(c.wall).toBe(true); expect(c.wallN.z).toBeCloseTo(1, 3); expect(p.z).toBeCloseTo(-10 + WALL.deep + 0.35, 3); });
test("rounds stop on it, however much the gun goes through", () => {
  up(); for (const id of ["barrett", "awp", "ak47"]) { const s = shoot(rifle(id)); expect(s.flying).toBe(0); expect(s.chips.length).toBe(1); } expect(needed(world, v(0, 1.5, 0), v(0, 1.5, -20), rifle("barrett"))).toBeGreaterThan(rifle("barrett").power * 10);
});
test("enough fire takes one part down and leaves the rest standing", () => {
  const w = up(), gun = rifle("intervention"), shots = Math.ceil(WALL.hp / harm(gun, "torso", 10)); for (let i = 0; i < shots - 1; i++) shoot(gun, v(1, 1.5, 0)); expect(broke).toEqual([]); expect(shoot(gun, v(1, 1.5, 0)).chips[0]).toMatchObject({ key: "1:1", i: 2 });
  expect(broke).toEqual([[2, "shot"]]); expect(w.parts.map((q) => !!q)).toEqual([true, true, false, true]); expect(walls.gone(w)).toBe(4); expect(shoot(gun, v(1, 1.5, 0)).flying).toBe(0); expect(world.clear(v(1, 1.5, 0), v(1, 1.5, -20))).toBe(true); expect(world.clear(v(-1, 1.5, 0), v(-1, 1.5, -20))).toBe(false);
});
test("a shotgun's pellets all count, and a BB hardly does", () => { up(); const pump = shoot(rifle("r870")); expect(pump.chips.length).toBeGreaterThan(5); expect(shoot(rifle("bb")).chips.reduce((n, c) => n + c.damage, 0)).toBeLessThan(20); });
test("a frag beside it takes a bite out of the nearest parts only", () => { const w = up(), hit = walls.blast(v(-3, 0.3, -9), (m) => blastAt(NADES.frag, m)); expect(hit.map((c) => c.i)).toContain(0); expect(hit.find((c) => c.i === 0)!.damage).toBeGreaterThan(hit.find((c) => c.i === 3)?.damage ?? 0); expect(w.parts[0]!.hp).toBeLessThan(WALL.hp); });
test("grenades bounce off it", () => { up(); const pos = v(0, 1.5, -5), vel = v(0, 2, -14); let hit = false; for (let i = 0; i < 90 && !hit; i++) hit = !!step(world, pos, vel, 1 / 90)?.block; expect(hit).toBe(true); expect(vel.z).toBeGreaterThan(0); expect(pos.z).toBeGreaterThan(-10); });
test("it melts after ten seconds, all at once, and leaves nothing behind", () => { up(); tick(WALL.life - WALL.rise - 0.2); expect(world.blocks.length).toBe(WALL.parts); tick(0.3); expect(world.blocks.length).toBe(0); expect(walls.list.length).toBe(0); expect(broke.map((b) => b[1])).toEqual(["time", "time", "time", "time"]); expect(characterOf("wall").lasts).toBe(WALL.life); });
test("a part has nothing to stand on over a drop, behind a corner or under a low roof", () => {
  expect(plan(map, v(18.5, 0, 0), Math.PI / 2)).not.toBeNull(); expect(plan(map, v(18.5, 0, 0), 0)!.parts.map((q) => !!q)).toEqual([true, true, true, false]); expect(plan(map, v(40, 0, 0), 0)).toBeNull();
  expect(plan(map, v(0, 0, -27.5), Math.PI / 2)!.parts.map((q) => !!q)).toEqual([true, true, true, false]); const low = plan(map, v(-29, 0, 0), 0)!.parts.map((q) => q?.tall ?? 0); expect(low[3]).toBe(WALL.tall); expect(low[0]).toBeCloseTo(2, 1);
});
test("where you look is where it goes: the ground, the foot of a house, or under the end of your reach", () => {
  const eye = v(0, 1.62, 0), at = (pitch: number, yaw = 0) => spot(map, eye, v(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)));
  expect(at(-0.2)!.z).toBeCloseTo(-1.62 / Math.tan(0.2), 1); expect(at(0)!.z).toBeCloseTo(-WALL.reach, 1); expect(at(0)!.y).toBeCloseTo(0, 2); const eye2 = v(0, 1.62, -23); expect(spot(map, eye2, v(0, 0.1, -1).normalize())!.z).toBeCloseTo(-30 + WALL.deep + 0.1, 1); expect(spot(map, v(15, 1.62, 0), v(1, 0, 0))).toBeNull();
});
test("somebody who joins late gets the wall as it stands", () => { const w = up(); for (let i = 0; i < Math.ceil(WALL.hp / harm(rifle("intervention"), "torso", 10)); i++) shoot(rifle("intervention"), v(3, 1.5, 0)); tick(2); const there = map.apart(), late = new Walls(there), copy = late.raise(w.key, w.plan.at, w.plan.yaw, w.t, walls.gone(w))!; expect(copy.parts.map((q) => !!q)).toEqual([true, true, true, false]); expect(copy.parts[0]!.block.tall).toBe(WALL.tall); for (let t = 0; t < WALL.life - w.t + 0.05; t += 1 / 60) late.update(1 / 60); expect(there.blocks.length).toBe(0); });

test("Shift looks where the wall should go, lets go, and waits for it to melt before the next one comes back", () => {
  const p = new Player(world); p.spawn(v(0, 0, 0), 0); p.pitch = -0.2; const g = new Gadgets(world, pipe, fx, "wall"), said: string[] = [], told: number[] = []; g.onEvent = (e) => said.push(e); g.onWall = (n) => told.push(n); const wait = (s: number) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) g.update(1 / 60, p, v(0, 0, 0)); }, who = characterOf("wall");
  g.useTool(p); wait(0.1); expect(g.busy).toBe(true); expect(g.goal!.z).toBeCloseTo(-1.62 / Math.tan(0.2), 0); expect(world.blocks.length).toBe(0); g.useTool(p); expect(g.mark).toBeNull(); expect(g.tool.n).toBe(who.carry);
  g.useTool(p); /* off the edge of the map */ p.pos.x = 15; p.yaw = -Math.PI / 2; p.pitch = 0; wait(0.1); expect(g.goal).toBeNull(); g.go(p); expect(said.at(-1)).toBe("miss"); p.pos.x = 0; p.yaw = 0; expect(g.mark).toBeNull(); expect(g.tool.n).toBe(who.carry); g.useTool(p); p.pitch = -0.2; wait(0.1); g.go(p); expect(said.at(-1)).toBe("wall"); expect(told).toEqual([1]); expect(g.mark).toBeNull(); expect(g.tool.n).toBe(who.carry - 1); expect(world.blocks.length).toBe(WALL.parts);
  wait(WALL.rise); expect(world.clear(p.eyePos(), v(0, 1.6, -25))).toBe(false); g.useTool(p); expect(said.at(-1)).toBe("empty"); wait(WALL.life + who.refill - WALL.rise - 0.5); expect(g.tool.n).toBe(who.carry - 1); wait(1); expect(g.tool.n).toBe(who.carry); expect(world.blocks.length).toBe(0);
  g.useTool(p); wait(0.1); g.go(p); g.still(); expect(world.blocks.length).toBe(0);
});
test("anybody who picked the dash still has Shift", () => {
  expect(toolOf("shift")).toBe("wall"); expect(toolOf("wall")).toBe("wall"); expect(toolOf("teleporter")).toBeNull(); const was = globalThis.localStorage, saved = (tool: string) => { globalThis.localStorage = { getItem: () => JSON.stringify({ tool }) } as unknown as Storage; try { return loadSettings().tool; } finally { globalThis.localStorage = was; } };
  expect(saved("shift")).toBe("wall"); expect(saved("blink")).toBe("blink"); expect(saved("gone")).toBe("grapple");
});
test("a clip keeps the walls that were up when it starts, the ones raised in it, and the parts shot down", () => {
  const tape = new Tape(() => []), g = { wall() {} }, frame = () => tape.frame({} as never), play = (s: number) => { for (let t = 0; t < s - 1e-6; t += 0.05) { tape.tick(0.05); frame(); } }; tape.begin(); tape.watch({ gadgets: g }); play(2.02);
  g.wall.call(g, ...([v(1, 0, 2), 0.5, "7:1"] as unknown as [])); play(0.5); tape.note("crack", "7:1", 2); play(3); g.wall.call(g, ...([v(5, 0, 5), 1, "7:2"] as unknown as [])); play(1);
  const whole = read({ map: "", shape: 0, format: 0, who: "", ...tape.cut(0, 9)! }).walls; expect(whole.map((w) => [w.key, Math.floor(w.at * 2) / 2, w.gone, w.cracks.map((c) => c.i)])).toEqual([["7:1", 2, 0, [2]], ["7:2", 5.5, 0, []]]);
  const late = read({ map: "", shape: 0, format: 0, who: "", ...tape.cut(6.6, 9)! }).walls; expect(late[0]).toMatchObject({ key: "7:1", gone: 4, yaw: 0.5 }); expect(late[0]!.at).toBeCloseTo(2, 0); expect(late[0]!.p.z).toBe(2);
});
test("a clip knows whose clothes each body had on, from before it starts and as they change", () => {
  const rigs = [{}, {}, {}] as Rig[], tape = new Tape(() => rigs), play = (s: number) => { for (let t = 0; t < s - 1e-6; t += 0.05) { tape.tick(0.05); tape.frame({} as never); } }, worn = (from: number, rig: number, t: number) => { const all = read({ map: "", shape: 0, format: 0, who: "", ...tape.cut(from, 9)! }).suits.get(rig); return all?.findLast((x) => x.t <= t)?.w ?? "plain"; };
  tape.begin(); tape.suit(rigs[1]!, "grapple"); play(4); tape.suit(rigs[1]!, "pulse"); tape.suit(rigs[2]!, "blink"); play(2); tape.suit(rigs[2]!, "plain"); play(3);
  expect([worn(0, 0, 1), worn(0, 1, 1), worn(0, 1, 5), worn(0, 2, 1), worn(0, 2, 5), worn(0, 2, 8)]).toEqual(["plain", "grapple", "pulse", "plain", "blink", "plain"]); expect([worn(6.5, 1, 7), worn(6.5, 2, 7)]).toEqual(["pulse", "plain"]);
});

let ground: Ground;
beforeAll(async () => { const def = await loadMap("souk"), collision = new Collision(buildKit(def).soup), soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; ground = { def, collision, nav: new Nav(collision, def), soldier }; });
test("a live room puts the wall up for everyone, wears it down on anyone's word and keeps it out of the next room", () => {
  const enter = (room: Room, name: string) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m)); return { g, got, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t) }; }, run = (room: Room, s: number) => { for (let i = 0; i < s * TICKS; i++) room.tick(1 / TICKS); };
  const room = new Room("a", ground), other = new Room("b", ground), a = enter(room, "a"), b = enter(room, "b"), sp = ground.def.spawns[0][0]!, at: [number, number, number] = [sp[0], sp[1], sp[2] + 1], say = (m: object) => room.hear(a.g, readUp(JSON.stringify(m))!);
  say({ t: "wall", n: 1, p: at, yaw: 0.25 }); expect(b.last("wall")).toBeUndefined(); room.hear(a.g, { t: "spawn", p: sp }); say({ t: "wall", n: 1, p: [at[0], at[1], at[2] + 90], yaw: 0 }); expect(b.last("wall")).toBeUndefined();
  say({ t: "wall", n: 1, p: at, yaw: 0.25 }); expect(b.last("wall")).toEqual({ t: "wall", id: a.g.id, n: 1, p: at, yaw: 0.25 }); expect(a.last("wall")).toBeUndefined(); say({ t: "wall", n: 2, p: at, yaw: 0.25 }); expect(b.got.filter((m) => m.t === "wall").length).toBe(1);
  const key = `${a.g.id}:1`, standing = () => enter(room, "late").last("welcome")!.walls; run(room, 1); expect(standing()[0]!.slice(0, 5)).toEqual([key, ...at, 0.25]); expect(standing()[0]![6]).toBe(0); expect(enter(other, "x").last("welcome")!.walls).toEqual([]); expect(ground.collision.blocks.length).toBe(0);
  say({ t: "chip", key, i: 1, damage: 250.4 }); expect(b.last("chip")).toEqual({ t: "chip", key, i: 1, damage: 250 }); say({ t: "chip", key, i: 1, damage: 9999 }); expect(b.last("chip")!.damage).toBe(WALL.hp); expect(standing()[0]![6]).toBe(2); say({ t: "chip", key, i: 1, damage: 50 }); say({ t: "chip", key: "nope", i: 0, damage: 50 }); expect(b.got.filter((m) => m.t === "chip").length).toBe(2);
  run(room, WALL.life); expect(standing()).toEqual([]);
  // from a roof, the street below is still in reach
  room.hear(a.g, { t: "spawn", p: [at[0], at[1] + 11, at[2] + 9] }); a.g.alive = true; a.g.pos.set(at[0], at[1] + 11, at[2] + 9); say({ t: "wall", n: 3, p: at, yaw: 0 }); expect(b.last("wall")!.n).toBe(3);
});
