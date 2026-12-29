/** Real roofs: finds a mid-slope roof point on a map in an angle band and runs the grip cases there. `bun tools/roofgrip/real.ts thinice 30 40` */
import * as THREE from "three";
import type { Action } from "../../src/engine/input";
import { Collision } from "../../src/engine/world";
import { SPRINT } from "../../src/game/player";
import { buildKit, loadMap } from "../../src/world/build";
import { rig } from "../core";

const [id, lo, hi, nth] = [process.argv[2]!, +process.argv[3]!, +process.argv[4]!, +(process.argv[5] ?? 0)];
const def = await loadMap(id), world = new Collision(buildKit(def).soup), { min, max } = def.bounds, down = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3();
const top = (x: number, z: number) => world.cast(o.set(x, max[1] + 40, z), down, max[1] + 80 - min[1]);
const ys: number[] = []; for (let x = min[0]; x < max[0]; x += 2) for (let z = min[2]; z < max[2]; z += 2) { const h = top(x, z); if (h) ys.push(h.point.y); }
ys.sort((a, b) => a - b); const base = ys[Math.floor(ys.length * 0.35)]!;
const found: { p: THREE.Vector3; d: THREE.Vector3; ang: number; room: number }[] = [];
for (let x = min[0]; x < max[0]; x += 0.7) for (let z = min[2]; z < max[2]; z += 0.7) {
  const h = top(x, z); if (!h || h.point.y < base + 2.6) continue; const ang = Math.acos(h.normal.y) * 180 / Math.PI; if (ang < lo || ang > hi) continue;
  const d = new THREE.Vector3(h.normal.x, 0, h.normal.z).normalize(), same = (s: number) => { const q = top(x + d.x * s, z + d.z * s); return q && q.normal.dot(h.normal) > 0.995; };
  let room = 0; while (room < 6 && same(room + 0.5) && same(-(room + 0.5))) room += 0.5; // metres of the same plane both up and down
  if (room >= 1.5) found.push({ p: h.point.clone(), d, ang, room });
}
found.sort((a, b) => b.room - a.room || a.p.x - b.p.x);
const pickd = found.filter((f, i) => found.findIndex((g) => g.p.distanceTo(f.p) < 8) === i)[nth];
if (!pickd) { console.log(`${id}: no roof in ${lo}-${hi}°`); process.exit(0); }
const { p: at, d } = pickd, yawFor = (v: THREE.Vector3) => Math.atan2(-v.x, -v.z), acr = new THREE.Vector3(-d.z, 0, d.x);
console.log(`\n## ${def.name} roof at ${at.x.toFixed(1)},${at.y.toFixed(1)},${at.z.toFixed(1)}  ${pickd.ang.toFixed(1)}°  ±${pickd.room} m of plane up/down (${(at.y - base).toFixed(1)} m above street)`);
type C = { name: string; yaw: number; keys: Action[]; air?: THREE.Vector3; tuck?: boolean; let?: boolean; slide?: boolean; secs?: number };
const cases: C[] = [
  { name: "stand 2 s", yaw: yawFor(acr), keys: [] }, { name: "stand 10 s", yaw: yawFor(acr), keys: [], secs: 10 },
  { name: "walk across", yaw: yawFor(acr), keys: ["forward"] }, { name: "sprint across", yaw: yawFor(acr), keys: ["forward", "sprint"] },
  { name: "land across, hold", yaw: yawFor(acr), keys: ["forward", "sprint"], air: acr.clone().multiplyScalar(SPRINT * 1.25).setY(-7) },
  { name: "land across, let go", yaw: yawFor(acr), keys: ["forward", "sprint"], air: acr.clone().multiplyScalar(SPRINT * 1.25).setY(-7), let: true },
  { name: "tuck land across, hold", yaw: yawFor(acr), keys: ["forward", "sprint"], air: acr.clone().multiplyScalar(SPRINT * 1.25).setY(-7), tuck: true },
  { name: "tuck land, let go", yaw: yawFor(acr), keys: ["forward", "sprint"], air: acr.clone().multiplyScalar(SPRINT * 1.25).setY(-7), tuck: true, let: true },
  { name: "slide across", yaw: yawFor(acr), keys: ["forward", "sprint"], slide: true },
];
console.log(`${"case".padEnd(24)} Δdownhill  drop(m)  air(s) on-roof`);
for (const c of cases) {
  const { p, down: keys, tap, step } = rig(world); p.place(at.clone().setY(at.y + 0.05), c.yaw, 0);
  if (c.air) { p.pos.y += 1.2; p.vel.copy(c.air); p.move = { at: "air", since: 0.3, dived: false }; }
  for (const k of c.keys) keys.add(k); if (c.tuck) tap("slide");
  let g = 0; while (!p.grounded && g++ < 60) step(); if (c.let) keys.clear(); if (c.slide) { step(30); tap("slide"); }
  const s0 = p.pos.clone(); let air = 0; for (let i = 0; i < (c.secs ?? 2) * 60; i++) { step(); if (!p.grounded) air++; }
  const under = top(p.pos.x, p.pos.z), on = !!under && under.normal.dot(new THREE.Vector3(d.x * Math.sin(pickd.ang * Math.PI / 180), Math.cos(pickd.ang * Math.PI / 180), d.z * Math.sin(pickd.ang * Math.PI / 180))) > 0.99 && Math.abs(under.point.y - p.pos.y) < 0.4;
  console.log(`${c.name.padEnd(24)} ${(p.pos.clone().sub(s0).dot(d)).toFixed(2).padStart(8)} ${(s0.y - p.pos.y).toFixed(2).padStart(8)} ${(air / 60).toFixed(2).padStart(7)}  ${on ? "yes" : "NO"}`);
}
process.exit(0);
