import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, segSeg, type Actor } from "../src/game/actor";
import { Bullets, needed } from "../src/game/bullets";
import { RIFLES, STOCK, ZERO, fade, holdover, pace, rapid, tuned, zeroLift, type Rifle, loadSettings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { MAPS, buildKit } from "../src/world/build";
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

/** Aims a real round so it would meet the head with nothing in the way, and says whether it got there. */
function reaches(world: Collision, from: THREE.Vector3, head: THREE.Vector3, r: Rifle) {
  let got = false; const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, foe = { id: 2, team: 1, alive: true, pos: head, trace: (a: THREE.Vector3, b: THREE.Vector3) => { const [d, t] = segSeg(a, b, head, head.clone().setY(head.y + 0.01)); return d < 0.135 ? { zone: "head", t, point: a.clone().lerp(b, t) } : null; }, hurt: () => (got = true) } as unknown as Actor;
  const b = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const dir = head.clone().sub(from).normalize(), up = (r.drop * from.distanceTo(head)) / (2 * r.velocity ** 2); dir.y += up;
  b.fire({ origin: from, muzzle: from, dir, speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 90 && b.count; i++) b.update(1 / 60);
  return got;
}
test("what sonar says a wall costs is thickness over softness, and the thickest stop everything", () => {
  const cost = (surface: "concrete" | "wood", ...walls: number[]) => { const k = new Kit(); walls.forEach((t, i) => k.slab(surface, -9, 9, -9, 9, -5 - i * 5 - t, -5 - i * 5)); return needed(new Collision(k.soup), new THREE.Vector3(), new THREE.Vector3(0, 0, -30), rifle("awp")); };
  expect(cost("concrete")).toBe(0); expect(cost("concrete", 0.3)).toBeCloseTo(3, 2); expect(cost("wood", 0.3)).toBeCloseTo(0.6, 2); expect(cost("concrete", 0.2, 0.1)).toBeCloseTo(3, 2); expect(cost("concrete", 3)).toBe(Infinity);
});
test("sonar agrees with the bullet on every map", () => {
  for (const def of MAPS) {
    const world = new Collision(buildKit(def).soup), at = def.posts.map((p) => new THREE.Vector3(p.peek[0]!, p.peek[1]! + 1.6, p.peek[2]!)); let shots = 0, walls = 0, wrong = 0;
    for (const [i, a] of at.entries()) for (const [j, h] of at.entries()) { if (i === j || a.distanceTo(h) < 4) continue; const r = RIFLES[(i * 7 + j) % RIFLES.length]!, need = needed(world, a, h, r), got = reaches(world, a, h, r); shots++; if (got && need > 0) walls++; if (got !== need <= r.power) wrong++; }
    console.log(def.id, { shots, walls, wrong }); expect(walls).toBeGreaterThan(5); expect(wrong / shots).toBeLessThan(0.003);
  }
}, 60_000);
