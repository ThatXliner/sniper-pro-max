import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Haunt } from "./haunts";
import type { Nav } from "./nav";

/** Where one side last had its eyes or ears on somebody, and which way they were going. */
export interface Sight { at: THREE.Vector3; going: THREE.Vector3; t: number }
const tall = (p: THREE.Vector3, y: number) => new THREE.Vector3(p.x, p.y + y, p.z), EYE = 1.62;

/** How far out of cover to lean so somebody at `foe` sees a shoulder and no more. Null when there's no such place. */
export function shoulder(world: Collision, foe: THREE.Vector3, cover: THREE.Vector3, peek: THREE.Vector3): THREE.Vector3 | null {
  const eye = tall(foe, EYE), out = new THREE.Vector3().subVectors(peek, cover).setY(0).normalize(); if (world.clear(eye, tall(cover, 1.35))) return null;
  for (let d = 0, L = cover.distanceTo(peek); d <= L; d += 0.1) { const p = cover.clone().lerp(peek, d / L); if (world.clear(eye, tall(p, 1.35))) return null; if (world.clear(eye, tall(p, 1.35).addScaledVector(out, 0.24))) return p; } return null;
}
/** The first place on the way that somebody has been getting kills down, while there's still cover to throw from. */
export function crossing(world: Collision, from: THREE.Vector3, path: THREE.Vector3[], h: Haunt, reach: number): THREE.Vector3 | null {
  const eye = tall(h.at, EYE); if (world.clear(eye, tall(from, 1.2))) return null; let a = from, gone = 0;
  for (const b of path) {
    const L = a.distanceTo(b), n = Math.ceil(L / 1.5);
    for (let i = 1; i <= n; i++) { const p = a.clone().lerp(b, i / n), dx = p.x - h.at.x, dz = p.z - h.at.z, d = Math.hypot(dx, dz); if (d > 8 && d < 60 * reach && (dx * h.watch.x + dz * h.watch.z) / d > 0.85 && world.clear(eye, tall(p, 1.2))) return p; if ((gone += L / n) > 20) return null; }
    a = b;
  } return null;
}
/** Somewhere to step in beside a camper: out of the way they've been shooting, but in the open so they can see the marker first. */
export function besides(world: Collision, nav: Nav, from: THREE.Vector3, h: Haunt, range: number, smoked: (a: THREE.Vector3, b: THREE.Vector3) => boolean): THREE.Vector3 | null {
  const eye = tall(h.at, EYE), way = Math.atan2(h.watch.z, h.watch.x);
  for (let i = 0; i < 12; i++) {
    const a = way + (Math.random() < 0.5 ? 1 : -1) * (1.4 + Math.random() * 1.5), r = 9 + Math.random() * 5, n = nav.nearest(new THREE.Vector3(h.at.x + Math.cos(a) * r, h.at.y, h.at.z + Math.sin(a) * r), 1); if (n < 0) continue;
    const p = new THREE.Vector3(nav.x[n]!, nav.y[n]!, nav.z[n]!), D = p.distanceTo(from), d = p.distanceTo(h.at); if (D > 5 && D < range && d > 8 && d < 16 && world.clear(eye, tall(p, 1.2)) && !smoked(eye, tall(p, 1.2))) return p;
  } return null;
}
/** The nearest ground in a straight dash that somebody firing from `foe` can't see. `first` are the places it would rather be. */
export function hideaway(world: Collision, nav: Nav, from: THREE.Vector3, foe: THREE.Vector3, first: THREE.Vector3[], range: number): THREE.Vector3 | null {
  const eye = tall(foe, EYE), good = (p: THREE.Vector3) => p.distanceTo(from) < range && Math.abs(p.y - from.y) < 1.5 && !world.clear(eye, tall(p, 1.5)) && !world.clear(eye, tall(p, 0.6)) && world.clear(tall(from, 0.6), tall(p, 0.6)) && world.clear(tall(from, 1.4), tall(p, 1.4));
  const spot = first.find(good); if (spot) return spot;
  for (const r of [3, 5, 7, 9]) for (let i = 0; i < 12; i++) { if (r > range) return null; const a = (i * Math.PI) / 6, n = nav.nearest(new THREE.Vector3(from.x + Math.cos(a) * r, from.y, from.z + Math.sin(a) * r), 0); if (n < 0) continue; const p = new THREE.Vector3(nav.x[n]!, nav.y[n]!, nav.z[n]!); if (good(p)) return p; }
  return null;
}
