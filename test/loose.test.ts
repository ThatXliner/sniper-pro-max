import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import cues from "../src/engine/cues.json";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets } from "../src/game/bullets";
import { GUNS, type Settings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { LeavesDrawn } from "../src/engine/leaves";
import { LooseDrawn } from "../src/engine/loose";
import { LooseThings, type Chunk } from "../src/game/loose";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Batch, type LooseKind } from "../src/world/kit";
import { jungleTree } from "../src/world/parts/green";
import { comesOff, crumbles, leafy, LOOSE, loose, ware } from "../src/world/parts/loose";
import { place } from "../src/world/parts/plan";
import { clod, crest } from "../src/world/maps/thinice/snow";
import { luck } from "../src/world/parts/hand";

setDefaultTimeout(60_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), gun = GUNS.find((g) => g.id === "barrett")!;
/** A wall to the north with a row of little things hung on it four metres up, over a floor. */
const row = (kind: LooseKind | keyof typeof LOOSE = "icicle", n = 5, gap = 0.6) => { const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); k.slab("concrete", -9, 9, 0, 6, -1, 0); for (let i = 0; i < n; i++) loose(k, kind, (g) => g.box("wood", (i - (n - 1) / 2) * gap, 4, 0.15, 0.1, 0.4, 0.1, { bevel: 0 })); return k; };
/** A roof sloping south from a ridge at z 0, its eaves three metres up at z 3, with six lumps of snow side by side on its lower half. */
const roof = () => { const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); for (let i = 0; i < 6; i++) clod(k, (u, v) => [i - 3 + u, 4 - v, 2 + v], () => 0.12, 0.9); return k; };
const open = (k = row(), heard: string[] = []) => new LooseThings(k.looseThings, new Collision(k.soup), null, ([cue]) => heard.push(cue));
const run = (l: LooseThings, secs: number, hz = 60) => { for (let i = 0; i < Math.round(secs * hz); i++) l.update(1 / hz); };
const off = (l: LooseThings) => l.list.map((_, i) => i).filter((i) => !l.whole(i));
const spot = (l: LooseThings, i: number) => { const p = V(0, 0, 0), s = l.pose(i, p, new THREE.Quaternion()); return { p, ...s }; };
const rows = (l: LooseThings) => l.list.map((_, i) => { const { p, size, heap } = spot(l, i); return [l.whole(i), size, heap, ...p.toArray().map((v) => Math.round(v * 1e3) / 1e3)]; });
const poke = (l: LooseThings, x: number, y = 4.2, push = 0.3) => { const t = l.meet(V(x, y, 5), V(0, 0, -1), 9); if (t) l.strike(t.i, t.point, V(0, 0, -push)); return t; };

test("a round knocks it off and goes on to be stopped where it always was, and leaves no mark hanging where it was", () => {
  const k = row(), l = open(k), marks: THREE.Vector3[] = [], me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor, fx = { impact: (q: THREE.Vector3) => marks.push(q.clone()), whiz() {}, tracer() {}, puff() {}, trail() {} } as unknown as Fx;
  const shots = (list: LooseThings | null) => { marks.length = 0; const b = new Bullets(new Collision(k.soup), fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, ...(list && { loose: { list, onLoose: (t, d, h) => list.strike(t.i, t.point, d.clone().multiplyScalar(h)) } }) }); b.fire({ origin: V(0, 4.2, 5), muzzle: V(0, 4.2, 5), dir: V(0, 0, -1), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 20; i++) b.update(1 / 60); return marks.map((m) => m.toArray()); };
  const plain = shots(null); expect(plain.length).toBeGreaterThan(0); expect(l.whole(2)).toBe(true); expect(shots(l)).toEqual(plain); expect(off(l)).toEqual([2]);
  expect(l.on(V(0, 4.2, 0.2))).toBe(true); expect(l.on(V(0.3, 4.2, 0))).toBe(false);
});
test("it falls, lands on what's under it and stays gone, and a new round has it back where it was", () => {
  const heard: string[] = [], l = open(row(), heard), was = rows(l); poke(l, 0); let y = 9; for (let i = 0; i < 40; i++) { l.update(1 / 60); const s = spot(l, 2); if (s.size) { expect(s.p.y).toBeLessThanOrEqual(y); expect(s.p.y).toBeGreaterThan(-0.05); y = s.p.y; } } expect(y).toBeLessThan(3);
  run(l, 60); expect(l.moving).toBe(false); expect(l.whole(2)).toBe(false); expect(spot(l, 2).size).toBe(0); expect(l.meet(V(0, 4.2, 5), V(0, 0, -1), 9)).toBeNull(); expect(heard).toEqual(["hit_ice", "icicle_smash"]); expect(off(l)).toEqual([2]);
  l.clear(); expect(rows(l)).toEqual(was); expect(poke(l, 0)?.i).toBe(2);
});
test("every common sort comes to rest, does something to see, and has its sounds", () => {
  for (const [name, kind] of Object.entries(LOOSE) as [keyof typeof LOOSE, LooseKind][]) {
    let puffs = 0; const bits: unknown[] = [], k = row(name, 1), l = new LooseThings(k.looseThings, new Collision(k.soup), { emit: () => puffs++, bit: () => bits.push(0) } as unknown as Fx); poke(l, 0); run(l, 12); expect(l.moving).toBe(false); expect(puffs + bits.length + (kind.leaves === "whole" ? 1 : 0)).toBeGreaterThan(0);
    expect(l.whole(0)).toBe(kind.does === "trickles"); const end = spot(l, 0); expect(end.size > 0).toBe(!!kind.leaves || kind.does === "trickles" || kind.does === "spills"); if (kind.leaves) expect(end.p.y).toBeLessThan(0.3);
    for (const cry of [kind.off, kind.land]) if (cry) expect((cues as string[]).some((c) => c.replace(/\d+$/, "") === cry[0])).toBe(true);
  }
});
test("snow goes down the roof and over its edge into a heap in front, and may take some of the rest with it but not all of it", () => {
  const l = open(roof()), mid = l.list[2]!; l.strike(2, V(...mid.at), V(0, 0, -0.3)); l.update(0.2); const early = spot(l, 2).p; expect(early.z).toBeGreaterThan(mid.at[2]); expect((early.z - mid.at[2]) / (mid.at[1] - early.y)).toBeCloseTo(1, 1);
  run(l, 6); const end = spot(l, 2); expect(end.heap).toBe(1); expect(end.p.y).toBeCloseTo(0, 1); expect(end.p.z).toBeGreaterThan(3); expect(l.whole(5)).toBe(true); expect(off(l).every((i) => Math.abs(i - 2) <= 2)).toBe(true);
});
test("snow cracks into uneven chunks that fill the lump they came from, fall apart on the way and end as one heap", () => {
  const k = roof(), g = new THREE.Group(), l = open(k), mid = l.list[2]!, [w, , d] = mid.half, p = V(0, 0, 0), q = new THREE.Quaternion(), where = () => l.chunks(2)!.map((c) => { l.chunk(2, c, p, q); return p.clone(); });
  const drawn = new LooseDrawn(k.looseThings, g, (_, b) => { const m = new THREE.BufferGeometry(); for (const [n, v, s] of [["position", b.pos, 3], ["normal", b.nor, 3], ["uv", b.uv, 2]] as const) m.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); m.setIndex(b.idx); return new THREE.Mesh(m); }, () => {}), rubble = g.children[0] as THREE.Mesh;
  drawn.show(l); expect(rubble.visible).toBe(false); l.strike(2, V(...mid.at), V(0, 0, -0.3)); l.update(0.001); const all = l.chunks(2)!, area = (c: Chunk) => Math.abs(c.corners.reduce((s, [x, z], i) => { const [u, v] = c.corners[(i + 1) % 4]!; return s + x * v - u * z; }, 0)) / 2, sizes = all.map(area);
  expect(sizes.reduce((a, b) => a + b)).toBeCloseTo(4 * w * d, 5); expect(Math.max(...sizes) / Math.min(...sizes)).toBeGreaterThan(1.3);
  const spread = (all: THREE.Vector3[]) => Math.max(...all.map((v) => v.y)) - Math.min(...all.map((v) => v.y)), was = spread(where()); drawn.show(l); expect(rubble.visible).toBe(true); expect([...rubble.geometry.getAttribute("position").array].every(Number.isFinite)).toBe(true);
  while (l.falls.get(2)!.age < l.falls.get(2)!.way!.lands - 0.05) l.update(1 / 60); expect(spread(where())).toBeGreaterThan(was); expect(where().every((v) => v.y > -0.1)).toBe(true);
  run(l, 8); drawn.show(l); expect(l.chunks(2)).toBeNull(); expect(rubble.visible).toBe(false); expect(spot(l, 2).heap).toBe(1); l.clear(); drawn.show(l); expect(l.chunks(2)).toBeNull();
});
test("snow along the top of a wall goes off whichever side it's pushed", () => {
  for (const way of [1, -1]) { const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); k.slab("concrete", -2, 2, 0, 2, -0.2, 0.2); crest(k, luck([0, 2, 0], 1), (t) => [t * 4 - 2, 2, 0], 10, [0, 0, 1], 0.36); const l = open(k); l.strike(1, V(...l.list[1]!.at), V(0, 0, way * 0.3)); run(l, 6); const { p } = spot(l, 1); expect(p.z * way).toBeGreaterThan(0.2); expect(p.y).toBeLessThan(0.1); }
});
test("a blast brings down what it can get to and no more than a couple of dozen, and a hard landing only what's right there", () => {
  const l = open(row("icicle", 60, 0.12)); l.blast(V(0, 4, 2), 0.45, 9, () => false); expect(off(l)).toEqual([]); l.blast(V(0, 4, 2), 0.45, 9, () => true); expect(off(l).length).toBeGreaterThan(8); expect(off(l).length).toBeLessThanOrEqual(24); expect(l.whole(0) && l.whole(59)).toBe(true);
  const f = open(row("icicle", 60, 0.12)); f.thud(V(0, 0, 0.5)); expect(off(f)).toEqual([]); f.thud(V(0, 3.6, 0.5)); expect(off(f).length).toBeGreaterThan(0); expect(off(f).length).toBeLessThanOrEqual(8);
  const pots = open(row("pot")); pots.thud(V(0, 3.8, 0.5)); expect(off(pots)).toEqual([]);
});
/** A counter a metre high with a mound of spice on it, over a floor. */
const counter = () => { const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); k.slab("wood", -0.6, 0.6, 0, 1, -2, 2); loose(k, "spice", (g) => g.cyl("gravel", 0, 1, 0, 0.27, 0.02, 0.26, 14)); return k; };
/** Where the lot of what's drawn of a map's loose things reaches to. */
const drawing = (k: Kit) => { const group = new THREE.Group(), d = new LooseDrawn(k.looseThings, group, (_, b) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(b.nor), 3)); g.setIndex(b.idx); return new THREE.Mesh(g); }, () => {}); return { box: (l: LooseThings) => { d.show(l); const b = new THREE.Box3(); for (const m of group.children) b.union(new THREE.Box3().setFromBufferAttribute((m as THREE.Mesh).geometry.getAttribute("position") as THREE.BufferAttribute)); return b; } }; };
test("a mound that's shot sinks and runs over the edge on the side it was hit from, onto a pile that stays until the next round", () => {
  for (const side of [-1, 1]) {
    const k = counter(), l = open(k), { box } = drawing(k), rest = box(l); expect(rest.max.y).toBeCloseTo(1.26, 3); expect(rest.min.y).toBeCloseTo(1, 3); expect(rest.max.x).toBeCloseTo(0.27, 2);
    l.strike(0, V(side * 0.2, 1.1, 0), V(-side * 0.3, 0, 0)); run(l, 0.1); expect(box(l).min.y).toBeGreaterThan(0.6); run(l, 1.5); const some = box(l); expect(some.min.y).toBeLessThan(0.05); run(l, 4); expect(l.moving).toBe(false); const all = box(l);
    expect(all.max.y).toBeLessThan(some.max.y); expect(all.max.y).toBeLessThan(1.2); expect(all.min.y).toBeGreaterThan(-0.02); expect(side > 0 ? all.max.x : -all.min.x).toBeGreaterThan(0.9); expect(side > 0 ? -all.min.x : all.max.x).toBeLessThan(0.3); l.clear(); expect(box(l).equals(rest)).toBe(true);
    // a clip that starts later shows the same, and the match has its own back afterwards
    l.strike(0, V(side * 0.2, 1.1, 0), V(-side * 0.3, 0, 0)); run(l, 2); const mine = box(l), clip = open(k); clip.load(l.save()); const theirs = box(clip); expect(theirs.min.distanceTo(mine.min)).toBeLessThan(0.02); expect(theirs.max.distanceTo(mine.max)).toBeLessThan(0.02); run(clip, 9); box(clip); expect(box(l).equals(mine)).toBe(true);
  }
});
test("Saffron Row's spice all has an edge to run over, and what's knocked off its stalls ends up lying on something", async () => {
  const k = buildKit(await loadMap("souk")), c = new Collision(k.soup), l = new LooseThings(k.looseThings, c), of = (does: string) => l.list.flatMap((t, i) => (t.kind.does === does ? [i] : [])); expect(of("spills").length).toBeGreaterThanOrEqual(16);
  for (const push of [V(0.3, 0, 0), V(-0.3, 0, 0), V(0, 0, 0.3), V(0, 0, -0.3)]) { l.clear(); l.list.forEach((t, i) => l.shed(i, V(...t.at), push, 0)); run(l, 12, 30); expect(l.moving).toBe(false); for (const i of of("spills")) expect(l.spill(i)!.rest!.y).toBeLessThan(0.6); for (const i of of("drops")) { const { p, size } = spot(l, i); expect(size).toBe(1); expect(c.cast(p.add(V(0, 0.2, 0)), V(0, -1, 0), 0.7)).not.toBeNull(); } }
});
test("two screens told of the same hits show the same thing, however fast they run", () => {
  const a = open(roof()), b = open(roof()); for (const [l, hz] of [[a, 60], [b, 144]] as const) { l.strike(1, V(-1.5, 3.5, 2.5), V(0, 0, -0.3)); run(l, 1, hz); } expect(rows(a).map((r) => r[0])).toEqual(rows(b).map((r) => r[0])); for (const i of off(a)) expect(spot(a, i).p.distanceTo(spot(b, i).p)).toBeLessThan(0.01); for (const [l, hz] of [[a, 60], [b, 144]] as const) { l.strike(4, V(1.5, 3.5, 2.5), V(0, 0, -0.3)); run(l, 9, hz); } expect(rows(b)).toEqual(rows(a));
});
test("it goes along with whatever it's part of, on the mirrored half too, and slides down that roof", () => {
  for (const flip of [false, true]) {
    const k = new Kit(); k.slab("concrete", -30, 30, -0.2, 0, -30, 30); let was: number[] = []; place(k, { x: 10, yaw: 1, flip }, () => { clod(k, (u, v) => [u, 4 - v, 2 + v], () => 0.12, 0.9); }); const t = k.looseThings[0]!, mid = new THREE.Box3(); for (const b of t.drawn.values()) for (let i = 0; i < b.pos.length; i += 3) mid.expandByPoint(V(b.pos[i]!, b.pos[i + 1]!, b.pos[i + 2]!)); was = t.at;
    expect(mid.containsPoint(V(...(was as [number, number, number])))).toBe(true); expect(t.axes[2][1]).toBeLessThan(-0.5); for (const b of t.drawn.values()) for (let i = 0; i < b.pos.length; i += 3) expect(t.axes.every((a, n) => Math.abs(a[0] * (b.pos[i]! - t.at[0]) + a[1] * (b.pos[i + 1]! - t.at[1]) + a[2] * (b.pos[i + 2]! - t.at[2])) <= t.half[n]! + 1e-6)).toBe(true);
    const l = open(k); l.strike(0, V(...t.at), V(0, 0, 0)); run(l, 6); const { p } = spot(l, 0), out = p.sub(V(...t.at)); expect(out.x * t.axes[2][0] + out.z * t.axes[2][2]).toBeGreaterThan(0.9);
  }
});
test("a clip starts with it up before the hit, shows it go, and one from after it starts with it gone, and the match keeps its own", async () => {
  const k = roof(), l = open(k), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("thinice", 7); reel.tape.watch({ loose: l });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); l.update(1 / 60); reel.frame(me, [], false); } }; play(4); l.strike(1, V(-1.5, 3.5, 2.5), V(0, 0, -0.3)); play(4); l.blast(V(2.5, 3.5, 5), 0.45, 4, () => true); play(4); const now = reel.tape.now, mine = rows(l);
  const roll = async (from: number, to: number) => read(await unpack(await pack({ map: "thinice", shape: 7, format: 0, who: "", ...reel.tape.cut(from, to)! }))), whole = await roll(now - 11, now), late = await roll(now - 5, now); expect(whole.roll.pieces[0]!.start.loose).toBeUndefined(); expect(late.roll.pieces[0]!.start.loose!.length).toBeGreaterThan(0);
  for (const s of [whole, late]) { const q = open(k), first = s.roll.pieces[0]!; let t = first.from; q.load(first.start.loose ?? []); expect(q.whole(1)).toBe(s === whole); for (const e of s.events) { if (!e.op.startsWith("loose.")) continue; q.update(e.t - t); t = e.t; (q as unknown as Record<string, (...a: unknown[]) => void>)[e.op.slice(6)]!(...e.args); } q.update(now - t); run(q, 9); expect(off(q)).toEqual(off(l)); for (const i of off(l)) expect(spot(q, i).p.distanceTo(spot(l, i).p)).toBeLessThan(0.06); }
  expect(rows(l)).toEqual(mine);
});
test("Thin Ice, Cold Halt and Goat Path have theirs, none of it's in the way, and nothing is left hanging when it's all been shot", async () => {
  for (const [id, least] of [["thinice", 900], ["coldhalt", 800], ["goatpath", 20]] as const) {
    const k = buildKit(await loadMap(id)), l = new LooseThings(k.looseThings, new Collision(k.soup)); expect(l.list.length).toBeGreaterThanOrEqual(least);
    l.list.forEach((t, i) => l.shed(i, V(...t.at), V(0.1, 0, 0.1), 0)); run(l, 12, 30); expect(l.moving).toBe(false); const c = new Collision(k.soup); let held = 0; l.list.forEach((_, i) => { const s = spot(l, i); if (!s.size) return; held++; expect(c.cast(s.p.clone().add(V(0, 0.2, 0)), V(0, -1, 0), 0.5)).not.toBeNull(); }); expect(held).toBeGreaterThan(id === "goatpath" ? -1 : 300);
  }
});
test("what glows a little goes on glowing when it can be knocked off", () => {
  const k = new Kit(); for (const [x, much] of [[0, 0.6], [1, 1]] as const) loose(k, "icicle", (g) => { g.box("drinks", x, 4, 0, 0.1, 0.4, 0.1, { solid: false }); const b = g.batches.get("drinks")!; b.fade = Array(b.pos.length / 3).fill(much); });
  const drawn: number[][] = []; new LooseDrawn(k.looseThings, new THREE.Group(), (_, b) => { drawn.push([...(b.fade ?? [])]); const geo = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(geo); }, () => {});
  expect(drawn.length).toBe(1); expect(new Set(drawn[0])).toEqual(new Set([0.6, 1]));
});
test("a hat goes up off its peg before it comes down, and lies there", () => {
  const l = open(row("hat", 1)), from = spot(l, 0).p.y; poke(l, 0); let top = 0; for (let i = 0; i < 60; i++) { l.update(1 / 60); top = Math.max(top, spot(l, 0).p.y); } expect(top - from).toBeGreaterThan(0.4); expect(top - from).toBeLessThan(1.5); run(l, 10); const end = spot(l, 0); expect(end.size).toBe(1); expect(end.p.y).toBeLessThan(0.4);
});
/** One big tree on a wide floor, and what's drawn of the leaves that have come out of it: where every one of their corners is. */
const tree = () => { const k = new Kit(); k.slab("concrete", -30, 30, -0.2, 0, -30, 30); leafy(k, () => jungleTree(k, [0, 0, 0], { h: 9 })); const { clumps } = k.looseThings[0]!.crown!; return { k, clumps, mid: V(...clumps[0]!) }; };
const litter = () => {
  const group = new THREE.Group(), d = new LeavesDrawn(group, (b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a, size] of [["position", b.pos, 3], ["normal", b.nor, 3], ["uv", b.uv, 2], ["color", b.col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, size)); g.setIndex(b.idx); return new THREE.Mesh(g); }), mesh = group.children[0] as THREE.Mesh;
  return (l: LooseThings) => { d.show(l); if (!mesh.visible) return []; const { array } = mesh.geometry.getAttribute("position"), all: THREE.Vector3[] = []; for (let i = 0; i < array.length; i += 3) if (array[i] || array[i + 1] || array[i + 2]) all.push(V(array[i]!, array[i + 1]!, array[i + 2]!)); return all; };
};
const shoot = (l: LooseThings, at: THREE.Vector3) => { const from = at.clone().add(V(0, 0, 20)), t = l.meet(from, V(0, 0, -1), 60); if (t) l.strike(t.i, t.point, V(0, 0, -0.35)); return t; };
test("a tree that's shot bursts into leaves where the round went in, and they come down and lie there until the next round", () => {
  const { k, mid } = tree(), heard: string[] = [], l = open(k, heard), leaves = litter(), built = JSON.stringify([...k.batches.get("leaves")!.pos]); expect(leaves(l)).toEqual([]);
  const hit = shoot(l, mid)!; run(l, 0.06); const first = leaves(l); expect(heard).toEqual(["leaf_burst"]); expect(first.length).toBeGreaterThan(200); expect(first.filter((p) => p.distanceTo(hit.point) < 3).length).toBeGreaterThan(first.length * 0.6);
  run(l, 2); expect(l.moving).toBe(true); expect(leaves(l).some((p) => p.y > 1)).toBe(true); run(l, 14); expect(l.moving).toBe(false); const down = leaves(l); expect(down.length).toBeGreaterThan(200); const c = new Collision(k.soup); for (let i = 0; i < down.length; i += 6) { const mid = down.slice(i, i + 6).reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(6); expect(c.cast(mid.add(V(0, 0.2, 0)), V(0, -1, 0), 0.4)).not.toBeNull(); }
  run(l, 60); expect(leaves(l)).toEqual(down); expect(JSON.stringify([...k.batches.get("leaves")!.pos])).toBe(built); l.clear(); expect(leaves(l)).toEqual([]);
});
test("a load of shot is one burst of leaves, a second later there's another, and a round beside the tree does nothing", () => {
  const { k, clumps, mid } = tree(), heard: string[] = [], l = open(k, heard); expect(shoot(l, V(25, 5, 0))).toBeNull(); expect(shoot(l, mid)).not.toBeNull(); for (let i = 1; i < 9; i++) shoot(l, V(...clumps[i % clumps.length]!)); expect(heard.length + off(l).length).toBeLessThanOrEqual(2); run(l, 0.1); expect(shoot(l, mid)).toBeNull(); expect(off(l).length).toBe(1);
  run(l, 1); expect(shoot(l, mid)).not.toBeNull(); run(l, 0.1); expect(off(l).length).toBe(2); expect(heard).toEqual(["leaf_burst", "leaf_burst"]);
});
test("a blast beside a tree shakes leaves out of it, and a clip that starts later has the same ones lying about", () => {
  const { k, mid } = tree(), l = open(k); l.blast(mid.clone().add(V(0, 0, 3)), 0.45, 9, () => true); expect(off(l).length).toBe(1); run(l, 1.5); shoot(l, mid); run(l, 1.2); const clip = open(k); clip.load(l.save()); run(l, 16); run(clip, 16);
  const mine = litter()(l), theirs = litter()(clip); expect(mine.length).toBeGreaterThan(200); expect(theirs.length).toBe(mine.length); for (const [i, p] of mine.entries()) expect(p.distanceTo(theirs[i]!)).toBeLessThan(0.05); const both = litter(); expect(both(l).length).toBe(mine.length); expect(both(open(k))).toEqual([]); expect(both(l).length).toBe(mine.length);
});
test("old stone pours dust from wherever it's shot, keeps the mark, and can be shot again", () => {
  const k = new Kit(); k.slab("concrete", -9, 9, 0, 6, -1, 0); crumbles(k, [-9, 0, -1], [9, 6, 0]); const puffs: THREE.Vector3[] = [], heard: string[] = [], l = new LooseThings(k.looseThings, new Collision(k.soup), { emit: (o: { pos: THREE.Vector3 }) => puffs.push(o.pos.clone()), bit() {} } as unknown as Fx, ([cue]) => heard.push(cue));
  const at = V(3, 2, 0); expect(l.on(at)).toBe(false); expect(poke(l, 3, 2)).not.toBeNull(); run(l, 0.5); expect(puffs.length).toBeGreaterThan(20); for (const p of puffs) expect(p.distanceTo(at)).toBeLessThan(1); run(l, 6); expect(l.moving).toBe(false); const n = puffs.length; run(l, 2); expect(puffs.length).toBe(n); expect(poke(l, 3, 2)).not.toBeNull(); run(l, 0.1); expect(puffs.length).toBeGreaterThan(n); expect(heard).toEqual(["hit_sand", "hit_sand"]);
});
test("Green Stone's trees all burst where a round finds their leaves, and every leaf ends up lying on something", async () => {
  const k = buildKit(await loadMap("greenstone")), c = new Collision(k.soup), l = new LooseThings(k.looseThings, c), trees = [...new Set(l.list.flatMap((t) => (t.crown ? [t.crown] : [])))]; expect(trees.length).toBeGreaterThanOrEqual(12);
  for (const crown of trees) { l.clear(); const i = l.list.findIndex((t) => t.crown === crown); l.strike(i, V(...crown.clumps[0]!), V(0.2, 0, 0.2)); run(l, 0.1); const { sheets } = l.falls.get(i)!.way!; expect(sheets.length).toBeGreaterThan(crown.many * 0.3); for (const s of sheets) expect(s.floor).toBeLessThan(s.from.y + 0.1); run(l, 24, 30); expect(l.moving).toBe(false); }
});
/** Snow along two flat roofs a metre apart, eight lumps a side on each, three metres up. */
const train = () => { const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -30, 30); for (const z0 of [-10.5, 0.5]) for (const e of [-1, 1]) for (let i = 0; i < 8; i++) clod(k, (u, v) => [e * v, 3 - v * 0.2, z0 + (i + u) * 1.2], () => 0.12, 0.7, [3, 3], "slab"); return k; };
test("snow on something long all goes when any of it does, the nearest first, off both sides, and what's across a gap stays", () => {
  const k = train(), hit = V(0.5, 3, 1), push = V(0.3, 0, 0); for (const how of ["round", "blast"]) {
    const l = open(k), mine = l.list.flatMap((t, i) => (t.at[2] > 0 ? [i] : [])); if (how === "round") { const t = l.meet(V(0.5, 6, 1), V(0, -1, 0), 9)!; l.strike(t.i, t.point, push); } else l.blast(hit.clone().setY(3.6), 1, 0.9, () => true);
    expect(off(l)).toEqual(mine); const moved = (i: number) => spot(l, i).p.distanceTo(V(...l.list[i]!.at)) > 0.01; run(l, 0.35); const soon = mine.filter(moved); expect(soon.length).toBeGreaterThan(0); expect(soon.length).toBeLessThan(mine.length); expect(Math.max(...soon.map((i) => l.list[i]!.at[2]))).toBeLessThan(6);
    run(l, 8); expect(l.moving).toBe(false); for (const i of mine) { const { p } = spot(l, i); expect(p.y).toBeLessThan(0.3); expect(Math.sign(p.x)).toBe(Math.sign(l.list[i]!.at[0])); } const clip = open(k); clip.load(l.save()); expect(rows(clip)).toEqual(rows(l)); l.clear(); expect(off(l)).toEqual([]);
  }
});
test("Cold Halt's five snowy roofs each lose all their snow to one round, and only their own", async () => {
  const k = buildKit(await loadMap("coldhalt")), l = open(k), slabs = l.list.filter((t) => t.kind.runs).length; let gone = 0;
  for (const [x, z, long] of [[-4.4, -18.9, 9], [-4.4, 0, 9], [-4.4, 18.9, 9], [4.4, -11.9, 5], [4.4, 11.9, 5]] as const) { l.clear(); const t = l.meet(V(x + 0.3, 9, z + 3), V(0, -1, 0), 9)!; l.strike(t.i, t.point, V(0, -0.3, 0)); const went = off(l); gone += went.length; expect(went.length).toBeGreaterThan(long * 1.5); for (const i of went) { expect(Math.abs(l.list[i]!.at[0] - x)).toBeLessThan(1.5); expect(Math.abs(l.list[i]!.at[2] - z)).toBeLessThan(long); } }
  expect(gone).toBe(slabs);
});
test("something the map always had can be made to come off without moving what feet and bullets go by", () => {
  const pot = (k: Kit) => k.box("wood", 0, 0.3, 0, 0.4, 0.6, 0.4), plain = new Kit(), k = new Kit(); pot(plain); comesOff(k, "pot", () => pot(k)); expect(k.looseThings.length).toBe(1); expect(JSON.stringify(k.soup)).toBe(JSON.stringify(plain.soup));
  const heard: string[] = [], l = open(k, heard), t = l.meet(V(0, 0.3, 5), V(0, 0, -1), 9)!; l.strike(t.i, t.point, V(0, 0, -0.3)); run(l, 0.2); expect(l.whole(0)).toBe(false); expect(heard).toContain("pot_smash");
});
test("a jug smashes and a watering can is knocked over, and a new round has both back", () => {
  const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); ware(k, "jug_01", -1, 0, 0); ware(k, "watering_can_metal_01", 1, 0, 0); const l = open(k); for (const x of [-1, 1]) { const t = l.meet(V(x, 0.1, 5), V(0, 0, -1), 9)!; l.strike(t.i, t.point, V(0, 0, -0.3)); } run(l, 6);
  expect(off(l)).toEqual([0, 1]); expect(spot(l, 0).size).toBe(0); expect(spot(l, 1).size).toBe(1); l.clear(); expect(off(l)).toEqual([]);
});
test("Blue Hour's pots, bottles and jugs can all be shot off, and none of it hangs in the air after", async () => {
  const k = buildKit(await loadMap("rooftops")), l = new LooseThings(k.looseThings, new Collision(k.soup)); expect(l.list.length).toBeGreaterThan(80); l.list.forEach((t, i) => l.shed(i, V(...t.at), V(0.1, 0, 0.1), 0)); run(l, 12, 30); expect(l.moving).toBe(false);
  const c = new Collision(k.soup); l.list.forEach((_, i) => { const s = spot(l, i); if (s.size) expect(c.cast(s.p.clone().add(V(0, 0.3, 0)), V(0, -1, 0), 0.8)).not.toBeNull(); });
});
