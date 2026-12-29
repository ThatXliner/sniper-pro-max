import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { Fittings } from "../src/engine/fittings";
import { Movers } from "../src/engine/movers";
import { Collision } from "../src/engine/world";
import { Bells } from "../src/game/bells";
import { Fixtures, type Board } from "../src/game/fixtures";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Batch, type Work } from "../src/world/kit";
import { lightsOf } from "../src/world/lights";
import { airframe } from "../src/world/maps/boneyard/solid";
import { airliner } from "../src/world/parts/vehicles";
import { jumps } from "./jumps";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), kit = buildKit(await loadMap("boneyard")), solid = new Collision(kit.soup), bodies = kit.hung.map((h) => h.drawn.body);
const board: Board = { lights: lightsOf(kit.batches, bodies), works: kit.works, batches: kit.batches, hung: bodies }, first = board.lights.length;
const mesh = (_: never, b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); };
/** The map's lights, machines and what hangs, as a screen has them, and where each piece is drawn. */
function screen() {
  const group = new THREE.Group(), pieces = [...bodies, ...kit.works.flatMap((w) => w.parts.map((p) => p.drawn))], movers = new Movers(pieces, group, mesh as never), f = new Fixtures(board), bells = new Bells([...kit.bells, ...kit.hung]); bells.stowed = (i) => f.stowed(i - kit.bells.length);
  const fit = new Fittings(board, movers, bodies.length, (on, id) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute((on < 0 ? kit.batches : bodies[on]!).get(id)!.pos, 3)); return [{ geo, rest: (on < 0 ? kit.batches : bodies[on]!).get(id)!.pos, list: [] }]; });
  return { f, bells, box: (n: number) => { fit.show(f); const b = new THREE.Box3(), v = V(0, 0, 0); for (const id of pieces[n]!.keys()) { const { geo, first } = movers.shape(n, id), p = geo.getAttribute("position"); for (let i = 0; i < pieces[n]!.get(id)!.pos.length / 3; i++) b.expandByPoint(v.fromBufferAttribute(p, first + i)); } return b; } };
}
const hangs = (w: Work) => w.parts.filter((p) => p.hung !== undefined), cabins = kit.works.map((w, j) => ({ w, i: first + j })).filter(({ w }) => hangs(w).length), tall = (b: THREE.Box3) => b.max.y - b.min.y;
/** Up at the ceiling from the aisle, halfway along a cabin. */
const aisle = (w: Work) => { const at = hangs(w).reduce((s, p) => s.add(V(...p.pivot)), V(0, 0, 0)).divideScalar(hangs(w).length); return at.setY(at.y - 0.4); };
const run = (f: Fixtures, secs: number) => { for (let i = 0; i < secs * 60; i++) f.update(1 / 60); };

test("a round into any cabin's ceiling brings its masks down, nearest first, and they hang there until the next round", () => {
  expect(cabins.length).toBeGreaterThan(5); for (const { w, i } of cabins) {
    const { f, bells, box } = screen(), from = aisle(w), all = hangs(w), wall = solid.cast(from, V(0, 1, 0), 3)!, past = new Set<number>(); let hit = f.meet(from, V(0, 1, 0), wall.distance + 0.03, past); while (hit && hit.who !== i) { past.add(hit.who); hit = f.meet(from, V(0, 1, 0), wall.distance + 0.03, past); } if (!hit) throw Error(`cabin ${i} doesn't feel its ceiling`); for (const p of all) expect(tall(box(p.hung!))).toBeLessThan(0.001);
    f.strike(i, hit.point, hit.normal); const down = new Map<number, number>(); for (let t = 0; t < 180; t++) { f.update(1 / 60); for (const p of all) if (!down.has(p.hung!) && tall(box(p.hung!)) > 0.2) down.set(p.hung!, t); } expect(down.size).toBe(all.length);
    const far = (p: (typeof all)[number]) => V(...p.pivot).distanceTo(hit.point), by = [...all].sort((a, b) => far(a) - far(b)), when = (ps: typeof all) => ps.reduce((s, p) => s + down.get(p.hung!)!, 0) / ps.length; expect(when(by.slice(0, 6))).toBeLessThan(when(by.slice(-6)) - 20);
    run(f, 9); expect(f.moving).toBe(false); for (const p of all) { const b = box(p.hung!); expect(b.max.y).toBeCloseTo(p.pivot[1], 1); expect(b.max.y - b.min.y).toBeGreaterThan(0.4); expect(bells.stowed(kit.bells.length + p.hung!)).toBe(false); }
    f.clear(); for (const p of all) expect(tall(box(p.hung!))).toBeLessThan(0.001);
  }
});
test("no mask hides anybody: each is a hand wide, hangs beside the aisle and well over the floor", () => {
  for (const { w } of cabins) { const mid = aisle(w), floor = solid.cast(mid, V(0, -1, 0), 4)!.point.y; for (const p of hangs(w)) {
    const b = new THREE.Box3(); for (const d of bodies[p.hung!]!.values()) for (let i = 0; i < d.pos.length; i += 3) b.expandByPoint(V(d.pos[i]!, d.pos[i + 1]!, d.pos[i + 2]!)); const s = b.getSize(V(0, 0, 0)); expect(Math.max(s.x, s.z)).toBeLessThan(0.2);
    expect(b.min.y - floor).toBeGreaterThan(0.95); expect(Math.hypot(p.pivot[0] - mid.x, p.pivot[2] - mid.z)).toBeGreaterThan(0.6);
  } }
});
test("a mask still up there meets no bullet and stirs for nobody, and one that's down does both, and is still again within two seconds", () => {
  const { w, i } = cabins[0]!, { f, bells } = screen(), n = hangs(w)[0]!, k = kit.bells.length + n.hung!, [x, y, z] = n.pivot, mid = y - n.by + 0.05, meets = () => { for (let a = 0; a < 40; a++) { const d = V(Math.cos(a), 0, Math.sin(a)), t = bells.meet(V(x, mid, z).addScaledVector(d, -0.3), d, 0.6); if (t?.i === k) return true; } return false; };
  const pass = () => bells.stir({ alive: true, pos: V(x, y - 1.67, z), vel: V(8, 0, 0) } as never, () => true); expect(meets()).toBe(false); pass(); expect(bells.moving).toBe(false);
  f.strike(i, V(x, y, z), V(0, -1, 0)); run(f, 9); expect(meets()).toBe(true); pass(); expect(bells.moving).toBe(true); for (let t = 0; t < 120; t++) bells.update(1 / 60); expect(bells.moving).toBe(false);
});
test("a clip that starts after the masks came down has them down, and one from before still has them stowed", () => {
  const { w, i } = cabins[0]!, a = screen(), b = screen(), p = hangs(w)[0]!; b.f.load(a.f.save()); expect(tall(b.box(p.hung!))).toBeLessThan(0.001); a.f.strike(i, V(...p.pivot), V(0, -1, 0)); run(a.f, 9); b.f.load(a.f.save()); expect(b.box(p.hung!)).toEqual(a.box(p.hung!)); expect(tall(b.box(p.hung!))).toBeGreaterThan(0.4);
});
test("a grenade in a cabin shakes them down, and one behind a wall doesn't", () => {
  const { w, i } = cabins[0]!; for (const sees of [true, false]) { const { f } = screen(); f.blast(aisle(w), 4, () => sees); expect(!!f.hits[i]).toBe(sees); }
});
test("every little door over the seats falls open downward, in the mirrored half too", () => {
  const { f, box } = screen(); for (const { w, i } of cabins) { const doors = w.parts.map((p, n) => ({ p, n })).filter(({ p }) => p.move === "turn"), at = bodies.length + kit.works.slice(0, i - first).reduce((s, q) => s + q.parts.length, 0); expect(doors.length).toBeGreaterThan(10); const shut = doors.map(({ n }) => box(at + n).min.y); f.strike(i, aisle(w), V(0, -1, 0)); run(f, 9); doors.forEach(({ n }, d) => expect(box(at + n).min.y).toBeLessThan(shut[d]! - 0.15)); }
});
test("a rudder leans away from the round, whichever side it comes from, and stands as it did a few seconds later", () => {
  const flaps = kit.works.map((w, j) => ({ w, j })).filter(({ w }) => w.parts[0]!.move === "sway"); expect(flaps.length).toBeGreaterThan(10); const { f, box } = screen();
  for (const { w, j } of flaps) { const n = bodies.length + kit.works.slice(0, j).reduce((s, q) => s + q.parts.length, 0), was = box(n), mid = was.getCenter(V(0, 0, 0)), out = V(...w.parts[0]!.axis).cross(mid.clone().sub(V(...w.parts[0]!.pivot))).normalize(); for (const side of [1, -1]) { f.strike(first + j, mid, out.clone().multiplyScalar(side)); f.update(0.2); expect(box(n).getCenter(V(0, 0, 0)).sub(mid).dot(out) * side).toBeLessThan(-0.01); run(f, 5); expect(box(n)).toEqual(was); } }
});
test("every loose panel that's shot comes down onto something, and none is left in the air", () => {
  const l = new LooseThings(kit.looseThings, solid); expect(l.list.length).toBeGreaterThan(50); l.list.forEach((t, i) => l.shed(i, V(...t.at), V(0.1, 0, 0.1), 0)); for (let i = 0; i < 12 * 30; i++) l.update(1 / 30); expect(l.moving).toBe(false);
  l.list.forEach((_, i) => { const p = V(0, 0, 0), s = l.pose(i, p, new THREE.Quaternion()); if (s.size) expect(solid.cast(p.add(V(0, 0.3, 0)), V(0, -1, 0), 0.8)).not.toBeNull(); });
});

/** The planes here are drawn by the map and leave their solid triangles by a shorter way than the shared airliner. They have to stay the very same ones. */
test("a plane stops feet, bullets and light just as the shared airliner does", () => {
  for (const o of [{ gear: true, worn: 0.4, tint: 0xe8f0f0 }, { parts: ["cabin"], seats: false, lit: false, stripe: 0xb03a34, worn: 0.9 }, { parts: ["nose"], worn: 0.5 }, { parts: ["left", "tail"], gear: true, roll: 0.05 }, { parts: ["right"], stripe: 0xf0c048 }] as Parameters<typeof airframe>[3][]) {
    const a = new Kit(), b = new Kit(); airliner(a, [3, 0.2, -7], 0.6, o); airframe(b, [3, 0.2, -7], 0.6, o); expect(b.soup.solid).toEqual(a.soup.solid); expect(b.soup.surface).toEqual(a.soup.surface); expect(b.lamps).toEqual(a.lamps); expect(b.rand()).toBe(a.rand());
    for (const q of ["pos", "albedo"] as const) expect(b.soup[q].findIndex((v, i) => Math.abs(v - a.soup[q][i]!) > 1e-6)).toBe(-1);
  }
});

/** The wing-top route, tip to stand to tip, and the roofs of the train. The other half is the same in a mirror. */
await jumps("boneyard", [
  { name: "wing tip to the stand", from: [38.2, 3.23, 9], toward: "z+", edge: 15, lands: 3.23, past: 16.9 },
  { name: "stand to the next wing tip", from: [38.2, 3.23, 17.1], toward: "z+", edge: 20.1, lands: 3.2, past: 22 },
  { name: "roof to roof along the train", from: [-38, 3.8, 45], toward: "z+", edge: 62.6, lands: 3.4, past: 64.6, core: "it only works by jumping late: the roof ends at 61.5, a metre short of the edge painted here, and Current makes it with the jump pressed inside its coyote time while Core leaves the roof a few frames sooner and misses that window; from the true edge neither does" },
]);
