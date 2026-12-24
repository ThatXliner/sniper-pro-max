/** Climbs out of every window: `bun tools/windows.ts [map]`. Finds each gap in a wall with a sill below and a lintel above, runs at it with jump held, and lists the ones that keep you in. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { buildKit, MAPS } from "../src/world/build";
import type { MapDef } from "../src/world/kit";

const WAYS = 8, up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
export interface Window { from: THREE.Vector3; yaw: number; /** how high the sill is, how tall the gap, and how far through */ sill: number; gap: number; deep: number }
/** The window straight ahead, if there is one within reach and somebody could fit through it on their knees. */
export function windowAt(world: Collision, from: THREE.Vector3, yaw: number): Window | null {
  const d = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), at = (h: number) => from.clone().setY(from.y + h), wall = world.cast(at(0.4), d, 1, 0, true); if (!wall || Math.abs(wall.normal.y) > 0.3 || wall.normal.dot(d) > -0.9) return null;
  for (let h = 0.7; h < 2.1; h += 0.1) {
    if (world.cast(at(h), d, wall.distance + 1.6, 0, true)) continue; const p = at(h).addScaledVector(d, wall.distance + 0.08), low = world.cast(p, down, h, 0, true), high = world.cast(p, up, 2.2, 0, true); if (!low || !high) return null;
    const sill = low.point.y - from.y, gap = high.point.y - low.point.y; if (sill < 0.35 || gap < 1.02 || gap > 2.1) return null;
    let deep = 0; while (deep < 1.2 && world.cast(at(h).addScaledVector(d, wall.distance + 0.04 + deep), down, h - sill + 0.05, 0, true)) deep += 0.05;
    // wide enough for your shoulders, and a wall that goes on up
    const side = new THREE.Vector3(-d.z, 0, d.x); for (const g of [0.36, -0.36]) if (world.cast(at(h).addScaledVector(side, g), d, wall.distance + 1, 0, true)) return null;
    return deep < 1 ? { from: from.clone(), yaw, sill, gap, deep } : null;
  } return null;
}
/** Whether running at it with jump held puts you out the other side. */
export function through(world: Collision, w: Window, s = 1.6) {
  const held = new Set<Action>(["forward"]), hit = new Set<Action>(["jump"]), pad = { down: held, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (held.has(p) ? 1 : 0) - (held.has(n) ? 1 : 0) } as unknown as Input, p = new Player(world), d = new THREE.Vector3(-Math.sin(w.yaw), 0, -Math.cos(w.yaw)); p.spawn(w.from.clone().setY(w.from.y + 0.02), w.yaw);
  for (let t = 0; t < s * 60; t++) { if (t === 6) { held.add("jump"); hit.add("jump"); } p.update(1 / 60, pad, 0, 1); if (p.pos.clone().sub(w.from).dot(d) > 1 + w.deep + 0.5) return true; } return false;
}
export function windows(def: MapDef) {
  const world = new Collision(buildKit(def).soup), nav = new Nav(world, def), seen = new Map<string, Window>();
  for (let i = 0; i < nav.size; i++) for (let k = 0; k < WAYS; k++) { const w = windowAt(world, new THREE.Vector3(nav.x[i]!, nav.y[i]!, nav.z[i]!), (k / WAYS) * Math.PI * 2); if (!w) continue; const key = [w.from.x / 2, w.from.y, w.from.z / 2].map(Math.round).join() + k; if (!seen.has(key)) seen.set(key, w); }
  return { world, all: [...seen.values()] };
}
if (import.meta.main) for (const def of MAPS.filter((m) => !process.argv[2] || m.id === process.argv[2])) {
  const { world, all } = windows(def), shut = all.filter((w) => !through(world, w)); console.log(`${def.id}: out of ${all.length - shut.length} of ${all.length} windows`); for (const w of shut.slice(0, 14)) console.log(`  ${w.from.toArray().map((v) => v.toFixed(1)).join(" ")}  facing ${Math.round((w.yaw * 180) / Math.PI)}, sill ${w.sill.toFixed(2)}, gap ${w.gap.toFixed(2)}, ${w.deep.toFixed(2)} deep`);
}
