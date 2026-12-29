/** Roof grip harness: puts a player on sloped, ridged and curved roofs and measures how far they go downhill. `bun tools/roofgrip/slopes.ts` */
import * as THREE from "three";
import type { Action } from "../../src/engine/input";
import { Collision } from "../../src/engine/world";
import { SPRINT } from "../../src/game/player";
import { Kit } from "../../src/world/kit";
import { rig } from "../core";

const HZ = 60, D = (a: number) => (a * Math.PI) / 180;
const H = 10; // roof height above the street
/** A plane falling toward +z at `deg`, `len` m along the slope, centred at z=0, top surface through (0,H,0). Wide in x. */
function plane(deg: number, len = 40) {
  const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200);
  const t = 0.4, p = D(deg); // box centre below the surface by t/2 along the normal
  k.box("cobble", 0, H - t / 2 * Math.cos(p) - t / 2, -(t / 2) * Math.sin(p), 200, t, len, { pitch: p, bevel: 0 });
  return new Collision(k.soup);
}
/** Two planes at `deg` meeting at a ridge along x at z=0, each `len` m long. */
function ridge(deg: number, len = 12) {
  const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); const p = D(deg), t = 0.4;
  for (const s of [1, -1]) { const cz = s * (len / 2) * Math.cos(p), cy = H - (len / 2) * Math.sin(p); k.box("cobble", 0, cy - t / 2 - t / 2 * Math.cos(p) + 0.01, cz - s * (t / 2) * Math.sin(p), 200, t, len, { pitch: s * p, bevel: 0 }); }
  return new Collision(k.soup);
}
/** A barrel roof along x, radius r, top at H, faceted into `n` flats over ±`span` degrees. */
function barrel(r: number, n = 14, span = 80) {
  const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); const t = 0.3, step = (2 * D(span)) / n, w = 2 * r * Math.tan(step / 2);
  for (let i = 0; i < n; i++) { const a = -D(span) + step * (i + 0.5), sx = r * Math.sin(a), sy = H - r + r * Math.cos(a); k.box("cobble", 0, sy - t / 2 - (t / 2) * Math.cos(a), sx - (t / 2) * Math.sin(a), 200, t, w + 0.02, { pitch: a, bevel: 0 }); }
  return new Collision(k.soup);
}

type Case = { name: string; yaw: number; keys: Action[]; air?: { v: THREE.Vector3; tuck?: boolean; let?: boolean }; slideAfter?: number; at?: number };
const ACROSS = -Math.PI / 2, DOWN = Math.PI, UP = 0, DIAG = Math.PI - Math.PI / 4; // forward = +x, +z (downhill), -z, +x+z
const CASES: Case[] = [
  { name: "stand", yaw: ACROSS, keys: [] },
  { name: "walk across", yaw: ACROSS, keys: ["forward"] },
  { name: "walk down", yaw: DOWN, keys: ["forward"] },
  { name: "walk up", yaw: UP, keys: ["forward"] },
  { name: "sprint across", yaw: ACROSS, keys: ["forward", "sprint"] },
  { name: "sprint down", yaw: DOWN, keys: ["forward", "sprint"] },
  { name: "land across, hold", yaw: ACROSS, keys: ["forward", "sprint"], air: { v: new THREE.Vector3(SPRINT * 1.25, -7, 0) } },
  { name: "land across, let go", yaw: ACROSS, keys: ["forward", "sprint"], air: { v: new THREE.Vector3(SPRINT * 1.25, -7, 0), let: true } },
  { name: "land diag, hold", yaw: DIAG, keys: ["forward", "sprint"], air: { v: new THREE.Vector3(SPRINT * 0.88, -7, SPRINT * 0.88) } },
  { name: "tuck land across", yaw: ACROSS, keys: ["forward", "sprint"], air: { v: new THREE.Vector3(SPRINT * 1.25, -7, 0), tuck: true } },
  { name: "tuck land, let go", yaw: ACROSS, keys: ["forward", "sprint"], air: { v: new THREE.Vector3(SPRINT * 1.25, -7, 0), tuck: true, let: true } },
  { name: "slide across", yaw: ACROSS, keys: ["forward", "sprint"], slideAfter: 0.6 },
];

/** Runs one case; returns downhill drift (m, +z) over 2 s from contact, airtime, end speed, and whether the body is still at roof level. */
function run(world: Collision, c: Case, start = new THREE.Vector3(0, H + 0.05, 0), roofY: (z: number) => number) {
  const { p, down, tap, step } = rig(world);
  p.place(start.clone(), c.yaw, 0);
  if (c.air) { p.pos.y += 1.2; p.vel.copy(c.air.v); p.move = { at: "air", since: 0.3, dived: false }; }
  for (const k of c.keys) down.add(k);
  if (c.air?.tuck) tap("slide");
  // fall to the roof
  let guard = 0; while (!p.grounded && guard++ < HZ) step();
  if (c.air?.let) down.clear();
  if (c.slideAfter) { step(Math.round(c.slideAfter * HZ)); tap("slide"); }
  const z0 = p.pos.z, x0 = p.pos.x; let air = 0, slid = 0, maxz = z0;
  for (let i = 0; i < 2 * HZ; i++) { step(); if (!p.grounded) air++; if (p.move.at === "slide") slid++; maxz = Math.max(maxz, p.pos.z); }
  const below = roofY(p.pos.z) - p.pos.y; // how far under the roof plane the feet are (fell off if large)
  return { dz: p.pos.z - z0, dx: p.pos.x - x0, air: air / HZ, slid: slid / HZ, speed: p.speed, below, mode: p.move.at };
}

const f = (n: number, d = 2) => n.toFixed(d).padStart(6);
const report = (title: string, world: Collision, roofY: (z: number) => number, start?: THREE.Vector3, cases = CASES) => {
  console.log(`\n## ${title}`); console.log(`${"case".padEnd(20)}   Δdown  Δacross  air(s)  slide(s) speed  under-roof`);
  for (const c of cases) { const r = run(world, c, start, roofY); console.log(`${c.name.padEnd(20)} ${f(r.dz)} ${f(r.dx, 1)}   ${f(r.air)}  ${f(r.slid)}  ${f(r.speed, 1)}  ${f(r.below)} ${r.mode}`); }
};

const only = process.argv[2];
if (import.meta.main && (!only || only === "planes")) for (const deg of [15, 25, 35, 45, 49, 52]) report(`plane ${deg}° (n.y ${Math.cos(D(deg)).toFixed(3)})`, plane(deg), (z) => H - Math.tan(D(deg)) * z);
if (import.meta.main && (!only || only === "ridge")) for (const deg of [25, 40]) {
  const p = D(deg), y = (z: number) => H - Math.tan(p) * Math.abs(z);
  report(`ridge ${deg}°, standing 0.3 m off the ridge`, ridge(deg), y, new THREE.Vector3(0, y(0.3) + 0.05, 0.3), CASES.slice(0, 6));
  report(`ridge ${deg}°, running over it (start 3 m up the far side)`, ridge(deg), y, new THREE.Vector3(0, y(-3) + 0.05, -3), [
    { name: "walk over", yaw: DOWN, keys: ["forward"] }, { name: "sprint over", yaw: DOWN, keys: ["forward", "sprint"] },
    { name: "sprint over, let go@ridge", yaw: DOWN, keys: ["forward", "sprint"] }]);
}
if (import.meta.main && (!only || only === "barrel")) for (const r of [1.6, 6]) {
  const y = (z: number) => (Math.abs(z) < r ? H - r + Math.sqrt(r * r - z * z) : -99);
  report(`barrel r=${r} m, standing 0.3 m off the crown`, barrel(r), y, new THREE.Vector3(0, y(0.3) + 0.05, 0.3), CASES);
}
export { barrel, plane, ridge, run, CASES };
if (import.meta.main) process.exit(0);
