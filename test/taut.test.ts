import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Bells, type Run } from "../src/game/bells";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Hung, type Strung, type Taut, type Wire } from "../src/world/kit";
import type { V3 } from "../src/world/parts/forms";
import { cable } from "../src/world/parts/hung";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), at = (v: V3) => V(...v), MAIN: Taut = { fast: 60, most: 0.1, beat: 23, rings: 0.28, far: 50, cry: ["cable_twang", 1.6] };
/** Sixty metres of tight cable twelve metres up, and a rope down from it at 20 and at 40. */
function bridge() {
  const k = new Kit(), bit = (a: V3, b: V3) => void k.box("wood", a[0], Math.min(a[1], b[1]), (a[2] + b[2]) / 2, 0.1, Math.max(0.1, Math.abs(b[1] - a[1])), Math.max(0.1, Math.abs(b[2] - a[2])), { solid: false });
  const on = cable(k, Array.from({ length: 21 }, (_, i): V3 => [0, 12, i * 3]), (_p, i) => !i || i === 20, bit, { taut: MAIN }), ropes = [20, 40].map((z) => cable(k, Array.from({ length: 9 }, (_, i): V3 => [0, i * 1.5, z]), (_p, i) => !i || i === 8, bit, { taut: { ...MAIN, fast: 45, on: on([0, 12, z]) } })([0, 0, z]).wire);
  return { k, main: on([0, 12, 0]).wire, ropes: ropes as [Wire, Wire] };
}
const piece = (list: readonly unknown[], wire: Wire, far: number) => (list as Hung[]).findIndex((h) => h.strung?.wire === wire && far >= h.strung.from && far < h.strung.to);
const moved = (b: Bells, wire: Wire, far: number) => { const out = V(0, 0, 0); b.give(wire, [far], [out]); return out.length(); };
/** How far a spot moves at most in the next so many seconds. */
const most = (b: Bells, secs: number, wire: Wire, far: number) => { let m = 0; for (let t = 0; t < secs; t += 1 / 120) { b.update(1 / 120); m = Math.max(m, moved(b, wire, far)); } return m; };

test("a tight cable shivers where it's hit, then further along, never more than it gives and never where it's held", () => {
  const { k, main } = bridge(), b = new Bells(k.hung); b.strike(piece(b.list, main, 30), V(0.1, 12, 30), V(-0.4, 0, 0)); let here = 0, there = Infinity, top = 0;
  for (let t = 0; t < 3; t += 1 / 120) { b.update(1 / 120); for (const end of [0, 60]) expect(moved(b, main, end)).toBeLessThan(1e-3); for (let far = 1; far < 60; far += 2) { const m = moved(b, main, far); expect(m).toBeLessThanOrEqual(MAIN.most + 1e-9); top = Math.max(top, m); } if (!here && moved(b, main, 30) > 0.005) here = t + 1e-6; if (there === Infinity && moved(b, main, 48) > 0.005) there = t; }
  expect(top).toBeGreaterThan(MAIN.most * 0.4); expect(there - here).toBeGreaterThan(0.2); expect(there).toBeLessThan(0.6);
});
test("whoever shoots it sees it go to the side, and not only away from them", () => { const { k, ropes: [rope] } = bridge(), b = new Bells(k.hung), out = V(0, 0, 0); b.strike(piece(b.list, rope, 6), V(0.05, 6, 20.02), V(-0.4, 0, 0)); let aside = 0; for (let i = 0; i < 60; i++) { b.update(1 / 120); b.give(rope, [6], [out]); aside = Math.max(aside, Math.abs(out.z)); } expect(aside).toBeGreaterThan(0.03); });
test("a knock on the cable goes down the ropes tied to it, one on a rope goes up into the cable, and all of it is still again within ten seconds", () => {
  const { k, main, ropes: [near, far] } = bridge(), b = new Bells(k.hung); b.strike(piece(b.list, main, 10), V(0.1, 12, 10), V(-0.4, 0, 0)); expect(most(b, 1, near, 6)).toBeGreaterThan(0.01); expect(most(b, 9, near, 6)).toBeGreaterThan(0); expect(b.moving).toBe(false); expect(moved(b, near, 6)).toBe(0);
  b.strike(piece(b.list, near, 6), V(0.05, 6, 20), V(-0.4, 0, 0)); expect(most(b, 1, main, 26)).toBeGreaterThan(0.01); b.clear(); expect(b.moving).toBe(false); expect(moved(b, main, 26)).toBe(0); b.strike(piece(b.list, far, 6), V(0.05, 6, 40), V(-0.4, 0, 0)); most(b, 10, main, 5); expect(b.moving).toBe(false);
});
test("the sound starts at the hit, runs to the nearer end and comes back, and one hit makes one sound", () => {
  const { k, main, ropes: [rope] } = bridge(), heard: { at: THREE.Vector3; run?: Run }[] = [], b = new Bells(k.hung, undefined, (_c, p, run) => heard.push({ at: p.clone(), run })); b.strike(piece(b.list, main, 45), V(0.1, 12, 45), V(-0.4, 0, 0)); b.strike(piece(b.list, main, 45), V(0.1, 12, 44), V(-0.2, 0, 0)); expect(heard).toHaveLength(1);
  const [{ at: from, run }] = heard as [{ at: THREE.Vector3; run: Run }], z = run.legs.map((l) => l[3]), turn = z.indexOf(Math.max(...z)); expect(from.z).toBeCloseTo(45, 1); expect(z[0]).toBeCloseTo(45, 1); expect(z[turn]).toBeGreaterThan(52); expect(turn).toBeGreaterThan(0); expect(Math.min(...z.slice(turn))).toBeLessThan(20); expect(run.legs.at(-1)![0]).toBeLessThan(2.5);
  // from a rope it goes up first, then off along the cable, and takes over from what the cable was singing
  most(b, 0.5, main, 5); b.strike(piece(b.list, rope, 3), V(0.05, 3, 20), V(-0.4, 0, 0)); const up = heard.at(-1)!.run!; expect(up.legs[0]![2]).toBeCloseTo(3, 1); expect(up.legs[0]![3]).toBeCloseTo(20, 1); expect(up.legs.at(-1)![2]).toBeCloseTo(12, 1); expect(Math.min(...up.legs.map((l) => l[3]))).toBeLessThan(8); expect(up.over).toBe(run.over);
});
test("a clip that starts while a cable shivers shows what the match does", () => {
  const { k, main, ropes: [rope] } = bridge(), b = new Bells(k.hung); b.strike(piece(b.list, rope, 6), V(0.05, 6, 20), V(-0.4, 0, 0)); most(b, 0.4, main, 5); const clip = new Bells(k.hung), p = V(0, 0, 0), q = V(0, 0, 0); clip.load(b.save());
  for (let i = 0; i < 60; i++) { b.update(1 / 120); clip.update(1 / 120); for (const [w, far] of [[main, 26], [main, 9], [rope, 6]] as const) { b.give(w, [far], [p]); clip.give(w, [far], [q]); expect(p.distanceTo(q)).toBeLessThan(1e-6); } }
});
test("Toll Road's cables and the ropes under them all answer a round, and nobody landing there sets one off", async () => {
  const k = buildKit(await loadMap("tollroad")), list = k.hung as Hung[], strung = list.flatMap((h, i) => (h.strung?.wire.taut ? [{ i, s: h.strung as Strung, h }] : [])), wires = [...new Set(strung.map((o) => o.s.wire))], mains = wires.filter((w) => !w.taut!.on); expect(mains.length).toBe(6); expect(wires.length).toBeGreaterThan(40);
  for (const w of wires) { const heard: string[] = [], b = new Bells(k.hung, undefined, ([cue]) => heard.push(cue)), mid = strung.filter((o) => o.s.wire === w && o.s.to > o.s.from), { i, s, h } = mid[mid.length >> 1]!, far = (s.from + s.to) / 2; b.strike(i, at(h.pivot).addScaledVector(at(s.way), 0.5), V(-0.4, 0, 0)); expect(heard).toEqual(["cable_twang"]); expect(most(b, 0.3, w, far)).toBeGreaterThan(0.02); if (w.taut!.on) expect(mains).toContain(w.taut!.on.wire); }
  const b = new Bells(k.hung); for (const { h } of strung) b.thud(at(h.pivot).add(V(0, 0.8, 0))); expect(b.moving).toBe(false);
});
test("Toll Road's barriers bounce where a round meets them, its drums run and its tins fall, and a new round has them back", async () => {
  const k = buildKit(await loadMap("tollroad")), b = new Bells(k.hung), l = new LooseThings(k.looseThings, new Collision(k.soup)), hit = (from: THREE.Vector3, to: THREE.Vector3) => { const d = to.clone().sub(from).normalize(), stop = new Collision(k.soup).cast(from, d, 9)?.distance ?? 9, m = b.meet(from, d, stop); if (m) b.strike(m.i, m.point, d.multiplyScalar(0.4)); return m?.i ?? -1; };
  // the plank of a striped barrier, and the arm of an open lane
  for (const [from, to] of [[V(3.4, 1.7, 2.6), V(3.8, 0.93, 6)], [V(1.4, 1.7, 128.3), V(2.4, 1.06, 131.4)]] as const) { b.clear(); const i = hit(from, to); expect(i).toBeGreaterThanOrEqual(0); let lean = 0; for (let t = 0; t < 6; t += 1 / 60) { b.update(1 / 60); lean = Math.max(lean, Math.abs(b.state[i]!.x)); } expect(lean).toBeGreaterThan(0.03); expect(lean).toBeLessThan(0.17); expect(b.moving).toBe(false); }
  const does = (d: string) => k.looseThings.filter((t) => t.kind.does === d).length; expect(does("trickles")).toBe(6); expect(does("drops")).toBeGreaterThan(5);
  const pot = l.meet(V(-7, 1.7, 1), V(-2.9, -1.45, 2.3).normalize(), 9)!; expect(pot).not.toBeNull(); l.strike(pot.i, pot.point, V(-0.3, 0, 0.2)); expect(l.moving).toBe(true); const tin = k.looseThings.findIndex((t) => t.kind.does === "drops"); l.strike(tin, at(k.looseThings[tin]!.at), V(-0.3, 0, 0)); for (let i = 0; i < 600; i++) l.update(1 / 60); expect(l.moving).toBe(false); expect(l.falls.has(tin)).toBe(true); l.clear(); expect(l.falls.size).toBe(0);
});
