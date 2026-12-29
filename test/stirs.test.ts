import { afterAll, expect, test } from "bun:test";
import { availableParallelism } from "node:os";
import * as THREE from "three";
import { GIVE, stirring } from "../src/engine/stir";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets } from "../src/game/bullets";
import { GUNS } from "../src/game/config";
import { Fx } from "../src/game/fx";
import { WALK } from "../src/game/player";
import { Stirs } from "../src/game/stirs";
import { Tape, read } from "../src/game/tape";
import { CATALOGUE } from "../src/world/catalogue";
import { FLOATS, Kit } from "../src/world/kit";
import { billows, pare, taut } from "../src/world/parts/hand";
import { LEAF, card } from "../src/world/parts/mesh";
import type { StirBatch } from "./stirs-worker";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), DT = 1 / 60, RUN = WALK * 1.4;

// The card's own words, run here. They're written a number at a time, so all that differs is how a number is declared.
const words = (glsl: string) => glsl.replace(/\/\*[\s\S]*?\*\//g, "").replace(/attribute .*?;|uniform .*?;/g, "").replace(/vec3 spmStir\(([^)]*)\)/, (_, a: string) => `function spmStir(${a.replace(/float |bool /g, "")})`).replace(/float\[ 16 \]/g, "list").replace(/stems\[ 16 \]/g, "stems").replace(/\b(float|int|vec3|vec4)\s+(?=\w+\s*[=,])/g, "let ");
const says = (which: "cloth" | "plant") => new Function("G", "at", `const { max, min, abs, exp, cos, sin, sqrt, floor } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, fract = (v) => v - floor(v), int = floor, vec3 = (x, y, z) => ({ x, y, z }), list = (...a) => a, normalize = (v) => { const l = Math.hypot(v.x, v.y, v.z) || 1; return vec3(v.x / l, v.y / l, v.z / l); };
  const { uStirs, uStirLo, uStirHi, uTime } = G, uStir = Array.from({ length: 48 }, (_, i) => ({ x: G.uStir[i * 4], y: G.uStir[i * 4 + 1], z: G.uStir[i * 4 + 2], w: G.uStir[i * 4 + 3] })); let { position, objectNormal, free, uv } = at; ${words(GIVE.head)} ${words(GIVE[which])} return spmMoved;`) as (g: object, at: object) => { x: number; y: number; z: number };
const move = { cloth: says("cloth"), plant: says("plant") };
/** How far one corner is from where it hangs at rest, as the picture has it. */
function gone(s: Stirs, which: "cloth" | "plant", p: THREE.Vector3, free = 1, uTime = 0, eye = p, objectNormal = { x: 0, y: 0, z: 1 }) {
  s.show(eye); const g = Object.fromEntries(Object.entries(stirring).map(([k, u]) => [k, u.value])), cell = LEAF.wheat, m = move[which]({ ...g, uTime }, { position: p, objectNormal: { ...objectNormal }, free: which === "cloth" ? free : 0, uv: { x: ((cell % 4) + 0.5) / 4, y: (3 - Math.floor(cell / 4) + 0.97 * free) / 4 } }); return V(m.x, m.y, m.z);
}
/** The wind on its own, which is always there. */
const still = (p: THREE.Vector3, free = 1) => gone(new Stirs(), "cloth", p, free);
/** Somebody goes along x at z = 0, past the middle after a second, and stands still when they've gone `far`. */
function pass(s: Stirs, speed: number, each: (t: number) => void, secs = 5, far = 6) { for (let t = 0, x = -speed; t < secs; t += DT) { s.update(DT); const on = x < far; if (on) x += speed * DT; s.follow(1, V(x, 0, 0), V(on ? speed : 0, 0, 0)); each(t - 1); } }

const HEM = V(0, 1, 0.8);
test("washing swings aside as somebody runs past, and hangs as it did within two seconds", () => {
  const s = new Stirs(), rest = still(HEM); let most = 0, out = 0, late = 0, back = 0; pass(s, RUN, (t) => { const d = gone(s, "cloth", HEM).sub(rest), far = Math.hypot(d.x, d.z); if (far > most) { most = far; out = d.z; } if (t > 0.2) back = Math.min(back, d.z); if (t > 2) late = Math.max(late, far); });
  expect(most).toBeGreaterThan(0.2); expect(most).toBeLessThan(0.7); expect(out).toBeGreaterThan(0.05); /* and through where it hung, to the other side */ expect(back).toBeLessThan(-0.01); expect(late).toBeLessThan(0.015); expect(s.count).toBe(0);
});
test("crops lean away from somebody running through, stay down for a moment and stand up again", () => {
  const s = new Stirs(), at = V(0, 1, 0.6); let most = 0, held = 0, late = 0; pass(s, RUN, (t) => { const d = gone(s, "plant", at); most = Math.max(most, d.z); if (Math.abs(t - 0.25) < DT) held = d.z; if (t > 1.8) late = Math.max(late, d.length()); });
  expect(most).toBeGreaterThan(0.15); expect(held).toBeGreaterThan(most * 0.5); expect(late).toBeLessThan(0.02); const other = new Stirs(); let near = 0; pass(other, RUN, () => { near = Math.min(near, gone(other, "plant", V(0, 1, -0.6)).z); }); expect(near).toBeLessThan(-0.15);
});
test("an awning overhead lifts as somebody runs under it, and one further up doesn't", () => {
  const lift = (y: number) => { const s = new Stirs(), p = V(0, y, 0), lies = { x: 0, y: 1, z: 0 }, rest = gone(new Stirs(), "cloth", p, 0.43, 0, p, lies); let most = 0; pass(s, RUN, () => { most = Math.max(most, gone(s, "cloth", p, 0.43, 0, p, lies).y - rest.y); }); return most; }; expect(lift(3.5)).toBeGreaterThan(0.04); expect(lift(3.5)).toBeLessThan(0.2); expect(lift(4.7)).toBe(0);
});
test("nobody who stands still, creeps or takes aim gives themselves away, and a run is only felt a couple of metres off", () => {
  for (const speed of [0, WALK * 0.3, WALK * 0.55]) { const s = new Stirs(); pass(s, speed, () => { expect(s.count).toBe(0); expect(gone(s, "plant", V(0, 1, 0.3)).length()).toBe(0); }); }
  const aim = new Stirs(); let most = 0; pass(aim, WALK * 0.7, () => { most = Math.max(most, gone(aim, "plant", V(0, 1, 0.5)).length()); }); expect(most).toBeLessThan(0.05);
  const s = new Stirs(), far = V(0, 1, 2), rest = still(far); pass(s, RUN * 1.5, () => { expect(gone(s, "cloth", far).distanceTo(rest)).toBeLessThan(1e-6); expect(gone(s, "plant", far).length()).toBe(0); });
});
test("leaves on the water lie still until somebody runs by, slide out of their way without leaving the water, and drift back", () => {
  const leaf = V(0.5, -0.13, 0), up = { x: 0, y: 1, z: 0 }, at = (s: Stirs) => gone(s, "cloth", leaf, -FLOATS - 0.6, 3, leaf, up); expect(at(new Stirs()).length()).toBe(0);
  const pass = (x: number, speed: number) => { const s = new Stirs(); let most = V(0, 0, 0); for (let z = -4; z < 4; z += speed * DT) { s.follow(1, V(x, -0.6, z), V(0, 0, speed)); s.update(DT); const m = at(s); if (m.length() > most.length()) most = m; } for (let i = 0; i < 120; i++) s.update(DT); expect(at(s).length()).toBeLessThan(0.01); return most; };
  const near = pass(0, RUN); expect(near.x).toBeGreaterThan(0.03); expect(near.length()).toBeGreaterThan(0.1); expect(near.length()).toBeLessThan(0.6); expect(near.y).toBe(0); expect(pass(-2, RUN).length()).toBe(0); expect(pass(0, WALK * 0.5).length()).toBe(0);
});
test("what's pinned never moves, and nothing jumps from one frame to the next, whichever way somebody turns", () => {
  const s = new Stirs(), p = V(0, 0, 0), vel = V(0, 0, 0), spots = [HEM, V(1.5, 1, 0.4), V(-1, 1, -1)], was = spots.map((q) => ({ cloth: gone(s, "cloth", q), plant: gone(s, "plant", q) })); let most = 0;
  for (let t = 0; t < 9; t += DT) {
    s.update(DT); /* round and round, faster and slower, with sharp turns */ const a = Math.floor(t * 1.7) * 2.1, v = RUN * (0.75 + 0.45 * Math.sin(t * 2)); vel.lerp(V(Math.cos(a) * v - p.x, 0, Math.sin(a) * v - p.z), 0.15); p.addScaledVector(vel, DT); s.follow(1, p, vel);
    spots.forEach((q, i) => { for (const k of ["cloth", "plant"] as const) { const d = gone(s, k, q); most = Math.max(most, d.distanceTo(was[i]![k])); was[i]![k] = d; expect(gone(s, k, q, 0).length()).toBe(0); } });
  }
  expect(most).toBeLessThan(0.16);
});
test("a round flicks the cloth it goes through, one flight is one stir, and a shell's pellets go as one", () => {
  const me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, fx = { impact() {}, trail() {}, whiz() {}, tracer() {}, puff() {}, streak() {} } as unknown as Fx, wall = new Kit(); wall.box("plaster", 60, -5, 0, 1, 20, 20, {});
  for (const gun of [GUNS.find((g) => g.id === "barrett")!, GUNS.find((g) => g.pellets)!]) {
    const s = new Stirs(), b = new Bullets(new Collision(wall.soup), fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, onFly: (from: THREE.Vector3, to: THREE.Vector3) => s.round(from, to) }), at = V(12, 1.6, 0.1), rest = still(at), dir = V(1, 0, 0); let most = 0, count = 0, late = 0;
    b.fire({ origin: V(0, 1.6, 0), muzzle: V(0, 1.6, 0), dir, speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let t = 0; t < 4; t += DT) { s.update(DT); b.update(DT); const d = gone(s, "cloth", at).distanceTo(rest); most = Math.max(most, d); count = Math.max(count, s.count); if (t > 1.8) late = Math.max(late, d); }
    expect(count).toBe(1); expect(late).toBeLessThan(0.01); if (!gun.pellets) expect(most).toBeGreaterThan(0.03);
    // nothing by the barrel stirs, or the grass would show who's lying in it
    const near = new Stirs(); near.round(V(3.5, 1.6, 0), V(20, 1.6, 0)); near.update(0.1); expect(gone(near, "plant", V(0.5, 1.6, 0)).length()).toBe(0);
  }
});
test("a blast throws everything outwards, less the further off it is", () => {
  const peak = (x: number) => { const s = new Stirs(), p = V(x, 1, 0), rest = still(p); let most = 0; s.blast(V(0, 1, 0), 8, 1); for (let t = 0; t < 1; t += DT) { s.update(DT); most = Math.max(most, gone(s, "cloth", p).x - rest.x); } return most; }; expect(peak(2)).toBeGreaterThan(0.2); expect(peak(6)).toBeLessThan(peak(2) * 0.5); expect(peak(6)).toBeGreaterThan(0.005); expect(peak(9)).toBe(0);
});
test("a tent roof dips a hand's breadth under somebody who lands on it, near them and nowhere else, and is flat again in two seconds", () => {
  const lies = { x: 0, y: 1, z: 0 }, dips = (vy: number, p: THREE.Vector3, soft = true) => { const s = new Stirs(() => soft); let most = 0, late = 0, jump = 0, was = 0; for (let t = 0; t < 3; t += DT) { s.update(DT); const up = t < 0.5; s.follow(1, V(0, up ? 3 + (0.5 - t) * -vy : 3, 0), V(0, up ? vy : 0, 0)); const d = gone(s, "cloth", p, -1, t, p, lies); expect(d.x).toBe(0); expect(d.z).toBe(0); jump = Math.max(jump, Math.abs(d.y - was)); was = d.y; most = Math.min(most, d.y); if (t > 2) late = Math.max(late, Math.abs(d.y)); } expect(jump).toBeLessThan(0.05); expect(late).toBeLessThan(0.005); return Math.abs(most); };
  const under = dips(-7, V(0, 3, 0)); expect(under).toBeGreaterThan(0.04); expect(under).toBeLessThan(0.13); expect(dips(-3.5, V(0, 3, 0))).toBeLessThan(under); expect(dips(-7, V(1.6, 3, 0))).toBe(0); expect(dips(-1, V(0, 3, 0))).toBe(0); expect(dips(-7, V(0, 3, 0), false)).toBe(0);
  // and neither the wind nor anybody running underneath can be seen on it
  const s = new Stirs(); pass(s, RUN, (t) => { expect(gone(s, "cloth", V(0, 1.5, 0.3), -1, t, undefined, lies).length()).toBe(0); });
});
test("a landing dips a tent roof and leaves alone what floats", () => {
  const p = V(0, 0.5, 0.3), s = new Stirs(() => true); s.follow(1, V(0, 1, 0), V(0, -7, 0)); s.update(DT); s.follow(1, V(0, 0.5, 0), V(0, 0, 0)); s.update(0.05); expect(gone(s, "cloth", p, -1).y).toBeLessThan(-0.02); expect(gone(s, "cloth", p, -FLOATS - 0.6).length()).toBe(0);
});
test("cloth stretched tight is cut finer without looking any different, and gives only in the middle", () => {
  const make = (tight: boolean) => { const k = new Kit(), draw = () => k.poly("cloth", [[0, 3, 0], [0, 3, 4], [4, 3, 4], [4, 3, 0]], [0, 1, 0], [[0, 0], [0, 4], [4, 4], [4, 0]], 0xc04030, false, false); if (tight) taut(k, draw, ([x, , z]) => Math.min(x, z, 4 - x, 4 - z)); else draw(); return k.batches.get("cloth")!; }, was = make(false), now = make(true);
  const area = (b: typeof was) => { let sum = 0; for (let i = 0; i < b.idx.length; i += 3) { const [p, q, r] = [0, 1, 2].map((j) => V(...(b.pos.slice(b.idx[i + j]! * 3, b.idx[i + j]! * 3 + 3) as [number, number, number]))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]; const n = q.clone().sub(p).cross(r.clone().sub(p)); expect(n.y).toBeGreaterThan(0); sum += n.length() / 2; } return sum; };
  expect(area(now)).toBeCloseTo(area(was), 6); expect(now.idx.length).toBeGreaterThan(was.idx.length * 10); now.free!.forEach((f, i) => { const x = now.pos[i * 3]!, z = now.pos[i * 3 + 2]!; expect(f).toBeCloseTo(-Math.min(x, z, 4 - x, 4 - z), 6); expect(now.uv[i * 2]! * 4).toBeCloseTo((x * was.uv[4]! * 4) / 4, 4); }); expect(Math.min(...now.free!)).toBeLessThan(-1.5);
});
test("a new round starts with everything at rest, and somebody who turns up elsewhere never ran the way between", () => {
  const s = new Stirs(); s.follow(1, V(0, 0, 0), V(RUN, 0, 0)); s.round(V(0, 1, 0), V(9, 1, 0)); expect(s.count).toBe(2); s.clear(); expect(s.count).toBe(0); expect(gone(s, "cloth", HEM).distanceTo(still(HEM))).toBe(0);
  s.follow(1, V(0, 0, 0), V(RUN, 0, 0)); s.update(DT); s.follow(1, V(20, 0, 0), V(RUN, 0, 0)); expect(gone(s, "plant", V(10, 1, 0.3)).length()).toBe(0);
  for (let i = 0; i < 900; i++) { s.update(DT); for (let who = 0; who < 16; who++) s.follow(who, V(who * 3 + i * 0.1, 0, Math.sin(i / 9 + who) * 4), V(RUN, 0, Math.cos(i / 9 + who) * 6)); s.round(V(i % 7, 1, 0), V(i % 7, 1, 40)); } s.show(V(0, 1, 0)); expect(stirring.uStirs.value).toBeLessThanOrEqual(16); expect(stirring.uStir.value.every(Number.isFinite)).toBe(true);
});
test("a clip has the rounds and blasts of its own moment, and showing it leaves the match's as they were", () => {
  const match = new Stirs(), clip = new Stirs(), tape = new Tape(() => []), me = {} as Parameters<Tape["frame"]>[0], go = (s: number) => { for (let t = 0; t < s - 1e-6; t += DT) { match.update(DT); tape.tick(DT); tape.frame(me); } }; tape.watch({ stirs: match }); tape.begin(); go(1); match.round(V(0, 1, 0), V(9, 1, 0)); go(1); match.blast(V(0, 1, 0), 8, 1); go(1);
  const { events } = read({ map: "", shape: 0, format: 0, who: "", ...tape.cut(0, 3)! }), mine = events.filter((e) => e.op.startsWith("stirs.")); expect(mine.map((e) => e.op)).toEqual(["stirs.round", "stirs.blast"]); expect(mine[0]!.t).toBeCloseTo(1, 1); expect(mine[1]!.args).toEqual([V(0, 1, 0), 8, 1]);
  match.clear(); match.follow(1, V(0, 0, 0), V(RUN, 0, 0)); const was = gone(match, "cloth", HEM); clip.blast(V(0, 1, 0), 8, 1); clip.update(0.1); expect(gone(clip, "cloth", HEM).distanceTo(was)).toBeGreaterThan(0.02); expect(gone(match, "cloth", HEM).distanceTo(was)).toBe(0);
});

const drawn = (k: Kit) => { const b = k.batches.get("cloth")!; return Array.from({ length: b.pos.length / 3 }, (_, i) => ({ p: b.pos.slice(i * 3, i * 3 + 3), free: b.free?.[i] ?? 0 })); };
test("cloth is loose where it hangs and held where it's held: washing, a flag, a sail and one on a frame", () => {
  const wash = new Kit(); wash.drape([0, 3, 0], [2, 3, 0], [2, 1.8, 0], [0, 1.8, 0], 0, [0xffffff]); for (const { p, free } of drawn(wash)) expect(free).toBeCloseTo(3 - p[1]!, 1);
  const flag = new Kit(); flag.drape([0, 3, 0], [0, 2, 0], [2, 2, 0], [2, 3, 0], 0, [0xffffff]); for (const { p, free } of drawn(flag)) expect(free).toBeCloseTo(p[0]!, 1);
  const sail = new Kit(); sail.drape([0, 3, 0], [4, 3, 0], [4, 3, 4], [0, 3, 4], 0.5, [0xffffff]); for (const { p, free } of drawn(sail)) if ([0, 4].includes(p[0]!) || [0, 4].includes(p[2]!)) expect(free).toBe(0); expect(Math.max(...drawn(sail).map((c) => c.free))).toBeGreaterThan(0.3);
  const curtain = new Kit(); curtain.drape([0, 3, 0], [2, 3, 0], [2, 1.8, 0], [0, 1.8, 0], 0, [0xffffff], 1, "wall"); expect(Math.max(...drawn(curtain).map((c) => c.free))).toBeLessThan(0.3);
  const mill = new Kit(); mill.drape([0, 3, 0], [2, 3, 0], [2, 1.8, 0], [0, 1.8, 0], 0, [0xffffff], 1, "stiff"); mill.box("cloth", 5, 0, 0, 1, 1, 1); expect(drawn(mill).every((c) => !c.free)).toBe(true);
});
test("what's hung keeps its own looseness when faces round it are taken away", () => {
  const k = new Kit(); pare(k, () => { k.box("cloth", 5, 0, 0, 1, 1, 1); billows(k, () => k.poly("cloth", [[0, 3, 0], [0, 2, 0], [1, 2, 0], [1, 3, 0]], [0, 0, 1], [[0, 0], [0, 1], [1, 1], [1, 0]], 0xffffff, false, false)); k.box("cloth", 9, 0, 0, 1, 1, 1); }, (_x, y) => y < -0.9); for (const { p, free } of drawn(k)) expect(free).toBeCloseTo(p[0]! <= 1 ? 3 - p[1]! : 0, 5);
  const leaf = new Kit(); billows(leaf, () => card(leaf, { cell: "wheat", at: [0, 1, 0], dir: [0, 1, 0], side: [1, 0, 0], long: 1, wide: 1 }), (p) => p[1], "leaves"); const b = leaf.batches.get("leaves")!; b.free!.forEach((f, i) => expect(f).toBeCloseTo(b.pos[i * 3 + 1]!, 5));
});
// Map builds are independent and dominate this file's runtime. Keep the full builds
// on a bounded pool and report each map's results in its own test.
type MapJob = { id: string } & PromiseWithResolvers<StirBatch[]>;
const mapWorkers: Worker[] = [];
const idleWorkers: ((job: MapJob) => void)[] = [];
const pendingMaps: MapJob[] = [];
const workerLimit = Math.min(8, availableParallelism());

function checkMap(id: string) {
  const result = Promise.withResolvers<StirBatch[]>();
  const next = { id, ...result };
  const idle = idleWorkers.pop();
  if (idle) idle(next);
  else if (mapWorkers.length >= workerLimit) pendingMaps.push(next);
  else {
    const worker = new Worker(new URL("./stirs-worker.ts", import.meta.url));
    mapWorkers.push(worker);
    let job: MapJob;
    const start = (next: MapJob) => { job = next; worker.postMessage(job.id); };
    worker.onmessage = ({ data }: MessageEvent<StirBatch[] | { error: string }>) => {
      if ("error" in data) job.reject(new Error(data.error));
      else job.resolve(data);
      const next = pendingMaps.shift();
      if (next) start(next);
      else idleWorkers.push(start);
    };
    worker.onerror = (event) => {
      const error = new Error(event.message);
      job.reject(error);
      const idle = idleWorkers.indexOf(start);
      if (idle !== -1) idleWorkers.splice(idle, 1);
      mapWorkers.splice(mapWorkers.indexOf(worker), 1);
      worker.terminate();
      for (const pending of pendingMaps.splice(0)) pending.reject(error);
    };
    start(next);
  }
  return result.promise;
}
afterAll(() => { for (const worker of mapWorkers) worker.terminate(); });

// Start the largest map first so its build overlaps the smaller ones.
const maps = [...CATALOGUE].sort((a, b) => Number(b.id === "blockparty") - Number(a.id === "blockparty"));
for (const { id } of maps) test.concurrent(`${id} never tears its cloth or its plants: two corners of a face are no further apart in looseness than in metres`, async () => {
  for (const { surface, vertices, loose, torn } of await checkMap(id)) {
    expect(["cloth", "leaves"]).toContain(surface);
    expect(loose).toBeLessThanOrEqual(vertices);
    expect(torn).toBe(0);
  }
}, 120_000);
