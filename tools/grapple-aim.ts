// How consistently a grapple release lands where the crosshair was, at any distance. For each target, put the crosshair on a spot, hook where it points, and let go `after` s after the hook bites, still looking at the spot, hands off the keys (or holding forward with --forward). Prints how far past the spot you first touch down (negative: short of it), by distance.
//   bun tools/grapple-aim.ts [--forward]
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";
import { snowHip } from "../src/world/maps/thinice/snow";

type Target = { name: string; build: (k: Kit, d: number) => void; /** where the crosshair goes */ look: (d: number) => THREE.Vector3; /** where you mean to land */ spot: (d: number) => THREE.Vector3; /** whether you're on what you meant */ on: (p: THREE.Vector3, d: number) => boolean };
// you stand at z = 0 facing -z; each target is `d` m ahead
export const TARGETS: Target[] = [
  { name: "open ground", build: () => {}, look: (d) => new THREE.Vector3(0, 0, -d), spot: (d) => new THREE.Vector3(0, 0, -d), on: (p) => p.y < 0.2 },
  { name: "low flat roof", build: (k, d) => k.slab("cobble", -10, 10, 0, 1.2, -d - 12, -d + 3), look: (d) => new THREE.Vector3(0, 1.2, -d), spot: (d) => new THREE.Vector3(0, 1.2, -d), on: (p) => p.y > 1 },
  { name: "pitched roof", build: (k, d) => { k.slab("cobble", -3, 3, 0, 4, -d - 5, -d + 3); snowHip(k, { x0: -3, x1: 3, z0: -d - 5, z1: -d + 3, y: 4, pitch: 0.55, over: 0.5 }); }, look: (d) => new THREE.Vector3(0, 5.2, -d + 0.8), spot: (d) => new THREE.Vector3(0, 5.2, -d + 0.8), on: (p) => p.y > 3.9 },
  { name: "wall top (look 1 m under)", build: (k, d) => k.slab("cobble", -10, 10, 0, 6, -d - 12, -d), look: (d) => new THREE.Vector3(0, 5, -d), spot: (d) => new THREE.Vector3(0, 6, -d - 2), on: (p) => p.y > 5.8 },
];
/** seconds after the bite you let go; below 0, you pressed jump while the hook was still flying, so you jumped, rode the rope to its end and let it drop you */
const DISTANCES = [5, 10, 20, 30, 45], WAITS = [-1, 0, 0.15, 0.3];
const pad = () => { const down = new Set<string>(), hit = new Set<string>(); return { down, hit, take: (a: string) => hit.delete(a), axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) }; };

export function land(t: Target, d: number, after: number, forward: boolean) {
  const k = new Kit(); k.slab("cobble", -100, 100, -1, 0, -100, 100); t.build(k, d); const w = new Collision(k.soup), p = new Player(w), i = pad(); p.legs = "flow";
  p.place(new THREE.Vector3(0, 0, 0), 0, 0); for (let n = 0; n < 30; n++) p.update(1 / 60, i as never, 0, 1);
  const at = t.look(d), aim = () => { const v = at.clone().sub(p.eyePos()); p.yaw = Math.atan2(-v.x, -v.z); p.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); }; aim();
  const hit = w.cast(p.eyePos(), p.dir(), 64); if (!hit) return null; const to = hit.point.clone().addScaledVector(hit.normal, 0.05); if (forward) i.down.add("forward");
  if (after < 0) { i.hit.add("jump"); for (let n = 0; n < Math.ceil((p.eyePos().distanceTo(to) / 130) * 60); n++) { aim(); p.update(1 / 60, i as never, 0, 1); } p.hook(to); for (let n = 0; n < 6 * 60 && p.move.at === "hook"; n++) { aim(); p.update(1 / 60, i as never, 0, 1); } }
  else { p.hook(to); for (let n = 0; n < Math.round(after * 60) && p.move.at === "hook"; n++) { aim(); p.update(1 / 60, i as never, 0, 1); } if (p.move.at !== "hook") return null; aim(); i.hit.add("jump"); p.update(1 / 60, i as never, 0, 1); }
  for (let n = 0; n < 8 * 60; n++) { p.update(1 / 60, i as never, 0, 1); if (!p.airborne && (p.move.at as string) !== "mantle") { const s = t.spot(d); return { past: s.z - p.pos.z, on: t.on(p.pos, d) }; } }
  return null;
}

if (import.meta.main) {
  const forward = process.argv.includes("--forward");
  console.log(`metres past the spot at first touchdown (negative: short), jump before the bite (ride to the end) / let go 0 / 0.15 / 0.3 s after it${forward ? ", holding forward" : ", hands off"}; * = not on the target`);
  console.log("target".padEnd(28) + DISTANCES.map((d) => `${d} m`.padStart(25)).join("") + "   spread");
  for (const t of TARGETS) {
    const all: number[] = [], cells = DISTANCES.map((d) => WAITS.map((a) => { const r = land(t, d, a, forward); if (!r) return "  -"; all.push(r.past); return `${r.past.toFixed(1)}${r.on ? "" : "*"}`.padStart(5); }).join(" "));
    console.log(t.name.padEnd(28) + cells.map((c) => c.padStart(25)).join("") + `   ${all.length ? (Math.max(...all) - Math.min(...all)).toFixed(1) : "-"} m`);
  }
  process.exit(0);
}
