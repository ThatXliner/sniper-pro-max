// Gust against the grapple on the same runs, standing start, Flow legs, sprint and forward held throughout.
//   bun tools/gust-vs-grapple.ts
// Roof: a block 10 m deep, `h` tall, its face `d` ahead. Seconds until you stand on its roof (best of every way each power can try it).
//   Gust: look at some pitch, Gust, hold jump (glide, and it climbs a lip it meets), a second Gust at the top or none.
//   Grapple: hook just under the lip and ride the rope up onto it, or hook and let go at once looking at the roof (the instant throw).
// Open ground: seconds to cover 30 and 60 m, and top speed. The grapple hooks a wall 70 m off and throws at once.
// Glide: walk off a 12 m roof edge and hold jump: how far out you land.
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

const DT = 1 / 60, HOOK = 130, YAW = -Math.PI / 2; // facing +x
const pad = () => { const down = new Set<string>(), hit = new Set<string>(); return { down, hit, take: (a: string) => hit.delete(a), axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: string) { hit.add(a); down.add(a); } }; };
const world = (build: (k: Kit) => void) => { const k = new Kit(); k.slab("cobble", -200, 300, -1, 0, -200, 200); build(k); return new Collision(k.soup); };
const runner = (w: Collision, glider: boolean, at = new THREE.Vector3()) => { const p = new Player(w), i = pad(); p.legs = "flow"; p.glider = glider; p.place(at, YAW, 0); i.down.add("forward"); i.down.add("sprint"); return { p, i, step: () => p.update(DT, i as never, 0, 1) }; };
const lookAt = (p: Player, at: THREE.Vector3) => { const d = at.clone().sub(p.eyePos()); p.yaw = Math.atan2(-d.x, -d.z); p.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };

function gustRoof(h: number, d: number, pitchDeg: number, twice: boolean) {
  const w = world((k) => k.slab("cobble", d, d + 10, 0, h, -30, 30)), { p, i, step } = runner(w, true);
  p.pitch = (pitchDeg * Math.PI) / 180; p.lift(); i.down.add("jump"); let second = !twice;
  for (let t = 0; t < 8; t += DT) {
    if (!second && p.move.at === "air" && p.vel.y <= 0) { second = true; p.lift(); }
    step(); p.yaw = YAW; if (p.grounded && p.pos.y > h - 0.3) return t + DT;
  } return Infinity;
}
function grappleRoof(h: number, d: number, instant: boolean) {
  const w = world((k) => k.slab("cobble", d, d + 10, 0, h, -30, 30)), { p, i, step } = runner(w, false), to = new THREE.Vector3(d - 0.02, Math.max(0.5, h - 0.5), 0), spot = new THREE.Vector3(d + 4, h, 0);
  let t = p.eyePos().distanceTo(to) / HOOK; lookAt(p, to); p.hook(to);
  if (instant) { step(); lookAt(p, spot); i.hit.add("jump"); t += DT; }
  for (; t < 8; t += DT) { if (p.move.at === "hook") lookAt(p, to); else p.yaw = YAW; step(); if (p.grounded && p.pos.y > h - 0.3) return t + DT; }
  return Infinity;
}
function sprintRoof(h: number, d: number) { const w = world((k) => k.slab("cobble", d, d + 10, 0, h, -30, 30)), { p, i, step } = runner(w, false); i.down.add("jump"); for (let t = 0; t < 8; t += DT) { step(); if (p.grounded && p.pos.y > h - 0.3) return t + DT; } return Infinity; }

interface Run { at30: number; at60: number; top: number }
function track(p: Player, step: () => void, from = 0, x0 = 0): Run { const r = { at30: Infinity, at60: Infinity, top: 0 }; for (let t = from; t < 10; t += DT) { step(); r.top = Math.max(r.top, Math.hypot(p.vel.x, p.vel.z)); if (r.at30 === Infinity && p.pos.x - x0 >= 30) r.at30 = t + DT; if (p.pos.x - x0 >= 60) { r.at60 = t + DT; break; } } return r; }
function gustFlat(pitchDeg: number, twice: boolean, runUp: number): Run {
  const { p, i, step } = runner(world(() => {}), true); for (let k = 0; k < runUp / DT; k++) step(); const x0 = p.pos.x;
  p.pitch = (pitchDeg * Math.PI) / 180; p.lift(); i.down.add("jump"); let second = !twice;
  return track(p, () => { if (!second && p.move.at === "air" && p.vel.y <= 0) { second = true; p.lift(); } step(); p.yaw = YAW; }, 0, x0);
}
function grappleFlat(): Run {
  const w = world((k) => k.slab("cobble", 70, 71, 0, 12, -30, 30)), { p, i, step } = runner(w, false), to = new THREE.Vector3(70 - 0.02, 8, 0);
  const t = p.eyePos().distanceTo(to) / HOOK; lookAt(p, to); p.hook(to); step(); p.pitch = 0; p.yaw = YAW; i.hit.add("jump");
  return track(p, () => { p.yaw = YAW; step(); }, t + DT);
}
function sprintFlat(): Run { const { p, step } = runner(world(() => {}), false); return track(p, step); }
function glideOff(glider: boolean, hold: boolean) {
  const w = world((k) => k.slab("cobble", -20, 0, 0, 12, -30, 30)), { p, i, step } = runner(w, glider, new THREE.Vector3(-3, 12, 0)); if (hold) i.down.add("jump");
  let t = 0; for (; t < 10; t += DT) { step(); if (p.pos.y < 0.5 && p.grounded) break; } return { out: p.pos.x, t };
}

if (import.meta.main) {
  const f = (x: number) => (x === Infinity ? "  --" : x.toFixed(2).padStart(5));
  const pitches = Array.from({ length: 19 }, (_, k) => k * 5);
  console.log("ROOF: seconds to stand on the roof (h = height, d = distance to its face)");
  console.log("  h   d |  sprint | grapple ride  instant | gust best (pitch, gusts)");
  for (const h of [4, 8, 12, 16]) for (const d of [4, 12, 20, 30]) {
    let best = { t: Infinity, pitch: 0, n: 1 }; for (const pitch of pitches) for (const twice of [false, true]) { const t = gustRoof(h, d, pitch, twice); if (t < best.t - 1e-6) best = { t, pitch, n: twice ? 2 : 1 }; }
    console.log(`${String(h).padStart(3)} ${String(d).padStart(3)} | ${f(sprintRoof(h, d))}   | ${f(grappleRoof(h, d, false))}        ${f(grappleRoof(h, d, true))}  | ${f(best.t)} (${best.pitch}°, ${best.n})`);
  }
  console.log("\nOPEN GROUND: seconds to 30 m, to 60 m, top speed m/s");
  const row = (name: string, r: Run) => console.log(`${name.padEnd(30)} ${f(r.at30)} ${f(r.at60)} ${r.top.toFixed(1).padStart(6)}`);
  row("sprint", sprintFlat()); row("grapple instant throw", grappleFlat());
  for (const pitch of [0, 10, 20, 30, 45, 60, 90]) for (const twice of [false, true]) row(`gust ${pitch}° x${twice ? 2 : 1}, glide held`, gustFlat(pitch, twice, 0));
  row("gust 10° x1 off a 1 s sprint", gustFlat(10, false, 1));
  console.log("\nGLIDE off a 12 m edge: metres out where you land, seconds");
  for (const [n, g, h] of [["no power, jump held", false, true], ["gust user, nothing held", true, false], ["gust user, jump held", true, true]] as const) { const r = glideOff(g, h); console.log(`${n.padEnd(30)} ${r.out.toFixed(1).padStart(5)} m ${r.t.toFixed(2)} s`); }
  process.exit(0);
}
