/** Finds where the legs catch on things: `bun tools/snags.ts [map] [every nth place, 12]`. Sprints somebody sixteen ways off the ground near anything solid and counts the places they stop dead with open floor a small step to one side. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision, newContact } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { pick } from "./pick";

const R = 0.34, STAND = 1.78, HZ = 60, WAYS = 16;
export interface Snag { at: THREE.Vector3; yaw: number; /** the nearest step aside that gets you past */ aside: number }
/** Whether somebody could walk straight on from here for `far` metres. */
export function open(world: Collision, from: THREE.Vector3, d: THREE.Vector3, far: number) {
  const p = from.clone(), c = newContact();
  for (let s = 0; s < far; s += 0.05) { const x = p.x + d.x * 0.05, z = p.z + d.z * 0.05; p.set(x, p.y - 0.02, z); world.capsule(p, R, STAND, c); if (Math.hypot(p.x - x, p.z - z) > 0.02) return false; }
  return true;
}
/** Runs from `at` for `s` seconds. Null when nothing caught, or when what stopped you is a wall. */
export function snag(world: Collision, at: THREE.Vector3, yaw: number, s = 0.6): Snag | null {
  const down = new Set<Action>(["forward", "sprint"]), pad = { down, take: () => false, axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input, p = new Player(world), was = new THREE.Vector3(); p.spawn(at.clone().setY(at.y + 0.02), yaw);
  for (let t = 0; t < s * HZ; t++) { if (t === Math.round((s - 0.2) * HZ)) was.copy(p.pos); p.update(1 / HZ, pad, 0, 1); }
  const d = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), side = new THREE.Vector3(-d.z, 0, d.x); if (p.airborne || Math.hypot(p.pos.x - was.x, p.pos.z - was.z) > 0.25) return null;
  for (const a of [0.08, 0.16, 0.24, 0.32, 0.4]) for (const g of [1, -1]) if (open(world, p.pos, side.clone().multiplyScalar(g), a) && open(world, p.pos.clone().addScaledVector(side, a * g), d, 0.8)) return { at: p.pos.clone(), yaw, aside: a };
  return null;
}
export function snags(def: MapDef, every = 1) {
  const world = new Collision(buildKit(def).soup), nav = new Nav(world, def), out: Snag[] = []; let runs = 0;
  for (let i = 0; i < nav.size; i += every) { const at = new THREE.Vector3(nav.x[i]!, nav.y[i]!, nav.z[i]!); if (world.empty(new THREE.Box3(new THREE.Vector3(at.x - 1.4, at.y + 0.5, at.z - 1.4), new THREE.Vector3(at.x + 1.4, at.y + 1.6, at.z + 1.4)))) continue; for (let w = 0; w < WAYS; w++) { runs++; const s = snag(world, at, (w / WAYS) * Math.PI * 2); if (s) out.push(s); } }
  return { out, runs };
}
if (import.meta.main) for (const def of await pick(process.argv[2])) {
  const { out, runs } = snags(def, Number(process.argv[3] ?? 12) * (def.wide ? 4 : 1)), spots = new Map<string, Snag[]>(); for (const s of out) { const k = [s.at.x, s.at.y, s.at.z].map((v) => (Math.round(v * 2) / 2).toFixed(1)).join(" "); spots.set(k, [...(spots.get(k) ?? []), s]); }
  console.log(`${def.id}: caught ${out.length} of ${runs} runs (${((out.length / runs) * 100).toFixed(1)}%), in ${spots.size} places`); for (const [k, v] of [...spots].sort((a, b) => b[1].length - a[1].length).slice(0, 12)) console.log(`  ${k}  ${v.length} times, ${v[0]!.aside} m aside`);
}
if (import.meta.main) process.exit(0); // it could hang here for ever with its work done
