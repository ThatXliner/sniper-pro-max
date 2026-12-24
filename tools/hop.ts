/** Plays the hop from a Phantom Forces recording into our legs and prints both side by side: `bun tools/hop.ts`.
 *  The recording is four hops, solved from video frame by frame, so it's their speed (as a share of a sprint) and the height of their eye against the time since jump was pressed. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

export const THEIRS: [t: number, speed: number, eye: number][] = [[0, 0.99, 0], [0.1, 1.15, 0.76], [0.2, 1.23, 1.18], [0.3, 1.2, 1.11], [0.4, 1.24, 0.59], [0.5, 1.29, -0.26], [0.6, 1.31, -0.62], [0.7, 1.2, -0.59], [0.8, 1.11, -0.48], [0.9, 1.07, -0.38], [1, 1.02, -0.35], [1.1, 1, -0.39]];
/** Which keys go down and up, and when. */
const KEYS: [t: number, key: Action, down: boolean][] = [[0, "jump", true], [0.06, "slide", true], [0.12, "jump", false], [0.15, "sprint", false], [0.5, "sprint", true], [0.52, "slide", false]];
export function hop(hz = 240) {
  const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); const p = new Player(new Collision(k.soup)), down = new Set<Action>(), hit = new Set<Action>(), i = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input, step = () => p.update(1 / hz, i, 0, 1);
  p.spawn(new THREE.Vector3(0, 0, 50), 0); down.add("forward").add("sprint"); for (let n = 0; n < hz; n++) step(); const run = p.speed, eye = p.pos.y + p.eye, out: { t: number; speed: number; eye: number; at: string; stamina: number }[] = [], left = [...KEYS];
  for (let n = 0; n <= hz * 1.6; n++) { const t = n / hz; while (left[0] && left[0][0] <= t + 1e-6) { const [, key, on] = left.shift()!; if (on) { down.add(key); hit.add(key); } else down.delete(key); } step(); out.push({ t, speed: p.speed / run, eye: p.pos.y + p.eye - eye, at: p.move.at, stamina: p.stamina }); }
  return { run, out, at: (t: number) => out[Math.round(t * hz)]! };
}
if (import.meta.main) { const h = hop(); console.log(`sprint ${h.run.toFixed(1)} m/s\n  t   theirs  ours   their eye  ours`); for (const [t, s, e] of THEIRS) { const o = h.at(t); console.log(`${t.toFixed(1)}   ${s.toFixed(2)}   ${o.speed.toFixed(2)}     ${e.toFixed(2).padStart(5)}  ${o.eye.toFixed(2).padStart(5)}   ${o.at} ${o.stamina.toFixed(2)}`); } }
