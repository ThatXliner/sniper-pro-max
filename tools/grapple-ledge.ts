// Whether a grapple gets you up on a ledge. A block `h` m tall with its face `d` m ahead; hook its face at the lip or lower down, keep the crosshair on the lip, and either ride the rope out or press jump early (just after the bite), midway through the reel, or late (0.3 s before the rope would run out). Prints where you end up: + metres onto the top, "short" back on the ground, "-" when the hook can't reach.
//   bun tools/grapple-ledge.ts [--forward]
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

export type Ledge = { h: number; /** how far under the top the hook bites */ under: number; /** how far the top sticks out past the face below it */ out?: number };
export type When = "ride" | "early" | "mid" | "late";
const pad = () => { const down = new Set<string>(), hit = new Set<string>(); return { down, hit, take: (a: string) => hit.delete(a), axis: (n: string, p: string) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) }; };

/** Where you stand once it's all over: `on` the top or not, and how far onto it past its edge. Null when the hook can't reach. */
export function ledge(P: typeof Player, l: Ledge, d: number, when: When, forward = false): { on: boolean; onto: number } | null {
  const k = new Kit(), out = l.out ?? 0; k.slab("cobble", -100, 100, -1, 0, -100, 100);
  if (out) { k.slab("cobble", -10, 10, 0, l.h - 1, -d - 12, -d); k.slab("cobble", -10, 10, l.h - 1, l.h, -d - 12, -d + out); } else k.slab("cobble", -10, 10, 0, l.h, -d - 12, -d);
  const edge = -d + out, w = new Collision(k.soup);
  const run = (press: number) => {
    const p = new P(w), i = pad(); p.legs = "flow"; p.place(new THREE.Vector3(0, 0, 0), 0, 0); for (let n = 0; n < 30; n++) p.update(1 / 60, i as never, 0, 1);
    const lip = new THREE.Vector3(0, l.h - 0.3, edge), aim = () => { const v = lip.clone().sub(p.eyePos()); p.yaw = Math.atan2(-v.x, -v.z); p.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); };
    const bite = new THREE.Vector3(0, l.h - l.under, l.under > 1 ? -d : edge), v = bite.clone().sub(p.eyePos()).normalize(), hit = w.cast(p.eyePos(), v, 64); if (!hit || hit.point.distanceTo(bite) > 0.3) return null;
    if (forward) i.down.add("forward"); aim(); p.hook(hit.point.clone().addScaledVector(hit.normal, 0.05));
    let frames = 0; for (; frames < 4 * 60 && p.move.at === "hook"; frames++) { if (frames === press) i.hit.add("jump"); aim(); p.update(1 / 60, i as never, 0, 1); }
    for (let n = 0; n < 6 * 60; n++) { aim(); p.update(1 / 60, i as never, 0, 1); if (n > 20 && !p.airborne && (p.move.at as string) !== "mantle") break; }
    return { frames, on: p.pos.y > l.h - 0.3, onto: edge - p.pos.z };
  };
  const dry = run(-1); if (!dry) return null; const reel = dry.frames;
  const press = when === "ride" ? -1 : when === "early" ? 2 : when === "mid" ? Math.round(reel / 2) : Math.max(3, reel - 18), r = run(press)!;
  return { on: r.on, onto: r.onto };
}

export const HEIGHTS = [3, 5, 8, 12], BACK = [5, 10, 15, 20, 25], WHENS: When[] = ["ride", "early", "mid", "late"];
export function table(P: typeof Player, forward = false) {
  const rows: string[] = [], cell = (r: ReturnType<typeof ledge>) => (!r ? "-" : r.on ? `+${r.onto.toFixed(1)}` : "short").padStart(6);
  for (const [name, at] of [["hook at the lip", (h: number): Ledge => ({ h, under: 0.3 })], ["hook 6 m under the top", (h: number): Ledge => ({ h, under: 6 })], ["lip sticks out 1.5 m", (h: number): Ledge => ({ h, under: 0.3, out: 1.5 })]] as const) {
    rows.push(`\n${name}: ride / early / mid / late`);
    for (const h of HEIGHTS) { if (at(h).under >= h) continue; let made = 0, all = 0; const line = BACK.map((d) => WHENS.map((wh) => { const r = ledge(P, at(h), d, wh, forward); if (r) { all++; if (r.on) made++; } return cell(r); }).join("")); rows.push(`${`${h} m`.padEnd(6)}${line.map((c) => c.padEnd(26)).join("")} ${made}/${all}`); }
  }
  return rows.join("\n");
}

if (import.meta.main) {
  const forward = process.argv.includes("--forward"), which = process.argv.find((a) => a.endsWith(".ts") && a !== process.argv[1]);
  const P = which ? ((await import(which)) as { Player: typeof Player }).Player : Player;
  console.log(`back ${BACK.map((d) => `${d} m`.padEnd(26)).join("")}\n+n: on top, n m in from the edge`); console.log(table(P, forward)); process.exit(0);
}
