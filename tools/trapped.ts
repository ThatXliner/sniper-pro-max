/** Finds ways through things that should be solid: `bun tools/trapped.ts [map] [runs, 400] [seed, 1]`. Plays the real legs at random round everything there is to climb, and lists every move that took somebody's middle through a surface, and everywhere they ended up shut in. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { pick } from "./pick";

const FRAMES = [1 / 144, 1 / 60, 1 / 60, 1 / 30, 0.05], CELL = 0.2, GIRTH = 0.25, ROOM = 30_000, HOOK = 40;
/** How high up you a point is that's inside you however low you crouch. */
const MIDDLE = 0.5;
export interface Through { at: THREE.Vector3; to: THREE.Vector3; move: string; clip: boolean }
export interface Shut { at: THREE.Vector3; cells: number; by: string }

/** A source of the same random numbers every time. */
export const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const key = (x: number, y: number, z: number) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, SKY = [[0, 0], [0.2, 0.2], [0.2, -0.2], [-0.2, 0.2], [-0.2, -0.2]] as const;
/** Everywhere a ball a little slimmer than a body can roll to from `p`, as cells. Null when that's out under the sky, or simply a lot of room. */
export function shutIn(world: Collision, p: THREE.Vector3): Set<number> | null {
  const free = new Set([key(0, 0, 0)]), seen = new Set(free), queue = [[0, 0, 0]], a = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), near = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 };
  for (let i = 0; i < queue.length; i++) {
    const [x, y, z] = queue[i] as [number, number, number], at = (dx: number, dz: number) => a.set(p.x + x * CELL + dx, p.y + y * CELL, p.z + z * CELL + dz);
    if (queue.length > ROOM || (i % 4 === 0 && SKY.every(([dx, dz]) => !world.cast(at(dx, dz), up, 200)))) return null;
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] as const) {
      const k = key(x + dx, y + dy, z + dz); if (seen.has(k)) continue; seen.add(k); at(dx * CELL, dz * CELL).y += dy * CELL;
      if ((world.bvh.closestPointToPoint(a, near, 0, GIRTH)?.distance ?? 9) < GIRTH) continue;
      queue.push([x + dx, y + dy, z + dz]); free.add(k);
    }
  }
  return free;
}

/** Whether somebody squeezed in somewhere too tight for the ball can still walk, jump or crawl off. A room of any size is left to the ball. */
function leaves(world: Collision, at: THREE.Vector3, cells: number) {
  if (cells > 50) return false;
  for (let w = 0; w < 16; w++) {
    const down = new Set<Action>(["forward"]), hit = new Set<Action>(w % 2 ? ["slide"] : ["jump"]), pad = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input, p = new Player(world);
    p.place(at, ((w >> 1) / 8) * Math.PI * 2, 0); for (let t = 0; t < 90; t++) p.update(1 / 60, pad, 0, 1); if (p.pos.distanceTo(at) > 1.5) return true;
  }
  return false;
}
export function trapped(def: MapDef, runs: number, seed = 1, seconds = 8) {
  const world = new Collision(buildKit(def).soup), nav = new Nav(world, def), roll = dice(seed), through: Through[] = [], shut: Shut[] = []; let steps = 0;
  const any = <T>(l: readonly T[]) => l[Math.floor(roll() * l.length)]!, up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), d = new THREE.Vector3(), was = new THREE.Vector3(), now = new THREE.Vector3();
  for (let r = 0; r < runs; r++) {
    // half of them start under something, where there's most to go through
    let i = 0; for (let t = 0; t < 12; t++) { i = Math.floor(roll() * nav.size); if (r % 2 || world.cast(o.set(nav.x[i]!, nav.y[i]! + 1, nav.z[i]!), up, 6)) break; }
    const p = new Player(world), down = new Set<Action>(), hit = new Set<Action>(), pad = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input;
    p.legs = r % 4 < 2 ? "classic" : "flow"; p.tireless = roll() < 0.5; p.spawn(new THREE.Vector3(nav.x[i]!, nav.y[i]! + 0.03, nav.z[i]!), roll() * Math.PI * 2);
    const inner = p as unknown as { step: (...a: unknown[]) => void }, step = inner.step.bind(p); let crossed = "", spin = 0, next = 0, moved = 0, hooked = 0; const start = p.pos.clone().setY(p.pos.y + MIDDLE);
    const check = (from: THREE.Vector3, to: THREE.Vector3, move: string) => { const far = d.subVectors(to, from).length(); if (far < 1e-5) return; d.divideScalar(far); const h = world.cast(from, d.clone(), far, 0, true); if (!h) return; crossed = move; through.push({ at: from.clone(), to: to.clone(), move, clip: !world.cast(from, d.clone(), far) }); };
    inner.step = (...a) => {
      was.copy(p.pos).setY(p.pos.y + MIDDLE); const m = p.move.at; step(...a); steps++; now.copy(p.pos).setY(p.pos.y + MIDDLE);
      // they're put down on a grid that takes no notice of the map's edges, so the first step may straighten them out
      if (moved++) check(was, now, m);
    };
    for (let t = 0; t < seconds; ) {
      const dt = any(FRAMES); t += dt;
      if (t > next) {
        next = t + 0.1 + roll() * 0.6; down.clear(); if (roll() < 0.88) down.add("forward"); else if (roll() < 0.4) down.add("back"); if (roll() < 0.75) down.add("sprint"); const s = roll(); if (s < 0.2) down.add("left"); else if (s < 0.4) down.add("right"); if (roll() < 0.6) down.add("jump");
        spin = roll() < 0.5 ? 0 : (roll() - 0.5) * 8; if (roll() < 0.15) p.yaw += (roll() - 0.5) * Math.PI * 2; p.pitch = (roll() - 0.35) * 2;
        for (const [a, odds] of [["jump", 0.65], ["slide", 0.25], ["dive", 0.2], ["sprint", 0.2]] as const) if (roll() < odds) hit.add(a);
        if (t > hooked && roll() < 0.12) { const h = world.cast(p.eyePos(), p.dir(), HOOK); if (h) { p.hook(h.point.addScaledVector(h.normal, 0.05)); hooked = t + 3; } }
      }
      p.yaw += spin * dt; p.update(dt, pad, roll() < 0.1 ? 1 : 0, 1); hit.clear();
      if (p.pos.y < def.bounds.min[1] - 5) break;
    }
    now.copy(p.pos).setY(p.pos.y + MIDDLE); const room = shutIn(world, now), cell = (v: "x" | "y" | "z") => Math.round((start[v] - now[v]) / CELL);
    // somebody who began in there and never left wasn't trapped by a move
    if (room && ![-1, 0, 1].some((e) => [-1, 0, 1].some((f) => room.has(key(cell("x") + e, cell("y"), cell("z") + f))))) { const at = p.pos.clone(); if (!leaves(world, at, room.size)) shut.push({ at, cells: room.size, by: crossed }); }
  }
  return { through, shut, steps };
}
if (import.meta.main) {
  const say = (v: THREE.Vector3) => v.toArray().map((n) => n.toFixed(2)).join(" "), runs = Number(process.argv[3] ?? 400); let all = 0, ins = 0;
  for (const def of await pick(process.argv[2])) {
    const { through, shut, steps } = trapped(def, runs, Number(process.argv[4] ?? 1)), by = new Map<string, number>(); for (const t of through) { const k = t.move + (t.clip ? " (map edge)" : ""); by.set(k, (by.get(k) ?? 0) + 1); } all += through.length; ins += shut.length;
    console.log(`${def.id}: ${through.length} through, ${shut.length} shut in, of ${runs} runs and ${steps} steps. ${[...by].map(([k, n]) => `${k} ${n}`).join(", ")}`);
    if (process.argv[5]) { for (const t of through.slice(0, +process.argv[5])) console.log(`  ${t.move} ${say(t.at)} -> ${say(t.to)}${t.clip ? " (map edge)" : ""}`); for (const s of shut.slice(0, +process.argv[5])) console.log(`  shut in at ${say(s.at)}, ${s.cells} cells, by ${s.by || "nothing that went through"}`); }
  }
  console.log(`${all} through, ${ins} shut in`);
}
