import { afterAll, expect, test } from "bun:test";
import { availableParallelism } from "node:os";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import { Fittings, stance } from "../src/engine/fittings";
import { Movers } from "../src/engine/movers";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets } from "../src/game/bullets";
import { GUNS, type Settings } from "../src/game/config";
import { DYING, Fixtures, type Board } from "../src/game/fixtures";
import type { Fx } from "../src/game/fx";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { CATALOGUE, SIZES } from "../src/world/catalogue";
import { Kit, type Batch } from "../src/world/kit";
import { lightsOf } from "../src/world/lights";
import { aglow, piecemeal } from "../src/world/parts/hand";
import { hung } from "../src/world/parts/hung";
import { button, hops, flaps, machine, runs, sags, shakes, sheds, shifts, slides, snaps, sways, turns } from "../src/world/parts/machine";
import { place } from "../src/world/parts/plan";
import type { FixtureMap, FixtureReport } from "./fixtures.worker";

const reports = new Map<string, Promise<FixtureReport>>();
const workerLimit = Math.min(8, availableParallelism());
const workers: Worker[] = [];
type MapJob = { id: string; resolve: (report: FixtureReport) => void };
const queue: MapJob[] = [];
const idle: ((job: MapJob) => void)[] = [];

/** Share one full build per map between the catalogue sweep and the map-specific tests. */
function readMap(id: string) {
  const cached = reports.get(id);
  if (cached) return cached;
  const { promise, resolve } = Promise.withResolvers<FixtureReport>();
  reports.set(id, promise);
  const job = { id, resolve };
  const reuse = idle.pop();
  if (reuse) reuse(job);
  else if (workers.length >= workerLimit) queue.push(job);
  else {
    const worker = new Worker(new URL("./fixtures.worker.ts", import.meta.url));
    workers.push(worker);
    let active: MapJob;
    const run = (job: MapJob) => { active = job; worker.postMessage(job.id); };
    worker.onmessage = ({ data }: MessageEvent<FixtureReport>) => {
      active.resolve(data);
      const next = queue.shift();
      if (next) run(next);
      else idle.push(run);
    };
    worker.onerror = (error) => {
      const report = { error: error.message || "Fixture map worker failed" };
      active.resolve(report);
      for (const job of queue.splice(0)) job.resolve(report);
      worker.terminate();
      workers.splice(workers.indexOf(worker), 1);
    };
    run(job);
  }
  return promise;
}

afterAll(() => { for (const worker of workers) worker.terminate(); });

async function mapReport(id: string) {
  const report = await readMap(id);
  if ("error" in report) throw new Error(`${id}: ${report.error}`);
  return report;
}

async function fixtureMap(id: FixtureMap) {
  return (await mapReport(id)).fixture!;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), OUT = V(0, 0, 1);
const board = (k: Kit): Board => { const pieces = k.hung.map((h) => h.drawn.body); return { lights: lightsOf(k.batches, pieces), works: k.works, batches: k.batches, hung: pieces }; };
/** Two tubes on a wall, a metre apart. */
const tubes = () => { const k = new Kit(); k.slab("concrete", -5, 5, 0, 6, -1, 0); for (const x of [-1, 1]) k.box("lampCool", x, 3, 0.05, 1, 0.06, 0.06, { solid: false }); return k; };
/** The nth light from the left. */
const lit = (b: Board, n: number) => b.lights.map((l, i) => ({ i, x: l.at[0] })).sort((p, q) => p.x - q.x)[n]!.i;
const mesh = (_: never, b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex([...b.idx]); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); };
/** Draws a board the way the world does. */
function draw(k: Kit) {
  const b = board(k), group = new THREE.Group(), movers = new Movers([...b.hung, ...k.works.flatMap((w) => w.parts.map((p) => p.drawn))], group, mesh as never), geos = new Map([...k.batches].map(([id, q]) => [id, mesh(id as never, q).geometry]));
  const fit = new Fittings(b, movers, k.hung.length, (on, id, list) => { if (on < 0) return [{ geo: geos.get(id)!, rest: k.batches.get(id)!.pos, list }]; const { geo, first, rest } = movers.shape(on, id); return [{ geo, rest, list: list.map((v) => v + first) }]; });
  return { b, fit, now: () => JSON.stringify([...geos.values(), ...group.children.map((m) => (m as THREE.Mesh).geometry)].map((g) => ["position", "shot"].map((n) => [...(g.getAttribute(n)?.array ?? [])]))) };
}

test("a round into a tube puts that one out for good, not the one beside it, and still lands where it would have", () => {
  const k = tubes(), b = board(k), f = new Fixtures(b); expect(b.lights.length).toBe(2); const walls: THREE.Vector3[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, gun = GUNS.find((g) => g.id === "barrett")!;
  const fx = { impact: (p: THREE.Vector3) => walls.push(p.clone()), whiz() {}, tracer() {}, puff() {}, trail() {}, streak() {} } as unknown as Fx, q = new Bullets(new Collision(k.soup), fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, fixtures: f });
  const shot = (x: number) => { q.fire({ origin: V(x, 3, 20), muzzle: V(x, 3, 20), dir: V(0, 0, -1), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 30; i++) q.update(1 / 60); };
  shot(0); expect(f.hits.some(Boolean)).toBe(false); shot(-1); const left = lit(b, 0), right = lit(b, 1); expect(!!f.hits[left]).toBe(true); expect(f.hits[right]).toBeNull(); expect(walls[1]!.x).toBeCloseTo(-1, 5); expect(walls[1]!.z).toBeCloseTo(0, 5);
  for (let i = 0; i < 60 * 120; i++) f.update(1 / 60); expect(f.gone(left)).toBe(1); expect(f.gone(right)).toBe(0); expect(f.moving).toBe(false); f.clear(); expect(f.gone(left)).toBe(0);
});
test("it flickers as it goes, never more than three times in a second, and ends dark", () => {
  const b = board(tubes()), f = new Fixtures(b); for (const i of [0, 1]) {
    f.strike(i, V(0, 3, 0), OUT); let rises = 0, was = 1, dark = 0; for (let t = 0; t < 1.5; t += 1 / 240) { const g = f.gone(i); if (g < 0.8 && was >= 0.8) rises++; if (g > 0.9) dark++; was = g; f.update(1 / 240); }
    expect(rises).toBeGreaterThan(1); expect(rises).toBeLessThanOrEqual(3); expect(dark).toBeGreaterThan(0); expect(f.gone(i)).toBe(1);
  }
  f.clear(); f.strike(0, V(0, 3, 0), OUT); f.update(0.5); const mid = f.hits[0]!.age; f.strike(0, V(0, 3, 0), OUT); expect(f.hits[0]!.age).toBe(mid); expect(DYING).toBeLessThan(1);
});
test("a shot-up street makes a few sounds, not one for every light", () => {
  const k = new Kit(); for (let i = 0; i < 40; i++) k.box("lampWarm", i * 0.4, 3, 0, 0.1, 0.1, 0.1, { solid: false }); let heard = 0; const f = new Fixtures(board(k), null, () => heard++); f.blast(V(8, 3, 1), 30, () => true); expect(f.hits.filter(Boolean).length).toBe(40); expect(heard).toBeLessThanOrEqual(4);
});
test("a blast only puts out what it reaches and can see", () => {
  const b = board(tubes()), out = (reach: number, sees: (p: THREE.Vector3) => boolean) => { const f = new Fixtures(b); f.blast(V(-1, 3, 1.5), reach, sees); return [lit(b, 0), lit(b, 1)].map((i) => !!f.hits[i]); };
  expect(out(1.6, () => true)).toEqual([true, false]); expect(out(9, () => true)).toEqual([true, true]); expect(out(9, () => false)).toEqual([false, false]);
});
test("a knock on a lampshade takes its bulb with it, and one far up the flex doesn't", () => {
  const make = () => { const k = new Kit(); hung(k, [0, 5, 0], () => { k.box("enamel", 0, 3, 0, 0.4, 0.2, 0.4, { solid: false }); k.box("lampWarm", 0, 2.88, 0, 0.1, 0.04, 0.1, { solid: false }); k.box("rubber", 0, 4, 0, 0.02, 2, 0.02, { solid: false }); }); return new Fixtures(board(k)); };
  const a = make(), c = make(); a.jolt(0, V(0.2, 3, 0), OUT); expect(a.hits.filter(Boolean).length).toBe(1); c.jolt(0, V(0, 4.6, 0), OUT); expect(c.hits.some(Boolean)).toBe(false);
});
test("a paper lantern that's hit goes dark with a wisp of smoke: no glass, no sparks, and no cracks in the paper", () => {
  const k = new Kit(); hung(k, [0, 4, 0], () => k.box("winWarm", 0, 3, 0, 0.4, 0.4, 0.4, { solid: false }), { soft: true }); const b = { ...board(k), paper: new Set([0]) }, heard: string[] = []; let smoke = 0, bits = 0; expect(b.lights.length).toBe(1);
  const f = new Fixtures(b, { emit: () => void smoke++, bit: () => void bits++, streak: () => void bits++ } as never, (cue) => heard.push(cue)); f.strike(0, V(0, 3, 0.2), OUT); for (let i = 0; i < 180; i++) f.update(1 / 60);
  expect(f.gone(0)).toBe(1); expect(heard).toEqual(["page_burst"]); expect(smoke).toBeGreaterThan(0); expect(bits).toBe(0);
});
test("a fire isn't a light bulb: nothing puts it out", () => {
  const k = new Kit(); aglow(k, () => k.box("lampWarm", 0, 1, 0, 0.3, 0.3, 0.3, { solid: false })); expect(board(k).lights.length).toBe(0);
});
test("a machine runs when its button is hit, not its belt, and is then as it was, or stays where it got to", () => {
  const make = (once: boolean) => { const k = new Kit(); machine(k, 2, [slides([1, 0, 0], 0.5, 3, () => k.box("rubber", 0, 1, 0, 2, 0.05, 0.5, { solid: false })), shifts([1, 0, 0], 1.5, () => k.box("wood", 0, 1.2, 0, 0.4, 0.3, 0.3, { solid: false })), turns([3, 1, 0], [0, 0, 1], once ? 0.5 : 1, () => k.box("wood", 3, 1, 0, 0.5, 0.2, 0.1, { solid: false })), button([0, 0, -1], () => k.box("paint", 5, 1, 0, 0.1, 0.1, 0.1, { solid: false })), runs([6, 2, 0], () => k.box("paint", 6, 1.5, 0, 0.02, 1, 0.02, { solid: false }))], { once }); return k; };
  const k = make(true), { b, fit, now } = draw(k), f = new Fixtures(b), rest = now(); expect(f.meet(V(0, 1.2, 5), V(0, 0, -1), 9)).toBeNull(); expect(f.meet(V(5, 1, 5), V(0, 0, -1), 9)?.who).toBe(0);
  f.strike(0, V(5, 1, 0), OUT); f.update(1); fit.show(f); const mid = now(); expect(mid).not.toBe(rest); for (let i = 0; i < 90; i++) f.update(1 / 60); fit.show(f); const done = now(); expect(done).not.toBe(rest); expect(done).not.toBe(mid); expect(f.moving).toBe(false);
  f.strike(0, V(5, 1, 0), OUT); fit.show(f); expect(now()).toBe(done); f.clear(); fit.show(f); expect(now()).toBe(rest); // a new round
});
test("a tap that may be hit again shuts itself off and draws exactly as it did", () => {
  const k = new Kit(); machine(k, 1, [button([0, -1, 0], () => k.box("paint", 0, 1, 0, 0.1, 0.1, 0.1, { solid: false })), runs([0, 1, 0.2], () => k.box("paint", 0, 0.8, 0.2, 0.02, 0.4, 0.02, { solid: false }))]); const { b, fit, now } = draw(k), f = new Fixtures(b), rest = now();
  for (let n = 0; n < 2; n++) { f.strike(0, V(0, 1, 0), OUT); f.update(0.5); fit.show(f); expect(now()).not.toBe(rest); f.update(0.6); fit.show(f); expect(now()).toBe(rest); }
});
test("a live wire is hit by a round that only just misses it, spits, whips about and hangs as it did", () => {
  const k = new Kit(), strung = (r: number) => k.cable([0, 4, -3], [0, 4, 3], 0.3, r); machine(k, 2, [sways([0, 4, 0], [0, 0, 1], 0.5, 6, () => strung(0.01))], { cue: "wire_zap", sparks: true, feel: () => strung(0.08) });
  const { b, fit, now } = draw(k), spat: number[] = [], heard: string[] = [], f = new Fixtures(b, { emit: () => spat.push(1) } as unknown as Fx, (cue) => heard.push(cue)), rest = now(), low = V(5, 3.7, 0);
  expect(f.meet(low.clone().setY(3.76), V(-1, 0, 0), 9)?.who).toBe(0); expect(f.meet(low.clone().setY(3.3), V(-1, 0, 0), 9)).toBeNull();
  f.strike(0, V(0, 3.7, 0), OUT); expect(heard).toEqual(["wire_zap"]); const first = spat.length; expect(first).toBeGreaterThan(5); f.update(0.1); fit.show(f); expect(now()).not.toBe(rest);
  for (let i = 0; i < 60; i++) f.update(1 / 60); expect(spat.length).toBeGreaterThan(first); f.update(1); fit.show(f); expect(now()).toBe(rest); expect(f.moving).toBe(false);
});
/** A tin tray four metres across that plays its hits back from a metre and a half above its middle, a trace that jumps with it, and a live box far off. */
const tray = () => { const k = new Kit(), hull = { pos: [-2, 0, -2, -2, 0, 2, 2, 0, 2, 2, 0, -2], idx: [0, 1, 2, 0, 2, 3] };
  machine(k, 5.4, [-1, 1].map((x) => hops([x, 0, 0], [0, 1, 0], 0.2, () => k.box("enamel", x, -0.02, 0, 1.9, 0.04, 4, { solid: false }))), { cue: null, hull, under: 0.1, echo: [0, 1.5, 0] });
  machine(k, 5, [runs([20, 1, 0], () => k.box("lampWarm", 20, 1, 0, 0.5, 0.3, 0.1, { solid: false }))], { cue: null, hears: true }); machine(k, 0.6, [], { cue: "wire_zap", feel: () => k.box("enamel", 40, 1, 0, 1, 1, 1, { solid: false }) }); return k; };
type Heard = { cue: string; at: number[]; loud: number; dull?: number; t: number };
const listen = (b: Board) => { const heard: Heard[] = []; let t = 0; const f = new Fixtures(b, undefined, (cue, at, loud, dull) => heard.push({ cue, at: at.toArray(), loud, dull, t })); return { f, heard, run: (s: number, each = () => {}) => { for (let n = Math.round(s * 60); n-- > 0;) { t += 1 / 60; f.update(1 / 60); each(); } } }; };
test("something with an echo rings where it's hit, then plays that back from its own middle, later, quieter and duller each time", () => {
  const { b, fit, now } = draw(tray()), { f, heard, run } = listen(b), rest = now(), hit = V(1.4, 0, 1); f.strike(0, hit, V(0, 1, 0)); expect(heard.map((h) => h.at)).toEqual([hit.toArray()]);
  const jumps: number[] = []; let t = 0; run(5.5, () => { t += 1 / 60; fit.show(f); if (now() !== rest) jumps.push(t); }); const back = heard.slice(1); expect(back.length).toBeGreaterThan(1); expect(back[0]!.t).toBeGreaterThan(0.9);
  for (const [i, h] of back.entries()) { const last = heard[i]!; expect(h.cue).toBe(heard[0]!.cue); expect(h.at).toEqual([0, 1.5, 0]); expect(h.t).toBeGreaterThan(last.t); expect(h.loud).toBeLessThan(last.loud); expect(h.dull!).toBeGreaterThan(last.dull ?? 0); }
  expect(jumps.length).toBeGreaterThan(0); expect(now()).toBe(rest); expect(f.moving).toBe(false);
});
test("fast fire still gets its echoes, and a blast of pellets rings once", () => {
  const { f, heard, run } = listen(board(tray())); for (let i = 0; i < 9; i++) f.strike(0, V(i / 9, 0, 0), V(0, 1, 0)); expect(heard.length).toBe(1); run(0.1);
  for (let i = 0; i < 30; i++) { f.strike(0, V(1, 0, 0), V(0, 1, 0)); run(0.1); } expect(heard.filter((h) => h.dull !== undefined).length).toBeGreaterThan(1);
});
test("what hears an echo jumps for that and nothing else, a hit elsewhere isn't echoed, a clip shows it and a new round stops it", () => {
  const { b, fit, now } = draw(tray()), { f, heard, run } = listen(b), rest = now(); f.strike(2, V(40, 1, 0.5), OUT); run(3); expect(heard.map((h) => h.cue)).toEqual(["wire_zap"]); expect(f.hits[1]).toBeNull();
  f.strike(0, V(1, 0, 0), V(0, 1, 0)); run(0.3); fit.show(f); const lit = now(); expect(lit).not.toBe(rest); const clip = new Fixtures(b); clip.load(f.save()); fit.show(clip); expect(now()).toBe(lit);
  const n = heard.length; f.clear(); run(3); fit.show(f); expect(now()).toBe(rest); expect(heard.length).toBe(n);
});
test("every map's lights are found, each corner belongs to one, and none is a whole ceiling", async () => {
  // Start the biggest maps first while workers are free.
  for (const size of SIZES.toReversed()) {
    for (const map of CATALOGUE) if (map.size === size) readMap(map.id);
  }
  let maps = 0;
  for (const { id } of CATALOGUE) {
    const { radii } = await mapReport(id);
    if (radii.length) maps++;
    for (const radius of radii) expect(radius).toBeLessThan(13);
  }
  expect(maps).toBeGreaterThan(40);
}, 300000);
test("Big Ear's dish answers wherever it's shot, from above and from underneath, and nothing round it does", async () => {
  const b = (await fixtureMap("bigear")).board, ear = b.works.findIndex((w) => w.echo) + b.lights.length, f = new Fixtures(b); expect(b.works.filter((w) => w.echo).length).toBe(1); expect(b.works.some((w) => w.hears)).toBe(true);
  let over = 0, under = 0; for (let x = -45; x <= 45; x += 5.3) for (let z = -45; z <= 45; z += 5.3) { if (f.meet(V(x, 6, z), V(0, -1, 0), 30)?.who === ear) over++; if (f.meet(V(x, -22, z), V(0, 1, 0), 26)?.who === ear) under++; } expect(over).toBeGreaterThan(150); expect(under).toBeGreaterThan(50);
  expect(f.meet(V(-3.2, 9.4, 105.3), V(2.8, -0.4, 1.9).normalize(), 6)?.who).not.toBe(ear); expect(f.meet(V(0, 6, 80), V(0, -1, 0), 30)?.who).not.toBe(ear);
});
test("what waits for a bell starts when that bell is knocked and by nothing else, and a clip that opens halfway shows it", () => {
  const k = new Kit(), bell = (x: number) => hung(k, [x, 3, 0], () => k.box("enamel", x, 2.8, 0, 0.2, 0.2, 0.2, { solid: false })), mine = bell(0); bell(2);
  machine(k, 2, [runs([0, 1, 0], () => k.box("lampWarm", 0, 1, 0, 0.5, 0.3, 0.1, { solid: false }))], { bells: [mine] }); const { b, fit, now } = draw(k), f = new Fixtures(b), rest = now(), who = b.lights.length;
  expect(f.meet(V(0, 1, 5), V(0, 0, -1), 9)).toBeNull(); f.jolt(mine + 1, V(2, 2.8, 0), OUT); expect(f.hits[who]).toBeNull(); f.jolt(mine, V(0, 2.8, 0), OUT); f.update(1); fit.show(f); const lit = now(); expect(lit).not.toBe(rest);
  const clip = new Fixtures(b); clip.load(f.save()); fit.show(clip); expect(now()).toBe(lit); f.update(1.1); fit.show(f); expect(now()).toBe(rest);
  f.jolt(mine, V(0, 2.8, 0), OUT); f.update(0.5); f.clear(); fit.show(f); expect(now()).toBe(rest); // a new round
});
test("the picture of a hit light goes back exactly with a new round, and a clip shows its own without spoiling the match's", () => {
  const { b, fit, now } = draw(tubes()), f = new Fixtures(b), rest = now(); f.strike(0, V(-1, 3, 0.08), OUT); f.update(2); fit.show(f); const dark = now(); expect(dark).not.toBe(rest); const clip = new Fixtures(b); fit.show(clip); expect(now()).not.toBe(dark); fit.show(f); expect(now()).toBe(dark);
  clip.load(f.save()); fit.show(clip); expect(now()).toBe(dark); expect(clip.gone(0)).toBe(1); f.clear(); fit.show(f); const { shot } = { shot: JSON.parse(now()).flat(1).flat() as number[] }, was = JSON.parse(rest).flat(1).flat() as number[]; expect(shot.length).toBe(was.length);
  // nothing gone and no hole anywhere, which is all the shader asks
  const light = new Fixtures(b); fit.show(light); for (const i of [0, 1]) expect(light.gone(i)).toBe(0); f.strike(1, V(1, 3, 0.08), OUT); fit.show(f); f.clear(); fit.show(f); expect(JSON.parse(now()).map((g: number[][]) => g[1]!.filter((_, i) => i % 4 === 0 || i % 4 === 3).some(Boolean))).not.toContain(true);
});
/** A sign of `n` letters half a metre apart, close enough together that they'd be one light if nobody had said they're letters. */
const letters = (n = 6) => { const k = new Kit(), piece = piecemeal(); for (let i = 0; i < n; i++) piece(k, i + 1, () => k.box("lampCool", i * 0.5, 3, 0, 0.5, 0.4, 0.05, { solid: false })); return k; };
test("a shot letter goes first and the rest of its sign after it, one at a time and outward, until it's all dark", () => {
  const b = board(letters()), heard: string[] = [], f = new Fixtures(b, null, (cue) => heard.push(cue)), n = [0, 1, 2, 3, 4, 5].map((i) => lit(b, i)); expect(b.lights.length).toBe(6); f.strike(n[1]!, V(0.5, 3, 0.03), OUT); expect(heard).toContain("neon_buzz");
  const when = new Map<number, number>(), flashes = [0, 0, 0, 0, 0, 0], was = n.map(() => 0); for (let t = 0; t < 8; t += 1 / 120) { n.forEach((i, j) => { const g = f.gone(i); if (g >= 0.9 && !when.has(j)) when.set(j, t); if (g < 0.8 && was[j]! >= 0.8) flashes[j]!++; was[j] = g; }); f.update(1 / 120); }
  const order = [...when].sort((p, q) => p[1] - q[1]).map(([j]) => j); expect(order[0]).toBe(1); expect(order.slice(1, 3).sort()).toEqual([0, 2]); expect(order.slice(3)).toEqual([3, 4, 5]); const times = [...when.values()].sort((p, q) => p - q); for (let j = 1; j < 6; j++) expect(times[j]! - times[j - 1]!).toBeGreaterThan(0.05);
  expect(times[1]).toBeGreaterThan(0.4); expect(Math.max(...times)).toBeLessThan(6); for (const c of flashes) expect(c).toBeLessThanOrEqual(3); for (const i of n) expect(f.gone(i)).toBe(1); expect(f.moving).toBe(false); expect(heard.filter((c) => c === "neon_buzz").length).toBe(1);
  f.clear(); for (const i of n) expect(f.gone(i)).toBe(0); expect(f.moving).toBe(false);
});
test("a letter that's waiting its turn goes at once when it's shot too, and a long sign is over about as soon as a short one", () => {
  const b = board(letters()), f = new Fixtures(b), last = lit(b, 5); f.strike(lit(b, 0), V(0, 3, 0.03), OUT); f.update(0.1); expect(f.gone(last)).toBeLessThan(0.5); f.strike(last, V(2.5, 3, 0.03), OUT); f.update(0.08); expect(f.gone(last)).toBeGreaterThan(0.9);
  const c = board(letters(40)), g = new Fixtures(c); g.strike(lit(c, 0), V(0, 3, 0.03), OUT); for (let i = 0; i < 6 * 60; i++) g.update(1 / 60); expect(c.lights.every((_, i) => g.gone(i) === 1)).toBe(true);
});
test("another sign beside it stays lit, and only what was hit has a hole in it", () => {
  const k = letters(3), piece = piecemeal(); piece(k, 1, () => k.box("lampCool", 1.5, 3, 0, 0.5, 0.4, 0.05, { solid: false })); const { b, fit, now } = draw(k), f = new Fixtures(b), rest = now(); f.strike(lit(b, 0), V(0, 3, 0.03), OUT); for (let i = 0; i < 300; i++) f.update(1 / 60);
  expect([0, 1, 2, 3].map((i) => f.gone(lit(b, i)))).toEqual([1, 1, 1, 0]); fit.show(f); const shot = JSON.parse(now()).flatMap((g: number[][]) => g[1]!) as number[], holed = b.lights.map((l) => l.corners[0]!.list.some((v) => Math.hypot(shot[v * 4 + 1]!, shot[v * 4 + 2]!) < 1 && shot[v * 4]! > 0));
  expect(holed.filter(Boolean).length).toBe(1); expect(holed[lit(b, 0)]).toBe(true); f.clear(); fit.show(f); expect(JSON.parse(now()).map((g: number[][]) => g[0])).toEqual(JSON.parse(rest).map((g: number[][]) => g[0])); for (const i of b.lights.keys()) expect(f.gone(i)).toBe(0);
});
test("a clip that starts with a sign halfway out goes on exactly as the match did", () => {
  const b = board(letters()), f = new Fixtures(b), clip = new Fixtures(b), all = (q: Fixtures) => b.lights.map((_, i) => q.gone(i)); f.strike(lit(b, 2), V(1, 3, 0.03), OUT); for (let i = 0; i < 70; i++) f.update(1 / 60); clip.load(JSON.parse(JSON.stringify(f.save())));
  for (let i = 0; i < 300; i++) { expect(all(clip)).toEqual(all(f)); clip.update(1 / 60); f.update(1 / 60); } expect(all(clip).every((g) => g === 1)).toBe(true);
});
test("every sign on Last Orders dies all the way, whichever letter is hit, and takes no window or lamp with it", async () => {
  const b = (await fixtureMap("lastorders")).board, signs = new Map<number, number[]>(); b.lights.forEach((l, i) => { if (l.sign) signs.set(l.sign, [...(signs.get(l.sign) ?? []), i]); }); expect(signs.size).toBeGreaterThan(30);
  for (const all of signs.values()) { const f = new Fixtures(b), i = all[all.length >> 1]!; f.strike(i, V(...b.lights[i]!.at), OUT); for (let t = 0; t < 7; t += 0.05) f.update(0.05); expect(b.lights.flatMap((_, j) => (f.gone(j) ? [j] : []))).toEqual(all); expect(all.every((j) => f.gone(j) === 1)).toBe(true); }
});
test("a clip starts with what was already out, shows what goes out in it, and a new round lights it all", async () => {
  const b = board(tubes()), f = new Fixtures(b), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("lastorders", 7); reel.tape.watch({ fixtures: f });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); f.update(1 / 60); reel.frame(me, [], false); } }, at = async (from: number, to: number) => {
    const s = read(await unpack(await pack({ map: "lastorders", shape: 7, format: 0, who: "", ...reel.tape.cut(from, to)! }))), first = s.roll.pieces[0]!, q = new Fixtures(b); let t = first.from; q.load(first.start.fixtures ?? []);
    for (const e of s.events) if (e.op.startsWith("fixtures.") && e.t <= to) { q.update(e.t - t); t = e.t; if (e.op === "fixtures.clear") q.clear(); else q.strike(...(e.args as [number, THREE.Vector3, THREE.Vector3])); } q.update(to - t); return [0, 1].map((i) => q.gone(i));
  };
  play(4); f.strike(0, V(-1, 3, 0), OUT); play(5); f.strike(1, V(1, 3, 0), OUT); play(4); const both = reel.tape.now; expect(await at(both - 12, both)).toEqual([1, 1]); expect(await at(both - 3, both)).toEqual([1, 1]); expect((await at(both - 12, both - 6))[1]).toBe(0);
  f.clear(); play(3); expect(await at(both - 2, reel.tape.now)).toEqual([0, 0]);
});
test("Night Shift's tubes, screens, taps and departures, and Blue Hour's windows and neon, all answer", async () => {
  const annex = (await fixtureMap("annex")).board, roofs = (await fixtureMap("rooftops")).board, has = (b: Board, s: string) => b.lights.filter((l) => l.corners.some((c) => c.surf === s)).length;
  expect(has(annex, "lampCool") + has(annex, "lens")).toBeGreaterThan(20); expect(has(annex, "drinks")).toBeGreaterThan(20); expect(annex.works.filter((w) => w.parts.some((p) => p.move === "flap")).length).toBe(2); expect(annex.works.filter((w) => w.parts.some((p) => p.move === "run")).length).toBe(4);
  expect(has(roofs, "winWarm")).toBeGreaterThan(50); expect(has(roofs, "neonRose")).toBeGreaterThan(5);
}, 120000);
test("a letter on a split-flap board turns through what it can say, stops on the right one for good, reads the same from its own side on both halves of a map, and a new round has the first back", () => {
  for (const flip of [false, true]) {
    const k = new Kit(), of = 5, steps = 13; let front = OUT; place(k, { yaw: flip ? 0.7 : 0, flip }, () => machine(k, 2, flaps(k, [0, 3, 0], [1, 0, 0], of, steps, (n, upper) => { const x = n * 0.2, y = upper ? 0.01 : -0.09; k.poly("paint", [[x, 3 + y, 0.01], [x + 0.1, 3 + y, 0.01], [x + 0.1, 3 + y + 0.08, 0.01], [x, 3 + y + 0.08, 0.01]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff); }), { once: true }));
    { const [q] = [...k.works[0]!.parts[0]!.drawn.values()]; front = V(q!.nor[0]!, q!.nor[1]!, q!.nor[2]!); } const along = V(...k.works[0]!.parts[0]!.axis), group = new THREE.Group(), b = board(k), movers = new Movers(k.works[0]!.parts.map((p) => p.drawn), group, mesh as never), fit = new Fittings(b, movers, 0, () => []), f = new Fixtures(b);
    /** Which text shows above the crack and which below, to somebody in front of it. */
    const reads = () => { const seen: Record<string, number[]> = { up: [], down: [] }; for (const m of group.children) { const g = (m as THREE.Mesh).geometry, p = g.getAttribute("position"), idx = g.index!; for (let i = 0; i < idx.count; i += 3) { const [a, c, e] = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, idx.getX(i + j))) as [THREE.Vector3, THREE.Vector3, THREE.Vector3], n = c.clone().sub(a).cross(e.clone().sub(a)); if (n.length() < 1e-6 || n.normalize().dot(front) < 0.99) continue; const mid = a.add(c).add(e).divideScalar(3); (mid.y > 3 ? seen.up : seen.down)!.push(Math.floor(Math.abs(mid.dot(along)) / 0.2 + 1e-6)); } } return JSON.stringify([...new Set(seen.up)]) + JSON.stringify([...new Set(seen.down)]); };
    fit.show(f); expect(reads()).toBe("[0][0]"); f.strike(0, V(0, 3, 0), OUT); const said = new Set<string>(); for (let i = 0; i < 130; i++) { f.update(1 / 60); fit.show(f); said.add(reads()); } for (let n = 0; n < of; n++) expect(said.has(`[${n}][${n}]`)).toBe(true); expect(reads()).toBe(`[${steps % of}][${steps % of}]`);
    f.strike(0, V(0, 3, 0), OUT); f.update(0.5); fit.show(f); expect(reads()).toBe(`[${steps % of}][${steps % of}]`); f.clear(); fit.show(f); expect(reads()).toBe("[0][0]");
  }
});
test("a lamp that comes off its hook is dark and hangs there until the next round, and what a train shakes is still again after it", () => {
  const k = new Kit(), lamp = hung(k, [0, 4, 0], () => k.box("lampCool", 1, 3.9, 0, 2, 0.06, 0.1, { solid: false })), sign = hung(k, [6, 4, 0], () => k.box("paint", 6, 3, 0, 1, 0.3, 0.05, { solid: false })); machine(k, 1.6, [sags(k, lamp, [0, 0, -1], 0.4)], { once: true, bells: [lamp] }); machine(k, 3, [button([0, 0, -1], () => k.box("paint", 9, 1, 0, 0.1, 0.1, 0.1, { solid: false })), shakes(k, sign, [0, 0, 1], 0.02, 20)], { once: true });
  const { b, fit, now: all } = draw(k), f = new Fixtures(b), now = () => JSON.stringify((JSON.parse(all()) as unknown[][]).map(([where]) => where)), rest = now(); f.jolt(lamp, V(1, 3.9, 0), OUT); for (let i = 0; i < 200; i++) f.update(1 / 60); fit.show(f); const down = now(); expect(down).not.toBe(rest); expect(f.gone(0)).toBe(1); expect(f.moving).toBe(false); for (let i = 0; i < 200; i++) f.update(1 / 60); fit.show(f); expect(now()).toBe(down); f.clear(); fit.show(f); expect(now()).toBe(rest);
  f.strike(b.lights.length + 1, V(9, 1, 0), OUT); f.update(1.52); fit.show(f); expect(now()).not.toBe(rest); f.update(2); fit.show(f); expect(now()).toBe(rest);
});
test("Night Shift's boards go from wherever they're hit, and no strip light comes down to where anybody's head is", async () => {
  const { board: b } = await fixtureMap("annex"), f = new Fixtures(b), first = b.lights.length, boards = b.works.flatMap((w, j) => (w.cue === "flap_board" ? [first + j] : [])); expect(boards.length).toBe(2);
  for (const [n, z] of [[boards[0]!, 6], [boards[1]!, -6]] as const) for (const side of [-1, 1]) for (const [x, y] of [[-15, 3.3], [-14.05, 3.6], [-13.1, 4], [-14.4, 4.1]] as const) expect(f.meet(V(x, y, z + side * 3), V(0, 0, -side), 6)?.who).toBe(n);
  const lamps = b.works.filter((w) => w.parts.some((p) => p.move === "sag")); expect(lamps.length).toBeGreaterThan(10); for (const w of lamps) { const p = w.parts[0]!, m = stance(p, Infinity)!; let low = Infinity; for (const q of b.hung[p.hung!]!.values()) for (let i = 0; i < q.pos.length; i += 3) low = Math.min(low, V(q.pos[i]!, q.pos[i + 1]!, q.pos[i + 2]!).applyMatrix4(m).y); expect(low).toBeGreaterThan(2.6); expect(low).toBeLessThan(p.pivot[1] - 0.4); }
}, 60000);
test("Crossing Guard's four gongs each wake the tram they're on, either box by the road changes the lights, and its wires are live", async () => {
  const b = (await fixtureMap("crossingguard")).board, f = new Fixtures(b), first = b.lights.length, running = () => b.works.flatMap((_, j) => (f.hits[first + j] ? [j] : []));
  const trams = b.works.flatMap((w) => w.bells ?? []); expect(trams.length).toBe(4); const woke = trams.map((n) => { f.clear(); f.jolt(n, V(0, 0, 0), OUT); return running(); }); expect(woke.map((w) => w.length)).toEqual([1, 1, 1, 1]); expect(new Set(woke.flat()).size).toBe(2);
  // from the road, at the box on each side of it
  for (const side of [1, -1]) { f.clear(); const hit = f.meet(V(8, 6.6, 0), V(2.86, 0, side * 8.9).normalize(), 12); expect(hit?.who).toBeGreaterThanOrEqual(first); expect(b.works[hit!.who - first]!.button).toBe(true); }
  // a round into the red man breaks him, and one into the dark glass under him still changes them
  const red = b.lights.findIndex((l) => l.corners.some((c) => c.surf === "lampRed") && l.at[2] > 0), [x, h] = b.lights[red]!.at; expect(f.meet(V(x, h, 0), OUT, 12)?.who).toBe(red); expect(b.works[f.meet(V(x, h - 0.48, 0), OUT, 12)!.who - first]!.button).toBe(true);
  expect(b.works.filter((w) => w.sparks).length).toBe(4);
}, 120000);
test("a clapperboard claps shut at once, eases open again, and can be clapped again", () => {
  const k = new Kit(); machine(k, 1.3, [snaps([0, 1, 0], [0, 0, 1], -0.06, () => k.box("wood", 0.5, 1, 0, 1, 0.07, 0.03, { solid: false }))], { cue: "slate_clap" }); const { b, fit, now } = draw(k), heard: string[] = [], f = new Fixtures(b, null, (cue) => heard.push(cue)), open = now(); const at = (secs: number) => { f.update(secs); fit.show(f); return now(); };
  const hit = () => f.strike(b.lights.length, V(0.5, 1, 0), OUT); hit(); const shut = at(0.06); expect(shut).not.toBe(open); expect(at(0.3)).toBe(shut); const half = at(0.6); expect(half).not.toBe(shut); expect(half).not.toBe(open); expect(at(1)).toBe(open); hit(); expect(at(0.06)).toBe(shut); expect(heard).toEqual(["slate_clap", "slate_clap"]);
  f.clear(); fit.show(f); expect(now()).toBe(open);
});
/** Two arches, 5 m and 25 m from a bell, that let dust down as it rings. */
const arches = () => { const k = new Kit(); hung(k, [0, 9, 0], () => k.box("rust", 0, 8, 0, 1, 1, 1, { solid: false }), { toll: "church" }); machine(k, 4, [sheds([5, 8, 0], [0, 0, 1], 1), sheds([25, 8, 0], [0, 0, 1], 1)], { rung: 0, cue: null, spread: { speed: 33, dust: 0xffffff } }); return k; };
/** What falls in a board, and when. */
function falls(b: Board) { const all: { t: number; x: number }[] = [], at = { t: 0 }, f = new Fixtures(b, { emit: (o: { pos: THREE.Vector3 }) => all.push({ t: at.t, x: o.pos.x }), bit() {} } as unknown as Fx); return { f, all, run: (secs: number) => { for (let i = 0; i < secs * 60; i++) { at.t += 1 / 60; f.update(1 / 60); } } }; }
test("a ringing bell shakes dust from the near arch first, then the far one, and it's over in seconds", () => {
  const { f, all, run } = falls(board(arches())); f.blast(V(5, 7, 0), 9, () => true); run(1); expect(all.length).toBe(0); // a grenade under an arch isn't a bell
  expect(f.toll(1, V(0, 8, 0))).toBe(0); expect(f.toll(0, V(0, 8, 0))).toBeCloseTo(25, 5); run(5); const from = (x: number) => all.filter((p) => Math.abs(p.x - x) < 2).map((p) => p.t - 1);
  expect(Math.min(...from(5))).toBeLessThan(0.3); expect(Math.min(...from(25))).toBeGreaterThan(0.7); expect(Math.max(...all.map((p) => p.t - 1))).toBeLessThan(2.5); expect(f.moving).toBe(false);
  const n = all.length; f.toll(0, V(0, 8, 0)); run(0.3); f.clear(); const cut = all.length; expect(cut).toBeGreaterThan(n); run(2); expect(all.length).toBe(cut); // a new round
});
test("a clip hears a bell ring in the middle of it and brings the dust down too, and one that opens while it falls goes on with it", async () => {
  const b = board(arches()), live = falls(b).f, reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("lastorders", 7); reel.tape.watch({ fixtures: live });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); live.update(1 / 60); reel.frame(me, [], false); } }; play(5); live.toll(0, V(0, 8, 0)); play(5);
  const s = read(await unpack(await pack({ map: "lastorders", shape: 7, format: 0, who: "", ...reel.tape.cut(reel.tape.now - 7, reel.tape.now)! }))), rings = s.events.filter((q) => q.op === "fixtures.strike"); expect(rings.length).toBe(1);
  const clip = falls(b); clip.f.strike(...(rings[0]!.args as [number, THREE.Vector3, THREE.Vector3])); clip.run(4); for (const x of [5, 25]) expect(clip.all.some((p) => Math.abs(p.x - x) < 2)).toBe(true);
  const a = falls(b), late = falls(b); a.f.toll(0, V(0, 8, 0)); a.run(0.5); late.f.load(a.f.save()); late.run(2); expect(late.all.some((p) => p.x > 20)).toBe(true);
});
test("one shot at Evensong's good bell brings dust down on both halves, never so much that nothing else is drawn", async () => {
  const { board: b, bells } = await fixtureMap("evensong"), rung = b.works.filter((w) => w.rung !== undefined); expect(rung.length).toBe(1); expect(bells[rung[0]!.rung!]!.toll).toBe("church");
  const { f, all, run } = falls(b), at = V(...bells[rung[0]!.rung!]!.at); f.eye = V(0, 1.7, 0); f.toll(rung[0]!.rung!, at); run(4); expect(all.some((p) => p.x > 3)).toBe(true); expect(all.some((p) => p.x < -3)).toBe(true); expect(all.length).toBeLessThan(1000);
});
test("a round into a steam engine's pipe lets a jet out of the hole for a few seconds, too thin to hide anybody, and it can be hit again", async () => {
  const { board: b } = await fixtureMap("coldhalt"), puffs: { pos: THREE.Vector3; vel: THREE.Vector3; life: number; size: number; grow: number; alpha: number; drag: number; left: number }[] = [], heard: string[] = []; expect(b.works.filter((w) => w.steam).length).toBe(4);
  const f = new Fixtures(b, { emit: (o: never) => puffs.push({ ...(o as (typeof puffs)[number]), left: (o as { life: number }).life }) } as unknown as Fx, (cue) => heard.push(cue)), from = V(0.2, 2.2, -37), hit = f.meet(from, V(-3.5, 3.01, -39).sub(from).normalize(), 9)!; expect(b.works[hit.who - b.lights.length]!.steam).toBe(true);
  f.strike(hit.who, hit.point, hit.normal); expect(heard).toEqual(["steam_hiss"]); let far = 0;
  for (let i = 0; i < 360; i++) { f.update(1 / 60); for (const p of puffs) { p.left -= 1 / 60; p.vel.multiplyScalar(Math.exp(-p.drag / 60)); p.pos.addScaledVector(p.vel, 1 / 60); if (p.left > 0) far = Math.max(far, p.pos.distanceTo(hit.point) + p.size + p.grow * (p.life - p.left)); } }
  // a person is 1.8 high, and what spreads at all is never more than half as thick as a wall
  expect(puffs.length).toBeGreaterThan(100); expect(far).toBeGreaterThan(0.6); expect(far).toBeLessThan(2.6); for (const p of puffs) { const wide = p.size + p.grow * p.life; expect(wide).toBeLessThan(0.5); if (wide > 0.1) expect(p.alpha).toBeLessThanOrEqual(0.5); }
  expect(f.moving).toBe(false); const n = puffs.length; f.update(1); expect(puffs.length).toBe(n); f.strike(hit.who, hit.point, hit.normal); expect(heard.length).toBe(2); f.update(0.5); expect(puffs.length).toBeGreaterThan(n);
});
/** Something to fire Barrett rounds with, which lets each fly for half a second. */
function range(world: Collision, f: Fixtures) {
  const fx = { impact() {}, whiz() {}, tracer() {}, puff() {}, trail() {}, streak() {} } as unknown as Fx, gun = GUNS.find((g) => g.id === "barrett")!, me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor;
  const q = new Bullets(world, fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, fixtures: f });
  return (from: THREE.Vector3, dir: THREE.Vector3) => { q.fire({ origin: from, muzzle: from, dir, speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 30; i++) q.update(1 / 60); };
}
const north = V(0, 0, -1);
const out = (b: Board, f: Fixtures) => b.lights.filter((_, i) => f.hits[i]).map((l) => [+l.at[0].toFixed(1), +l.at[2].toFixed(1)]);
test("one window of a pair goes dark by itself, with glass falling out, and none behind it goes too", () => {
  const k = new Kit(); for (const z of [0, -10]) for (const x of [-0.5, 0.5]) k.box("winWarm", x, 3, z, 0.9, 1.3, 0.02, { solid: false }); // a metre from middle to middle, as on the houses across the water
  let glass = 0; const b = board(k), heard: string[] = [], f = new Fixtures(b, { emit() {}, bit: () => void glass++ } as never, (cue) => heard.push(cue)); expect(b.lights.length).toBe(4); const fire = range(new Collision(k.soup), f);
  fire(V(0.5, 3.2, 20), north); expect(out(b, f)).toEqual([[0.5, 0]]); expect(glass).toBeGreaterThan(5); expect(heard).toContain("bottle_break");
  fire(V(0.5, 3.2, 20), north); expect(out(b, f)).toEqual([[0.5, 0]]); // the hole hides them still
});
test("a round through a wall still puts out what's in the room behind, window or no window", () => {
  const k = new Kit(); k.box("winWarm", 0, 3, 0.1, 0.9, 1.3, 0.02, { solid: false }); k.box("wood", 0, 3, 0, 4, 4, 0.05); k.box("lampCool", 0, 3, -2, 1, 0.06, 0.06, { solid: false }); const b = board(k), f = new Fixtures(b);
  range(new Collision(k.soup), f)(V(0, 3, 20), north); expect(out(b, f).length).toBe(2);
});
test("every lit window of Blue Hour in plain view of a roof goes out when it's shot, and no other window with it", async () => {
  const { board: b, soup } = await fixtureMap("rooftops"), world = new Collision(soup!), f = new Fixtures(b), fire = range(world, f); let shot = 0;
  for (const eye of [V(-3, 1.6, 49), V(3, 1.6, -49), V(3, 4.6, 28), V(-15, 6, 18)]) for (const [i, l] of b.lights.entries()) {
    const { surf, list } = l.corners[0]!, pos = b.batches.get(surf)?.pos; if (!l.pane || !pos) continue;
    // the middle of one pane, since there's a bar across the middle of the window
    const at = V(0, 0, 0); for (const v of list.slice(0, 4)) at.add(V(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!)); at.divideScalar(4); const d = at.sub(eye), far = d.length(); d.divideScalar(far);
    if (far > 200 || world.cast(eye, d, far - 0.2) || f.meet(eye, d, far + 1)?.who !== i) continue;
    fire(eye.clone(), d); expect(f.hits[i]).not.toBeNull(); expect(b.lights.filter((q, j) => q.pane && f.hits[j]).length).toBe(1); f.clear(); shot++;
  } expect(shot).toBeGreaterThan(100);
}, 120000);
