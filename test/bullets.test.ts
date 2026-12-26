import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, segSeg, type Actor } from "../src/game/actor";
import { Bullets, needed } from "../src/game/bullets";
import { EARLY, READY } from "../src/game/reload";
import { GUNS, PARTS, RAMROD, RIFLES, ZERO, fade, fitted, gap, harm, holdover, pace, picture, rapid, toKill, ttk, tuned, volley, zeroLift, type Rifle, loadSettings, through } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { GLASS, RUNGS, holds, ladder } from "../src/ui/holds";
import { buildKit } from "../src/world/build";
import { MAPS } from "./originals";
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
  const did = (surface: "concrete" | "wood", thick: number, id = "awp") => {
    const k = new Kit(), r = rifle(id); let hurt = 0; if (thick) k.slab(surface, -9, 9, -9, 9, -5 - thick, -5);
    const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, foe = { id: 2, team: 1, alive: true, pos: new THREE.Vector3(0, 0, -20), trace: (a: THREE.Vector3, b: THREE.Vector3) => (a.z > -20 && b.z <= -20 ? { zone: "torso", t: (a.z + 20) / (a.z - b.z), point: new THREE.Vector3(0, 0, -20) } : null), hurt: (h: { damage: number }) => { hurt = h.damage; return false; } } as unknown as Actor;
    const b = new Bullets(new Collision(k.soup), { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), o = new THREE.Vector3();
    b.fire({ origin: o, muzzle: o, dir: new THREE.Vector3(0, 0, -1), speed: r.velocity, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 60 && b.count; i++) b.update(1 / 60); return hurt / harm(r, "torso", 20);
  };
  expect(did("concrete", 0)).toBe(1); expect(did("concrete", 0.1)).toBeCloseTo(0.7, 2); expect(did("wood", 0.1)).toBeCloseTo(0.94, 2); expect(did("concrete", 0.4, "barrett")).toBeCloseTo(0.87, 2); expect(did("concrete", 0.4, "bfg50")).toBeCloseTo(0.95, 2); expect(did("concrete", 0.45)).toBe(0); expect(did("concrete", 0.1, "intervention")).toBeGreaterThan(did("concrete", 0.1)); expect(did("concrete", 0.7, "intervention")).toBe(0); expect(did("concrete", 0.2, "scout")).toBe(0);
});
test("picks and tuning saved under the old rifle names carry over", () => {
  const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => JSON.stringify({ rifle: "doorstop", tunes: { redwood: { drop: 0 } }, sens: 1.7 }) } as unknown as Storage;
  try { const s = loadSettings(); expect(s.loadouts[s.pick]!.rifle).toBe("barrett"); expect(s.tunes.mosin!.drop).toBe(0); expect(s.sens).toBe(1.7); } finally { globalThis.localStorage = was; }
});

test("damage fades between two distances and nowhere else", () => { const r = { falloff: [[14, 1], [42, 0.45]] as [number, number][] }; expect(fade(r, 5)).toBe(1); expect(fade(r, 14)).toBe(1); expect(fade(r, 28)).toBeCloseTo(0.725, 5); expect(fade(r, 200)).toBeCloseTo(0.45, 5); expect(fade({}, 300)).toBe(1); });
test("the fire rate slider speeds up the wait between bursts too", () => { const r = rifle("m16"); expect(pace(tuned(r, { cycle: 2 }))).toBeCloseTo(pace(r) * 2, 3); });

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
    const world = new Collision(buildKit(def).soup), guns = RIFLES.filter((r) => !r.throws), at = def.posts.map((p) => new THREE.Vector3(p.peek[0]!, p.peek[1]! + 1.61, p.peek[2]!)); /* a big map has hundreds of thousands of pairs, and a spread of them says as much */ const every = Math.max(1, Math.round(at.length ** 2 / 25_000)); let shots = 0, walls = 0, wrong = 0;
    for (const [i, a] of at.entries()) for (const [j, h] of at.entries()) { if (i === j || (i + j * 7) % every || a.distanceTo(h) < 4) continue; const r = guns[(i * 7 + j) % guns.length]!, need = needed(world, a, h, r), got = reaches(world, a, h, r); shots++; if (got && need > 0) walls++; if (got !== need <= r.power) wrong++; }
    console.log(def.id, { shots, walls, wrong }); expect(walls).toBeGreaterThan(5); expect(wrong / shots).toBeLessThan(0.003);
  }
}, 60_000);

test("a bullet in flight carries the damage for how far it went", () => {
  const r = rifle("sharps"), took = (m: number) => {
    let hurt = 0; const me = { id: 1, human: true, team: 0, alive: true } as unknown as Actor, foe = { id: 2, team: 1, alive: true, pos: new THREE.Vector3(0, 0, -m), trace: (a: THREE.Vector3, b: THREE.Vector3) => (a.z > -m && b.z <= -m ? { zone: "head", t: (a.z + m) / (a.z - b.z), point: a.clone().lerp(b, (a.z + m) / (a.z - b.z)) } : null), hurt: (h: { damage: number }) => { hurt = h.damage; return true; } } as unknown as Actor;
    const b = new Bullets(new Collision(new Kit().soup), { impact() {}, trail() {} } as unknown as Fx, () => [foe], () => new THREE.Vector3(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), o = new THREE.Vector3();
    b.fire({ origin: o, muzzle: o, dir: new THREE.Vector3(0, 0, -1), speed: r.velocity, power: r.power, from: me, gun: r, slack: 0, tags: noTags(), color: 0 }); for (let i = 0; i < 120 && b.count; i++) b.update(1 / 60); return hurt;
  };
  for (const m of [5, 35, 100]) expect(took(m)).toBeCloseTo(r.damage.head * fade(r, m), 0); expect(took(35)).toBeGreaterThan(took(20));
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

// What each gun is for. Each test sets a gun against the others or against a kind of fight, so a rebalance that keeps the gun's character keeps them passing.
const takes = (id: string, zone: "head" | "torso" | "limb", m: number) => toKill(rifle(id), zone, m);
const body = (id: string, m: number) => ttk(rifle(id), "torso", m);
/** Every metre from point blank to across Dunes. */
const EVERY = Array.from({ length: 291 }, (_, m) => m);
/** The farthest a body dies to one round, or -1 when it never does. */
const reach = (id: string) => EVERY.filter((m) => takes(id, "torso", m) === 1).at(-1) ?? -1;
const scoped = RIFLES.filter((r) => picture(r) && !r.throws);
/** A Saffron Row house as wall cost, thickness over softness: stone outside, a plaster partition in the middle. */
const STONE = 0.42 / 0.1, PARTITION = 0.25 / 0.12, SLANT = 1 / Math.cos(Math.PI / 4);

describe("Intervention: the plain sniper, the same near or far until it tires", () => {
  test("one body shot kills from point blank out to about 80 m, and a body takes two past that", () => {
    for (const m of [0, 10, 40, 75]) expect(takes("intervention", "torso", m)).toBe(1);
    for (const m of [95, 150, 290]) expect(takes("intervention", "torso", m)).toBe(2);
  });
  test("its damage holds steady and then only falls away, and a head dies to one round anywhere", () => {
    const r = rifle("intervention"); expect(fade(r, 0)).toBe(fade(r, 50)); expect(fade(r, 150)).toBeLessThan(fade(r, 50));
    for (const m of EVERY) expect(takes("intervention", "head", m)).toBe(1);
  });
  test("past the AWP's reach and out to about 80 m it kills a body sooner than any other scoped gun", () => { for (const m of [60, 70, 80]) for (const r of scoped) if (r.id !== "intervention") expect(body("intervention", m)).toBeLessThan(ttk(r, "torso", m)); });
  test("it handles slower than the AWP, but its bullet is faster and gets through more", () => { const i = rifle("intervention"), a = rifle("awp"); expect(i.ads).toBeGreaterThan(a.ads); expect(i.move).toBeLessThan(a.move); expect(i.velocity).toBeGreaterThan(a.velocity); expect(i.power).toBeGreaterThan(a.power); });
});

describe("AWP: the medium-range quickscope sniper, with a sweet spot", () => {
  test("it's the quickest scoped gun to kill a body at 40 m", () => { for (const r of scoped) if (r.id !== "awp") expect(body("awp", 40)).toBeLessThan(ttk(r, "torso", 40)); });
  test("one body shot kills only in its sweet spot, from about 15 m to about 55 m; closer or farther a body takes two, and a head dies to one anywhere", () => {
    for (const m of [0, 8]) expect(takes("awp", "torso", m)).toBe(2); for (const m of [18, 30, 50]) expect(takes("awp", "torso", m)).toBe(1); for (const m of [60, 90, 290]) expect(takes("awp", "torso", m)).toBe(2);
    const r = rifle("awp"); expect(fade(r, 0)).toBeLessThan(fade(r, 30)); expect(fade(r, 90)).toBeLessThan(fade(r, 30));
    for (const m of EVERY) expect(takes("awp", "head", m)).toBe(1);
  });
  test("it scopes in quicker and carries lighter than the Intervention and both .50s", () => { for (const id of ["intervention", "barrett", "bfg50"]) { expect(rifle("awp").ads).toBeLessThan(rifle(id).ads); expect(rifle("awp").move).toBeGreaterThan(rifle(id).move); } });
});

describe("Barrett M82: the semi-auto .50, all firepower and the heaviest to handle", () => {
  test("it fires again far sooner than the other big snipers, and holds more rounds than the BFG 50", () => {
    const b = rifle("barrett"); expect(b.action).toBe("semi"); for (const id of ["intervention", "awp", "bfg50"]) expect(gap(b)).toBeLessThan(gap(rifle(id)) / 1.5); expect(b.mag).toBeGreaterThan(rifle("bfg50").mag);
  });
  test("one body shot kills up close and across a street, a body takes two farther off, and a head dies to one anywhere", () => {
    for (const m of [0, 20, 40]) expect(takes("barrett", "torso", m)).toBe(1); for (const m of [50, 90, 290]) expect(takes("barrett", "torso", m)).toBe(2);
    for (const m of EVERY) expect(takes("barrett", "head", m)).toBe(1);
  });
  test("it gets through more wall than anything but the BFG 50, and two quick shots kill a body behind a Saffron Row house wall, even at an angle", () => {
    const b = rifle("barrett"); for (const r of GUNS) if (r !== b && r.id !== "bfg50") expect(r.power).toBeLessThan(b.power);
    expect(b.power).toBeGreaterThan(STONE * SLANT); for (const m of [0, 20, 40]) expect(2 * b.damage.torso * fade(b, m) * through(STONE * SLANT, b.power)).toBeGreaterThanOrEqual(100);
  });
  test("it's the slowest scoped gun to raise and to carry", () => { const b = rifle("barrett"); for (const r of scoped) if (r !== b) { expect(r.ads).toBeLessThan(b.ads); expect(r.move).toBeGreaterThan(b.move); } });
});

describe("BFG 50: one round, one perfect shot, and the most wall", () => {
  test("a head dies to one round anywhere, a body out to about 180 m, and a leg never", () => {
    for (const m of EVERY) { expect(takes("bfg50", "head", m)).toBe(1); expect(takes("bfg50", "limb", m)).toBeGreaterThan(1); }
    for (const m of [0, 100, 170]) expect(takes("bfg50", "torso", m)).toBe(1); for (const m of [190, 290]) expect(takes("bfg50", "torso", m)).toBe(2);
  });
  test("its body shot reaches farther than the Barrett's, the AWP's or the Intervention's", () => { for (const id of ["barrett", "awp", "intervention"]) expect(reach("bfg50")).toBeGreaterThan(reach(id)); });
  test("it kicks harder than every other gun, since you come off the scope to work its bolt anyway", () => { const bfg = rifle("bfg50"); for (const r of GUNS) if (r !== bfg) expect(r.kick).toBeLessThan(bfg.kick); });
  test("it handles better than the Barrett: quicker to raise and lighter to carry", () => { const bfg = rifle("bfg50"), b = rifle("barrett"); expect(bfg.ads).toBeLessThan(b.ads); expect(bfg.move).toBeGreaterThan(b.move); });
  test("it gets through a wall that stops every other gun, and pays for it in time between shots", () => {
    const bfg = rifle("bfg50"), k = new Kit(); k.slab("concrete", -9, 9, -9, 9, -6.5, -5); const world = new Collision(k.soup), past = GUNS.filter((r) => !r.throws && !r.bead && reaches(world, new THREE.Vector3(), new THREE.Vector3(0, 0, -20), r));
    expect(past).toEqual([bfg]); for (const r of GUNS) if (r !== bfg) expect(r.power).toBeLessThan(bfg.power);
    for (const r of scoped) if (r !== bfg) expect(gap(r)).toBeLessThan(gap(bfg) / 1.4);
  });
  test("a whole Saffron Row house stops everything but it and the Barrett, and only the BFG 50 still kills the body behind it", () => {
    const bfg = rifle("bfg50"), house = STONE * 2 + PARTITION, barrett = rifle("barrett"); for (const r of GUNS) if (r !== bfg && r !== barrett) expect(r.power).toBeLessThan(house); expect(barrett.damage.torso * through(house, barrett.power)).toBeLessThan(100);
    expect(bfg.power).toBeGreaterThan(house * 1.2); expect(bfg.damage.torso * through(house * 1.2, bfg.power)).toBeGreaterThanOrEqual(100);
  });
});

describe("Scout: the headshot gun, quickest to scope and to run with", () => {
  test("a head dies to one round anywhere, and a body takes three however near or far, so it punishes a miss harder than the Mosin", () => { for (const m of EVERY) { expect(takes("scout", "head", m)).toBe(1); expect(takes("scout", "torso", m)).toBe(3); expect(takes("scout", "torso", m)).toBeGreaterThan(takes("mosin", "torso", m)); } });
  test("it's the quickest scoped gun to raise and to run with, and the quickest bolt", () => {
    const s = rifle("scout"); for (const r of scoped) if (r !== s) { expect(s.move).toBeGreaterThan(r.move); expect(s.ads).toBeLessThan(r.ads); if (r.action === "bolt") expect(s.cycle).toBeLessThan(r.cycle); }
  });
  test("it kills with a head shot sooner than the Dragunov at any range", () => { for (const m of [10, 40, 90, 200]) expect(ttk(rifle("scout"), "head", m)).toBeLessThan(ttk(rifle("dragunov"), "head", m)); });
});

describe("Dragunov SVD: the semi-auto body-shot gun", () => {
  test("two to the body kill at any range, and one to the head never does", () => { for (const m of EVERY) { expect(takes("dragunov", "torso", m)).toBe(2); expect(takes("dragunov", "head", m)).toBe(2); } });
  test("a head and a leg kill in two too", () => { const { head, limb } = rifle("dragunov").damage; expect(head + limb).toBeGreaterThanOrEqual(100); });
  test("it fires again sooner than any other scoped gun", () => { for (const r of scoped) if (r.id !== "dragunov") expect(gap(rifle("dragunov"))).toBeLessThan(gap(r)); });
  test("it kills a body sooner than the Scout at any range, but it's slower to raise and holds more rounds", () => {
    const d = rifle("dragunov"), s = rifle("scout"); for (const m of [10, 40, 90, 200]) expect(body("dragunov", m)).toBeLessThan(body("scout", m)); expect(d.ads).toBeGreaterThan(s.ads); expect(d.mag).toBeGreaterThan(s.mag);
  });
});

describe("Mosin-Nagant: the light rifle that hits hard and drops", () => {
  test("one body shot kills only up close; past that it falls just short", () => {
    const does = (m: number) => harm(rifle("mosin"), "torso", m); for (const m of [0, 10]) expect(takes("mosin", "torso", m)).toBe(1); for (const m of [17, 40, 100, 290]) { expect(does(m)).toBeGreaterThan(90); expect(does(m)).toBeLessThan(100); }
  });
  test("nothing as light to carry hits a body harder", () => { const m = rifle("mosin"); for (const r of RIFLES.filter((q) => q !== m && !q.throws && q.move >= m.move)) for (const d of [10, 40, 90]) expect(harm(r, "torso", d)).toBeLessThan(harm(m, "torso", d)); });
  test("it gets through more than twice the wall the Scout does", () => { expect(rifle("mosin").power).toBeGreaterThan(rifle("scout").power * 2); });
});

describe("Sharps 1874: one slow bullet that hits harder the farther it flies", () => {
  test("it can't kill up close and kills anywhere on the body far off", () => {
    const r = rifle("sharps"), at = (m: number) => ({ head: harm(r, "head", m), torso: harm(r, "torso", m) });
    for (const m of [1, 8, 15]) expect(at(m).head).toBeLessThan(100); expect(at(5).torso).toBeLessThan(50);
    expect(at(25).head).toBeGreaterThanOrEqual(100); expect(at(25).torso).toBeLessThan(100); for (const m of [60, 100, 300]) expect(at(m).torso).toBeGreaterThanOrEqual(100);
  });
  test("far across Dunes it's the only scoped gun that still kills a body in one", () => { for (const r of scoped) expect(toKill(r, "torso", 250) === 1).toBe(r.id === "sharps"); });
});

describe("AK-47: the full-auto all-rounder", () => {
  test("one to the head kills across a street, and it takes two far off", () => { for (const m of [0, 20, 35]) expect(takes("ak47", "head", m)).toBe(1); for (const m of [60, 200]) expect(takes("ak47", "head", m)).toBe(2); });
  test("it climbs far harder than the M16, and keeps firing faster", () => { const a = rifle("ak47"), m = rifle("m16"); expect(a.auto!.up).toBeGreaterThan(m.auto!.up * 2); expect(a.kick).toBeGreaterThan(m.kick); expect(pace(a)).toBeGreaterThan(pace(m)); });
});

describe("M16: the AK's punch in a burst, for steady hands", () => {
  test("every round hits as hard as the AK's at any range, so the only differences are the burst and the climb", () => {
    const a = rifle("ak47"), m = rifle("m16"); for (const d of EVERY) for (const zone of ["head", "torso", "limb"] as const) expect(harm(m, zone, d)).toBeCloseTo(harm(a, zone, d), 6);
    expect(m.ads).toBe(a.ads); expect(m.velocity).toBe(a.velocity); expect(m.power).toBe(a.power);
  });
  test("it barely climbs, so a whole burst stays on target, and one burst to the body kills up close", () => {
    const r = rifle("m16"), n = r.auto!.burst!; expect(n).toBeGreaterThan(1); expect(r.auto!.up).toBeLessThan(rifle("ak47").auto!.up / 2);
    for (const d of [0, 10, 20]) expect(harm(r, "torso", d) * n).toBeGreaterThanOrEqual(100);
  });
  test("it's the slowest rapid-fire gun to keep shooting", () => { for (const r of RIFLES.filter(rapid)) if (r.id !== "m16") expect(pace(rifle("m16"))).toBeLessThan(pace(r)); });
});

describe("PPSh-41: the hose for a room", () => {
  test("up close it kills a body sooner than the AK, and past that the AK wins", () => { for (const m of [0, 10, 15]) expect(body("ppsh", m)).toBeLessThan(body("ak47", m)); for (const m of [25, 40]) expect(body("ppsh", m)).toBeGreaterThan(body("ak47", m)); });
  test("it fires the fastest of the rapid-fire guns from the biggest magazine", () => { const p = rifle("ppsh"); for (const r of RIFLES.filter(rapid)) if (r !== p) { expect(pace(p)).toBeGreaterThan(pace(r)); expect(p.mag).toBeGreaterThan(r.mag); } });
  test("across a street it does very little", () => { expect(volley(rifle("ppsh"), takes("ppsh", "torso", 45))).toBeGreaterThan(volley(rifle("ak47"), takes("ak47", "torso", 45)) * 1.5); });
});

describe("the roster", () => {
  test("every sniper but the Dragunov kills with one to the head at any range", () => { for (const m of EVERY) for (const id of ["intervention", "awp", "barrett", "bfg50", "scout", "mosin"]) expect(takes(id, "head", m)).toBe(1); });
  test("the rapid-fire guns are the AK, the M16 and the PPSh, and none kills a body with one round", () => { expect(RIFLES.filter(rapid).map((r) => r.id)).toEqual(["ak47", "m16", "ppsh"]); for (const r of RIFLES.filter(rapid)) expect(toKill(r, "torso", 0)).toBeGreaterThan(1); });
  test("how far one body shot kills sets the snipers apart, and none kills with one to the leg", () => {
    expect(reach("dragunov")).toBe(-1); expect(reach("scout")).toBeLessThan(reach("mosin"));
    for (const id of ["barrett", "awp"]) { expect(reach(id)).toBeGreaterThan(reach("mosin")); expect(reach(id)).toBeLessThan(reach("intervention")); } expect(reach("intervention")).toBeLessThan(reach("bfg50"));
    for (const r of scoped) expect(toKill(r, "limb", 40)).toBeGreaterThan(1);
  });
  test("only the Sharps hits harder all the way out, and the AWP only into its sweet spot; every other gun never hits harder for being farther away", () => {
    for (const r of GUNS) for (let m = 1; m <= 300; m++) { const more = fade(r, m) - fade(r, m - 1); if (r.id === "sharps" || (r.id === "awp" && m <= 20)) expect(more).toBeGreaterThanOrEqual(-1e-9); else expect(more).toBeLessThanOrEqual(1e-9); }
  });
});
