/** Finds stairs you can't walk standing up: `bun tools/headroom.ts [map]`. Stands somebody on every bit of every stair the parts built, near both sides and in the middle, and lists where they don't fit anywhere across it. */
import * as THREE from "three";
import { Collision, newContact } from "../src/engine/world";
import { buildKit } from "../src/world/build";
import type { Kit } from "../src/world/kit";
import { pick } from "./pick";

const R = 0.34, STAND = 1.78, STRIDE = 0.15;
export interface Low { at: THREE.Vector3; /** how much of the stair, in metres along it, somebody has to duck for */ far: number }
export function lows(kit: Kit, world = new Collision(kit.soup)) {
  const c = newContact(), p = new THREE.Vector3(), out: Low[] = [];
  for (const { foot, head, w } of kit.flights) {
    const a = new THREE.Vector3(...foot), b = new THREE.Vector3(...head), run = Math.hypot(b.x - a.x, b.z - a.z), side = new THREE.Vector3(-(b.z - a.z) / run, 0, (b.x - a.x) / run), aside = Math.max(0, w / 2 - R - 0.12);
    let first: THREE.Vector3 | null = null, far = 0;
    for (let s = STRIDE; s < run; s += STRIDE) {
      const fits = [0, aside, -aside, aside / 2, -aside / 2].some((e) => { p.lerpVectors(a, b, s / run).addScaledVector(side, e); p.y += 0.1; const { x, z } = p; world.capsule(p, R, STAND, c); return !c.ceil && Math.hypot(p.x - x, p.z - z) < 0.06; });
      if (!fits) { first ??= new THREE.Vector3().lerpVectors(a, b, s / run); far += STRIDE; }
    }
    if (first) out.push({ at: first, far });
  }
  return out;
}
if (import.meta.main) for (const def of await pick(process.argv[2])) {
  const kit = buildKit(def), low = lows(kit); console.log(`${def.id}: ${low.length} of ${kit.flights.length} stairs make you duck`);
  for (const l of low) console.log(`  ${l.at.toArray().map((n) => n.toFixed(1)).join(" ")}  for ${l.far.toFixed(1)} m`);
}
if (import.meta.main) process.exit(0); // it could hang here for ever with its work done
