import { afterAll, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { bits, fire } from "../src/engine/fire";
import { Collision } from "../src/engine/world";
import { CHUNKS } from "../src/game/blast";
import { Fx } from "../src/game/fx";
import { Panes } from "../src/game/panes";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
import { vending } from "../src/world/parts/drinks";

setDefaultTimeout(60_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), souk = new Collision(buildKit(await loadMap("souk")).soup), floor = (x: number, z: number) => souk.cast(V(x, 1.5, z), V(0, -1, 0), 9)!.point.add(V(0, 0.05, 0));
const lane = (await loadMap("souk")).lanes[0]!, [x, , z] = lane[Math.floor(lane.length / 2)]!, at = floor(x!, z!);
afterAll(() => { fire.uBlast.value = 1; });
type Inside = { chunks: { resting: THREE.Vector3[]; moving: boolean }; a: { pos: Float32Array; col: Float32Array; misc: Float32Array }; bitMeshes: THREE.InstancedMesh[] };
const inside = (fx: Fx) => fx as unknown as Inside, run = (fx: Fx, secs: number, fps: number) => { for (let i = 0; i < Math.round(secs * fps); i++) fx.update(1 / fps); };
/** Where every ball of fire is and how thick. */
const balls = (fx: Fx) => { const { pos, col, misc } = inside(fx).a, out: number[][] = []; for (let i = 0; i < misc.length / 2; i++) if (misc[i * 2] === -1 && col[i * 4 + 3]! > 0.001) out.push([...pos.slice(i * 4, i * 4 + 4), col[i * 4 + 3]!]); return out; };
const same = (a: number[][], b: number[][], off: number) => { expect(a.length).toBe(b.length); expect(a.length).toBeGreaterThan(0); a.forEach((p, i) => p.forEach((n, k) => expect(Math.abs(n - b[i]![k]!)).toBeLessThan(off))); };

test("a blast looks the same at any frame rate, from the centimetre that's sent to everybody", () => {
  const slow = new Fx(souk), quick = new Fx(souk); slow.explode(at, 1); quick.explode(V(...(at.toArray().map((n) => Math.round(n * 100) / 100) as [number, number, number])), 1);
  run(slow, 1, 30); run(quick, 1, 120); same(balls(slow), balls(quick), 0.01);
  run(slow, 3, 30); run(quick, 3, 120); same(inside(slow).chunks.resting.map((p) => p.toArray()), inside(quick).chunks.resting.map((p) => p.toArray()), 0.01);
});
test("Low has as much smoke in the same places as High, and fewer pieces", () => {
  const seen = [0, 1].map((level) => { fire.uBlast.value = level; const fx = new Fx(souk); fx.explode(at, 1); run(fx, 0.9, 60); return { smoke: balls(fx).filter((b) => b[4]! > 0.01), pieces: inside(fx).chunks.resting.length }; });
  same(seen[0]!.smoke, seen[1]!.smoke, 1e-6); expect(seen[0]!.pieces).toBeLessThan(seen[1]!.pieces);
});
test("pieces land on the ground, stay there and are gone in the end", () => {
  fire.uBlast.value = 1; const fx = new Fx(souk); fx.explode(at, 1); run(fx, 4, 60); const all = inside(fx).chunks.resting.map((p) => p.clone()); expect(all.length).toBeGreaterThan(10);
  for (const p of all) expect(souk.cast(p, V(0, -1, 0), 0.4), `${p.toArray()}`).not.toBeNull();
  run(fx, 0.5, 60); inside(fx).chunks.resting.forEach((p) => expect(all.some((q) => q.distanceTo(p) < 0.02)).toBe(true)); run(fx, 4, 60); expect(inside(fx).chunks.moving).toBe(false);
});
test("twenty blasts at once take no more room than there is", () => { const fx = new Fx(souk); for (let i = 0; i < 20; i++) fx.explode(at, 1); run(fx, 0.5, 60); expect(inside(fx).chunks.resting.length).toBeLessThanOrEqual(CHUNKS); });

test("debris draws only live pieces, retaining their own colors as slots expire", () => {
  const fx = new Fx(souk), p = at.clone().add(V(0, 3, 0)), size = V(0.1, 0.1, 0.1);
  const meshes = inside(fx).bitMeshes, chip = meshes[2]!, glass = meshes[4]!;
  const color = (mesh: THREE.InstancedMesh, i: number) => {
    const a = mesh.geometry.attributes.color!;
    return new THREE.Color().fromArray(a.array, i * 3).getHex();
  };
  expect(meshes.map((mesh) => mesh.count)).toEqual([0, 0, 0, 0, 0]);
  fx.bit(2, p, V(0, 0, 0), size, 0.04, 0, 0xcc3344);
  fx.bit(4, p, V(0, 0, 0), size, 0.3, 0, 0xee9900);
  fx.bit(2, p, V(0, 0, 0), size, 0.3, 0, 0x1188cc);
  fx.update(1 / 60);
  expect(meshes.map((mesh) => mesh.count)).toEqual([0, 0, 2, 0, 1]);
  expect([color(chip, 0), color(chip, 1), color(glass, 0)]).toEqual([0xcc3344, 0x1188cc, 0xee9900]);
  fx.update(0.05);
  expect(meshes.map((mesh) => mesh.count)).toEqual([0, 0, 1, 0, 1]);
  expect([color(chip, 0), color(glass, 0)]).toEqual([0x1188cc, 0xee9900]);
  fx.update(0.3);
  expect(meshes.map((mesh) => mesh.count)).toEqual([0, 0, 0, 0, 0]);
});
test("a blast throws the cans that are out, and leaves those behind whole glass", () => {
  const k = new Kit(); k.slab("concrete", -6, 6, -0.2, 0, -6, 6); vending({ k, side: "z+", at: 0 }, 0, 0, 0xc83a34); const p = new Panes(k.panes, new Collision(k.soup)), steps = (n: number) => { for (let i = 0; i < n * 60; i++) p.update(1 / 60); }, where = () => p.state[0]!.goods.map((g) => g.c.clone());
  let was = where(); p.fling(V(0, 0.05, 1.6), 1); steps(1); where().forEach((c, i) => expect(c.distanceTo(was[i]!)).toBe(0));
  for (const y of [1.24, 1.46, 1]) { p.strike(0, V(0.05, y, 0.793), V(0, 0, -0.3)); steps(4); } const out = p.state[0]!.goods.flatMap((g, i) => (g.at === "down" ? [i] : [])); expect(out.length).toBeGreaterThan(0);
  was = where(); const on = was[out[0]!]!; p.fling(V(on.x, 0.05, on.z - 0.6), 1); steps(3); expect(where()[out[0]!]!.distanceTo(on)).toBeGreaterThan(0.5);
});
test("Few sparks and chips leaves every bit of dust and every spark out of a gun, and always shows a hit", () => {
  const thrown = (share: number, what: (fx: Fx) => void) => { bits.share = share; const fx = new Fx(souk); what(fx); run(fx, 0.02, 60); bits.share = 1; const { col, misc } = inside(fx).a, n = { dust: 0, sparks: 0, chips: 0 }; for (let i = 0; i < misc.length / 2; i++) if (col[i * 4 + 3]! > 0.001) { if (misc[i * 2] === 0) n.dust++; else if (misc[i * 2]! > 0) n.sparks++; } n.chips = inside(fx).bitMeshes.reduce((s, m) => s + m.count, 0); return n; };
  const up = V(0, 1, 0), hit = (fx: Fx) => fx.impact(at, up, "stone", 1), few = thrown(0.25, hit), full = thrown(1, hit);
  expect(full.dust).toBeGreaterThan(0); expect(few.dust).toBe(full.dust); expect(few.sparks).toBeLessThan(full.sparks); expect(few.sparks).toBeGreaterThan(0); expect(few.chips).toBeLessThan(full.chips); expect(few.chips).toBeGreaterThan(0);
  const shot = (fx: Fx) => fx.muzzle(at, up, 1); expect(thrown(0.25, shot)).toEqual(thrown(1, shot));
});
