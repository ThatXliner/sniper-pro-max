import { expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { buildKit, loadMap } from "../src/world/build";

/** `edge` is where you leave the ground, `lands` the height you land at, `past` how far along the run counts as across. */
export interface Jump { name: string; from: [number, number, number]; toward: "z-" | "z+" | "x+" | "x-"; edge: number; lands: number; past: number }

/** One go at a jump with jump held, pressing it again on each of the frames in `presses`. Says where it ended, and the frame of a landing it didn't hop out of, short of the far side. */
function go(world: Collision, j: Jump, how: "sprint" | "slide", presses: ReadonlySet<number>) {
  const down = new Set<Action>(), hit = new Set<Action>(), pad = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input;
  const yaw = { "z-": 0, "z+": Math.PI, "x+": -Math.PI / 2, "x-": Math.PI / 2 }[j.toward], sg = j.toward[1] === "+" ? 1 : -1, axis = j.toward[0] as "x" | "z", p = new Player(world);
  p.spawn(new THREE.Vector3(...j.from), yaw); down.add("forward").add("sprint");
  let jumped = false, slid = false, n = 0, landed = -1, hopped = false;
  p.onEvent = (e) => { if (e === "land") { landed = n; hopped = false; } else if (e === "jump") hopped = true; };
  for (let t = 0; t < 4; t += 1 / 60, n++) {
    const left = (j.edge - p.pos[axis]) * sg;
    if (how === "slide" && !slid && t > 0.3 && left < 2.2) { slid = true; hit.add("slide"); }
    // jump in a slide only gets you up, so off a slide Shift goes with it: up, and the jump goes off your feet at once
    if (!jumped && left < 0.35) { jumped = true; hit.add("jump"); down.add("jump"); if (p.move.at === "slide") hit.add("sprint"); }
    if (presses.has(n)) hit.add("jump");
    p.update(1 / 60, pad, 0, 1);
    if ((p.pos[axis] - j.past) * sg > 0) down.delete("jump");
    if (jumped && (p.move.at === "ground" || p.move.at === "slide") && (p.pos[axis] - j.edge) * sg > 0.3) break;
  }
  return { y: p.pos.y, across: (p.pos[axis] - j.past) * sg, short: jumped && landed >= 0 && !hopped && (p.pos[axis] - j.past) * sg <= 0 ? landed : -1 };
}

/** A jump held for a ledge to catch, and pressed again a few frames before each landing short of the far side: holding alone doesn't hop. Found by playing it again with a press before each landing that had none. */
function leap(world: Collision, j: Jump, how: "sprint" | "slide") {
  const presses = new Set<number>();
  for (let r = go(world, j, how, presses); ; r = go(world, j, how, presses)) { if (r.short < 0 || presses.has(r.short - 3)) return r; presses.add(r.short - 3); }
}

/** A test for each jump, once at a sprint and once off a slide, getting up out of it with Shift as you jump. */
export async function jumps(map: string, list: Jump[]) {
  const world = new Collision(buildKit(await loadMap(map)).soup);
  for (const j of list) test(`jump: ${j.name}`, () => {
    const a = leap(world, j, "sprint"), b = leap(world, j, "slide");
    console.log(j.name, { sprint: [+a.y.toFixed(2), +a.across.toFixed(2)], slide: [+b.y.toFixed(2), +b.across.toFixed(2)] });
    for (const r of [a, b]) { expect(r.across).toBeGreaterThan(-0.35); expect(r.y).toBeGreaterThan(j.lands - 0.1); }
  });
}
