/** Plays the chain (sprint, jump, slide in the air, land, sprint to get up, again) into our legs and prints how fast you're going through it: `bun tools/hop.ts`. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import type { Physics } from "../src/game/config";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

/** Presses land about when a person's would: slide TAP seconds into the jump, sprint GETUP after landing, jump AGAIN after that. */
const TAP = 0.12, GETUP = 0.08, AGAIN = 0.1;
export function chain(links: number, hz = 120, stamina: "on" | "off" = "on", again = AGAIN, physics: Physics = "current") {
  const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -200, 60); const p = new Player(new Collision(k.soup)), down = new Set<Action>(), hit = new Set<Action>(), i = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input;
  const out: { t: number; speed: number; at: string; stamina: number }[] = [], tops: number[] = []; let t = 0, on = false;
  const go = (s: number) => { for (let n = 0; n < Math.round(s * hz); n++) { p.update(1 / hz, i, 0, 1); if (on) out.push({ t: (t += 1 / hz), speed: p.speed, at: p.move.at, stamina: p.stamina }); } };
  p.physics = physics; p.paced = stamina === "off"; p.spawn(new THREE.Vector3(0, 0, 50), 0); down.add("forward").add("sprint"); go(1); const run = p.speed, z = p.pos.z; on = true;
  for (let n = 0; n < links; n++) { hit.add("jump"); go(TAP); hit.add("slide"); go(1 / hz); tops.push(p.speed); for (let n = 0; p.airborne && n < hz; n++) go(1 / hz); go(GETUP); hit.add("sprint"); go(again); }
  return { run, links: tops, metres: z - p.pos.z, seconds: t, out };
}
if (import.meta.main) { const c = chain(6); console.log(`sprint ${c.run.toFixed(1)} m/s, chain ${(c.metres / c.seconds).toFixed(1)} m/s\n  t   m/s   stamina`); for (const o of c.out.filter((_, n) => n % 6 === 0)) console.log(`${o.t.toFixed(2)}  ${o.speed.toFixed(1).padStart(4)}   ${o.stamina.toFixed(2)}  ${o.at}`); }
