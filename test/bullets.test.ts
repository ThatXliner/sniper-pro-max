import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bullets } from "../src/game/bullets";
import { RIFLES, STOCK, ZERO, fade, holdover, pace, rapid, tuned, zeroLift, type Rifle, loadSettings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Kit } from "../src/world/kit";

/** Fires level with the zeroed scope at a wall and reports how far under the crosshair it lands. */
function under(r: Rifle, metres: number, fps: number) {
  const k = new Kit(); k.slab("concrete", -20, 20, -20, 20, -metres - 1, -metres);
  let y = NaN; const fx = { impact() {}, trail() {} } as unknown as Fx, me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor;
  const b = new Bullets(new Collision(k.soup), fx, () => [], () => new THREE.Vector3(), { onHit() {}, onImpact: (p) => { if (Number.isNaN(y)) y = p.y; }, onNearMiss() {}, smokeOnLine: () => false });
  const o = new THREE.Vector3(), a = zeroLift(r);
  b.fire({ origin: o, muzzle: o, dir: new THREE.Vector3(0, Math.sin(a), -Math.cos(a)), speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < fps && Number.isNaN(y); i++) b.update(1 / fps);
  return -y;
}
const rifle = (id: string) => RIFLES.find((r) => r.id === id)!;

test("flat rifles hit the crosshair at any distance", () => { for (const id of ["intervention", "barrett"]) for (const d of [10, 40, 90]) expect(Math.abs(under(rifle(id), d, 60))).toBeLessThan(0.001); });
test("the others are true at zero range and land on their scope marks beyond it", () => {
  for (const r of RIFLES.filter((q) => q.drop)) { expect(Math.abs(under(r, ZERO, 60))).toBeLessThan(0.01); for (const d of [40, 60, 80]) expect(under(r, d, 60)).toBeCloseTo(Math.tan(holdover(r, d)) * d, 1); expect(under(r, 60, 60)).toBeGreaterThan(0.1); }
});
test("drop doesn't depend on frame rate", () => { const r = rifle("mosin"); expect(under(r, 70, 30)).toBeCloseTo(under(r, 70, 240), 2); });
test("turning the drop slider to nothing makes any rifle flat", () => { expect(Math.abs(under(tuned(rifle("mosin"), { drop: 0 }), 80, 60))).toBeLessThan(0.001); });
test("a gun that shoots flat can be given drop, and has none until you ask", () => { for (const r of RIFLES.filter((q) => !q.drop)) { expect(tuned(r, STOCK).drop).toBe(0); expect(tuned(r, { drop: 0 }).drop).toBe(0); expect(under(tuned(r, { drop: 1.5 }), 60, 60)).toBeCloseTo(under(rifle("scout"), 60, 60), 1); } });
test("tunes saved before a slider existed still work", () => { const old = { cycle: 1.5 } as Parameters<typeof tuned>[1]; expect(Number.isFinite(tuned(rifle("mosin"), old).drop)).toBe(true); });
test("only the AWP and the .50 kill with a leg shot, every other sniper rifle still drops you with a torso hit", () => { for (const r of RIFLES.filter((q) => !rapid(q))) { expect(r.damage.torso).toBeGreaterThanOrEqual(100); expect(r.damage.limb >= 100).toBe(["awp", "barrett"].includes(r.id)); } });
test("picks and tuning saved under the old rifle names carry over", () => {
  const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => JSON.stringify({ rifle: "doorstop", tunes: { redwood: { drop: 0 } }, sens: 1.7 }) } as unknown as Storage;
  try { const s = loadSettings(); expect(s.loadouts[s.pick]!.rifle).toBe("barrett"); expect(s.tunes.mosin!.drop).toBe(0); expect(s.sens).toBe(1.7); } finally { globalThis.localStorage = was; }
});

test("rapid-fire guns never kill the body in one round, and each has its own job", () => {
  const [ak, m16, ppsh] = ["ak47", "m16", "ppsh"].map(rifle) as [Rifle, Rifle, Rifle], shots = (r: Rifle, m = 0) => Math.ceil(100 / (r.damage.torso * fade(r, m))), time = (r: Rifle, m = 0) => (shots(r, m) - 1) * r.cycle;
  expect(RIFLES.filter(rapid)).toEqual([ak, m16, ppsh]); for (const r of [ak, m16, ppsh]) expect(shots(r)).toBeGreaterThan(1);
  expect(ak.damage.head).toBeGreaterThanOrEqual(100); expect(m16.damage.head).toBeLessThan(100); expect(shots(m16)).toBe(m16.auto!.burst!);
  // the hose wins nothing across a street, and the burst is the slowest to follow up
  expect(time(ppsh, 45)).toBeGreaterThan(time(ak, 45) * 2); expect(pace(m16)).toBeLessThan(pace(ak)); expect(pace(ppsh)).toBeGreaterThan(pace(ak));
});
test("damage fades between two distances and nowhere else", () => { const r = rifle("ppsh"); expect(fade(r, 5)).toBe(1); expect(fade(r, 14)).toBe(1); expect(fade(r, 28)).toBeCloseTo(0.725, 2); expect(fade(r, 200)).toBeCloseTo(0.45, 5); expect(fade(rifle("awp"), 300)).toBe(1); });
test("the fire rate slider speeds up the wait between bursts too", () => { const r = rifle("m16"); expect(pace(tuned(r, { cycle: 2 }))).toBeCloseTo(pace(r) * 2, 3); expect(r.auto!.pause).toBe(0.28); });
