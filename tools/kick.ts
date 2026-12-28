/** Measure Flow kicks with `bun tools/kick.ts`. Heights are measured at the player's feet. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import type { Physics } from "../src/game/config";
import { BODY_RADIUS, Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

const HZ = 60, DT = 1 / HZ, FRAMES = 8 * HZ;
const TARGET_HEIGHT = 8;
const TRIALS = 256, JITTER = 0.15;

function alley(gap: number, twoWalls = true) {
  const k = new Kit(), half = gap / 2;
  k.slab("cobble", -60, 60, -1, 0, -60, 60);
  k.slab("cobble", half, half + 1, 0, 120, -60, 60);
  if (twoWalls) k.slab("cobble", -half - 1, -half, 0, 120, -60, 60);
  return new Collision(k.soup);
}

function driver(world: Collision, x: number, yaw: number, physics: Physics = "current") {
  const p = new Player(world), down = new Set<Action>(), hit = new Set<Action>();
  const input = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => Number(down.has(q)) - Number(down.has(n)) } as unknown as Input;
  p.legs = "flow"; p.physics = physics;
  p.spawn(new THREE.Vector3(x, 0, 40), yaw);
  const step = () => p.update(DT, input, 0, 1);
  const jump = () => { down.add("jump"); hit.add("jump"); step(); down.delete("jump"); };
  return { p, down, step, jump };
}

/** Use a fixed seed so every gap and every balance revision gets the same sequence of timing errors. */
function timing(seed: number | undefined) {
  return () => {
    if (seed === undefined) return 0;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return JITTER * (2 * seed / 2 ** 32 - 1);
  };
}

function climb(world: Collision, gap: number, style: "straight" | "turning" | "one wall", seed?: number, physics: Physics = "current") {
  const straight = style === "straight", half = gap / 2;
  const { p, down, step, jump } = driver(world, -half + 0.5, straight ? 0 : -Math.PI / 2, physics);
  if (!straight) down.add("forward").add("sprint");
  for (let n = 0; n < 12; n++) step();

  const offset = timing(seed);
  let jitter = offset(), peak = 0, kicks = 0, landed = false, lastPress = -Infinity, kicksBeforePress = 0;
  let due = straight ? Math.round((0.18 + jitter) * HZ) : Infinity;
  p.onEvent = (e, fresh) => {
    if (e === "walljump" && fresh > 0) kicks++;
    if (e === "land") landed = true;
  };
  jump();
  for (let frame = 1; frame <= FRAMES && !landed; frame++) {
    // At zero offset the turning run presses at the player test's 0.7 m trigger.
    // Straight runs aim one frame before capsule contact, with no movement keys held.
    // A straight run gets one press per crossing, even when a mistimed press misses.
    const ready = straight ? kicks > kicksBeforePress : frame - lastPress >= 10;
    if (due === Infinity && ready) {
      const toward = Math.sign(p.vel.x), gapToFace = half - toward * p.pos.x;
      if (toward && (style !== "one wall" || toward > 0)) {
        const lead = straight ? BODY_RADIUS + Math.abs(p.vel.x) * DT : 0.7;
        const eta = (gapToFace - lead) / Math.abs(p.vel.x);
        if (eta <= Math.max(0, -jitter)) due = frame + Math.max(0, Math.round(jitter * HZ));
      } else if (!straight && half - Math.abs(p.pos.x) < 0.7 && (style !== "one wall" || p.pos.x > 0)) {
        due = frame + Math.max(0, Math.round(jitter * HZ));
      }
    }
    if (frame === due) {
      kicksBeforePress = kicks;
      jump();
      if (style === "turning") p.yaw += Math.PI;
      lastPress = frame;
      jitter = offset();
      due = Infinity;
    } else step();
    peak = Math.max(peak, p.pos.y);
  }
  return { peak, kicks };
}

/** Share the sweep with the regression test, including the success threshold and seeds. */
export function measureClimb(gap: number, style: "straight" | "turning" = "straight", physics: Physics = "current") {
  const world = alley(gap);
  const nominal = climb(world, gap, style, undefined, physics);
  let successes = 0, totalHeight = 0;
  for (let trial = 1; trial <= TRIALS; trial++) {
    const { peak, kicks } = climb(world, gap, style, Math.imul(trial, 0x9e3779b9), physics);
    if (peak > TARGET_HEIGHT && kicks >= 3) successes++;
    totalHeight += peak;
  }
  return { rate: successes / TRIALS, meanHeight: totalHeight / TRIALS, nominalHeight: nominal.peak };
}

function singleKick() {
  const { p, step, jump } = driver(alley(4, false), 1.5, 0);
  let start = 0, speed = 0, apex = 0;
  p.onEvent = (e) => { if (e === "walljump") { start = p.pos.y; speed = p.speed; } };
  for (let n = 0; n < 12; n++) step();
  jump();
  for (let n = 0; n < 10; n++) step();
  jump();
  while (p.airborne) { apex = Math.max(apex, p.pos.y); step(); }
  if (!speed) throw new Error("Did not kick off the wall");
  return { speed, rise: apex - start };
}

function wallRunJump() {
  const { p, down, step, jump } = driver(alley(10, false), 2.6, 0);
  down.add("forward").add("sprint").add("right");
  for (let n = 0; n < 24; n++) step();
  jump();
  for (let n = 0; n < HZ && p.move.at !== "wall"; n++) step();
  if (p.move.at !== "wall") throw new Error("Did not start wall running");
  let speed = 0, away = 0;
  p.onEvent = (e) => { if (e === "walljump") { speed = p.speed; away = Math.abs(p.vel.x); } };
  jump();
  return { speed, away };
}

if (import.meta.main) {
  const metres = (n: number) => n.toFixed(2), percent = (n: number) => `${(100 * n).toFixed(1)}%`;
  console.log(`${TRIALS} trials, up to ±${JITTER} s per press. Success is 3 fresh kicks and feet above ${TARGET_HEIGHT} m before landing, within 8 s.`);
  console.log("Gap (m) | Straight success / mean / nominal (m) | Turning success / mean / nominal (m)");
  const show = ({ rate, meanHeight, nominalHeight }: ReturnType<typeof measureClimb>) => `${percent(rate)} / ${metres(meanHeight)} / ${metres(nominalHeight)}`;
  const gaps = process.argv.length > 2 ? process.argv.slice(2).map(Number) : Array.from({ length: 16 }, (_, n) => (20 + 2 * n) / 10);
  if (gaps.some((gap) => !Number.isFinite(gap) || gap <= 2 * BODY_RADIUS)) throw new Error("Gap widths must be numbers in metres that fit a standing player");
  for (const gap of gaps) {
    console.log(`${metres(gap)} | ${show(measureClimb(gap))} | ${show(measureClimb(gap, "turning"))}`);
  }
  console.log(`One wall, repeated kicks with forward held: ${metres(climb(alley(4, false), 4, "one wall").peak)} m peak`);
  const kick = singleKick(), run = wallRunJump();
  console.log(`Single kick: ${metres(kick.rise)} m rise, ${metres(kick.speed)} m/s horizontal`);
  console.log(`Wall-run jump: ${metres(run.speed)} m/s horizontal, ${metres(run.away)} m/s away from wall`);
  process.exit(0); // The world module leaves its rehearsal message channel open.
}
