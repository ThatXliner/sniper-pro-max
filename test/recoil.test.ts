import { expect, test } from "bun:test";
import { type Rifle, RIFLES } from "../src/game/config";
import * as THREE from "three";
import { aimed, bracing, kickOf, ledged, pattern, Range, Recoil, spreadOf } from "../src/game/recoil";
import { flip } from "../src/ui/recoil";

const ak = RIFLES.find((r) => r.name === "AK-47")!, burst = RIFLES.find((r) => r.name === "M16")!, bolt = RIFLES.find((r) => r.action === "bolt")!, height = (h: { up: number }[]) => Math.max(...h.map((q) => q.up));
test("the same gun draws the same pattern every time", () => { expect(pattern(ak, true)).toEqual(pattern(ak, true)); });
test("less kick climbs less", () => { expect(height(pattern({ ...ak, kick: ak.kick * 0.6 }, true))).toBeLessThan(height(pattern(ak, true)) * 0.75); });
test("a bolt gun is back on its mark before the next round", () => { expect(height(pattern(bolt, true))).toBeLessThan(0.1); });
test("hip fire spreads wider than aimed fire on a bolt gun", () => { const wide = (a: boolean) => Math.max(...pattern(bolt, a).map((q) => Math.hypot(q.up, q.right))); expect(wide(false)).toBeGreaterThan(wide(true) + 0.3); });
test("the target fires at the gun's own rate and stops when it's empty", () => { const r = new Range(ak, true); for (let i = 0; i < 120; i++) r.step(1 / 120, true); expect(r.rounds).toBeGreaterThanOrEqual(Math.floor(1 / ak.cycle)); expect(r.rounds).toBeLessThanOrEqual(Math.ceil(1 / ak.cycle) + 1); for (let i = 0; i < 1200; i++) r.step(1 / 120, true); expect(r.rounds).toBe(ak.mag); });
test("one tap of a burst gun is three rounds", () => { const r = new Range(burst, true); r.step(1 / 120, true); for (let i = 0; i < 120; i++) r.step(1 / 120, false); expect(r.rounds).toBe(3); });

// how far off your aim the view still is, in degrees, when the gun can next fire, or a second on for a semi-auto that can fire again before it has come down
const left = (r: Rifle, much = 1) => { const g = new Recoil(() => 1); g.shot(r, r.kick, true, much); let top = 0; for (let t = 0; t < Math.max(r.cycle, 1); t += 1 / 240) { g.settle(1 / 240); top = Math.max(top, g.up); } return { off: Math.hypot(g.up, g.right), top }; };
test("a big round throws you further and holds you up longer, and is off your aim by less than a hand's width at 100 m within a second, or by the next shot when that's later", () => {
  const big = RIFLES.filter((r) => r.blow); expect(big.length).toBeGreaterThan(0);
  for (const r of big) { const was = flip({ ...r, blow: undefined }), now = flip(r); expect(now.up).toBeGreaterThan(was.up * 1.3); expect(now.back).toBeGreaterThan(was.back * 1.4); expect(left(r).off).toBeLessThan(0.05); }
});
test("turning camera shake off takes away a big round's extra jump", () => { for (const r of RIFLES.filter((g) => g.blow)) { const plain = left({ ...r, blow: undefined }).top; expect(left(r, 0).top).toBeCloseTo(plain, 5); expect(left(r, 1).top).toBeGreaterThan(left(r, 0.5).top); } });
test("shooting before it has come down never throws it off for good", () => { const r = RIFLES.find((g) => g.blow)!, g = new Recoil(() => 1); for (let n = 0; n < 6; n++) { g.shot(r, r.kick, true); for (let i = 0; i < 40; i++) g.settle(1 / 240); } for (let i = 0; i < 480; i++) g.settle(1 / 240); expect(Math.hypot(g.up, g.right)).toBeLessThan(0.02); });

// a bipod sets down on a waist-high wall in front of you, but not on the floor, not on a wall too high to see over, and not with nothing there
test("a bipod rests on a ledge in front of you, and only a ledge", () => {
  const box = (lo: THREE.Vector3, hi: THREE.Vector3) => ({ cast: (o: THREE.Vector3, d: THREE.Vector3, far: number) => { const t = new THREE.Ray(o, d).intersectBox(new THREE.Box3(lo, hi), new THREE.Vector3()); const k = t ? t.distanceTo(o) : Infinity; return k <= far ? { distance: k } : null; } });
  const eye = new THREE.Vector3(0, 1.6, 0), north = new THREE.Vector3(0, -0.1, -1).normalize(), wall = (top: number) => box(new THREE.Vector3(-2, 0, -0.9), new THREE.Vector3(2, top, -0.4));
  expect(ledged(wall(1.1), eye, north, 0)).toBe(true);
  expect(ledged(wall(0.3), eye, north, 0)).toBe(false);
  expect(ledged(wall(2.5), eye, north, 0)).toBe(false);
  expect(ledged(wall(1.1), eye, north.clone().negate(), 0)).toBe(false);
  expect(ledged(box(new THREE.Vector3(-9, -1, -9), new THREE.Vector3(9, 0, 9)), new THREE.Vector3(0, 0.6, 0), north, 0)).toBe(false);
  // the end of a wall just beside the barrel, a sill a little lower than before, and one a little farther out
  expect(ledged(box(new THREE.Vector3(0.1, 0, -0.9), new THREE.Vector3(2, 1.1, -0.4)), eye, north, 0)).toBe(true);
  expect(ledged(wall(0.7), eye, north, 0)).toBe(true);
  expect(ledged(box(new THREE.Vector3(-2, 0, -1.1), new THREE.Vector3(2, 1.1, -0.85)), eye, north, 0)).toBe(true);
});

test("a braced bipod lines the shot up from the moment the sight moves, and the ground takes nearly all of a single round's kick, though a planted automatic still climbs", () => {
  const r = RIFLES.find((g) => g.id === "barrett")!, still = { airborne: false, sliding: false, speed: 0 };
  expect(aimed(0.05)).toBe(false); expect(aimed(0.05, true)).toBe(true); expect(aimed(0, true)).toBe(false);
  expect(spreadOf(r, still, 0.05, 0, true)).toBe(0); expect(spreadOf(r, still, 0.05, 0)).toBeGreaterThan(0);
  expect(kickOf(r, true)).toBeLessThan(r.kick * 0.1); expect(kickOf(ak, true)).toBeGreaterThan(ak.kick * 0.3); expect(kickOf(burst, true)).toBeGreaterThan(burst.kick * 0.3);
  const gun = { bipod: true }, ledge = () => true;
  expect(bracing(gun, still, true, () => false)).toBe(true); expect(bracing(gun, still, false, ledge)).toBe(true); expect(bracing(gun, still, false, () => false)).toBe(false);
  expect(bracing({}, still, true, ledge)).toBe(false); expect(bracing(gun, { ...still, speed: 3 }, true, ledge)).toBe(false); expect(bracing(gun, { ...still, airborne: true }, true, ledge)).toBe(false); expect(bracing(gun, { ...still, sliding: true }, true, ledge)).toBe(false);
});
