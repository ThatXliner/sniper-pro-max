import { readFileSync } from "node:fs";
import { expect, test, mock } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import { keysFrom } from "../src/engine/keys";
import { put, rollOf, shelf, sift, toss } from "../src/engine/shelf";
import { Collision } from "../src/engine/world";
import type { Bot } from "../src/game/bots";
import type { Settings } from "../src/game/config";
import { Film, frames } from "../src/game/director";
import { Player } from "../src/game/player";
import { BACK, LONGEST_TAKE, Reel, type Cut } from "../src/game/reel";
import { JOINTS, type Rig } from "../src/game/rig";
import { DOING, FLAG, FORMAT, MOVES, between, pack, read, soundNames, unpack, type Body, type Me } from "../src/game/tape";
import { buildKit } from "../src/world/build";
import { MAPS } from "./originals";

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
test("leaving from the pause screen keeps an unfinished recording too, and the next match starts without one", () => { const { reel, play } = match(); reel.record(); play(6); reel.rest(false); reel.leave(); expect(reel.taking).toBeNull(); expect(reel.takes).toHaveLength(1); expect(long(reel.takes[0])).toBeCloseTo(6, 1); reel.begin("souk", 7); play(2); expect(reel.taking).toBeNull(); });
test("a pause doesn't end a recording, but a live match going on without you does", () => { const a = match(); a.reel.record(); a.play(4); a.reel.rest(false); a.reel.carryOn(false); a.play(4); a.reel.record(); expect(a.reel.takes).toHaveLength(1); expect(long(a.reel.takes[0])).toBeCloseTo(8, 1); const b = match(); b.reel.record(); b.play(4); b.reel.rest(true); expect(b.reel.takes).toHaveLength(1); expect(b.reel.taking).toBeNull(); });
test("the other key keeps the last 20 seconds, or as many as there are", () => { const { reel, said, play } = match(); play(7); reel.keep(); expect(long(reel.takes[0])).toBeCloseTo(7, 0); expect(said.at(-1)).toContain("7 seconds"); play(60); reel.keep(); expect(long(reel.takes[1])).toBeCloseTo(BACK, 1); });
test("both keys work with the game's own picks turned off, and with nobody shot", () => { const { reel, play } = match({ clips: false }); play(25, (t) => { if (Math.abs(t - 10) < 0.005) for (let i = 0; i < 5; i++) reel.hop(true); }); reel.keep(); play(10); expect(reel.clips).toHaveLength(0); expect(reel.takes).toHaveLength(1); });
test("K records and L keeps, unless you gave those keys to something else", () => { expect(keysFrom({}).record).toEqual(["KeyK"]); expect(keysFrom({}).keep).toEqual(["KeyL"]); const mine = keysFrom({ jump: ["KeyK"] }); expect(mine.jump).toEqual(["KeyK"]); expect(mine.record).toEqual([]); });

// ---- the tape
test("what comes back out of a file is what went in", async () => {
  const j = Object.fromEntries(JOINTS.map((n, i) => [n, new V(i, i / 3, -i)])), rig = { root: { visible: true }, falling: true, j, gun: { position: new V(1, 2, 3), quaternion: new THREE.Quaternion(0, 0.6, 0, 0.8) } } as unknown as Rig, bot = { rig, life: 1, alive: true, pos: new V(10, 1, -4), vel: new V(3, 0, 0), yaw: 3, pitch: 0.1, phase: 0.5, crouch: 0, aim: 1, recoil: 0, air: 0, flinch: 0, manner: { act: "reload", at: 0.25 } } as unknown as Bot;
  const { reel, audio, play } = match({ name: "Ana" }, (t) => at(Math.sin(t) * 9, t, 3), [bot]); reel.tape.arm(rig, { id: "awp", parts: {}, paint: 2 });
  play(4, (t) => {
    bot.pos.x = 10 + t; if (t > 3) bot.alive = false;
    if (Math.abs(t - 2) < 0.005) {
      reel.tape.note("fx.emit", { pos: new V(), color: 0xff0000 });
      reel.tape.note("fx.impact", new V(), new V(0, 1, 0), "stone", 1);
      reel.tape.note("gadgets.wall", new V(1, 0, 2), 0.5, "7:1", 0, 0);
      audio.ear!({ pick: "shot_awp", gain: 1.5, rate: 1, delay: 0, muffle: 0, ui: false, at: new V(4, 5, 6) });
      audio.ear!({ pick: "cable_twang1", gain: 1, rate: 1, delay: 0.1, muffle: 0, ui: false, over: "wire0", at: new V(1, 2, 3), legs: [[0, 1, 2, 3], [0.5, 1, 9.25, 30]] });
    }
  });
  reel.keep();
  const roll = reel.takes[0]!.roll, a = read(roll), b = read(await unpack(await pack(roll))); expect(b.me).toEqual(a.me); expect(b.events).toEqual(a.events); expect([...b.bodies]).toEqual([...a.bodies]); expect([...b.falls]).toEqual([...a.falls]); expect(b.roll.who).toBe("Ana");
  expect([...soundNames(b.roll)]).toEqual(["shot_awp", "cable_twang1"]);
  // one that moves keeps its way
  expect(JSON.parse(b.events.find((e) => e.op === "run")!.args[9] as string)).toEqual([[0, 1, 2, 3], [0.5, 1, 9.25, 30]]);
  expect(between(b.me, 2.5).x).toBeCloseTo(Math.sin(2.5) * 9, 2); expect(between(b.me, 2.5).y).toBeCloseTo(2.5, 2); const heard = b.events.find((e) => e.op === "sound")!; expect(heard.t).toBeCloseTo(2, 1); expect(heard.args[0]).toBe("shot_awp"); expect((heard.args[8] as THREE.Vector3).toArray()).toEqual([4, 5, 6]);
  const seen = b.bodies.get(0)!, died = seen.find((r) => !r.state)!; expect(died.t).toBeCloseTo(3, 1); expect(seen[0]!.x).toBeCloseTo(10, 1); expect(DOING[seen[0]!.act]).toBe("reload"); expect(seen[0]!.at).toBeCloseTo(0.25, 2); expect(b.falls.get(0)![0]!.j[4]!.x).toBeCloseTo(4, 2); expect(b.arms.get(0)!.at(-1)!.w).toContain("awp");
});
test("a quiet twenty seconds is well under a quarter of a megabyte, and memory stops growing", async () => { const { reel, play } = match({}, (t) => at(Math.sin(t) * 9, 0, Math.cos(t) * 9, { yaw: t })); play(60); const was = reel.cost.buffer; play(60); expect(reel.cost.buffer).toBeLessThan(was * 1.05); expect(reel.cost.buffer).toBeLessThan(3e6); reel.keep(); expect((await pack(reel.takes[0]!.roll)).length).toBeLessThan(250_000); });
test("nothing slides you across the map when you're put somewhere else at once", () => { const { reel, play } = match({}, (t) => at(t < 3 ? 0 : 80)); play(6); reel.keep(); const { me } = read(reel.takes[0]!.roll); for (let t = 2.5; t < 3.5; t += 0.003) expect([0, 80]).toContain(between(me, t).x); });

test("slow motion plays back at the speed it happened, and takes no more room", () => { const run = (step: number) => { const audio = {} as Audio, reel = new Reel(audio, { clips: true, name: "" } as Settings, () => []); reel.begin("souk", 7); let t = 0; for (; t < 10; t += step) { reel.tick(step); reel.frame(at(t * 5), [], false); } reel.keep(); return reel.takes[0]!; }, a = run(1 / 60), b = run(0.3 / 60); expect(long(b)).toBeCloseTo(long(a), 1); for (const c of [a, b]) expect(between(read(c.roll).me, 6).x).toBeCloseTo(30, 0); expect(read(b.roll).me.length).toBeLessThan(10 * 131); });
test("a gun or a character you change in the middle changes in the clip, even while paused", () => { const { reel, play } = match(); reel.tape.carry({ knife: "a" }); reel.tape.wear("pulse"); play(3); reel.tape.carry({ knife: "b" }); play(3); reel.rest(false); reel.tape.wear("blink"); reel.tape.carry({ knife: "c" }); reel.carryOn(false); play(3); reel.keep(); const s = read(reel.takes[0]!.roll); expect(s.holds.map((h) => h.w).filter(Boolean).map((w) => JSON.parse(w).knife)).toEqual(["a", "b", "c"]); expect(s.wears.map((h) => h.w).filter(Boolean)).toEqual(["pulse", "blink"]); expect(s.holds.at(-1)!.t).toBeCloseTo(6, 1); });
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

test("deleting some clips takes exactly those off the shelf, and they stay gone", async () => { rows.clear(); for (const [id, worth, mine] of [["a", 50, false], ["b", 0, true], ["c", 80, false], ["d", 20, false]] as const) await put(some(id, worth, mine)); expect(await names()).toEqual(["b", "c", "a", "d"]); await toss(["c", "b"]); expect(await names()).toEqual(["a", "d"]); expect([...rows.keys()].sort()).toEqual(["a", "d"]); await toss(["a", "d"]); expect(await shelf()).toEqual([]); });

const kept = [{ id: "a", caption: "Go outside, 15 in a row", map: "souk", when: 300 }, { id: "b", caption: "Headshot at 412 m", map: "quarry", when: 100 }, { id: "c", caption: "go outside, 3 in a row", map: "annex", when: 200 }, { id: "d", caption: "Collateral", map: "souk", when: 400 }], ids = (c: { id: string }[]) => c.map((k) => k.id);
test("the search finds clips by their name or their map's, whatever the case, and every word has to be there", () => { expect(ids(sift(kept, "OUTSIDE", "best"))).toEqual(["a", "c"]); expect(ids(sift(kept, "saffron", "best"))).toEqual(["a", "d"]); expect(ids(sift(kept, "  outside  night ", "best"))).toEqual(["c"]); expect(ids(sift(kept, "", "best"))).toEqual(["a", "b", "c", "d"]); expect(sift(kept, "nobody", "best")).toEqual([]); });
test("highlights sort best first as they come, by date either way, or by name with numbers counted", () => { expect(ids(sift(kept, "", "best"))).toEqual(["a", "b", "c", "d"]); expect(ids(sift(kept, "", "new"))).toEqual(["d", "a", "c", "b"]); expect(ids(sift(kept, "", "old"))).toEqual(["b", "c", "a", "d"]); expect(ids(sift(kept, "", "name"))).toEqual(["d", "c", "a", "b"]); expect(ids(sift(kept, "outside", "new"))).toEqual(["a", "c"]); expect(ids(kept)).toEqual(["a", "b", "c", "d"]); });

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
/** Whether a spot is in the picture at a moment, and nothing's in front of it, you included. */
const shows = (f: Film, t: number, p: THREE.Vector3, W: { cast(o: THREE.Vector3, d: THREE.Vector3, far: number): { distance: number } | null } = open, you?: Me) => { const s = f.shot(t), cam = new THREE.PerspectiveCamera(s.fov, 16 / 9, 0.06, 500); cam.position.copy(s.pos); cam.lookAt(s.look); cam.updateMatrixWorld(); const q = p.clone().project(cam), d = p.clone().sub(s.pos), L = d.length(), h = W.cast(s.pos, d.normalize(), L); let past = Infinity; if (you) for (let i = 0; i <= 40; i++) { const c = s.pos.clone().lerp(p, i / 40); if (c.y > you.y && c.y < you.y + you.tall) past = Math.min(past, Math.hypot(c.x - you.x, c.z - you.z)); } return Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1 && (!h || h.distance > L - 0.3) && past > 0.2; };
/** How long each picture stays up, in seconds on the screen. */
const takes = (f: Film, from: number, to: number) => { const all = frames(from, to, (t) => f.pace(t)), marks = [from, ...f.cuts.map((c) => c.t), to].map((t) => all.filter((q) => q < t).length / 60); return marks.slice(1).map((m, i) => m - marks[i]!); };
test("everybody in a multi is in the picture as they're hit, without cutting about", () => { const them = [new V(-3, 1.2, -9), new V(1, 1.2, -11), new V(4, 1.2, -8)], f = new Film(story(still, them.map((p, i) => ({ t: 4 + i * 0.8, at: p }))), 1, 8, open); them.forEach((p, i) => { expect(shows(f, 4 + i * 0.8, p, open, still[240])).toBe(true); expect(shows(f, 4.3 + i * 0.8, p, open, still[240])).toBe(true); }); expect(f.cuts.length).toBeLessThan(3); if (f.cuts.length) expect(Math.min(...takes(f, 1, 8))).toBeGreaterThan(1.45); });
test("the camera goes along with a long shot, and slows it down enough to see", () => { const p = new V(0, 1.6, -120), f = new Film(story(still, [{ t: 4.15, fired: 4, at: p }]), 1, 7, open), go = f.shot(4.01), end = f.shot(4.14); expect(go.bullet).not.toBeNull(); expect(end.pos.distanceTo(go.pos)).toBeGreaterThan(60); expect(end.pos.distanceTo(p)).toBeLessThan(12); const seen = frames(1, 7, (t) => f.pace(t)); expect(seen.filter((t) => t > 4 && t < 4.15).length).toBeGreaterThan(50); expect(seen.length / 60).toBeLessThan(9); });
test("before a shot the camera is behind you, turned to where it's going", () => { for (const far of [6, 14, 30, 90]) { const p = new V(far * 0.6, 1.3, -far * 0.8), f = new Film(story(still, [{ t: 4 + far / 900, fired: 4, at: p }]), 1, 7, open), s = f.shot(3.99), way = p.clone().sub(new V(0, 1.6, 0)).normalize(); expect(THREE.MathUtils.radToDeg(s.look.clone().sub(s.pos).angleTo(way))).toBeLessThan(25); expect(s.pos.dot(way)).toBeLessThan(0); expect(shows(f, 3.99, p, open, still[240])).toBe(true); expect(shows(f, 3.99, new V(0, 1.65, 0))).toBe(true); } });
test("a round that's there within a frame can still be watched on its way, and a hit within the same frame is slowed", () => { const flew = new Film(story(still, [{ t: 4 + 1 / 60, fired: 4, at: new V(0, 1.2, -20) }]), 1, 7, open), all = frames(1, 7, (t) => flew.pace(t)); expect(all.filter((t) => t > 4 && t < 4 + 1 / 60).length).toBeGreaterThan(24); expect(all.length / 60).toBeLessThan(6 + 2.5); const at0 = new Film(story(still, [{ t: 4, fired: 4, at: new V(0, 1.2, -9) }]), 1, 7, open); expect(frames(1, 7, (t) => at0.pace(t)).filter((t) => t > 4 && t < 4.5).length).toBeGreaterThan(40); });
test("a sound that comes a while after a hit waits for the slow motion, so a body is heard landing as it lands", () => { const f = new Film(story(still, [{ t: 4.02, fired: 4, at: new V(0, 1.2, -20) }]), 1, 7, open), all = frames(1, 7, (t) => f.pace(t)), on = (t: number) => all.filter((q) => q < t).length / 60; expect(f.lasts(4.02, 4.47)).toBeCloseTo(on(4.47) - on(4.02), 1); expect(f.lasts(4.02, 4.47)).toBeGreaterThan(0.7); expect(f.lasts(5.5, 6)).toBeCloseTo(0.5, 1); });
test("somebody shot through a wall is shown from their side of it", () => { const wall = { cast: (o: THREE.Vector3, d: THREE.Vector3, far: number) => { const u = (-6 - o.z) / d.z; return u > 0 && u < far ? { distance: u } : null; } }, p = new V(1, 1.2, -13), f = new Film(story(still, [{ t: 4.02, fired: 4, at: p }]), 1, 7, wall); for (const t of [4.02, 4.2, 4.5]) { expect(f.shot(t).pos.z).toBeLessThan(-6); expect(shows(f, t, p, wall)).toBe(true); } expect(f.cuts.length).toBeLessThan(3); expect(Math.min(...takes(f, 1, 7))).toBeGreaterThan(1.45); });
test("with nobody hit, time runs as it did and it stays with you", () => { const f = new Film({ me: still, events: [] }, 1, 9, open); expect(f.cuts).toHaveLength(0); expect(f.grand).toBe(false); expect(frames(1, 9, (t) => f.pace(t))).toHaveLength(480); });
for (const def of MAPS) test(`whoever you hit in ${def.name} is seen getting hit and going down, and the camera is never in a wall`, () => {
  // five kills on one walk are too few to say how often the camera sees them (one kill behind a post swung it by two in fifteen), so two more walks add theirs. Every walk is held to the rest too
  const W = world(def.id), [x, y, z] = def.posts[0]!.peek; let seen = 0, moments = 0;
  for (const seed of [5, 6, 7]) {
  const me = run(W, new V(x, y! + 0.02, z), seed, 24), end = me.at(-1)!.t, kills: { t: number; at: THREE.Vector3; fired: number; from: THREE.Vector3; rig: number; feet: THREE.Vector3 }[] = [];
  // somebody on the floor, in plain sight of you, every few seconds
  for (let t = 4; t < end - 2; t += 0.1) { if (kills.length && t - kills.at(-1)!.t < 4) continue; const m = between(me, t), eye = new V(m.x, m.y + 1.62, m.z); for (let i = 0; i < 48; i++) { const far = 6 + (i % 4) * 7, a = i * 2.4, feet = new V(m.x + Math.sin(a) * far, m.y + 1.2, m.z + Math.cos(a) * far), floor = W.cast(feet, new V(0, -1, 0), 3); if (!floor || SIDES.some((d) => W.cast(feet, d, 0.6))) continue; feet.y -= floor.distance; const chest = feet.clone().setY(feet.y + 1.3); if (![0.4, 1.3, 1.6].every((h) => W.clear(eye, feet.clone().setY(feet.y + h)))) continue; kills.push({ t: t + far / 900, fired: t, at: chest, from: eye, rig: kills.length, feet }); break; } }
  expect(kills.length).toBeGreaterThan(1); const body = (k: (typeof kills)[number]) => Array.from({ length: Math.round(end * 30) }, (_, i) => ({ t: i / 30, life: 1, state: i / 30 <= k.t ? 1 : 0, x: k.feet.x, y: k.feet.y, z: k.feet.z, vx: 0, vz: 0, crouch: 0 })) as unknown as Body[], s = story(me, kills); s.events.forEach((e) => { if (e.op === "kill") e.args[3] = kills.find((k) => k.t === e.t)!.rig; });
  const f = new Film({ ...s, bodies: new Map(kills.map((k) => [k.rig, body(k)])) }, 0, end, W), all = frames(0, end, (t) => f.pace(t)); let walls = 0; moments += kills.length * 3; for (const k of kills) for (const t of [k.fired - 0.01, k.t + 0.005, k.t + 0.45]) seen += +shows(f, t, k.at, W, between(me, t)); for (const t of all) walls += +SIDES.some((d) => !!W.cast(f.shot(t).pos, d, 0.06));
  expect(walls / all.length).toBeLessThan(0.005); expect(f.cuts.length).toBeLessThan(2 + kills.length); if (f.cuts.length) expect(Math.min(...takes(f, 0, end))).toBeGreaterThan(1.4); expect(all.length / 60).toBeLessThan(end * 1.4);
  }
  expect(seen / moments).toBeGreaterThan(0.8);
}, 30000);

test("the game picks moments to play back even when they won't be kept, and none when you want neither", () => {
  const good = (o: object) => { const { reel, play } = match(o); play(25, (t) => { if (Math.abs(t - 10) < 0.005) for (let i = 0; i < 6; i++) reel.hop(true); }); return reel; };
  expect(good({ clips: true, showClips: false }).clips.length).toBeGreaterThan(0); expect(good({ clips: false, showClips: true }).clips.length).toBeGreaterThan(0); expect(good({ clips: false, showClips: false }).clips).toHaveLength(0);
});

test("only what's to be kept goes to the shelf, and your own recording always does", async () => {
  const put: boolean[] = []; mock.module("../src/engine/shelf", () => ({ NO_ROOM: "", put: async (c: { mine: boolean }) => { put.push(c.mine); return true; } }));
  const run = async (clips: boolean) => { put.length = 0; const { reel, play } = match({ clips, showClips: true }); play(25, (t) => { if (Math.abs(t - 10) < 0.005) for (let i = 0; i < 6; i++) reel.hop(true); }); reel.keep(); reel.leave(); await reel.written; return [...put]; };
  expect(await run(false)).toEqual([true]); const all = await run(true); expect(all).toContain(false); expect(all).toContain(true);
});
