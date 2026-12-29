/** Times Core vaults: `bun tools/mantle-cost.ts [maps] [tries]`. Stands near walls, holds forward and jump at them, and prints how long single updates take: mean, p95 and worst. `--trace` adds a fingerprint of every position, speed and move; `--repeat=5` sets how many times each update is timed. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { pick } from "./pick";

/** The same numbers from the same seed, every run. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface Tries { world: Collision; starts: { at: THREE.Vector3; yaw: number; sprint: boolean; hz: number; jumpAt: number }[] }
/** `n` spots next to a wall on the map, each facing it from up to a stride or so away, with how you'll run at it. */
export function tries(def: MapDef, n: number, seed = 1): Tries {
  const world = new Collision(buildKit(def).soup), nav = new Nav(world, def), r = rng(seed), starts: Tries["starts"] = [], d = new THREE.Vector3();
  for (let guard = 0; starts.length < n && guard < n * 400; guard++) {
    const i = Math.floor(r() * nav.size), at = new THREE.Vector3(nav.x[i]!, nav.y[i]!, nav.z[i]!), yaw = r() * Math.PI * 2; d.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    const wall = world.cast(at.clone().setY(at.y + 1), d, 2.5); if (!wall || Math.abs(wall.normal.y) > 0.4) continue;
    starts.push({ at, yaw: yaw + (r() - 0.5) * 0.6, sprint: r() < 0.5, hz: r() < 0.5 ? 60 : 144, jumpAt: Math.floor(r() * 20) });
  }
  return { world, starts };
}
/** Runs every try, calling `each` after each update with how long it took. */
export function run({ world, starts }: Tries, each: (ms: number, p: Player) => void) {
  for (const s of starts) {
    const held = new Set<Action>(["forward"]), hit = new Set<Action>(), pad = { down: held, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (held.has(q) ? 1 : 0) - (held.has(n) ? 1 : 0) } as unknown as Input;
    if (s.sprint) held.add("sprint");
    const p = new Player(world); p.physics = "core"; p.legs = "flow"; p.tireless = true; p.place(s.at.clone().setY(s.at.y + 0.02), s.yaw, 0);
    for (let t = 0; t < s.hz * 1.5; t++) {
      if (t === s.jumpAt) { held.add("jump"); hit.add("jump"); }
      const t0 = performance.now(); p.update(1 / s.hz, pad, 0, 1); each(performance.now() - t0, p);
    }
  }
}
/** A string that changes if anything a player could see about the outcome does. */
export const state = (p: Player) => `${p.pos.toArray().join()}|${p.vel.toArray().join()}|${p.move.at}`;

if (import.meta.main) {
  const trace = process.argv.includes("--trace"), args = process.argv.slice(2).filter((a) => !a.startsWith("--")), n = Number(args[1] ?? 300), repeat = Number(process.argv.find((a) => a.startsWith("--repeat="))?.slice(9) ?? 5);
  for (const def of await pick(args[0] ?? "greenstone,rooftops,killhouse")) {
    // the same updates run `repeat` times over, each timed at its quickest, so a pause for rubbish collection or another program doesn't count
    const t = tries(def, n), ms: number[] = [], h = new Bun.CryptoHasher("sha1"); let mantles = 0, was = "";
    for (let r = 0; r < repeat; r++) { let k = 0; run(t, (m, p) => { ms[k] = Math.min(ms[k] ?? Infinity, m); k++; if (r > 0) return; if (trace) h.update(state(p) + "\n"); if (p.move.at === "mantle" && was !== "mantle") mantles++; was = p.move.at; }); }
    ms.sort((a, b) => a - b); const mean = ms.reduce((a, b) => a + b, 0) / ms.length;
    console.log(`${def.id.padEnd(11)} ${t.starts.length} tries, ${ms.length} updates, ${mantles} mantles: mean ${mean.toFixed(3)} ms, p95 ${ms[Math.floor(ms.length * 0.95)]!.toFixed(3)}, p99 ${ms[Math.floor(ms.length * 0.99)]!.toFixed(3)}, worst ${ms.at(-1)!.toFixed(2)}${trace ? `  ${h.digest("hex").slice(0, 16)}` : ""}`);
  }
  process.exit(0);
}
