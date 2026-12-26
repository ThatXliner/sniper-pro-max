/** What the bots do with their legs: `bun tools/legs.ts [minutes, 4] [map,map]`. Plays the matches `tools/bots.ts` plays, once with their own legs and once without, and prints how they got about, which ways they went that can't be walked, whether anyone got stuck or fell, and what a frame of thinking costs. LEVEL=normal picks the level, which is the top one otherwise. SEED=1 plays the same matches again. */
import { Collision } from "../src/engine/world";
import type { Bot, Squad } from "../src/game/bots";
import { DIFFICULTY, type Difficulty } from "../src/game/config";
import { KINDS } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { play } from "./bots";
import { pick } from "./pick";

const [minutes = "4", only] = process.argv.slice(2), pc = (n: number, of: number) => `${((100 * n) / (of || 1)).toFixed(1)}%`;
export function moves(map: MapDef, world: Collision, nav: Nav, legs: boolean, secs: number) {
  const level = (process.env.LEVEL ?? "promax") as Difficulty, skill = legs ? DIFFICULTY[level] : { ...DIFFICULTY[level], moves: [] }, time: Record<string, number> = {}, last = new Map<Bot, { x: number; y: number; z: number; life: number; still: number }>(); let all = 0, far = 0, busy = 0, top = 0, stuck = 0, worst = 0, out = 0, high = 0, cost = 0, frames = 0, squad!: Squad; const costs: number[] = [];
  const add = (k: string, dt: number) => (time[k] = (time[k] ?? 0) + dt);
  const result = play(map, world, nav, level, secs, (s, dt) => {
    if (!squad) { squad = s; const update = s.update.bind(s); s.update = (d: number) => { const t = performance.now(); update(d); const ms = performance.now() - t; cost += ms; frames++; costs.push(ms); }; }
    for (const b of s.bots) {
      if (!b.alive) { last.delete(b); continue; } const sp = Math.hypot(b.vel.x, b.vel.z), at = b.move, l = last.get(b); all += dt; top = Math.max(top, sp);
      add(at !== "ground" ? (at === "slide" && b.feet?.trick === "across" ? "slide, gun up" : at) : sp < 0.6 ? "still" : b.feet && b.feet.heading !== null ? "sprint" : b.crouch > 0.5 ? "crouched" : "walk", dt);
      if (b.brain.do === "travel" && sp > 0.6) { busy += dt; far += sp * dt; } if (b.pos.y > high) high = b.pos.y;
      const wants = (b.brain.do === "travel" && !b.brain.hold) || b.brain.do === "duel" || b.brain.do === "think", still = l?.life === b.life && wants && Math.hypot(b.pos.x - l.x, b.pos.z - l.z) < 0.3 ? l.still + dt : 0; if (still > 1.5) { stuck += dt; worst = Math.max(worst, still); }
      if (!still) last.set(b, { ...b.pos, x: b.pos.x, y: b.pos.y, z: b.pos.z, life: b.life, still: 0 }); else l!.still = still; const { min, max } = map.bounds; if (b.pos.y < min[1] - 0.5 || b.pos.x < min[0] - 1 || b.pos.x > max[0] + 1 || b.pos.z < min[2] - 1 || b.pos.z > max[2] + 1) out += dt;
    }
  }, skill); const t = squad.tally, m = secs / 60, n = (k: string) => +((t[k] ?? 0) / m).toFixed(1); costs.sort((a, b) => a - b);
  return { map: map.id, legs: legs ? "own" : "grid", ...Object.fromEntries(["still", "walk", "crouched", "sprint", "slide", "slide, gun up", "air", "mantle", "wall"].map((k) => [k, pc(time[k] ?? 0, all)])), "m/s": +(far / busy).toFixed(1), top: +top.toFixed(1), ...(legs ? { "chains/min": n("chain"), "slides/min": n("slide") + n("across"), "hops/min": n("hop"), "pops/min": n("pop"), "dives/min": n("dive"), ways: KINDS.filter((k) => t[k]).map((k) => `${t[k]} ${k}`).join(" "), missed: KINDS.reduce((a, k) => a + (t[`missed ${k}`] ?? 0), 0), caught: t.caught ?? 0, strayed: t.strayed ?? 0, rescued: t.rescued ?? 0, fell: t.fell ?? 0 } : {}), "stuck s": +stuck.toFixed(1), "worst s": +worst.toFixed(1), "out s": +out.toFixed(1), "ms/frame": +(cost / frames).toFixed(2), "median ms": +(costs[costs.length >> 1] ?? 0).toFixed(2), "99th ms": +(costs[Math.floor(costs.length * 0.99)] ?? 0).toFixed(1), ...Object.fromEntries((["kills/min", "deaths per 100 kills", "damage/min", "that hit"] as const).map((k) => [k, result[k]])) };
}
if (import.meta.main) for (const map of await pick(only)) { const world = new Collision(buildKit(map).soup), nav = new Nav(world, map); for (const legs of process.env.LEGS ? [process.env.LEGS === "1"] : [false, true]) console.log(JSON.stringify(moves(map, world, nav, legs, +minutes * 60))); }
