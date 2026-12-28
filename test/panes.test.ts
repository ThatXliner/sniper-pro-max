import { beforeAll, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground } from "../server/room";
import type { Audio } from "../src/engine/audio";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { kick } from "../src/game/bells";
import { Bullets } from "../src/game/bullets";
import { GUNS, type Settings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Panes, SETTLED, pose } from "../src/game/panes";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { BREAK, TICKS, readUp, type Down, type V } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
import { vending } from "../src/world/parts/drinks";
import { place } from "../src/world/parts/plan";

setDefaultTimeout(60_000);
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), gun = GUNS.find((g) => g.id === "barrett")!, hard = kick(gun);
/** A machine against a wall, facing z+, on a floor. */
const shop = () => { const k = new Kit(); k.slab("concrete", -6, 6, -0.2, 0, -6, 6); vending({ k, side: "z+", at: 0 }, 0, 0, 0xc83a34); return k; };
const open = (k = shop(), heard: string[] = []) => new Panes(k.panes, new Collision(k.soup), null, (cue) => heard.push(cue));
const run = (p: Panes, secs: number) => { for (let i = 0; i < secs * 60; i++) p.update(1 / 60); };
const hit = (p: Panes, x = 0.05, y = 1.24, push = hard) => p.strike(0, V3(x, y, 0.793), V3(0, 0, -push));
const rows = (p: Panes) => p.state.map((s) => [!!s.broken, s.hits, s.dead, s.goods.map((g) => [g.at, ...g.c.toArray().map((v) => Math.round(v * 100) / 100)])]);

test("the glass goes once, and what's hit after that is the cans", () => {
  const heard: string[] = [], p = open(shop(), heard); expect(p.whole(0)).toBe(true); hit(p); run(p, 1); const { broken, shards } = p.state[0]!; hit(p, -0.2); hit(p, 0.3, 1.46); run(p, 1);
  expect(heard.filter((c) => c === "pane_break")).toHaveLength(1); expect(p.state[0]!.broken).toBe(broken); expect(p.state[0]!.shards).toBe(shards); expect(p.state[0]!.goods.filter((g) => g.at !== "still" && g.at !== "rock" && g.at !== "wait").length).toBeGreaterThan(2);
});
test("a round breaks it on its way to the machine, and is stopped there as it always was", () => {
  const k = shop(), p = open(k), marks: THREE.Vector3[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: V3(0, 0, 0) } as unknown as Actor, fx = { impact: (q: THREE.Vector3) => marks.push(q.clone()), whiz() {}, tracer() {}, puff() {}, trail() {} } as unknown as Fx;
  const b = new Bullets(new Collision(k.soup), fx, () => [], () => V3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, panes: { list: k.panes, onPane: (c, d, h) => p.strike(c.i, c.point, d.clone().multiplyScalar(h)) } });
  const fire = (y: number) => { b.fire({ origin: V3(0, y, 5), muzzle: V3(0, y, 5), dir: V3(0, 0, -1), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 20; i++) b.update(1 / 60); };
  fire(0.3); expect(p.whole(0)).toBe(true); fire(1.2); expect(p.whole(0)).toBe(false); expect(p.state[0]!.hits).toBe(1); expect(marks.some((m) => Math.abs(m.z - 0.79) < 0.01 && Math.abs(m.y - 1.2) < 0.01)).toBe(true); expect(p.on(marks.at(-1)!) || marks.length > 2).toBe(true);
});
test("teeth stay in the frame, and the rest ends up lying on the ground in front", () => {
  const p = open(); hit(p); const at = V3(0, 0, 0), q = new THREE.Quaternion(), all = p.state[0]!.shards; expect(all.filter((s) => s.tooth).length).toBeGreaterThan(8); expect(all.length).toBeLessThanOrEqual(164); let down = 0;
  for (const s of all) { const left = pose(s, SETTLED, p.frame(0), at, q); if (s.tooth) expect(at.distanceTo(s.from)).toBe(0); else if (left) { down++; expect(at.y).toBeLessThan(0.01); expect(at.z).toBeGreaterThan(0.79); } } expect(down).toBeGreaterThan(60);
});
test("everything comes to rest, never more than a couple of dozen things move, and nothing goes through the floor", () => {
  const p = open(shop()); for (let i = 0; i < 30; i++) { hit(p, -0.4 + (i % 9) * 0.1, 0.95 + (i % 3) * 0.24); expect(p.busy).toBeLessThanOrEqual(24); run(p, 0.1); } run(p, 12); expect(p.moving).toBe(false); for (const g of p.state[0]!.goods) if (g.at === "down") expect(g.c.y).toBeGreaterThan(0.02);
});
test("enough hits put its light out, and a new match has it whole, lit and full", () => {
  const p = open(), was = rows(p); for (let i = 0; i < 12; i++) { hit(p, (i % 5) * 0.1 - 0.2); run(p, 0.5); } run(p, 2); expect(p.state[0]!.dead).toBe(true); expect(p.state[0]!.level).toBe(0); p.clear(); expect(rows(p)).toEqual(was); expect(p.whole(0)).toBe(true); expect(p.state[0]!.level).toBe(1); expect(p.moving).toBe(false);
});
test("a blast breaks what it can see and leaves the rest", () => {
  const p = open(); p.blast(V3(0, 1, 3), 0.45, 9, () => false); expect(p.whole(0)).toBe(true); p.blast(V3(0, 1, -3), 0.45, 9, () => true); expect(p.whole(0)).toBe(true); p.blast(V3(0, 1, 3), 0.45, 9, () => true); expect(p.whole(0)).toBe(false);
});
test("a pane goes along with whatever it's part of, and faces out on the mirrored half too", () => {
  for (const flip of [false, true]) { const k = new Kit(); place(k, { x: 10, yaw: 1, flip }, () => vending({ k, side: "z+", at: 0 }, 2, 0, 0xc83a34)); const [p] = k.panes, b = p!.drawn.behind.get("drinks")!, v = (a: V) => new THREE.Vector3(...a); expect(k.panes).toHaveLength(1); expect(v(p!.right).cross(v(p!.up)).dot(v(p!.out))).toBeCloseTo(1);
    for (const g of p!.goods) { const mid = V3(0, 0, 0); for (let i = g.from; i < g.to; i++) mid.add(new THREE.Vector3().fromArray(b.pos, i * 3)); expect(mid.divideScalar(g.to - g.from).distanceTo(v(g.at))).toBeLessThan(0.05); } }
});
test("two screens told of the same hits show the same thing, however fast they run", () => {
  const a = open(), b = open(); for (const [x, y] of [[0.05, 1.24], [-0.21, 1.46], [0.3, 1]] as const) { hit(a, x, y); hit(b, x, y); for (let i = 0; i < 60; i++) a.update(1 / 60); for (let i = 0; i < 144; i++) b.update(1 / 144); } run(a, 9); run(b, 9); expect(rows(b)).toEqual(rows(a));
});
test("a clip starts whole before the break, plays it, and one from after it starts broken", async () => {
  const k = shop(), p = open(k), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("lastorders", 7); reel.tape.watch({ panes: p });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); p.update(1 / 60); reel.frame(me, [], false); } }; play(4); hit(p); play(4); hit(p, -0.2); play(4); const now = reel.tape.now;
  const roll = async (from: number, to: number) => read(await unpack(await pack({ map: "lastorders", shape: 7, format: 0, who: "", ...reel.tape.cut(from, to)! }))), whole = await roll(now - 11, now), late = await roll(now - 5, now);
  const strikes = whole.events.filter((e) => e.op === "panes.strike"); expect(strikes).toHaveLength(2); expect(whole.roll.pieces[0]!.start.panes).toBeUndefined(); expect(late.roll.pieces[0]!.start.panes!.length).toBeGreaterThan(1);
  for (const s of [whole, late]) { const q = open(k), first = s.roll.pieces[0]!; let t = first.from; q.load(first.start.panes ?? []); expect(q.whole(0)).toBe(s === whole); for (const e of s.events) if (e.op === "panes.strike") { q.update(e.t - t); t = e.t; q.strike(...(e.args as [number, THREE.Vector3, THREE.Vector3])); } q.update(now - t); run(q, 9); const r = open(k); r.load(p.save()); run(r, 9); expect(rows(q)[0]!.slice(0, 3)).toEqual(rows(r)[0]!.slice(0, 3)); const spots = (x: Panes) => x.state[0]!.goods.map((g) => g.at); expect(spots(q)).toEqual(spots(r)); }
});

// ---- the server
let ground: Ground;
beforeAll(async () => { const def = await loadMap("lastorders"), kit = buildKit(def), collision = new Collision(kit.soup); ground = { def, collision, nav: new Nav(collision, def), soldier: (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, panes: kit.panes }; });
const enter = (room: Room, name: string) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m)); return { g, got, panes: () => got.filter((m) => m.t === "pane") }; };
const off = (i: number, out: number): V => { const s = ground.panes![i]!; return [0, 1, 2].map((n) => s.at[n]! + s.out[n]! * out) as V; }, into = (i: number): V => ground.panes![i]!.out.map((v) => -v * 0.2) as V;
test("the server takes a break from somebody who could have done it, once, and tells everybody else", () => {
  const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), stand = (i: number, out: number) => { const p = off(i, out); room.hear(a.g, { t: "spawn", p: [p[0], p[1] - 1.6, p[2]] }); }, claim = (i: number, p = off(i, 0), d = into(i)) => room.hear(a.g, { t: "pane", i, p, d });
  claim(4); expect(b.panes()).toEqual([]); stand(4, 30); claim(4); expect(b.panes()).toEqual([]);
  room.hear(a.g, { t: "shot", o: off(4, 30), d: into(4).map((v) => -v) as V, speed: 900, w: gun.id, left: 5, drop: 0, quiet: false }); claim(4); expect(b.panes()).toEqual([]);
  room.hear(a.g, { t: "shot", o: off(4, 30), d: into(4), speed: 900, w: gun.id, left: 5, drop: 0, quiet: false }); claim(4, off(4, 1)); for (const i of [99, 1.5, -1]) claim(i, off(4, 0), into(4)); expect(b.panes()).toEqual([]);
  claim(4); claim(4); expect(b.panes()).toHaveLength(1); expect(b.panes()[0]).toMatchObject({ i: 4 }); expect(a.panes()).toEqual([]);
  stand(3, 2); claim(3); expect(b.panes()).toHaveLength(2);
  const late = enter(room, "c"), hi = late.got.find((m) => m.t === "welcome")!; expect(hi.panes.map(([i]) => i)).toEqual([4, 3]);
});
test("nobody can break more than a few in a second, and a new round has them all back", () => {
  const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"); for (let i = 0; i < 10; i++) { const p = off(i, 2); room.hear(a.g, { t: "spawn", p: [p[0], p[1] - 1.6, p[2]] }); room.hear(a.g, { t: "pane", i, p: off(i, 0), d: into(i) }); } expect(b.panes()).toHaveLength(6);
  room.score = [49, 0]; (room as unknown as { rest: number }).rest = BREAK; for (let i = 0; i < (BREAK + 1) * TICKS; i++) room.tick(1 / TICKS); const p = off(0, 2); room.hear(a.g, { t: "spawn", p: [p[0], p[1] - 1.6, p[2]] }); room.hear(a.g, { t: "pane", i: 0, p: off(0, 0), d: into(0) }); expect(b.panes().filter((m) => m.i === 0)).toHaveLength(2);
});
test("only a whole message is read", () => { expect(readUp(JSON.stringify({ t: "pane", i: 1, p: [0, 1, 2], d: [0, 0, 1] }))).not.toBeNull(); for (const m of [{ i: "1", p: [0, 1, 2], d: [0, 0, 1] }, { i: 1, p: [0, 1], d: [0, 0, 1] }, { i: 1, p: [0, 1, 2] }, { i: 1, p: [0, 1, null], d: [0, 0, 1] }]) expect(readUp(JSON.stringify({ t: "pane", ...m }))).toBeNull(); });
