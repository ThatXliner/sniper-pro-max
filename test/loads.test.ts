import { expect, test } from "bun:test";
import * as THREE from "three";
import { Belfry } from "../src/engine/bells";
import { Movers } from "../src/engine/movers";
import { Bells, struck } from "../src/game/bells";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Batch } from "../src/world/kit";
import type { V3 } from "../src/world/parts/forms";
import { slung } from "../src/world/parts/hung";
import { rod } from "../src/world/steelwork";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), clear = () => true;
const box = (_: never, b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); };
/** Everything that hangs in a kit as it's drawn just now, corner by corner. */
function drawn(k: Kit) {
  const group = new THREE.Group(), movers = new Movers(k.hung.map((h) => h.drawn.body), group, box as never), bel = new Belfry(k.hung, movers, group, box as never, () => {});
  return (b: Bells) => { bel.show(b); return group.children.flatMap((c) => [...(c as THREE.Mesh).geometry.getAttribute("position").array]); };
}
/** How far each corner is from where it was built, with that place. */
const moved = (was: number[], now: number[]) => Array.from({ length: was.length / 3 }, (_, i) => ({ at: was.slice(i * 3, i * 3 + 3) as V3, far: Math.hypot(...[0, 1, 2].map((j) => now[i * 3 + j]! - was[i * 3 + j]!)) }));
/** A box at 5 m on slings from a beam at 9, on ropes from 12. */
const crate = () => { const k = new Kit(); slung(k, [0, 12, 0], { load: () => k.box("paint", 0, 5, 0, 2.4, 2.6, 12, { solid: false }), beam: { y: 9, draw: () => k.box("paint", 0, 8.9, 0, 1.6, 0.2, 11, { solid: false }) }, up: [[[0, 12, 1], [0, 9, 2]]], down: [[[0, 9, 5], [0, 7.6, 6]]], rope: (a, b) => rod(k, a, b, 0.025, 0) }); return k; };
const HEAVY = V(0.35, 0, 0);

test("a heavy round into any part of a load sways all of it, and it settles just as it was built", () => {
  const k = crate();
  for (let i = 0; i < k.hung.length; i++) {
    const b = new Bells(k.hung), show = drawn(k), rest = show(b); b.strike(i, V(-1.2, 6, 1), HEAVY); let beam = 0, load = 0, secs = 0;
    for (; b.moving && secs < 60; secs += 1 / 60) { b.update(1 / 60); if (secs < 8) for (const { at, far } of moved(rest, show(b))) { if (at[1] > 8.8 && at[1] < 9.2) beam = Math.max(beam, far); else if (at[1] < 7.5) load = Math.max(load, far); } }
    expect(beam).toBeGreaterThan(0.2); expect(load).toBeGreaterThan(0.004); expect(load).toBeLessThan(0.021); expect(secs).toBeGreaterThan(5); expect(secs).toBeLessThan(30); expect(show(b)).toEqual(rest);
  }
});
test("it groans as it swings, less and less, and is quiet once it hangs still", () => {
  const loud: number[] = [], b = new Bells(crate().hung, () => {}, ([cue, gain]) => { expect(cue).toBe("load_groan"); loud.push(gain); }); b.strike(0, V(-1.2, 6, 1), HEAVY); while (b.moving) b.update(1 / 60);
  expect(loud.length).toBeGreaterThan(1); expect(loud).toEqual([...loud].sort((p, q) => q - p)); const n = loud.length; b.update(10); expect(loud).toHaveLength(n);
});
test("nobody's feet move it or make it groan: not running past, not running through, not landing hard on it", () => {
  let heard = 0; const b = new Bells(crate().hung, () => heard++, () => heard++);
  for (let z = -7; z < 7; z += 0.15) { b.stir({ alive: true, pos: V(0, 5.1, z), vel: V(0, 0, 9) }, clear); b.update(1 / 60); } b.thud(V(0, 5.1, 0)); b.thud(V(0, 7.6, 0)); expect(b.moving).toBe(false); expect(heard).toBe(0);
});
test("a grenade beside it swings it once, however many ropes it has", () => {
  const k = crate(), b = new Bells(k.hung); b.blast(V(-2, 6, 0), 0.4, 8, clear); expect(b.state.filter((s) => s.moving)).toHaveLength(1);
});
test("a clip that starts mid-swing shows it as the match did, and a new round hangs it still", () => {
  const k = crate(), show = drawn(k), a = new Bells(k.hung), rest = show(a), b = new Bells(k.hung); a.strike(3, V(-1.2, 6, 1), HEAVY); a.update(0.4); b.load(JSON.parse(JSON.stringify(a.save()))); a.update(1); b.update(1);
  const now = show(a), clip = show(b); expect(now).not.toEqual(rest); expect(Math.max(...moved(now, clip).map((m) => m.far))).toBeLessThan(0.01); a.clear(); expect(show(a)).toEqual(rest);
});

const crane = buildKit(await loadMap("nightcrane"));
test("Night Crane's middle box stays within two centimetres of the floor and walls people run between, while its beam swings", () => {
  const i = crane.hung.findIndex((h) => h.slung && Math.abs(h.at[0] - 5.75) < 0.1 && Math.abs(h.at[2]) < 0.1), b = new Bells(crane.hung), show = drawn(crane), rest = show(b); expect(i).toBeGreaterThanOrEqual(0);
  for (const at of [V(4.5, 6.3, 5), V(4.5, 6.3, -5)]) b.strike(i, at, V(0.5, 0, 0)); let box = 0, beam = 0;
  for (let t = 0; t < 4; t += 1 / 20) { b.update(1 / 20); for (const { at, far } of moved(rest, show(b))) { if (Math.abs(at[0] - 5.75) > 1.4 || Math.abs(at[2]) > 6.2) continue; if (at[1] < 7.5) box = Math.max(box, far); else if (at[1] > 8.6 && at[1] < 9.4) beam = Math.max(beam, far); } }
  expect(box).toBeGreaterThan(0.004); expect(box).toBeLessThan(0.021); expect(beam).toBeGreaterThan(0.2);
});
test("its containers know when they're hit, and an open one is never full", () => {
  const { hollows } = crane, full = hollows.filter((h) => h.full); expect(full.length).toBeGreaterThan(20); expect(hollows.length - full.length).toBeGreaterThan(20);
  const mid = hollows[struck(hollows, V(4.53, 6.3, 0))]!; expect(mid.full).toBe(false); expect(struck(hollows, V(0, 60, 0))).toBe(-1);
});
