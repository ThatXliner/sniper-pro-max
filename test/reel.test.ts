import { readFileSync } from "node:fs";
import { expect, test } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import { keysFrom } from "../src/engine/keys";
import { put, rollOf, shelf } from "../src/engine/shelf";
import { Collision } from "../src/engine/world";
import type { Bot } from "../src/game/bots";
import type { Settings } from "../src/game/config";
import { Film, frames } from "../src/game/director";
import { Player } from "../src/game/player";
import { BACK, LONGEST_TAKE, Reel, type Cut } from "../src/game/reel";
import { JOINTS, type Rig } from "../src/game/rig";
import { FLAG, FORMAT, MOVES, between, pack, read, unpack, type Me } from "../src/game/tape";
import { MAPS, buildKit } from "../src/world/build";

const V = THREE.Vector3, at = (x = 0, y = 0, z = 0, o: Partial<Me> = {}) => new Proxy({ x, y, z, cx: x, cy: y + 1.6, cz: z, tall: 1.78, fov: 60, flags: FLAG.alive, clear: 1, ...o } as Me, { get: (m, k) => (m as unknown as Record<string | symbol, number>)[k] ?? 0 });
/** A reel with a match on, and a way to let time pass in it. */
function match(o: Partial<Settings> = {}, where: (t: number) => Me = (t) => at(t * 5), bots: Bot[] = []) {
  const audio = {} as Audio, said: string[] = [], reel = new Reel(audio, { clips: true, tool: "none", name: "", ...o } as Settings, () => bots.map((b) => b.rig)); reel.onSay = (t) => said.push(t); reel.begin("souk", 7); let t = 0;
  return { reel, said, audio, play: (secs: number, each: (t: number) => void = () => {}, fps = 60) => { for (let i = 0; i < Math.round(secs * fps); i++) { t += 1 / fps; reel.tick(1 / fps); each(t); reel.frame(where(t), bots, false); } } };
}
const long = (c: Cut | undefined) => c!.to - c!.from;

// ---- recording by hand
test("the record key starts and stops, and keeps exactly what was in between", () => { const { reel, said, play } = match(); play(3); reel.record(); expect(reel.taking).toBe(0); play(12); expect(reel.taking).toBeCloseTo(12, 1); reel.record(); expect(reel.taking).toBeNull(); expect(reel.takes).toHaveLength(1); expect(long(reel.takes[0])).toBeCloseTo(12, 1); expect(reel.takes[0]!.mine).toBe(true); expect(said.at(-1)).toContain("Highlights"); });
test("a recording longer than the game remembers by itself keeps its beginning", () => { const { reel, play } = match(); play(5); reel.record(); play(75); reel.record(); const s = read(reel.takes[0]!.roll); expect(s.me[0]!.t).toBeLessThanOrEqual(reel.takes[0]!.from); expect(long(reel.takes[0])).toBeCloseTo(75, 1); expect(s.me.length).toBeGreaterThan(75 * 60); });
test("a recording stops by itself at the longest there is, says so, and is kept", () => { const { reel, said, play } = match(); reel.record(); play(LONGEST_TAKE + 5); expect(reel.taking).toBeNull(); expect(reel.takes).toHaveLength(1); expect(long(reel.takes[0])).toBeCloseTo(LONGEST_TAKE, 0); expect(said.at(-1)).toContain("2 minutes"); });
test("dying doesn't stop a recording", () => { const { reel, play } = match({}, (t) => at(t, 0, 0, { flags: t > 4 && t < 8 ? 0 : FLAG.alive })); reel.record(); play(12); reel.record(); const { me } = read(reel.takes[0]!.roll); expect(long(reel.takes[0])).toBeCloseTo(12, 1); expect(me.some((m) => !(m.flags & FLAG.alive))).toBe(true); expect(me.at(-1)!.flags & FLAG.alive).toBeTruthy(); });
test("leaving in the middle of a recording keeps what there was", () => { const { reel, play } = match(); reel.record(); play(6); reel.leave(); expect(reel.taking).toBeNull(); expect(reel.takes).toHaveLength(1); expect(long(reel.takes[0])).toBeCloseTo(6, 1); });
test("a pause doesn't end a recording, but a live match going on without you does", () => { const a = match(); a.reel.record(); a.play(4); a.reel.rest(false); a.reel.carryOn(false); a.play(4); a.reel.record(); expect(a.reel.takes).toHaveLength(1); expect(long(a.reel.takes[0])).toBeCloseTo(8, 1); const b = match(); b.reel.record(); b.play(4); b.reel.rest(true); expect(b.reel.takes).toHaveLength(1); expect(b.reel.taking).toBeNull(); });
test("the other key keeps the last 20 seconds, or as many as there are", () => { const { reel, said, play } = match(); play(7); reel.keep(); expect(long(reel.takes[0])).toBeCloseTo(7, 0); expect(said.at(-1)).toContain("7 seconds"); play(60); reel.keep(); expect(long(reel.takes[1])).toBeCloseTo(BACK, 1); });
test("both keys work with the game's own picks turned off, and with nobody shot", () => { const { reel, play } = match({ clips: false }); play(25, (t) => { if (Math.abs(t - 10) < 0.005) for (let i = 0; i < 5; i++) reel.hop(true); }); reel.keep(); play(10); expect(reel.clips).toHaveLength(0); expect(reel.takes).toHaveLength(1); });
test("K records and L keeps, unless you gave those keys to something else", () => { expect(keysFrom({}).record).toEqual(["KeyK"]); expect(keysFrom({}).keep).toEqual(["KeyL"]); const mine = keysFrom({ jump: ["KeyK"] }); expect(mine.jump).toEqual(["KeyK"]); expect(mine.record).toEqual([]); });

// ---- the tape
test("what comes back out of a file is what went in", async () => {
  const j = Object.fromEntries(JOINTS.map((n, i) => [n, new V(i, i / 3, -i)])), rig = { root: { visible: true }, falling: true, j, gun: { position: new V(1, 2, 3), quaternion: new THREE.Quaternion(0, 0.6, 0, 0.8) } } as unknown as Rig, bot = { rig, life: 1, alive: true, pos: new V(10, 1, -4), vel: new V(3, 0, 0), yaw: 3, pitch: 0.1, phase: 0.5, crouch: 0, aim: 1, recoil: 0, air: 0, flinch: 0 } as unknown as Bot;
  const { reel, audio, play } = match({ name: "Ana" }, (t) => at(Math.sin(t) * 9, t, 3), [bot]); reel.tape.arm(rig, { id: "awp", parts: {}, paint: 2 }); play(4, (t) => { bot.pos.x = 10 + t; if (t > 3) bot.alive = false; if (Math.abs(t - 2) < 0.005) audio.ear!({ pick: "shot_awp", gain: 1.5, rate: 1, delay: 0, muffle: 0, ui: false, at: new V(4, 5, 6) }); }); reel.keep();
  const roll = reel.takes[0]!.roll, a = read(roll), b = read(await unpack(await pack(roll))); expect(b.me).toEqual(a.me); expect(b.events).toEqual(a.events); expect([...b.bodies]).toEqual([...a.bodies]); expect([...b.falls]).toEqual([...a.falls]); expect(b.roll.who).toBe("Ana");
  expect(between(b.me, 2.5).x).toBeCloseTo(Math.sin(2.5) * 9, 2); expect(between(b.me, 2.5).y).toBeCloseTo(2.5, 2); const heard = b.events.find((e) => e.op === "sound")!; expect(heard.t).toBeCloseTo(2, 1); expect(heard.args[0]).toBe("shot_awp"); expect((heard.args[8] as THREE.Vector3).toArray()).toEqual([4, 5, 6]);
  const seen = b.bodies.get(0)!, died = seen.find((r) => !r.state)!; expect(died.t).toBeCloseTo(3, 1); expect(seen[0]!.x).toBeCloseTo(10, 1); expect(b.falls.get(0)![0]!.j[4]!.x).toBeCloseTo(4, 2); expect(b.arms.get(0)!.at(-1)!.w).toContain("awp");
});
test("a quiet twenty seconds is well under a quarter of a megabyte, and memory stops growing", async () => { const { reel, play } = match({}, (t) => at(Math.sin(t) * 9, 0, Math.cos(t) * 9, { yaw: t })); play(60); const was = reel.cost.buffer; play(60); expect(reel.cost.buffer).toBeLessThan(was * 1.05); expect(reel.cost.buffer).toBeLessThan(3e6); reel.keep(); expect((await pack(reel.takes[0]!.roll)).length).toBeLessThan(250_000); });
test("nothing slides you across the map when you're put somewhere else at once", () => { const { reel, play } = match({}, (t) => at(t < 3 ? 0 : 80)); play(6); reel.keep(); const { me } = read(reel.takes[0]!.roll); for (let t = 2.5; t < 3.5; t += 0.003) expect([0, 80]).toContain(between(me, t).x); });

test("slow motion plays back at the speed it happened, and takes no more room", () => { const run = (step: number) => { const audio = {} as Audio, reel = new Reel(audio, { clips: true, name: "" } as Settings, () => []); reel.begin("souk", 7); let t = 0; for (; t < 10; t += step) { reel.tick(step); reel.frame(at(t * 5), [], false); } reel.keep(); return reel.takes[0]!; }, a = run(1 / 60), b = run(0.3 / 60); expect(long(b)).toBeCloseTo(long(a), 1); for (const c of [a, b]) expect(between(read(c.roll).me, 6).x).toBeCloseTo(30, 0); expect(read(b.roll).me.length).toBeLessThan(10 * 131); });
test("a gun or a character you change in the middle changes in the clip, even while paused", () => { const { reel, play } = match(); reel.tape.carry({ knife: "a" }); reel.tape.wear("rush"); play(3); reel.tape.carry({ knife: "b" }); play(3); reel.rest(false); reel.tape.wear("blink"); reel.tape.carry({ knife: "c" }); reel.carryOn(false); play(3); reel.keep(); const s = read(reel.takes[0]!.roll); expect(s.holds.map((h) => h.w).filter(Boolean).map((w) => JSON.parse(w).knife)).toEqual(["a", "b", "c"]); expect(s.wears.map((h) => h.w).filter(Boolean)).toEqual(["rush", "blink"]); expect(s.holds.at(-1)!.t).toBeCloseTo(6, 1); });
test("a sandbox keeps what you record and picks nothing by itself", () => { const { reel, play } = match(); reel.begin("souk", 7, false); play(20, (t) => { if (Math.abs(t - 5) < 0.005) for (let i = 0; i < 6; i++) reel.hop(true); }); reel.record(); play(5); reel.record(); reel.leave(); expect(reel.clips).toHaveLength(0); expect(reel.best).toHaveLength(1); });

// ---- the shelf
/** As much of IndexedDB as the shelf uses, which runs out after `quota` bytes. */
function disk(quota = Infinity) {
  const rows = new Map<string, { id: string; bytes: number }>(), later = <T>(f: () => T) => { const r = { onsuccess: () => {}, onerror: () => {}, result: undefined as T, error: null as unknown }; queueMicrotask(() => { try { r.result = f(); r.onsuccess(); } catch (e) { r.error = e; r.onerror(); } }); return r; };
  const store = { getAll: () => later(() => [...rows.values()]), delete: (id: string) => later(() => void rows.delete(id)), put: (k: { id: string; bytes: number }) => { const t = store.transaction; queueMicrotask(() => { if ([...rows.values()].reduce((n, q) => n + (q.id === k.id ? 0 : q.bytes), k.bytes) > limit.at) { t.error = limit.why; t.onabort(); } else { rows.set(k.id, k); t.oncomplete(); } }); }, transaction: { oncomplete: () => {}, onabort: () => {}, error: null as unknown } }, limit = { at: quota, why: new DOMException("full", "QuotaExceededError") };
  Object.assign(globalThis, { indexedDB: { open: () => later(() => ({ transaction: () => ({ objectStore: () => store }) })) } }); return { rows, limit };
}
const { rows, limit } = disk(), some = (id: string, worth: number, mine: boolean, o: object = {}): Cut => { const { reel, play } = match(); play(3); reel.keep(); const c = reel.takes[0]!; return { ...c, id, worth, mine, ...o }; }, names = async () => (await shelf()).map((k) => k.id);
test("your own recordings stay when the shelf is full, and it says so when they can't all fit", async () => {
  rows.clear(); expect(await put(some("mine", 0, true))).toBe(true); const each = [...rows.values()][0]!.bytes, room = each * 2.5; await put(some("great", 300, false), room); await put(some("good", 90, false), room); expect(await names()).toEqual(["mine", "great"]); expect(await put(some("mine2", 0, true), room)).toBe(true); expect((await names()).sort()).toEqual(["mine", "mine2"]); expect(await put(some("mine3", 0, true), room)).toBe(false); expect((await names()).sort()).toEqual(["mine", "mine2"]);
});
test("a browser with less room than that still never costs you a recording", async () => { rows.clear(); limit.at = Infinity; await put(some("mine", 0, true)); await put(some("weak", 40, false)); const { bytes } = [...rows.values()][0]!; limit.at = bytes * 2.2; expect(await put(some("mine2", 0, true))).toBe(true); expect((await names()).sort()).toEqual(["mine", "mine2"]); expect(await put(some("mine3", 0, true))).toBe(false); expect((await names()).sort()).toEqual(["mine", "mine2"]); limit.at = Infinity; });
test("a clip from an older version of the game is cleared away instead of shown", async () => { rows.clear(); await put(some("fine", 50, false)); const old = some("old", 90, true); old.roll = { ...old.roll, format: FORMAT + 1 }; await put(old); await put(some("lost", 60, false, { map: "atlantis" })); expect(await names()).toEqual(["fine"]); expect(rows.size).toBe(1); expect((await rollOf((await shelf())[0]!)).map).toBe("souk"); });

// ---- the camera
const film: { kit: object; pilot?: (...a: unknown[]) => { step(): { yaw: number; pitch: number } } } = { kit: { V, rand: (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } } }; new Function("film", readFileSync(new URL("../tools/film/pilot.js", import.meta.url), "utf8"))(film);
/** Half a minute of slides, hops and wall jumps through a map, by the pilot the trailer uses. */
function run(W: Collision, start: THREE.Vector3, seed: number, secs: number) {
  const p = new Player(W), down = new Set<string>(), hit = new Set<string>(), io = { down, press: (a: string) => { down.add(a); hit.add(a); }, release: (a: string) => down.delete(a), take: (a: string) => hit.delete(a), axis: (a: string, b: string) => +down.has(b) - +down.has(a) }, me: Me[] = []; p.legs = "flow"; p.tireless = true; p.spawn(start, seed); for (let k = 0; k < 40; k++) p.update(1 / 60, null, 0, 1); const P = film.pilot!(p, W, io, { seed, yaw: p.yaw });
  for (let i = 0; i < secs * 60; i++) { const l = P.step(); p.yaw = l.yaw; p.pitch = l.pitch; p.update(1 / 60, io as never, 0, 1); hit.clear(); me.push(at(p.pos.x, p.pos.y, p.pos.z, { t: i / 60, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, turn: p.yaw, tall: p.bodyHeight, move: MOVES.indexOf(p.move.at) })); } return me;
}
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((a) => new V(...a)), built = new Map<string, Collision>(), world = (id: string) => { let w = built.get(id); if (!w) built.set(id, (w = new Collision(buildKit(MAPS.find((m) => m.id === id)!).soup))); return w; };
for (const def of MAPS) test(`the camera keeps up with a long run through ${def.name}, out of the walls and without cutting about`, () => {
  const W = world(def.id), [x, y, z] = def.posts[0]!.peek, me = run(W, new V(x, y! + 0.02, z), 2, 30), f = new Film({ me, events: [] }, 0, me.at(-1)!.t, W), cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 500); let lost = 0, worst = 0, walls = 0, n = 0, near = 0;
  for (let t = 0; t < me.at(-1)!.t; t += 1 / 30) {
    n++; const m = between(me, t), s = f.shot(t); cam.position.copy(s.pos); cam.lookAt(s.look); cam.fov = s.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const q = new V(m.x, m.y + m.tall * 0.6, m.z).project(cam), seen = Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95 && q.z < 1 && [0.92, 0.55, 0.2].some((h) => W.clear(s.pos, new V(m.x, m.y + m.tall * h, m.z)));
    near += +(Math.hypot(s.pos.x - m.x, s.pos.y - m.y - m.tall * 0.6, s.pos.z - m.z) < 1); lost = seen ? 0 : lost + 1 / 30; worst = Math.max(worst, lost); walls += +SIDES.some((d) => !!W.cast(s.pos, d, 0.06));
  }
  expect(worst).toBeLessThan(0.25); expect(near / n).toBeLessThan(0.02); expect(walls / n).toBeLessThan(0.01); expect(f.cuts.length).toBeLessThan(5);
}, 30000);

const open = { cast: () => null }, story = (me: Me[], kills: { t: number; at: THREE.Vector3; fired?: number; from?: THREE.Vector3 }[]) => ({ me, events: kills.flatMap(({ t, at: p, fired = t - 0.05, from = new V(0, 1.6, 0) }) => [{ t: fired, op: "shot" as const, args: [from, p.clone().sub(from).normalize(), 900, 0, true] }, { t, op: "kill" as const, args: ["AWP", "bob", true, 0, p, from] }]).sort((a, b) => a.t - b.t) }), still = Array.from({ length: 600 }, (_, i) => at(0, 0, 0, { t: i / 60 }));
test("a multi is shown with you and everybody who falls in one picture", () => { const them = [new V(-3, 1.2, -9), new V(1, 1.2, -11), new V(4, 1.2, -8)], f = new Film(story(still, them.map((p, i) => ({ t: 4 + i * 0.8, at: p }))), 1, 8, open); const s = f.shot(5), cam = new THREE.PerspectiveCamera(s.fov, 16 / 9, 0.06, 500); cam.position.copy(s.pos); cam.lookAt(s.look); cam.updateMatrixWorld(); for (const p of [...them, new V(0, 1.2, 0)]) { const q = p.clone().project(cam); expect(Math.abs(q.x)).toBeLessThan(1); expect(Math.abs(q.y)).toBeLessThan(1); expect(q.z).toBeLessThan(1); } expect(f.shot(4.5).pos.distanceTo(f.shot(5.5).pos)).toBe(0); });
test("the camera goes along with a long shot, and slows it down enough to see", () => { const p = new V(0, 1.6, -120), f = new Film(story(still, [{ t: 4.15, fired: 4, at: p }]), 1, 7, open), go = f.shot(4.01), end = f.shot(4.14); expect(go.bullet).not.toBeNull(); expect(end.pos.distanceTo(go.pos)).toBeGreaterThan(60); expect(end.pos.distanceTo(p)).toBeLessThan(12); const seen = frames(1, 7, (t) => f.pace(t)); expect(seen.filter((t) => t > 4 && t < 4.15).length).toBeGreaterThan(50); expect(seen.length / 60).toBeLessThan(9); });
test("a short shot isn't dressed up", () => { const f = new Film(story(still, [{ t: 4, at: new V(0, 1.2, -14) }]), 1, 6, open); expect(f.grand).toBe(false); expect(f.cuts).toHaveLength(0); });
