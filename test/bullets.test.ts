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
/** Hits it takes to put someone down from this far, all in one place. */
const takes = (id: string, zone: "head" | "torso" | "limb", m: number) => Math.ceil(100 / (rifle(id).damage[zone] * fade(rifle(id), m)) - 1e-9);
test("a headshot kills at any range with every sniper but the Dragunov", () => { for (const m of [1, 50, 100, 290]) { for (const id of ["intervention", "awp", "barrett", "scout", "mosin"]) expect(takes(id, "head", m)).toBe(1); expect(takes("dragunov", "head", m)).toBe(2); } });
test("the BFG 50 kills with one to the head at any range, to the body out past where the Barrett stops, and never to the leg", () => { for (const m of [0, 50, 100, 290]) { expect(takes("bfg50", "head", m)).toBe(1); expect(takes("bfg50", "limb", m)).toBeGreaterThanOrEqual(2); } for (const m of [0, 100, 170]) expect(takes("bfg50", "torso", m)).toBe(1); for (const m of [185, 290]) expect(takes("bfg50", "torso", m)).toBe(2); });
test("how far one shot to the body kills is each sniper's own", () => {
  const kills = (id: string) => Array.from({ length: 290 }, (_, m) => m).filter((m) => takes(id, "torso", m) === 1);
  expect(kills("dragunov")).toEqual([]);
  for (const [id, far] of [["barrett", 140], ["intervention", 100], ["awp", 55], ["mosin", 16], ["scout", 8]] as const) { expect(kills(id)[0]).toBe(0); expect(Math.abs(kills(id).at(-1)! - far)).toBeLessThanOrEqual(1); }
  for (const id of ["scout", "dragunov", "mosin", "awp", "intervention", "barrett"]) expect(takes(id, "limb", 40)).toBeGreaterThan(1);
});
test("the AWP handles quicker than the Intervention, which hits farther and through more, and the .50 is slower than both but goes through more than either, and still kills a body behind 10 cm of concrete", () => { const a = rifle("awp"), i = rifle("intervention"); expect(a.cycle).toBeLessThan(i.cycle); expect(a.ads).toBeLessThan(i.ads); expect(a.move).toBeGreaterThan(i.move); const m = rifle("mosin"), b = rifle("barrett"); expect(a.ads).toBeGreaterThan(m.ads); expect(a.move).toBeLessThan(m.move); expect(b.cycle).toBeGreaterThan(i.cycle); expect(b.power).toBeGreaterThan(i.power); expect(b.damage.torso * through(1, b.power)).toBeGreaterThanOrEqual(100); expect(i.damage.torso * through(1, i.power)).toBeLessThan(100); expect(b.ads).toBeGreaterThan(i.ads); expect(b.move).toBeLessThan(i.move); expect(a.velocity).toBeLessThan(i.velocity); expect(a.power).toBeLessThan(i.power); });
test("a Dragunov kills in two when one of them is a headshot, and three when neither is", () => { const { head, torso, limb } = rifle("dragunov").damage; expect(head + limb).toBeGreaterThanOrEqual(100); expect(torso * 2).toBeLessThan(100); expect(torso * 3).toBeGreaterThanOrEqual(100); });
test("the Mosin and Scout kill a body in one only up close: past that the Mosin nearly does, and the Scout takes two at any range, so the Dragunov never outlasts it far off", () => { const does = (id: string, m: number) => rifle(id).damage.torso * fade(rifle(id), m); for (const m of [17, 40, 100, 290]) { expect(does("mosin", m)).toBeGreaterThan(90); expect(does("mosin", m)).toBeLessThan(100); } expect(takes("scout", "torso", 15)).toBe(2); expect(takes("scout", "torso", 40)).toBe(2); for (const m of [100, 290]) expect(takes("scout", "torso", m)).toBe(2); const ttk = (id: string, m: number) => { const r = rifle(id); return r.ads + (takes(id, "torso", m) - 1) * r.cycle + m / r.velocity; }; for (const m of [10, 40, 90, 150]) expect(ttk("scout", m)).toBeLessThan(ttk("dragunov", m)); });
test("the Mosin gets through more wall than the Scout, and the .50 more than either", () => { expect(rifle("mosin").power).toBeGreaterThan(rifle("scout").power * 2); expect(rifle("barrett").power).toBeGreaterThan(rifle("mosin").power); });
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

test("rapid-fire guns never kill the body in one round, and each has its own job", () => {
  const [ak, m16, ppsh] = ["ak47", "m16", "ppsh"].map(rifle) as [Rifle, Rifle, Rifle], shots = (r: Rifle, m = 0) => Math.ceil(100 / (r.damage.torso * fade(r, m))), time = (r: Rifle, m = 0) => (shots(r, m) - 1) * r.cycle;
  expect(RIFLES.filter(rapid)).toEqual([ak, m16, ppsh]); for (const r of [ak, m16, ppsh]) expect(shots(r)).toBeGreaterThan(1);
  expect(ak.damage.head).toBeGreaterThanOrEqual(100); expect(m16.damage.head).toBeLessThan(100); expect(shots(m16)).toBe(m16.auto!.burst!);
  // the hose wins nothing across a street, and the burst is the slowest to follow up
  expect(time(ppsh, 45)).toBeGreaterThan(time(ak, 45) * 1.5); expect(pace(m16)).toBeLessThan(pace(ak)); expect(pace(ppsh)).toBeGreaterThan(pace(ak));
});
test("the AK kills with one to the head across a street, and needs two far off", () => { const ak = rifle("ak47"), head = (m: number) => ak.damage.head * fade(ak, m); for (const m of [1, 20, 39]) expect(head(m)).toBeGreaterThanOrEqual(100); for (const m of [41, 60, 200]) { expect(head(m)).toBeLessThan(100); expect(head(m) * 2).toBeGreaterThanOrEqual(100); } });
test("one M16 burst to the body kills up to 37 m, and at any range with one of them to the head", () => { const r = rifle("m16"), burst = (m: number, head: number) => (r.damage.head * head + r.damage.torso * (3 - head)) * fade(r, m); for (const m of [1, 20, 37]) expect(burst(m, 0)).toBeGreaterThanOrEqual(100); for (const m of [38, 70, 200]) { expect(burst(m, 0)).toBeLessThan(100); expect(burst(m, 1)).toBeGreaterThanOrEqual(100); } });
test("up close the PPSh kills a body sooner than the AK", () => { const time = (id: string, m: number) => (Math.ceil(100 / (rifle(id).damage.torso * fade(rifle(id), m))) - 1) * rifle(id).cycle; for (const m of [1, 10, 15]) expect(time("ppsh", m)).toBeLessThan(time("ak47", m)); for (const m of [20, 40]) expect(time("ppsh", m)).toBeGreaterThan(time("ak47", m)); });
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

test("the Sharps can't kill up close and kills anywhere on the body far off", () => {
  const r = rifle("sharps"), at = (m: number) => ({ head: r.damage.head * fade(r, m), torso: r.damage.torso * fade(r, m) });
  for (const m of [1, 8, 15]) expect(at(m).head).toBeLessThan(100); expect(at(5).torso).toBeLessThan(50);
  expect(at(25).head).toBeGreaterThanOrEqual(100); expect(at(25).torso).toBeLessThan(100); for (const m of [60, 100, 300]) expect(at(m).torso).toBeGreaterThanOrEqual(100);
});
test("the Sharps never hits softer for being farther away, and every other gun never hits harder for it", () => {
  for (const r of RIFLES) for (let m = 1; m <= 300; m++) { const more = fade(r, m) - fade(r, m - 1); if (r.id === "sharps") expect(more).toBeGreaterThanOrEqual(-1e-9); else expect(more).toBeLessThanOrEqual(1e-9); }
});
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
test("the BFG 50 gets through a wall that stops every other gun, and pays for it in time", () => {
  const bfg = rifle("bfg50"), k = new Kit(); k.slab("concrete", -9, 9, -9, 9, -5.9, -5); const world = new Collision(k.soup), past = GUNS.filter((r) => !r.throws && !r.bead && reaches(world, new THREE.Vector3(), new THREE.Vector3(0, 0, -20), r));
  expect(past).toEqual([bfg]); for (const r of GUNS) if (r !== bfg) expect(r.power).toBeLessThan(bfg.power);
  expect(gap(bfg)).toBeCloseTo(3, 1); for (const r of RIFLES.filter((q) => q !== bfg && picture(q))) expect(gap(r)).toBeLessThan(gap(bfg) / 1.4);
  // and in weight: nothing with a scope is slower to raise or to carry
  for (const r of RIFLES.filter((q) => q !== bfg && picture(q))) { expect(r.ads).toBeLessThan(bfg.ads); expect(r.move).toBeGreaterThan(bfg.move); }
});
test("a gun that holds one round takes no magazine, whatever was saved for it", () => {
  const r = rifle("sharps"); for (const p of PARTS.filter((q) => q.slot === "mag")) { const f = fitted(r, { mag: p.id }); expect(f.mag).toBe(1); expect(f.reload).toBe(r.reload); expect(fitted(rifle("awp"), { mag: p.id }).mag).not.toBe(rifle("awp").mag); }
});
test("the Scout is the fastest sniper to run with and scope, and the fastest bolt", () => {
  const s = rifle("scout"); for (const r of RIFLES.filter((q) => q.scope !== "none" && q !== s)) { expect(s.move).toBeGreaterThan(r.move); expect(s.ads).toBeLessThan(r.ads); if (r.action === "bolt") expect(s.cycle).toBeLessThan(r.cycle); }
});
test("on Saffron Row a .50 kills through a house wall even at an angle, and only the BFG 50 gets through a whole house", () => {
  const stone = 0.42 / 0.1, partition = 0.25 / 0.12, slant = 1 / Math.cos(Math.PI / 4), b = rifle("barrett"), bfg = rifle("bfg50");
  expect(b.power).toBeGreaterThan(stone * slant); expect(b.damage.torso * through(stone * slant, b.power)).toBeGreaterThanOrEqual(100); expect(b.power).toBeLessThan(stone * 2);
  const house = stone * 2 + partition; expect(bfg.power).toBeGreaterThan(house * 1.2); expect(bfg.damage.torso * through(house * 1.2, bfg.power)).toBeGreaterThanOrEqual(100);
});
test("the Barrett kills a body through any wall it gets through, up to 80 m, and stops killing in one past 140 m", () => {
  const r = rifle("barrett"), body = (m: number, wall = 0) => r.damage.torso * fade(r, m) * through(wall, r.power);
  for (const m of [0, 40, 80]) expect(body(m, r.power)).toBeGreaterThanOrEqual(100); expect(body(90, r.power)).toBeLessThan(100); expect(body(140)).toBeGreaterThanOrEqual(100); expect(body(145)).toBeLessThan(100);
  expect(rifle("bfg50").power).toBeGreaterThan(r.power); for (const id of ["intervention", "awp", "mosin"]) { const q = rifle(id); expect(q.damage.torso * through(q.power, q.power)).toBeLessThan(100); }
});
