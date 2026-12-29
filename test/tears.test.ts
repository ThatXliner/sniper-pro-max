import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import cues from "../src/engine/cues.json";
import { LooseDrawn } from "../src/engine/loose";
import { Collision } from "../src/engine/world";
import { LooseThings } from "../src/game/loose";
import { SETTLES } from "../src/game/torn";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Sheet } from "../src/world/kit";
import { tears } from "../src/world/parts/loose";
import { place } from "../src/world/parts/plan";

setDefaultTimeout(60_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A wall with a banner 2 m wide and 3 m long hung flat on it, 6 m up, and another further along that can't tear. */
const wall = (only?: 0 | 1, at?: { x: number; z: number; yaw: number; mirror?: boolean }) => {
  const k = new Kit(), build = () => {
    k.slab("concrete", -9, 9, -0.2, 0, -9, 9); k.slab("concrete", -9, 9, 0, 8, -1, 0); const hang = (x: number): Sheet["corners"] => [[x - 1, 6, 0.1], [x + 1, 6, 0.1], [x + 1, 3, 0.1], [x - 1, 3, 0.1]], cloth = (x: number) => k.drape(...hang(x), 0.02, [0x3355aa, 0xeeddbb], 3, "wall");
    cloth(6); tears(k, hang(0), () => cloth(0), { out: [0, 0, 1], only });
  }; if (at) place(k, at, build); else build(); return k;
};
const open = (k: Kit, heard: string[] = []) => new LooseThings(k.looseThings, new Collision(k.soup), null, ([cue]) => heard.push(cue));
const run = (l: LooseThings, secs: number, hz = 60) => { for (let i = 0; i < Math.round(secs * hz); i++) l.update(1 / hz); };
const shoot = (l: LooseThings, x: number, y = 5.8) => { const t = l.meet(V(x, y, 5), V(0, 0, -1), 9); if (t) l.strike(t.i, t.point, V(0, 0, -0.3)); return t; };
const spot = (l: LooseThings, i: number) => l.pose(i, V(0, 0, 0), new THREE.Quaternion()).size;
/** What's drawn of all the cloth on the map, as it is now. */
const drawing = (k: Kit) => {
  const b = k.batches.get("cloth")!, geo = new THREE.BufferGeometry(); for (const [name, from, each] of [["position", b.pos, 3], ["normal", b.nor, 3], ["free", b.free ?? b.pos.filter((_, i) => i % 3 === 0).map(() => 0), 1]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(from, each));
  const d = new LooseDrawn(k.looseThings, new THREE.Group(), () => new THREE.Mesh(), () => {}, undefined, (id) => (id === "cloth" ? geo : null)); return (l: LooseThings) => { d.show(l); return ["position", "normal", "free"].map((n) => [...geo.getAttribute(n).array]); };
};
const corners = (pos: number[], { from, to }: Sheet) => Array.from({ length: to - from }, (_, i) => V(pos[(from + i) * 3]!, pos[(from + i) * 3 + 1]!, pos[(from + i) * 3 + 2]!));

test("a hit near a top corner tears that one loose, and the cloth ends up hanging from the other", () => {
  for (const side of [-1, 1]) {
    const heard: string[] = [], k = wall(), l = open(k, heard), draw = drawing(k), sheet = k.looseThings[0]!.sheet!; expect(shoot(l, side * 0.8)).not.toBeNull(); run(l, SETTLES + 1);
    const cloth = corners(draw(l)[0]!, sheet), near = (x: number) => Math.min(...cloth.map((p) => p.distanceTo(V(x, 6, 0.1)))); expect(near(-side)).toBeLessThan(0.05); expect(near(side)).toBeGreaterThan(1);
    expect(Math.min(...cloth.map((p) => p.y))).toBeLessThan(2.8); expect(Math.min(...cloth.map((p) => p.z))).toBeGreaterThan(0); expect(heard).toEqual(["cloth_rip", "cloth_flap"]); for (const h of heard) expect((cues as string[]).some((c) => c.replace(/\d+$/, "") === h)).toBe(true);
  }
});
test("only its top lets go, and only at the end that may", () => {
  expect(open(wall()).meet(V(0, 3.4, 5), V(0, 0, -1), 9)).toBeNull();
  const k = wall(0), l = open(k), draw = drawing(k); shoot(l, 0.8); run(l, 9); expect(Math.min(...corners(draw(l)[0]!, k.looseThings[0]!.sheet!).map((p) => p.distanceTo(V(1, 6, 0.1))))).toBeLessThan(0.05);
});
test("it hangs there until a new round, which has it back exactly as it was, and no other cloth ever moves", () => {
  const k = wall(), l = open(k), draw = drawing(k), was = draw(l), { from, to } = k.looseThings[0]!.sheet!; shoot(l, 0.8); run(l, SETTLES + 1); expect(l.moving).toBe(false); const still = draw(l); run(l, 60); expect(draw(l)).toEqual(still); expect(shoot(l, 0.8)).toBeNull();
  expect(still[0]).not.toEqual(was[0]); for (const [n, each] of [[0, 3], [1, 3], [2, 1]] as const) expect(still[n]!.filter((_, i) => i < from * each || i >= to * each)).toEqual(was[n]!.filter((_, i) => i < from * each || i >= to * each));
  l.clear(); expect(draw(l)).toEqual(was);
});
test("it falls the same at any frame rate, and a clip that starts halfway shows the same and leaves the match alone", () => {
  const k = wall(), draw = drawing(k), a = open(k), b = open(k); shoot(a, 0.8); shoot(b, 0.8); run(a, 2); run(b, 2, 144); const mine = draw(a)[0]!, apart = (l: LooseThings) => { const theirs = draw(l)[0]!; return mine.reduce((most, v, i) => Math.max(most, Math.abs(v - theirs[i]!)), 0); }; expect(apart(b)).toBeLessThan(0.05);
  const clip = open(k); clip.load(a.save()); expect(apart(clip)).toBeLessThan(0.05); run(clip, 9); draw(clip); expect(draw(a)[0]).toEqual(mine);
});
test("a mark isn't left hanging where the cloth was, and stays on the wall beside it", () => { const l = open(wall()); expect(l.on(V(0, 4, 0.1))).toBe(true); expect(l.on(V(0, 4, 0))).toBe(false); expect(l.on(V(3, 4, 0.1))).toBe(false); });
test("it works the same inside `place`, turned or mirrored", () => {
  for (const mirror of [false, true]) {
    const k = wall(undefined, { x: 20, z: -7, yaw: 1.1, mirror }), l = open(k), draw = drawing(k), { corners: [a, b], out } = k.looseThings[0]!.sheet!, A = V(...a), B = V(...b), O = V(...out!); l.strike(0, B.clone(), O.clone().multiplyScalar(-0.3)); run(l, 9);
    const cloth = corners(draw(l)[0]!, k.looseThings[0]!.sheet!); expect(Math.min(...cloth.map((p) => p.distanceTo(A)))).toBeLessThan(0.05); expect(Math.min(...cloth.map((p) => p.distanceTo(B)))).toBeGreaterThan(1); expect(Math.min(...cloth.map((p) => p.clone().sub(A).dot(O)))).toBeGreaterThan(-0.1);
  }
});
test("no banner on Drawbridge hangs in front of a window or a doorway once it's torn, or low enough to stand behind", async () => {
  const k = buildKit(await loadMap("drawbridge")), c = new Collision(k.soup), banners = k.looseThings.flatMap((t, i) => (t.sheet ? [[t.sheet, i] as const] : [])); expect(banners.length).toBeGreaterThanOrEqual(3);
  for (const [{ corners: held, out, only }, i] of banners) for (const end of only === undefined ? [0, 1] : [only]) for (const push of [0.1, 0.3, 0.6]) {
    const l = open(k), O = V(...out!), A = V(...held[0]), at = V(...held[end]!); l.strike(i, at, O.clone().multiplyScalar(-push)); run(l, 9); const { knots } = l.falls.get(i)!.way!.torn!;
    for (let n = 0; n < knots.length; n += 3) { const p = V(knots[n]!, knots[n + 1]!, knots[n + 2]!), flat = p.clone().addScaledVector(O, 0.05 - p.clone().sub(A).dot(O)); expect(c.cast(flat, O.clone().negate(), 0.4)).not.toBeNull(); expect(c.cast(p, V(0, -1, 0), 2.2)).toBeNull(); }
  }
});
test("Drawbridge's chains and gate move when they're shot, its straw men lose straw, its pots smash and its siege towers and trebuchets groan", async () => {
  const k = buildKit(await loadMap("drawbridge")), l = open(k), at = (x: number, y: number, z: number) => k.hung.some((h) => Math.hypot(h.pivot[0] - x, h.pivot[1] - y, h.pivot[2] - z) < 0.6);
  for (const s of [-1, 1]) expect(at(s * 2.15, 5.7, -1.6)).toBe(true); expect(at(0, 3.55, -0.4)).toBe(true); for (const x of [16, 19, 22]) expect(l.meet(V(x, 1.2, 60), V(0, 0, 1), 20)).not.toBeNull(); expect(k.works.filter((w) => w.cue === "mill_creak").length).toBe(4);
  const jug = l.list.findIndex((t) => t.kind.off?.[0] === "pot_smash"); l.strike(jug, V(...l.list[jug]!.at), V(0.1, 0, 0.1)); run(l, 1); expect(spot(l, jug)).toBe(0); l.clear(); expect(spot(l, jug)).toBe(1);
});
