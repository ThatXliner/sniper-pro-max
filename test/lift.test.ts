import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import { LooseDrawn } from "../src/engine/loose";
import { Collision } from "../src/engine/world";
import { Bells, loosely } from "../src/game/bells";
import type { Settings } from "../src/game/config";
import { Fixtures, type Board } from "../src/game/fixtures";
import type { Fx } from "../src/game/fx";
import { LooseThings } from "../src/game/loose";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Hung } from "../src/world/kit";
import { lightsOf } from "../src/world/lights";
import type { V3 } from "../src/world/parts/forms";
import { pine } from "../src/world/parts/green";
import { cable, hung } from "../src/world/parts/hung";
import { place } from "../src/world/parts/plan";
import { button, machine } from "../src/world/parts/machine";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), at = (v: V3) => V(...v);
/** A cable ten metres up between two masts forty metres apart, a point on it every two metres, with a chair every five. */
function lift() {
  const k = new Kit(), box = (x: number, y: number, z: number, w: number, h: number, d: number) => void k.box("wood", x, y, z, w, h, d, { solid: false }), on = cable(k, Array.from({ length: 21 }, (_, i): V3 => [0, 10, i * 2]), ([, , z]) => z === 0 || z === 40, (a, b) => box(0, 10, (a[2] + b[2]) / 2, 0.05, 0.05, 2));
  for (let z = 5; z <= 35; z += 5) hung(k, [0, 10, z], () => box(0, 6.5, z, 1.2, 0.1, 3), { toll: "chair", weight: 1, most: 0.15, dies: 0.13, strung: on([0, 10, z]), seat: { at: [0, 6.6, z], half: [0.6, 1.5] } }); return k;
}
const seats = (list: readonly unknown[]) => list.flatMap((b, i) => ((b as Hung).seat ? [i] : [])), lean = (b: Bells, i: number) => Math.hypot(b.state[i]!.x, b.state[i]!.z) * loosely(b.state[i]!);
const shot = (b: Bells, i: number, hard = 0.4) => b.strike(i, at(b.list[i]!.at), V(-hard, 0, 0));
/** Runs it, and says how far each chair leaned at most and when it first did. */
function watch(b: Bells, secs: number, each = () => {}) { const all = seats(b.list), most = all.map(() => 0), from = all.map(() => Infinity); for (let t = 0; t < secs; t += 1 / 60) { each(); b.update(1 / 60); all.forEach((i, n) => { const l = lean(b, i); if (l > 0.004 && from[n] === Infinity) from[n] = t; most[n] = Math.max(most[n]!, l); }); } return { most, from }; }
const body = (z: number, vx = 0, vz = 0, x = 0, y = 6.6) => ({ alive: true, pos: V(x, y, z), vel: V(vx, 0, vz) });

test("a shot chair swings, and the ones along the cable swing after it, later and less the further off they are", () => {
  const b = new Bells(lift().hung), all = seats(b.list); shot(b, all[3]!); const { most, from } = watch(b, 4); expect(most[3]).toBeGreaterThan(0.07); expect(most[3]).toBeLessThanOrEqual(0.151);
  for (const way of [1, -1]) for (let n = 1; n <= 3; n++) { expect(most[3 + n * way]).toBeGreaterThan(0.01); expect(most[3 + n * way]).toBeLessThan(most[3 + (n - 1) * way]!); expect(from[3 + n * way]).toBeGreaterThan(from[3 + (n - 1) * way]!); }
});
test("the cable heaves where the knock is, not where a mast holds it, and all of it is still again within half a minute", () => {
  const b = new Bells(lift().hung), all = seats(b.list), { wire } = (b.list[all[3]!] as Hung).strung!; shot(b, all[3]!); let most = 0; for (let i = 0; i < 60; i++) { b.update(1 / 60); most = Math.max(most, Math.abs(b.heave(wire, 20))); for (const end of [0, 40]) expect(Math.abs(b.heave(wire, end))).toBeLessThan(1e-9); } expect(most).toBeGreaterThan(0.05); expect(most).toBeLessThan(0.4);
  let secs = 1; for (; b.moving && secs < 60; secs += 1 / 60) b.update(1 / 60); expect(secs).toBeLessThan(30); expect(b.heave(wire, 20)).toBe(0); shot(b, all[3]!); b.update(0.2); b.clear(); expect(b.moving).toBe(false); expect(b.heave(wire, 20)).toBe(0);
});
test("a chair somebody stands on hardly moves, even when it's shot", () => {
  const free = new Bells(lift().hung), held = new Bells(lift().hung), i = seats(free.list)[3]!, me = body(20); for (let n = 0; n < 60; n++) { held.tread(me, []); held.update(1 / 60); } shot(free, i); shot(held, i); const a = watch(free, 3), b = watch(held, 3, () => held.tread(me, [])); expect(b.most[3]).toBeLessThan(a.most[3]! * 0.2); expect(b.most[3]).toBeLessThan(0.02);
});
test("landing on one and jumping off moves it and the ones beside it, no further, and only whoever did it hears it", () => {
  for (const mine of [true, false]) {
    const heard: number[] = [], b = new Bells(lift().hung, (_, i) => heard.push(i)), all = seats(b.list), away = body(500), who = body(20, 0, 9), go = () => (mine ? b.tread(who, []) : b.tread(away, [who])); watch(b, 0.4, go); who.pos.set(0, 7.2, 21.4); const { most } = watch(b, 3, go);
    expect(most[3]).toBeGreaterThan(0.01); expect(most[3]).toBeLessThan(0.1); for (const n of [0, 1, 5, 6]) expect(most[n]).toBeLessThan(0.004); expect(heard.every((i) => i === all[3])).toBe(true); expect(heard.length > 0).toBe(mine); expect(b.moving && watch(b, 6, go) && b.moving).toBe(false);
  }
});
test("nobody's given away: walking on, passing underneath or going by sets nothing swinging that can be seen", () => {
  for (const who of [body(20, 0, 3), body(20, 0, 9, 0, 4), body(20, 0, 9, 3)]) { const b = new Bells(lift().hung), { most } = watch(b, 2, () => b.tread(body(500), [who])); expect(Math.max(...most)).toBeLessThan(0.004); }
});
test("a clip that starts while the knock is still on its way down the cable goes on as the match did", async () => {
  const k = lift(), b = new Bells(k.hung), all = seats(k.hung), who = body(20, 0, 9), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("firstlift", 7); reel.tape.watch({ bells: b });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); b.tread(who, []); b.update(1 / 60); reel.frame(me, [], false); } }; play(6); shot(b, all[0]!); play(0.5); const mid = reel.tape.now; play(1.5); who.pos.y = 8; play(0.5); const now = reel.tape.now;
  for (const from of [mid - 3, mid]) {
    const s = read(await unpack(await pack({ map: "firstlift", shape: 7, format: 0, who: "", ...reel.tape.cut(from, now)! }))), first = s.roll.pieces[0]!, q = new Bells(k.hung); let t = first.from; q.load(first.start.bells ?? []);
    for (const e of s.events) if (e.op.startsWith("bells.")) { q.update(e.t - t); t = e.t; (q as unknown as Record<string, (...a: unknown[]) => void>)[e.op.slice(6)]!(...e.args); } q.update(now - t); for (const i of all) expect(Math.abs(lean(q, i) - lean(b, i))).toBeLessThan(0.02);
  }
});

/** A snowy pine nine metres tall, and what draws its branches. */
function tree() {
  const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); pine(k, [0, 0, 0], { snow: true, h: 9 }); const b = k.batches.get("leaves")!, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(b.col, 3));
  const l = new LooseThings(k.looseThings, new Collision(k.soup)), drawn = new LooseDrawn(k.looseThings, new THREE.Group(), () => new THREE.Mesh(), () => {}, undefined, () => g), pos = g.getAttribute("position"), white = (from: number, to: number) => { let s = 0, n = 0; for (let i = 0; i < pos.count; i++) if (pos.getY(i) >= from && pos.getY(i) < to) { s += g.getAttribute("color").getX(i); n++; } return s / n; }; return { l, drawn, white, all: () => [...g.getAttribute("color").array] };
}
test("a round through a snowy pine brings its snow down from there to the ground, and a new round has it white again", () => {
  const { l, drawn, white, all } = tree(), was = all(), top = white(7.5, 9), low = white(1, 3); const hit = l.meet(V(0, 4.5, 6), V(0, 0, -1), 20)!; l.strike(hit.i, hit.point, V(0, 0, -0.3)); l.update(0.1); drawn.show(l); expect(white(1, 3)).toBeCloseTo(low, 5); for (let i = 0; i < 180; i++) l.update(1 / 60); drawn.show(l); expect(white(1, 3)).toBeLessThan(low * 0.5); expect(white(7.5, 9)).toBeCloseTo(top, 5); expect(l.moving).toBe(false);
  // a clip has its own snow, and the match gets its bare tree back
  const bare = all(); drawn.show(new LooseThings(l.list, null)); expect(all()).toEqual(was); drawn.show(l); expect(all()).toEqual(bare); l.clear(); drawn.show(l); expect(all()).toEqual(was);
});
test("nobody going by a snowy pine brings anything down, however hard they land", () => { const { l } = tree(); l.thud(V(0.8, 0, 0.8)); expect(l.falls.size).toBe(0); });
test("every snowy pine on every map sheds its own branches and nobody else's", async () => {
  for (const id of ["firstlift", "thinice", "coldhalt", "hothouse"]) {
    const k = buildKit(await loadMap(id)), pos = k.batches.get("leaves")?.pos ?? [], trees = k.looseThings.filter((t) => t.leaves); expect(trees.length).toBeGreaterThan(id === "firstlift" ? 100 : 0);
    for (const { at: [x, , z], half: [w, h], leaves: [from, to] = [0, 0] } of trees) { expect(to).toBeGreaterThan(from); expect(to * 3).toBeLessThanOrEqual(pos.length); for (let i = from; i < to; i++) if (Math.hypot(pos[i * 3]! - x, pos[i * 3 + 2]! - z) > w * 2.6 + h * 0.2) throw new Error(`${id}: a branch ${i} far off the tree at ${x}, ${z}`); }
  }
});

test("the snow gun coughs twice, then blows, all of it the way its drum points, and then it's quiet", () => {
  const k = new Kit(); place(k, { x: 5, yaw: Math.PI / 2 }, () => machine(k, 3.2, [button([0, 0, -1], () => k.box("paint", 0, 1, 0, 0.5, 0.5, 0.5, { solid: false }), 0.05)], { cue: "can_clank", spills: { what: "snow", at: [0, 1.2, 0.5], way: [0, 0, 1] } }));
  const puffs: { t: number; v: THREE.Vector3; p: THREE.Vector3 }[] = [], heard: string[] = []; let t = 0; const f = new Fixtures({ lights: lightsOf(k.batches, []), works: k.works, batches: k.batches, hung: [] } as Board, { emit: (o: { pos: THREE.Vector3; vel?: THREE.Vector3 }) => void puffs.push({ t, v: o.vel!.clone(), p: o.pos.clone() }) } as unknown as Fx, (cue) => heard.push(cue)), way = at(k.works[0]!.spills!.way), i = f.hits.length - 1;
  expect(Math.abs(way.x)).toBeCloseTo(1, 5); f.strike(i, V(5, 1, 0), V(0, 0, 1)); for (; t < 6; t += 1 / 60) f.update(1 / 60); const gaps = puffs.filter((p, n) => n && p.t - puffs[n - 1]!.t > 0.25).length; expect(gaps).toBe(2); expect(heard).toEqual(["can_clank", "hairspray", "hairspray", "hairspray"]); for (const p of puffs) { expect(p.v.dot(way)).toBeGreaterThan(3); expect(p.p.distanceTo(V(5, 1.2, 0))).toBeLessThan(0.6); } expect(puffs.at(-1)!.t).toBeLessThan(3.2); expect(f.moving).toBe(false);
});

test("First Lift's chairs all hang on its cable and can be shot, and its icicles, eaves and pines come down", async () => {
  const k = buildKit(await loadMap("firstlift")), b = new Bells(k.hung), all = seats(k.hung); expect(all.length).toBe(48);
  for (const i of all) { const h = k.hung[i]!, c = new Bells(k.hung); expect(h.strung).not.toBeNull(); c.strike(i, at(h.at), V(-0.3, 0, 0)); c.update(0.6); expect(all.filter((n) => c.state[n]!.moving).length).toBeGreaterThan(1); }
  // no kinks: from one stretch of cable to the next it never turns by more than a few degrees
  const by = new Map<unknown, Hung[]>(); for (const h of k.hung) if (h.strung && !h.most) by.set(h.strung.wire, [...(by.get(h.strung.wire) ?? []), h]); expect(by.size).toBe(4);
  for (const run of by.values()) run.sort((p, q) => p.strung!.from - q.strung!.from).forEach((h, i) => { if (i) expect(at(h.strung!.way).angleTo(at(run[i - 1]!.strung!.way))).toBeLessThan(0.2); });
  expect(b.moving).toBe(false); const does = (d: string) => k.looseThings.filter((t) => t.kind.does === d).length; expect(does("drops")).toBeGreaterThan(100); expect(does("slides")).toBeGreaterThan(100); expect(does("sheds")).toBeGreaterThan(100);
});
