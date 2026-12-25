import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, segSeg, type Actor } from "../src/game/actor";
import { Bullets, needed } from "../src/game/bullets";
import { EARLY, READY } from "../src/game/reload";
import { GUNS, PARTS, RAMROD, RIFLES, ZERO, fade, fitted, gap, holdover, pace, picture, rapid, tuned, zeroLift, type Rifle, loadSettings, through } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { GLASS, RUNGS, holds, ladder } from "../src/ui/holds";
import { MAPS, buildKit } from "../src/world/build";
import { Kit } from "../src/world/kit";

/** Fires level with the zeroed scope, or tilted up by `raised` radians, at a wall and reports how far below you it lands. */
function under(r: Rifle, metres: number, fps: number, raised = 0) {
  const k = new Kit(); k.slab("concrete", -20, 20, -90, 20, -metres - 1, -metres);
  let y = NaN; const fx = { impact() {}, trail() {} } as unknown as Fx, me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor;
  const b = new Bullets(new Collision(k.soup), fx, () => [], () => new THREE.Vector3(), { onHit() {}, onImpact: (p) => { if (Number.isNaN(y)) y = p.y; }, onNearMiss() {}, smokeOnLine: () => false });
  const o = new THREE.Vector3(), a = zeroLift(r) + raised;
  b.fire({ origin: o, muzzle: o, dir: new THREE.Vector3(0, Math.sin(a), -Math.cos(a)), speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 4 * fps && Number.isNaN(y); i++) b.update(1 / fps);
  return -y;
}
const rifle = (id: string) => RIFLES.find((r) => r.id === id)!;

test("the big snipers and the Scout hardly drop: a head you aim at is still a head at 90 m", () => { for (const id of ["intervention", "awp", "barrett", "bfg50", "scout"]) for (const d of [10, 40, 90]) expect(Math.abs(under(rifle(id), d, 60))).toBeLessThan(0.14); });
test("their scopes get no range marks on top of the crosshair, and the Mosin keeps its own", () => { for (const id of ["intervention", "awp", "barrett", "bfg50", "scout"]) expect(holds(rifle(id), 9, 1)).toBe(""); expect(holds(rifle("mosin"), 30, 1)).not.toBe(""); });
test("every gun is true at zero range and lands on its scope marks beyond it", () => {
  for (const r of RIFLES.filter((q) => q.drop && !q.throws)) { expect(Math.abs(under(r, ZERO, 60))).toBeLessThan(0.01); for (const d of [40, 60, 80]) expect(under(r, d, 60)).toBeCloseTo(Math.tan(holdover(r, d)) * d, 1); expect(under(r, 60, 60)).toBeGreaterThan(0.01); }
});
test("drop doesn't depend on frame rate", () => { const r = rifle("mosin"); expect(under(r, 70, 30)).toBeCloseTo(under(r, 70, 240), 2); });
test("turning the drop slider to nothing makes any rifle flat", () => { expect(Math.abs(under(tuned(rifle("mosin"), { drop: 0 }), 80, 60))).toBeLessThan(0.001); });
test("one gravity pulls on everything but a firework", () => { for (const r of [...GUNS, RAMROD]) expect(r.drop).toBe(r.id === "firework" ? 0 : rifle("scout").drop); });
test("the Mosin is the light rifle you aim high with: past 60 m its round falls well below where the Scout's does", () => { const m = rifle("mosin"), s = rifle("scout"); for (const d of [60, 100, 150]) expect(Math.abs(under(m, d, 60))).toBeGreaterThan(Math.abs(under(s, d, 60)) * 4); });
test("tunes saved before a slider existed still work", () => { const old = { cycle: 1.5 } as Parameters<typeof tuned>[1]; expect(Number.isFinite(tuned(rifle("mosin"), old).drop)).toBe(true); });
test("a round loses 3% for each centimetre of concrete, less in wood or from a .50, and never more than half", () => {
  const did = (surface: "concrete" | "wood", thick: number, id = "intervention") => {
    const k = new Kit(), r = rifle(id); let hurt = 0; if (thick) k.slab(surface, -9, 9, -9, 9, -5 - thick, -5);
    const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, foe = { id: 2, team: 1, alive: true, pos: new THREE.Vector3(0, 0, -20), trace: (a: THREE.Vector3, b: THREE.Vector3) => (a.z > -20 && b.z <= -20 ? { zone: "torso", t: (a.z + 20) / (a.z - b.z), point: new THREE.Vector3(0, 0, -20) } : null), hurt: (h: { damage: number }) => { hurt = h.damage; return false; } } as unknown as Actor;
    const b = new Bullets(new Collision(k.soup), { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), o = new THREE.Vector3();
    b.fire({ origin: o, muzzle: o, dir: new THREE.Vector3(0, 0, -1), speed: r.velocity, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 60 && b.count; i++) b.update(1 / 60); return hurt / r.damage.torso;
  };
  expect(did("concrete", 0)).toBe(1); expect(did("concrete", 0.1)).toBeCloseTo(0.7, 2); expect(did("wood", 0.1)).toBeCloseTo(0.94, 2); expect(did("concrete", 0.4, "barrett")).toBeCloseTo(0.7, 2); expect(did("concrete", 0.4, "bfg50")).toBeCloseTo(0.89, 2); expect(did("concrete", 0.4)).toBe(0); expect(did("concrete", 0.2, "scout")).toBe(0);
});
test("picks and tuning saved under the old rifle names carry over", () => {
  const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => JSON.stringify({ rifle: "doorstop", tunes: { redwood: { drop: 0 } }, sens: 1.7 }) } as unknown as Storage;
  try { const s = loadSettings(); expect(s.loadouts[s.pick]!.rifle).toBe("barrett"); expect(s.tunes.mosin!.drop).toBe(0); expect(s.sens).toBe(1.7); } finally { globalThis.localStorage = was; }
});

test("damage fades between two distances and nowhere else", () => { const r = rifle("ppsh"); expect(fade(r, 5)).toBe(1); expect(fade(r, 14)).toBe(1); expect(fade(r, 28)).toBeCloseTo(0.725, 2); expect(fade(r, 200)).toBeCloseTo(0.45, 5); expect(fade(rifle("dragunov"), 300)).toBe(1); });
test("the fire rate slider speeds up the wait between bursts too", () => { const r = rifle("m16"); expect(pace(tuned(r, { cycle: 2 }))).toBeCloseTo(pace(r) * 2, 3); expect(r.auto!.pause).toBe(0.28); });

/** Aims a real round so it would meet the head with nothing in the way, and says whether it got there. */
function reaches(world: Collision, from: THREE.Vector3, head: THREE.Vector3, r: Rifle) {
  let got = false; const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, foe = { id: 2, team: 1, alive: true, pos: head, trace: (a: THREE.Vector3, b: THREE.Vector3) => { const [d, t] = segSeg(a, b, head, head.clone().setY(head.y + 0.01)); return d < 0.135 ? { zone: "head", t, point: a.clone().lerp(b, t) } : null; }, hurt: () => (got = true) } as unknown as Actor;
  const b = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  // a slow round takes long enough to fall that the first guess at its flight time is short, so close in on it
  const dir = new THREE.Vector3(); for (let i = 0, t = from.distanceTo(head) / r.velocity; i < 6; i++) { dir.subVectors(head, from); dir.y += (r.drop * t * t) / 2; t = dir.length() / r.velocity; } dir.normalize();
  b.fire({ origin: from, muzzle: from, dir, speed: r.velocity, drop: r.drop, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 });
  for (let i = 0; i < 150 && b.count; i++) b.update(1 / 60);
  return got;
}
test("what sonar says a wall costs is thickness over softness, and the thickest stop everything", () => {
  const cost = (surface: "concrete" | "wood", ...walls: number[]) => { const k = new Kit(); walls.forEach((t, i) => k.slab(surface, -9, 9, -9, 9, -5 - i * 5 - t, -5 - i * 5)); return needed(new Collision(k.soup), new THREE.Vector3(), new THREE.Vector3(0, 0, -30), rifle("awp")); };
  expect(cost("concrete")).toBe(0); expect(cost("concrete", 0.3)).toBeCloseTo(3, 2); expect(cost("wood", 0.3)).toBeCloseTo(0.6, 2); expect(cost("concrete", 0.2, 0.1)).toBeCloseTo(3, 2); expect(cost("concrete", 3)).toBe(Infinity);
});
test("sonar agrees with the bullet on every map", () => {
  // 1.61, because some ledges are exactly 1.6 m up, and a shot along the top of one comes down to rounding
  for (const def of MAPS) {
    const world = new Collision(buildKit(def).soup), guns = RIFLES.filter((r) => !r.throws), at = def.posts.map((p) => new THREE.Vector3(p.peek[0]!, p.peek[1]! + 1.61, p.peek[2]!)); let shots = 0, walls = 0, wrong = 0;
    for (const [i, a] of at.entries()) for (const [j, h] of at.entries()) { if (i === j || a.distanceTo(h) < 4) continue; const r = guns[(i * 7 + j) % guns.length]!, need = needed(world, a, h, r), got = reaches(world, a, h, r); shots++; if (got && need > 0) walls++; if (got !== need <= r.power) wrong++; }
    console.log(def.id, { shots, walls, wrong }); expect(walls).toBeGreaterThan(5); expect(wrong / shots).toBeLessThan(0.003);
  }
}, 60_000);

test("a bullet in flight carries the damage for how far it went", () => {
  const r = rifle("sharps"), took = (m: number) => {
    let hurt = 0; const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, foe = { id: 2, team: 1, alive: true, pos: new THREE.Vector3(0, 0, -m), trace: (a: THREE.Vector3, b: THREE.Vector3) => (a.z > -m && b.z <= -m ? { zone: "head", t: (a.z + m) / (a.z - b.z), point: a.clone().lerp(b, (a.z + m) / (a.z - b.z)) } : null), hurt: (h: { damage: number }) => { hurt = h.damage; return true; } } as unknown as Actor;
    const b = new Bullets(new Collision(new Kit().soup), { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), o = new THREE.Vector3();
    b.fire({ origin: o, muzzle: o, dir: new THREE.Vector3(0, 0, -1), speed: r.velocity, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 120 && b.count; i++) b.update(1 / 60); return hurt;
  };
  expect(took(5)).toBeCloseTo(84, 0); expect(took(100)).toBeCloseTo(300, 0); expect(took(35)).toBeGreaterThan(took(20));
});
test("put a mark of the ladder on a head at that distance and the bullet meets it, at every zoom and drop setting", () => {
  const stock = rifle("sharps");
  for (const r of [stock, tuned(stock, { drop: 0.5 }), tuned(stock, { drop: 2 }), tuned(stock, { zoom: 1.5 }), fitted(stock, { muzzle: "suppressor" })]) for (const zoom of r.zoom) {
    const tan = 0.5625 / zoom, fov = (2 * Math.atan(tan) * 180) / Math.PI, marks = ladder(r, fov); expect(marks.length).toBeGreaterThan(1);
    // back from a height on the picture to an angle, the way your eye does it
    for (const { metres, y } of marks) expect(Math.abs(under(r, metres, 60, Math.atan((y / 100) * 2 * GLASS * tan)))).toBeLessThan(0.13);
  }
});
test("a ladder mark is never drawn off the glass, and a gun with its drop turned off has none", () => {
  const r = rifle("sharps"), fov = 12; for (const { y } of ladder(r, fov)) { expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(100); }
  expect(ladder(tuned(r, { drop: 0 }), fov)).toEqual([]); expect(holds(tuned(r, { drop: 0 }), fov, 1)).toBe(""); expect(RUNGS).toEqual([...RUNGS].sort((a, b) => a - b));
});
test("a single shot waits for its reload, so the fire rate counts it", () => {
  const r = rifle("sharps"); expect(gap(r)).toBeCloseTo(r.cycle - EARLY + READY * r.reload, 5); expect(gap(r)).toBeLessThan(1.5); expect(pace(r)).toBeCloseTo(60 / gap(r), 3); expect(gap(tuned(r, { cycle: 2 }))).toBeLessThan(gap(r) * 0.6);
});
test("a gun that holds one round takes no magazine, whatever was saved for it", () => {
  const r = rifle("sharps"); for (const p of PARTS.filter((q) => q.slot === "mag")) { const f = fitted(r, { mag: p.id }); expect(f.mag).toBe(1); expect(f.reload).toBe(r.reload); expect(fitted(rifle("awp"), { mag: p.id }).mag).not.toBe(rifle("awp").mag); }
});
