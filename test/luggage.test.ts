import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Audio } from "../src/engine/audio";
import { Collision } from "../src/engine/world";
import type { Settings } from "../src/game/config";
import { Fixtures } from "../src/game/fixtures";
import { LooseThings } from "../src/game/loose";
import { Reel } from "../src/game/reel";
import { FLAG, pack, read, unpack, type Me } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
import { loose } from "../src/world/parts/loose";
import { button, lengthOf, machine, onLine, rides } from "../src/world/parts/machine";
import type { V3 } from "../src/world/parts/forms";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), OUT = V(0, 0, 1);
/** A belt that goes round a square eight metres across, with one bag a metre along it. */
const LOOP: V3[] = [[0, 1, 0], [0, 1, 8], [8, 1, 8], [8, 1, 0], [0, 1, 0]], LAP = lengthOf(LOOP), SECS = 17;
const loop = () => { const k = new Kit(), { at } = onLine(LOOP, 1); machine(k, SECS, [button([0, 0, 1], () => k.box("paint", 20, 1, 0, 0.1, 0.1, 0.1, { solid: false })), rides(LOOP, 1, LAP, LAP, () => k.box("cloth", ...at, 0.5, 0.3, 0.5, { solid: false }), "suitcase")], { hum: "belt_run" }); return k; };
const play = (k: Kit, heard: string[] = [], spots: THREE.Vector3[] = []) => { const f = new Fixtures({ lights: [], works: k.works, batches: k.batches, hung: [] }, null, (cue) => heard.push(cue)), l = new LooseThings(k.looseThings, new Collision(k.soup), { emit() {}, bit: (_: number, p: THREE.Vector3) => spots.push(p.clone()) } as never, () => {}, (p) => f.where(p)), run = (secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) { f.update(1 / 60); l.update(1 / 60); } }; return { f, l, run, press: () => f.strike(0, V(20, 1, 0), OUT) }; };
/** Looks straight down a spot for the bag. */
const over = (l: LooseThings, x: number, z: number) => l.meet(V(x, 5, z), V(0, -1, 0), 9);
/** Where the bag is, by looking down on the whole belt. */
const seek = (l: LooseThings) => { for (let x = -1; x <= 9; x += 0.25) for (let z = -1; z <= 9; z += 0.25) if (over(l, x, z)) return [x, z] as const; return null; };

test("a bag on a belt goes round the corners and home again, is hit where it is and not where it was, and can go round again", () => {
  const { f, l, run, press } = play(loop()); expect(over(l, 0, 1)).not.toBeNull();
  for (let lap = 0; lap < 2; lap++) { press(); run(SECS / 2); expect(over(l, 0, 1)).toBeNull(); const at = seek(l)!; expect(at[0]).toBeGreaterThan(6); expect(at[1]).toBeGreaterThan(5); run(SECS / 2 + 0.1); expect(f.moving).toBe(false); expect(over(l, 0, 1)).not.toBeNull(); }
});
test("shot on its way it bursts right there, the belt runs on without it, and a new round has it back", () => {
  const spots: THREE.Vector3[] = [], { f, l, run, press } = play(loop(), [], spots); press(); run(SECS / 2); const [x, z] = seek(l)!, t = over(l, x, z)!; l.strike(t.i, t.point, V(0, -0.3, 0)); run(0.1);
  expect(spots.length).toBeGreaterThan(8); for (const p of spots) expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(1.2); expect(seek(l)).toBeNull(); expect(f.moving).toBe(true); run(SECS); expect(seek(l)).toBeNull(); f.clear(); l.clear(); expect(over(l, 0, 1)).not.toBeNull();
});
test("a grenade bursts a bag where the belt has taken it, not one that used to be there", () => {
  const { l, run, press } = play(loop()); press(); run(SECS / 2); l.blast(V(0, 1, 1), 0.4, 2, () => true); expect(l.whole(0)).toBe(true); const [x, z] = seek(l)!; l.blast(V(x, 1, z), 0.4, 2, () => true); expect(l.whole(0)).toBe(false);
});
test("the belt is heard for as long as it runs and stops with the round", () => {
  const heard: string[] = [], { f, run, press } = play(loop(), heard); press(); run(SECS + 5); const n = heard.filter((c) => c === "belt_run").length; expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(6); press(); run(4); f.clear(); heard.length = 0; run(9); expect(heard).toEqual([]);
});
test("a clip shows a bag that was shot off a running belt gone, and the belt as far on as it was", async () => {
  const k = loop(), { f, l, press } = play(k), reel = new Reel({} as Audio, { clips: true, tool: "none", name: "" } as Settings, () => []), me = new Proxy({} as Me, { get: (_, n) => (n === "flags" ? FLAG.alive : 0) }); reel.begin("finalcall", 7); reel.tape.watch({ fixtures: f, loose: l });
  const go = (secs: number) => { for (let i = 0; i < secs * 60; i++) { reel.tick(1 / 60); f.update(1 / 60); l.update(1 / 60); reel.frame(me, [], false); } }; go(3); press(); go(6); const now = f.where(k.works[0]!.parts[1]!)!.elements.slice(), at = seek(l)!; const t = over(l, ...at)!; l.strike(t.i, t.point, V(0, -0.3, 0)); go(3);
  const end = reel.tape.now, s = read(await unpack(await pack({ map: "finalcall", shape: 7, format: 0, who: "", ...reel.tape.cut(end - 5, end)! }))), first = s.roll.pieces[0]!, q = play(k); q.f.load(first.start.fixtures ?? []); q.l.load(first.start.loose ?? []); let last = first.from;
  for (const e of s.events) { if (!/^(fixtures|loose)\./.test(e.op) || e.t > end - 1e-6) continue; q.f.update(e.t - last); q.l.update(e.t - last); last = e.t; if (e.op === "loose.strike") { q.f.where(k.works[0]!.parts[1]!)!.elements.forEach((v, i) => expect(v).toBeCloseTo(now[i]!, 0)); q.l.strike(...(e.args as [number, THREE.Vector3, THREE.Vector3])); } else if (e.op === "fixtures.strike") q.f.strike(...(e.args as [number, THREE.Vector3, THREE.Vector3])); }
  expect(q.l.whole(0)).toBe(false);
});

const floor = () => { const k = new Kit(); k.slab("concrete", -5, 5, -0.2, 0, -5, 5); k.slab("concrete", -20, 20, -3.2, -3, -20, 20); k.slab("concrete", -5, 5, 0, 3, -2.2, -2); loose(k, "wheelie", (g) => g.box("cloth", 0, 0, 0, 0.4, 0.8, 0.25, { bevel: 0 })); return k; };
const lie = (way: THREE.Vector3) => { const { l, run } = play(floor()), p = V(0, 0, 0), q = new THREE.Quaternion(), path: THREE.Vector3[] = []; l.strike(0, V(0, 0.5, 0), way); for (let i = 0; i < 600; i++) { run(1 / 60); l.pose(0, p, q); path.push(p.clone()); } expect(l.moving).toBe(false); return { p, up: V(0, 1, 0).applyQuaternion(q), path }; };
test("a wheelie bag goes off the way it was hit, stays on its wheels, and falls over against a wall without going into it", () => {
  const { p, up, path } = lie(V(0, 0, -0.4)); expect(Math.min(...path.map((v) => v.z))).toBeGreaterThan(-1.95); expect(p.z).toBeLessThan(-0.8); expect(up.y).toBeLessThan(0.3); expect(p.y).toBeLessThan(0.3); expect(path[20]!.z).toBeLessThan(-0.4); expect(path[20]!.y).toBeCloseTo(0.4, 1);
});
test("one that comes to an edge goes over it and ends up on the floor below", () => { const { p } = lie(V(0.4, 0, 0)); if (p.x > 5) expect(p.y).toBeLessThan(-2.3); else { expect(p.x).toBeGreaterThan(3.5); expect(p.y).toBeCloseTo(0.4, 1); } });

test("a button on either island of Final Call sets off a whole lap, with a duck on it, and all of its bags are over a belt all the way", async () => {
  const k = buildKit(await loadMap("finalcall")), laps = k.works.filter((w) => !w.once); expect(laps.length).toBe(2);
  for (const w of laps) {
    const { f, l, run } = play(k), j = k.works.indexOf(w), bags = l.list.filter((t) => t.on && w.parts.includes(t.on)), side = Math.sign(bags[0]!.at[2]); expect(bags.length).toBeGreaterThan(10); expect(bags.some((t) => t.kind.off?.[0] === "bottle_pop")).toBe(true);
    // from in front of the island
    const hit = f.meet(V(-17, 1.01, side * 23.78), V(1, 0, 0), 6) ?? f.meet(V(-17, 1.01, side * 27.22), V(1, 0, 0), 6); expect(hit?.who).toBe(j); f.strike(j, hit!.point, hit!.normal);
    for (let s = 0; s < w.secs - 0.1; s += 0.5) { run(0.5); for (const t of bags) { const p = V(...(t.at as [number, number, number])), m = f.where(t.on!); if (m) p.applyMatrix4(m); const z = Math.abs(p.z), belt = (z >= 19 && z <= 32 && (Math.abs(p.x + 15) <= 0.9 || Math.abs(p.x + 9) <= 0.9)) || (p.x >= -14.1 && p.x <= -9.9 && ((z >= 17.6 && z <= 19.2) || (z >= 31.8 && z <= 33.4))); if (!belt) expect([p.x, z, "off the belt"]).toEqual([]); } }
    run(1); for (const t of bags) expect(f.where(t.on!)).toBeNull();
  }
});
