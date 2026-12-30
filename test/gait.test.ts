import { expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { cadence, warp } from "../src/game/gait";
import { KNIVES, inHand } from "../src/game/config";
import { Manner } from "../src/game/manner";
import { SWIG } from "../src/game/melee";
import { HITBOX, JOINTS, Rig, type Joint } from "../src/game/rig";
import { Actor, SCENES, fell, soles, world } from "../tools/scenes";

const soldier = (await new GLTFLoader().parseAsync(await Bun.file(`${import.meta.dir}/../public/models/soldier.glb`).arrayBuffer(), "")).scene, HZ = 120;
type Frame = { t: number; pos: THREE.Vector3; j: Record<Joint, THREE.Vector3>; phase: number };
const film = (name: string, from = SCENES[name]!.from ?? 0.2): Frame[] => { const a = new Actor(SCENES[name]!), r = new Rig(soldier), out: Frame[] = []; r.pose(a.step(0)); while (!a.done) { const p = a.step(1 / HZ); r.pose(p); if (a.now > from) out.push({ t: a.now, pos: p.pos, phase: r.gait.phase, j: Object.fromEntries(JOINTS.map((n) => [n, r.j[n].clone()])) as Frame["j"] }); } return out; };
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length, spread = (a: number[]) => Math.max(...a) - Math.min(...a);
/** Centimetres a second a foot slips while it's on the ground. */
const slips = (f: Frame[]) => f.slice(1).flatMap((b, i) => (["L", "R"] as const).flatMap((s) => { const a = f[i]!, p = soles(a.j[`an${s}`], a.j[`to${s}`]), q = soles(b.j[`an${s}`], b.j[`to${s}`]), k = q[0].y < q[1].y ? 0 : 1; return q[k].y - b.pos.y < 0.008 && p[k].y - a.pos.y < 0.008 ? [Math.hypot(q[k].x - p[k].x, q[k].z - p[k].z) * HZ * 100] : []; }));
/** The hardest a joint is thrown about, in m/s², next to a body that goes along with it. */
const jerk = (f: Frame[], j: Joint) => Math.max(...f.slice(2).map((c, i) => { const at = (x: Frame) => x.j[j].clone().sub(x.pos); return at(c).addScaledVector(at(f[i + 1]!), -2).add(at(f[i]!)).length() * HZ * HZ; }));

test("feet stay where they're put", () => { for (const n of ["walk", "jog", "run", "sprint", "back", "side", "diagonal", "curve", "crouchwalk"]) { const s = slips(film(n)); expect(s.length, n).toBeGreaterThan(40); expect(mean(s), n).toBeLessThan(6); } });
test("no foot goes through the floor", () => { for (const n of ["walk", "run", "sprint", "startstop", "strafe", "turn", "idle", "crouch"]) for (const f of film(n)) for (const s of ["L", "R"] as const) for (const p of soles(f.j[`an${s}`], f.j[`to${s}`])) expect(p.y - f.pos.y, `${n} ${f.t}`).toBeGreaterThan(-0.03); });
test("a run goes round without a jolt, through the end of the loop too", () => {
  for (const n of ["walk", "jog", "run", "sprint"]) { const f = film(n); expect(f.some((x, i) => i > 0 && x.phase < f[i - 1]!.phase), n).toBe(true); for (const [j, most] of [["pelvis", 60], ["head", 60], ["knL", 700], ["anL", 700], ["wrL", 80]] as const) expect(jerk(f, j), `${n} ${j}`).toBeLessThan(most); }
});
test("a runner drives a knee up and kicks a heel up behind", () => {
  const f = film("sprint"), knee = Math.max(...f.map((x) => x.pos.z - x.j.knL.z)), heel = Math.max(...f.filter((x) => x.j.anL.z > x.pos.z + 0.2).map((x) => x.j.anL.y - x.pos.y)); expect(knee).toBeGreaterThan(0.3); expect(heel).toBeGreaterThan(0.45);
  // hips one way, shoulders the other
  const hips = f.map((x) => x.j.hipR.z - x.j.hipL.z), arms = f.map((x) => x.j.shR.z - x.j.shL.z), h = mean(hips), a = mean(arms); expect(mean(hips.map((x, i) => (x - h) * (arms[i]! - a)))).toBeLessThan(0);
});
test("strides get longer first and then quicker, and nothing jumps on the way", () => { let was = cadence(0.3), long = 0; for (let v = 0.4; v < 16; v += 0.1) { const s = cadence(v); expect(Math.abs(s - was)).toBeLessThan(0.06); expect(s).toBeLessThanOrEqual(was + 1e-9); expect(v * s).toBeGreaterThan(long); long = v * s; was = s; } });
test("clips are bent in time without a corner or a step back", () => { for (const [end, off] of [[0.2, 0.42], [0.42, 0.15], [0.3, 0.3]] as const) { expect(warp(end, end, off)).toBeCloseTo(off, 6); expect(warp(0.5 + end, end, off)).toBeCloseTo(0.5 + off, 6); for (let u = 0; u < 0.998; u += 0.001) { const a = warp(u, end, off), b = warp(u + 0.001, end, off), c = warp(u + 0.002, end, off); expect(b).toBeGreaterThan(a); if (u < 0.997) expect(Math.abs(c - 2 * b + a)).toBeLessThan(4e-4); } } });

test("a head is where it always was, and easy to follow", () => {
  const stood = film("idle", 0), low = film("crouch", 2).filter((f) => f.t < 3); expect(mean(stood.map((f) => f.j.head.y))).toBeCloseTo(1.8, 1); expect(mean(low.map((f) => f.j.head.y))).toBeGreaterThan(1.3); expect(mean(low.map((f) => f.j.head.y))).toBeLessThan(1.5); expect(spread(stood.map((f) => f.j.head.y))).toBeLessThan(0.03);
  const off = film("strafe"); expect(spread(off.map((f) => f.j.head.y))).toBeLessThan(0.09); expect(spread(off.map((f) => f.j.head.x - f.pos.x))).toBeLessThan(0.09); expect(spread(film("sprint").map((f) => f.j.head.y))).toBeLessThan(0.07);
});
test("the head you see is the head you hit", () => {
  const r = new Rig(soldier), a = new Actor(SCENES.sprint!), skull = HITBOX.find((h) => h[3] === "head")!; for (let i = 0; i < 90; i++) r.pose(a.step(1 / 60)); r.root.updateMatrixWorld(true);
  const bone = r.root.getObjectByName("head")!; expect(bone.getWorldPosition(new THREE.Vector3()).distanceTo(r.j[skull[0]])).toBeLessThan(0.02);
});
test("limbs keep their length, whatever they do", () => {
  const long = (f: Frame, a: Joint, b: Joint) => f.j[a].distanceTo(f.j[b]), was = film("idle", 0)[0]!; for (const n of ["sprint", "strafe", "startstop", "slide", "jump", "chain"]) for (const f of film(n)) for (const [a, b] of [["hipL", "knL"], ["knL", "anL"], ["hipR", "knR"], ["knR", "anR"], ["shL", "elL"], ["elL", "wrL"], ["shR", "elR"], ["elR", "wrR"]] as const) expect(Math.abs(long(f, a, b) - long(was, a, b)), `${n} ${f.t} ${a}`).toBeLessThan(0.012);
});
test("the same second looks the same at 30 frames as at 144", () => { const at = (hz: number) => { const a = new Actor(SCENES.sprint!), r = new Rig(soldier); r.pose(a.step(0)); for (let i = 0; i < hz * 1.5; i++) r.pose(a.step(1 / hz)); return r; }, a = at(30), b = at(144); for (const n of ["head", "pelvis", "knL", "wrR"] as const) expect(a.j[n].distanceTo(b.j[n]), n).toBeLessThan(0.09); });

const every = Object.keys(SCENES), away = (r: Rig, at: THREE.Vector3) => r.gun.worldToLocal(at.clone());
/** The middle of the right fist, five centimetres on from the wrist the way the hand points. */
const fist = (r: Rig) => new THREE.Vector3(0, 0.05, 0).applyQuaternion(r.root.getObjectByName("handR")!.getWorldQuaternion(new THREE.Quaternion())).add(r.j.wrR);
test("a hand never lets go of what it holds", () => {
  for (const n of every) for (const grip of ["long", "pistol", "blade"] as const) {
    const a = new Actor(SCENES[n]!), r = new Rig(soldier), where = { long: new THREE.Vector3(0.03, -0.055, 0.13), pistol: new THREE.Vector3(0.015, -0.045, 0.08), blade: new THREE.Vector3() }[grip]; r.take({ root: new THREE.Group(), grip, butt: 0.36, fore: new THREE.Vector3(0, 0, -0.27), muzzle: new THREE.Vector3(0, 0.05, -0.6) });
    while (!a.done) { const p = a.step(1 / 60); r.pose(p); r.gun.updateMatrixWorld(true); r.root.updateMatrixWorld(true); if (p.act === "bolt" || p.act === "reload") continue; expect(away(r, grip === "blade" ? fist(r) : r.j.wrR).distanceTo(where), `${n} ${grip} ${a.now}`).toBeLessThan(0.02); }
  }
});
test("a bottle stays in the fist right through a swig, but for the flip", () => {
  const r = new Rig(soldier), gun = inHand(KNIVES.find((k) => k.id === "bottle")!), pose = { pos: new THREE.Vector3(), yaw: 0.4, pitch: 0, vel: new THREE.Vector3(), crouch: 0, aim: 0, recoil: 0, air: 0, flinch: 0, act: "reload" as const }; r.take({ root: new THREE.Group(), grip: "blade", butt: 0, fore: new THREE.Vector3(), muzzle: new THREE.Vector3(0, 0.2, 0), gun });
  r.pose({ ...pose, dt: Infinity, at: 0 }); for (let t = 0; t <= 1; t += 1 / 240) { r.pose({ ...pose, dt: 2.8 / 240, at: t }); r.root.updateMatrixWorld(true); r.gun.updateMatrixWorld(true); if (t > SWIG.flip[0] && t < SWIG.flip[1]) continue; expect(away(r, fist(r)).length(), `${t}`).toBeLessThan(0.01); }
});
test("what the left hand holds is held round its middle", () => {
  const r = new Rig(soldier), can = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12).translate(0, 0.06, 0)); r.grasp(can); r.pose({ pos: new THREE.Vector3(), yaw: 0, pitch: 0, vel: new THREE.Vector3(), dt: Infinity, crouch: 0, aim: 0, recoil: 0, air: 0, flinch: 0, act: "sip", at: 0.6 }); r.palm.updateMatrixWorld(true);
  const middle = new THREE.Box3().setFromObject(r.palm).getCenter(new THREE.Vector3()), hand = new THREE.Vector3(0, 0.05, 0).applyQuaternion(r.root.getObjectByName("handL")!.getWorldQuaternion(new THREE.Quaternion())).add(r.j.wrL); expect(middle.distanceTo(hand)).toBeLessThan(0.005);
});
test("nothing a body does snaps it from one pose to another", () => {
  // told in metres a joint moves in a 120th of a second, next to a body that goes along with it. A hand in a slash is the quickest there is
  for (const n of every) { const f = film(n, 0.05); for (const [j, most] of [["pelvis", 0.06], ["head", 0.09], ["knL", 0.23], ["knR", 0.23], ["wrL", 0.17], ["wrR", 0.17]] as const) { let top = 0; f.forEach((b, i) => { if (i) top = Math.max(top, b.j[j].clone().sub(b.pos).distanceTo(f[i - 1]!.j[j].clone().sub(f[i - 1]!.pos))); }); expect(top, `${n} ${j}`).toBeLessThan(most); } }
});
test("somebody can die halfway through anything", () => {
  const floor = { cast: (o: THREE.Vector3, d: THREE.Vector3, far: number) => (d.y < -1e-6 && o.y / -d.y <= far ? { point: o.clone().addScaledVector(d, o.y / -d.y), normal: new THREE.Vector3(0, 1, 0) } : null) } as unknown as Parameters<Rig["stepRagdoll"]>[1];
  for (const n of ["sprint", "slide", "dive", "jump", "reload", "swing"]) { const a = new Actor(SCENES[n]!), r = new Rig(soldier); while (a.now < 1) r.pose(a.step(1 / 60)); r.startRagdoll(new THREE.Vector3(0, 0, -5), r.j.head.clone(), new THREE.Vector3(1, 2, -9)); for (let i = 0; i < 240; i++) r.stepRagdoll(1 / 60, floor); for (const j of JOINTS) { expect(Number.isFinite(r.j[j].x + r.j[j].y + r.j[j].z), n).toBe(true); expect(r.j[j].y, `${n} ${j}`).toBeLessThan(1.2); } }
});
test("hands do what the gun needs after a shot", () => {
  const vel = new THREE.Vector3(), bolt = { action: "bolt", cycle: 1.1, mag: 2, reload: 2 } as const, m = new Manner(), seen = new Set<string>(), go = (secs: number, recoil: number) => { for (let t = 0; t < secs; t += 1 / 60) { m.step(1 / 60, { vel, crouch: 0, air: 0, recoil: recoil * Math.exp(-14 * t) }, bolt); seen.add(m.act); } };
  go(0.5, 0); expect([...seen]).toEqual(["idle"]); go(1.5, 1); expect(seen.has("bolt")).toBe(true); expect(m.act).toBe("idle"); go(1, 1); expect(m.act).toBe("reload"); go(1.5, 0); expect(m.act).toBe("idle"); m.throws(); m.step(1 / 60, { vel, crouch: 0, air: 0, recoil: 0 }, bolt); expect(m.act).toBe("throw");
  vel.set(0, 0, -6.4); for (let i = 0; i < 40; i++) m.step(1 / 60, { vel, crouch: 1, air: 0, recoil: 0 }, bolt); expect(m.slide).toBeGreaterThan(0.95); vel.set(0, 0, -1.8); for (let i = 0; i < 40; i++) m.step(1 / 60, { vel, crouch: 1, air: 0, recoil: 0 }, bolt); expect(m.slide).toBeLessThan(0.05);
});
test("somebody running along a wall runs on it", () => {
  // the wall in that scene is at x = 5, on their right. Planted feet are on it, soles to it, and stay where they're put
  const a = new Actor(SCENES.wall!), r = new Rig(soldier), slip: number[] = [], was = [new THREE.Vector3(), new THREE.Vector3()], stood = [false, false]; let steps = 0; r.pose(a.step(0));
  while (!a.done) { const p = a.step(1 / HZ); r.pose(p); const on = Math.abs(r.gait.in.tilt) > 0.36; r.gait.feet.forEach((f, i) => { const down = on && f.down; if (down) { const s = i ? "R" : "L"; steps++; expect(Math.abs(5 - f.at.x), `${a.now}`).toBeLessThan(0.08); expect(r.j[`an${s}`].x, `${a.now}`).toBeLessThan(f.at.x - 0.03); if (stood[i]) slip.push(f.at.distanceTo(was[i]!) * HZ * 100); } stood[i] = down; was[i]!.copy(f.at); }); }
  expect(steps).toBeGreaterThan(30); expect(mean(slip)).toBeLessThan(6);
});
test("a blow starts at the hips and ends at the hand", () => {
  // when each of them is turning fastest on the way through the first cut
  const f = film("swing", 0.05).filter((x) => x.t > 0.3 && x.t < 0.6), peak = (g: (x: Frame) => number) => { let best = 0, at = 0; f.forEach((x, i) => { if (!i) return; const v = g(x) - g(f[i - 1]!); if (v > best) { best = v; at = x.t; } }); return at; }, turn = (a: Joint, b: Joint) => (x: Frame) => Math.atan2(x.j[a].z - x.j[b].z, x.j[a].x - x.j[b].x) * -1;
  const hips = turn("hipR", "hipL"), chest = turn("shR", "shL"); expect(spread(f.map(hips))).toBeGreaterThan(0.3); expect(peak(hips)).toBeLessThan(peak(chest)); expect(peak(chest)).toBeLessThanOrEqual(peak((x) => x.pos.x - x.j.wrR.x) + 0.02);
});
const dies = (name: string, hz: number, secs = 3) => { const s = SCENES[name]!, a = new Actor(s), r = new Rig(soldier); let p = a.step(0); r.pose(p); while (a.now < s.dies!.at) r.pose((p = a.step(1 / HZ))); const from = r.j.pelvis.clone(); let least = 9; fell(r, s.dies!, p.vel); for (let t = 0; t < secs; t += 1 / hz) { r.stepRagdoll(1 / hz, world); least = Math.min(least, r.j.knL.distanceTo(r.j.chest)); } return { r, least, far: Math.hypot(r.j.pelvis.x - from.x, r.j.pelvis.z - from.z) }; };
test("a body falls the same at any frame rate, and then lies still", () => { for (const n of ["diehead", "diechest", "dieleg", "dierun"]) { const far = [30, 60, 144, 240].map((hz) => { const d = dies(n, hz); expect(d.r.falling, `${n} at ${hz}`).toBe(false); return d.far; }); expect(spread(far) / mean(far), n).toBeLessThan(0.2); } });
test("a body doubles up round a hit in the chest, and drops limp from one in the head", () => { const chest = dies("diechest", 60, 0.45).least, head = dies("diehead", 60, 0.45).least; expect(chest).toBeLessThan(head - 0.08); });
