/** Looks for places on a zombies map where a player could stand and never be got at: bun tools/perches.ts [map] [metres between tries]. It tries every half metre of every roof, wall, branch and cart, and lists the ones that can't be walked to and have no way up either. */
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Ways } from "../src/game/ways";
import { HOME, baseOf } from "../src/game/zombies";
import { buildKit, loadMap } from "../src/world/build";

export interface Perch { at: THREE.Vector3; /** walked to, climbed to, climbed to by squeezing past something, or none of them */ by: "foot" | "climb" | "tight" | "none" }
/** Where there's air you could fly to from `from`, so the hollows inside walls don't count: every metre, stepped through one at a time. */
function air(world: Collision, from: THREE.Vector3, { min, max }: { min: readonly number[]; max: readonly number[] }) {
  const nx = Math.ceil(max[0]! - min[0]!), ny = Math.ceil(max[1]! - min[1]!) + 4, nz = Math.ceil(max[2]! - min[2]!), open = new Uint8Array(nx * ny * nz), a = new THREE.Vector3(), d = new THREE.Vector3();
  const at = (i: number, v: THREE.Vector3) => v.set(min[0]! + (i % nx) + 0.5, min[1]! + (Math.floor(i / nx) % ny) + 0.5, min[2]! + Math.floor(i / nx / ny) + 0.5), of = (v: THREE.Vector3) => Math.floor(v.x - min[0]!) + nx * (Math.floor(v.y - min[1]!) + ny * Math.floor(v.z - min[2]!));
  const s = of(from), q = [s]; open[s] = 1;
  while (q.length) { const i = q.pop()!; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) { at(i, a); const x = (i % nx) + dx, y = (Math.floor(i / nx) % ny) + dy, z = Math.floor(i / nx / ny) + dz, k = x + nx * (y + ny * z); if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz || open[k] || world.cast(a, d.set(dx, dy, dz), 1, 0, true)) continue; open[k] = 1; q.push(k); } }
  /** whether somebody standing at `p` has that air round their middle */
  return (p: THREE.Vector3) => { for (const h of [0.9, 1.5]) { a.set(p.x, p.y + h, p.z); const i = of(a); if (a.y - min[1]! >= ny || !open[i]) continue; at(i, d); const L = d.sub(a).length(); if (L < 1e-3 || !world.cast(a, d.divideScalar(L), L)) return true; } return false; };
}
/** Every place on a map somebody could stand, and how a zombie gets to them there. */
export async function perches(map = HOME, every = 0.5): Promise<Perch[]> {
  const def = await loadMap(map), world = new Collision(buildKit(def).soup), nav = new Nav(world, def), ways = new Ways(world, nav), out: Perch[] = [], { min, max } = def.bounds, o = new THREE.Vector3(), can = air(world, new THREE.Vector3(...baseOf(map)!.core).setY(baseOf(map)!.core[1] + 1.5), def.bounds), down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0);
  for (let x = min[0] + every / 2; x < max[0]; x += every) for (let z = min[2] + every / 2; z < max[2]; z += every) for (let top = 60, n = 0; n < 24; n++) {
    const h = world.cast(o.set(x, top, z), down, top + 12, 0, false); if (!h) break; top = h.point.y - 0.05; if (h.normal.y < 0.6 || world.cast(o.set(x, h.point.y + 0.05, z), up, 1.1, 0, true)) continue;
    const at = h.point.clone(); if (!can(at)) continue; out.push({ at, by: ways.walkable(at) ? "foot" : ((w) => (!w ? "none" : w.tight ? "tight" : "climb"))(ways.up(at)[0]) });
  }
  return out;
}
if (import.meta.main) {
  const t = performance.now(), all = await perches(process.argv[2], +(process.argv[3] ?? 0.5)), of = (by: Perch["by"]) => all.filter((p) => p.by === by), left = of("none"); console.log(`${all.length} places: ${of("foot").length} on foot, ${of("climb").length} by climbing, ${of("tight").length} by squeezing past something, ${left.length} out of reach (${((performance.now() - t) / 1000).toFixed(0)} s)`);
  const near: Perch[][] = []; for (const p of left) { const g = near.find((g) => g.some((q) => q.at.distanceTo(p.at) < 2)); if (g) g.push(p); else near.push([p]); }
  for (const g of near.sort((a, b) => b.length - a.length).slice(0, 40)) console.log(String(g.length).padStart(5), g[0]!.at.toArray().map((n) => n.toFixed(1)).join(", ")); process.exit(left.length ? 1 : 0);
}
