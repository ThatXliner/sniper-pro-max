import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import { BooksDrawn } from "../src/engine/shelves";
import { Collision } from "../src/engine/world";
import { LooseThings } from "../src/game/loose";
import type { Settings } from "../src/game/config";
import { Reel } from "../src/game/reel";
import { booksIn, Shelf } from "../src/game/shelves";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Batch } from "../src/world/kit";
import { books, type Volume } from "../src/world/parts/books";
import type { Dir, Face } from "../src/world/parts/forms";
import { place } from "../src/world/parts/plan";

setDefaultTimeout(60_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0), SIDES: Dir[] = ["x+", "x-", "z+", "z-"];
const volumes: Volume[] = Array.from({ length: 24 }, (_, i) => ({ u: i * 0.07, w: 0.066, high: 0.24, hide: 0x8c3428, set: Math.floor(i / 6), gilt: true }));
/** Three rows of books on one side of a wall that stands on a wide floor. */
const shelves = (side: Dir = "z+", flip = false) => { const k = new Kit(); k.slab("concrete", -12, 12, -0.2, 0, -12, 12); place(k, { yaw: 1, flip }, () => { const f: Face = { k, side, at: 3 }; for (let r = 0; r < 3; r++) books(f, { y: 1 + r * 0.4, roof: 1.34 + r * 0.4, front: 0.08, back: -0.2, volumes, piles: [], from: 0, to: 1.8, close: true }); }); return k; };
const open = (k: Kit) => { const shelf = new Shelf(booksIn(k.batches.get("books")!)); return { shelf, l: new LooseThings(k.looseThings, new Collision(k.soup), null, undefined, undefined, shelf) }; };
const run = (l: LooseThings, secs: number) => { for (let i = 0; i < secs * 60; i++) l.update(1 / 60); };
const mesh = (b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a, size] of [["position", b.pos, 3], ["normal", b.nor, 3], ["uv", b.uv, 2], ["color", b.col, 3], ["fade", b.fade!, 1]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, size)); g.setIndex(b.idx); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); };
/** Shoots straight at the middle of book `i` from two metres out, `up` above it. */
const shoot = ({ shelf, l }: ReturnType<typeof open>, i: number, up = 0) => { const at = V(...shelf.middle(i)), out = V(...shelf.thing(i).axes[2]), t = l.meet(at.clone().addScaledVector(out, 2).add(V(0, up, 0)), out.clone().negate(), 2.02); if (t) l.strike(t.i, t.point, out.multiplyScalar(-0.25)); return t; };
const where = (l: LooseThings) => [...l.falls.keys()].map((i) => { const p = V(0, 0, 0), q = new THREE.Quaternion(); l.pose(i, p, q); return [i, ...p.toArray(), ...q.toArray()].map((v) => Math.round(v * 100) / 100); });

test("a book that's shot comes off its shelf with a few of its neighbours, loses pages, and ends up on the floor, whichever way the shelf faces", () => {
  for (const side of SIDES) for (const flip of [false, true]) {
    const it = open(shelves(side, flip)); expect(it.shelf.count).toBeGreaterThan(40); const t = shoot(it, 30); expect(t?.i).toBe(30); run(it.l, 20); const { l } = it; expect(l.moving).toBe(false); expect(l.falls.size).toBeGreaterThan(1); expect(l.falls.size).toBeLessThan(8); expect(l.falls.get(30)!.way!.sheets.length).toBeGreaterThan(5);
    for (const [, , y] of where(l)) { expect(y).toBeGreaterThan(-0.05); expect(y).toBeLessThan(0.3); } for (const f of l.falls.values()) for (const s of f.way!.sheets) expect(s.floor).toBeLessThan(0.1);
    expect(shoot(it, 30)?.i).not.toBe(30);
  }
});
test("whatever a round or a blade meets can be asked what it hangs from, books too: that once froze the game", () => {
  const it = open(shelves()), t = shoot(it, 30)!; expect(t.i).toBeGreaterThanOrEqual(it.l.list.length); expect(it.l.hangs(t.i)).toBeUndefined();
});
test("a round into the dark over the books still brings one down, and one that misses the shelf doesn't", () => {
  expect(shoot(open(shelves()), 30, 0.2)).not.toBeNull(); expect(shoot(open(shelves()), 30, 3)).toBeNull();
});
test("a blast empties part of a shelf but only where it can reach, and never all of it", () => {
  const it = open(shelves()), at = V(...it.shelf.middle(30)).addScaledVector(V(...it.shelf.thing(30).axes[2]), 1); it.l.blast(at, 0.45, 6, () => false); expect(it.l.falls.size).toBe(0); it.l.blast(at, 0.45, 6, () => true); expect(it.l.falls.size).toBeGreaterThan(4); expect(it.l.falls.size).toBeLessThan(20);
});
test("a clip that starts halfway through the fall ends up with the same books in the same places", () => {
  const k = shelves(), a = open(k), b = open(k); shoot(a, 30); run(a.l, 0.4); b.l.load(a.l.save()); run(a.l, 20); run(b.l, 20); expect(where(b.l)).toEqual(where(a.l));
});
test("a saved clip shows the same books come down as the match did, also far along a big library's shelves", async () => {
  const k = buildKit(await loadMap("readingroom")), it = open(k), { l, shelf } = it, last = shelf.count - 400, reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("readingroom", 7); reel.tape.watch({ loose: l });
  const play = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); l.update(1 / 60); reel.frame(me, [], false); } }, hit = (i: number) => l.strike(l.list.length + i, V(...shelf.middle(i)), V(0.1, 0, -0.2)); play(4); hit(300); play(4); hit(last); play(4);
  const now = reel.tape.now, clip = read(await unpack(await pack({ map: "readingroom", shape: 7, format: 0, who: "", ...reel.tape.cut(now - 5, now)! }))), first = clip.roll.pieces[0]!, q = new LooseThings(k.looseThings, new Collision(k.soup), null, undefined, undefined, shelf); let t = first.from; q.load(first.start.loose ?? []); expect(q.whole(l.list.length + 300)).toBe(false); expect(q.whole(l.list.length + last)).toBe(true);
  for (const e of clip.events) { if (!e.op.startsWith("loose.")) continue; q.update(e.t - t); t = e.t; (q as unknown as Record<string, (...a: unknown[]) => void>)[e.op.slice(6)]!(...e.args); } run(l, 20); run(q, 20); const a = where(l), b = where(q); expect(b.map(([i]) => i)).toEqual(a.map(([i]) => i)); a.forEach((p, n) => expect(V(p[1]!, p[2]!, p[3]!).distanceTo(V(b[n]![1]!, b[n]![2]!, b[n]![3]!))).toBeLessThan(0.1));
});
test("nothing extra is drawn until one falls, and a new round has every shelf exactly as it was, also with a clip in between", () => {
  const k = shelves(), it = open(k), clip = new LooseThings(k.looseThings, new Collision(k.soup), null, undefined, undefined, it.shelf), wall = new THREE.Float32BufferAttribute(k.batches.get("books")!.pos, 3), was = [...wall.array], group = new THREE.Group(), drawn = new BooksDrawn(it.shelf, wall, group, mesh);
  drawn.show(it.l); expect(group.children.every((c) => !c.visible)).toBe(true); shoot(it, 30); run(it.l, 1); drawn.show(it.l); expect(group.children.some((c) => c.visible)).toBe(true); const shot = [...wall.array]; expect(shot).not.toEqual(was);
  drawn.show(clip); expect([...wall.array]).toEqual(was); drawn.show(it.l); expect([...wall.array]).toEqual(shot); it.l.clear(); drawn.show(it.l); expect([...wall.array]).toEqual(was); expect(group.children.every((c) => !c.visible)).toBe(true);
});
test("the reading room's shelves give up their books from every floor, and they land on something", async () => {
  const k = buildKit(await loadMap("readingroom")), it = open(k), w = new Collision(k.soup); expect(it.shelf.count).toBeGreaterThan(40_000); let off = 0;
  for (let i = 100; i < it.shelf.count; i += Math.floor(it.shelf.count / 40)) if (it.l.whole(k.looseThings.length + i)) { it.l.shed(k.looseThings.length + i, V(...it.shelf.middle(i)), V(0, 0, 0), 0); off++; }
  run(it.l, 25); expect(it.l.moving).toBe(false); expect(off).toBeGreaterThan(30); for (const [, x, y, z] of where(it.l) as [number, number, number, number][]) expect(w.cast(V(x, y + 0.05, z), DOWN, 0.4)).not.toBeNull();
});
