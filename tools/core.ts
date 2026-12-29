/** Plays scripted inputs into Flow legs under Current and Core physics and prints what comes out: `bun tools/core.ts`. Pass `--quick` to skip the wall-climb sweep. */
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import type { Physics } from "../src/game/config";
import { AIR, AIR_CAP } from "../src/game/core";
import { BODY_RADIUS, Player, SPRINT } from "../src/game/player";
import { Kit } from "../src/world/kit";
import { chain } from "./hop";
import { measureClimb } from "./kick";

const HZ = 60, DT = 1 / HZ, SUB = DT / Math.ceil(DT * 120);
/** Keep the Current reference's input stable as Core's steering changes. */
const CURRENT_AIM_ALONG = 0.75;

/** A floor 400 m square, with a 400 m slope down `tilt` radians off to one side when asked. */
function floor(tilt = 0) {
  const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200);
  if (tilt) k.box("cobble", 0, 300, -400, 40, 1, 420, { pitch: -tilt, bevel: 0 });
  return new Collision(k.soup);
}
const FLAT = floor();

export function rig(physics: Physics, world = FLAT, stamina: "on" | "off" = "on", hz = HZ) {
  const p = new Player(world), down = new Set<Action>(), hit = new Set<Action>();
  const input = { down, take: (a: Action) => hit.delete(a), axis: (n: Action, q: Action) => Number(down.has(q)) - Number(down.has(n)) } as unknown as Input;
  p.legs = "flow"; p.physics = physics; p.paced = stamina === "off";
  p.place(new THREE.Vector3(0, 0, 150), 0, 0);
  const tap = (a: Action) => { hit.add(a); };
  const step = (n = 1) => { for (let i = 0; i < n; i++) p.update(1 / hz, input, 0, 1); };
  return { p, down, tap, step };
}

/** Sprint for a second, then slide and see how far it goes. */
export function slide(physics: Physics) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); const run = p.speed, z = p.pos.z;
  tap("slide"); step(2); const start = p.speed; let t = 0; while (p.move.at === "slide" && t < 5) { step(); t += DT; }
  return { run, start, seconds: t, metres: z - p.pos.z };
}

/** Speed added over one sprint jump while holding right and turning right at `rate` radians/s. */
export function carveHop(physics: Physics, rate: number, forward = false) {
  const { p, down, tap, step } = rig(physics);
  down.add("forward").add("sprint");
  step(HZ);
  tap("jump");
  step();
  const start = p.speed;
  if (!forward) down.delete("forward");
  down.add("right");
  for (let n = 0; p.airborne && n < HZ; n++) {
    p.yaw -= rate * DT;
    step();
  }
  return p.speed - start;
}

type Style = "skilled" | "sloppy" | "forward only" | "strafe, no turning";
/**
 * Sprint, slide, jump out of it, then hop for `seconds`, playing one of these:
 * Current hops by holding jump, as it lets you; Core has to press it.
 * - skilled: holds one strafe key and turns at the angle that adds the most, swapping sides each hop; jumps buffered just before landing.
 * - sloppy: holds forward and a strafe key and turns at a steady 1.5 rad/s, swapping sides each hop; jumps three frames after landing.
 * - forward only: forward held, no turning, jumps buffered.
 * - strafe, no turning: forward and a strafe key, no turning, jumps buffered.
 */
export function hops(physics: Physics, style: Style, seconds = 8, stamina: "on" | "off" = "on") {
  const { p, down, tap, step } = rig(physics, FLAT, stamina); down.add("forward").add("sprint"); step(HZ); tap("slide"); step(6); tap("jump"); step();
  const from = p.pos.clone(), at: number[] = []; let side = 1, landed = -1, top = 0, frames = 0, f = 0;
  const heading = (a: number) => new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)), hold = physics === "current" && style !== "sloppy";
  const aimAlong = physics === "current" ? CURRENT_AIM_ALONG : AIR_CAP - AIR * SUB * 1.1;
  p.onEvent = (e) => { if (e === "land") { landed = f; side = -side; } };
  for (; f < seconds * HZ; f++) {
    const air = p.airborne;
    down.clear(); down.add("sprint"); if (hold) down.add("jump");
    const v = new THREE.Vector3(p.vel.x, 0, p.vel.z), s = v.length();
    if (style === "skilled" && air && s > 0.5) {
      // put the strafe key at the angle where the speed it adds along it is just short of the cap
      const vh = v.clone().divideScalar(s), perp = new THREE.Vector3(-vh.z, 0, vh.x).multiplyScalar(side), c = THREE.MathUtils.clamp(aimAlong / s, -1, 1), w = vh.clone().multiplyScalar(c).addScaledVector(perp, Math.sqrt(1 - c * c));
      // which key that is depends on which way you face: keep facing roughly the way you go
      const yawR = Math.atan2(-w.z, w.x), yawL = Math.atan2(w.z, -w.x), key = heading(yawR).dot(vh) >= 0 ? "right" : "left"; p.yaw = key === "right" ? yawR : yawL; down.add(key);
    } else if (style === "sloppy") { down.add("forward").add(side > 0 ? "right" : "left"); if (air) p.yaw -= side * 1.5 * DT; }
    else if (style === "strafe, no turning") down.add("forward").add(side > 0 ? "right" : "left");
    else down.add("forward");
    if (style !== "sloppy" && !hold && air && p.vel.y < 0 && p.pos.y + p.vel.y * 0.06 < 0.05) tap("jump");
    if (style === "sloppy" && !air && f - landed === 3) tap("jump");
    step(); frames++; top = Math.max(top, p.speed);
    if (frames % HZ === 0) at.push(p.speed);
  }
  return { at, top, mean: Math.hypot(p.pos.x - from.x, p.pos.z - from.z) / seconds };
}

/** Spends stamina as fast as it can for `seconds`: jump, dive near the top, land in the slide that makes, jump out of it, again. Distance covered. */
export function spend(physics: Physics, stamina: "on" | "off", seconds = 10) {
  const { p, down, tap, step } = rig(physics, FLAT, stamina), z = p.pos.z; down.add("forward").add("sprint"); step(HZ); let t = 0;
  while (t < seconds) { tap("jump"); step(); t += DT; for (let n = 0; p.airborne && n < HZ; n++) { if (n === 12) tap("dive"); if (p.vel.y < 0 && p.pos.y + p.vel.y * 0.06 < 0.05) tap("jump"); step(); t += DT; } step(); t += DT; }
  return z - p.pos.z;
}

/** A plain jump, and a jump with dive pressed `after` seconds in. Peak height at the feet. */
export function dive(physics: Physics, after: number | null) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); tap("jump"); step();
  let t = DT, peak = 0, pressed = after === null; while (p.airborne && t < 3) { if (!pressed && t >= after!) { tap("dive"); pressed = true; } step(); t += DT; peak = Math.max(peak, p.pos.y); }
  return peak;
}

/** Sprint, hook a point 20 m ahead and 8 m up, reel for `reel` s, let go with jump, and see how far you fly before you land. */
export function sling(physics: Physics, reel = 0.5) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ);
  const z = p.pos.z; p.hook(new THREE.Vector3(0, 9.6, z - 20)); step(Math.round(reel * HZ)); p.pitch = 0.25; tap("jump"); step(); const off = p.speed, left = p.pos.z;
  let t = 0; while (p.airborne && t < 6) { step(); t += DT; }
  return { off, flown: left - p.pos.z, total: z - p.pos.z };
}

/** Slide, jump out of it, and tap sprint `after` s later: the slide-jump-shift. Speed a second on. */
export function shift(physics: Physics, after: number | null) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); tap("slide"); step(6); tap("jump"); step();
  if (after !== null) { step(Math.round(after * HZ)); tap("sprint"); } step(2); return p.speed;
}

/** Sprint down a slope `deg` degrees steep and slide. Speed after `seconds`. */
export function downhill(physics: Physics, deg: number, seconds = 2) {
  const world = floor((deg * Math.PI) / 180), { p, down, tap, step } = rig(physics, world);
  const top = world.cast(new THREE.Vector3(0, 400, -300), new THREE.Vector3(0, -1, 0), 500)!; p.place(top.point.clone().setY(top.point.y + 0.05), Math.PI * +(top.normal.z > 0), 0);
  down.add("forward").add("sprint"); step(30); const run = p.speed; tap("slide"); step(2); const start = p.speed; down.delete("sprint"); step(Math.round(seconds * HZ));
  return { run, start, end: p.speed, at: p.move.at };
}

/** Runs `step` until you touch down, at most `max` frames. True when you did. */
function land(p: Player, step: (n?: number) => void, max = HZ * 3) { for (let n = 0; p.airborne && n < max; n++) step(); return !p.airborne; }

/**
 * Phantom Forces' chain, on the rhythm read off the PF guide's key overlay: from a sprint, jump, press slide `slideAt` s later, let go of sprint `release` s after the jump,
 * press it again `shift` s after touching down (or never, with null), and run `run` s from there before the next jump. Average speed over the ground across `links` jumps.
 */
export function pfChain(physics: Physics, shift: number | null, { slideAt = 0.06, release = 0.35, run = 0.6, links = 6, hz = HZ } = {}) {
  const { p, down, tap, step } = rig(physics, FLAT, "on", hz), dt = 1 / hz; down.add("forward").add("sprint"); step(hz);
  const from = p.pos.clone(); let frames = 0; const go = () => { step(); frames++; };
  for (let i = 0; i < links; i++) {
    tap("jump"); go();
    for (let f = 1; p.airborne && f < hz * 3; f++) { if (f === Math.round(slideAt * hz)) tap("slide"); if (f === Math.round(release * hz)) down.delete("sprint"); go(); }
    const press = shift === null ? 0 : Math.round(shift * hz), end = press + Math.round(run * hz);
    for (let f = 0; f < end; f++) { if (f === press && shift !== null) { down.add("sprint"); tap("sprint"); } go(); }
    down.add("sprint");
  }
  return Math.hypot(p.pos.x - from.x, p.pos.z - from.z) / (frames * dt);
}

/** A wall 1 m thick at x 5 to 6, 300 m long, standing on the floor. */
const WALL = (() => { const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); k.slab("cobble", 5, 6, 0, 30, -150, 150); return new Collision(k.soup); })();

/**
 * Sprint along the wall, jump onto it, run on it `after` s, then press slide, dive, or let go of forward. With stamina "empty" it's all spent at the press. Speed at the press, on touchdown,
 * whether you were off the wall a step after the press and landed in a slide, and metres along the wall from the press to touchdown and to two seconds after the press, holding forward and sprint again once down.
 */
export function wallOff(physics: Physics, how: "slide" | "dive" | "let go", { after = 0.5, stamina = "on" as "on" | "off" | "empty" } = {}) {
  const { p, down, tap, step } = rig(physics, WALL, stamina === "off" ? "off" : "on"); p.place(new THREE.Vector3(4.48, 0, 150), 0, 0); down.add("forward").add("sprint").add("right"); step(HZ);
  tap("jump"); let n = 0; for (; p.move.at !== "wall" && n < HZ; n++) step(); if (p.move.at !== "wall") return null;
  step(Math.round(after * HZ)); if (p.move.at !== "wall") return null;
  if (stamina === "empty") p.stamina = 0;
  const press = p.speed, z = p.pos.z, events: string[] = []; p.onEvent = (e) => { events.push(e); }; down.delete("right"); if (how === "let go") down.delete("forward"); else tap(how);
  step(); const left = p.move.at !== "wall";
  let t = 1; for (; p.airborne && t < 3 * HZ; t++) step();
  const landed = p.speed, at = (p.move as Player["move"]).at, flat = p.prone, metres = z - p.pos.z, slid = events.includes("slide"); down.add("forward").add("sprint");
  step(Math.max(0, 2 * HZ - t)); return { press, left, landed, at, slid, flat, metres, second2: z - p.pos.z };
}

/**
 * Down a long wall: jump onto it from a sprint holding right, run on it `after` s, let go of right and press slide, land sliding, and jump again out of the slide back onto the wall, `links` times.
 * With no `wall` it's the same hops on open ground, slide pressed 0.2 s into each. Average m/s over the ground, as pfChain counts it, and how many wall runs there were.
 */
export function wallChain(physics: Physics, after = 0.5, links = 6, wall = true) {
  const { p, down, tap, step } = rig(physics, wall ? WALL : FLAT); p.place(new THREE.Vector3(4.48, 0, 150), 0, 0); down.add("forward").add("sprint").add("right"); step(HZ);
  const from = p.pos.clone(); let frames = 0, ran = 0; const go = () => { step(); frames++; };
  for (let i = 0; i < links; i++) {
    down.add("right"); tap("jump"); go();
    if (wall) { for (let f = 0; p.move.at !== "wall" && p.airborne && f < HZ; f++) go(); if (p.move.at === "wall") ran++; for (let f = 0; f < Math.round(after * HZ) && p.move.at === "wall"; f++) go(); }
    else for (let f = 0; f < Math.round(0.2 * HZ) && p.airborne; f++) go();
    if (wall) down.delete("right"); tap("slide"); for (let f = 0; p.airborne && f < 3 * HZ; f++) go(); go();
  }
  return { mps: Math.hypot(p.pos.x - from.x, p.pos.z - from.z) / (frames * DT), ran, stamina: p.stamina };
}

/** From a sprint, jump and press slide `at` s into the air, or never with null. How far you got along the ground by touchdown, and by a second after the jump. */
export function airSlide(physics: Physics, at: number | null) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); const z = p.pos.z; tap("jump"); let n = 0;
  for (; p.airborne || n === 0; n++) { if (at !== null && n === Math.round(at * HZ)) tap("slide"); step(); }
  const landed = z - p.pos.z; step(HZ - n); return { landed, second: z - p.pos.z };
}

/** From a sprint, jump and dive `dive` s in. If `back`, turn round just before the dive, still holding forward. Press sprint `shift` s after touching down, or never with null. How far you went along your first heading by touchdown, and a second after it. */
export function superJump(physics: Physics, shift: number | null, { dive = 0.17, back = false } = {}) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); const z = p.pos.z; tap("jump");
  step(Math.round(dive * HZ)); if (back) p.yaw += Math.PI; tap("dive"); land(p, step); const landed = z - p.pos.z;
  for (let f = 0; f < HZ; f++) { if (shift !== null && f === Math.round(shift * HZ)) tap("sprint"); step(); }
  return { landed, second: z - p.pos.z, speed: p.speed };
}

/**
 * Sprint, slide, and turn the view `deg` degrees: at once with `sweep` null, or at `sweep` degrees a second. Forward stays held and sprint is let go, so the slide lasts the whole turn; Current steers only with sprint held, so it keeps it.
 * How fast the slide's path turns in the tenth of a second after the snap (°/s), where it points 0.45 s on, and the speed lost then next to a slide that doesn't turn.
 */
export function slideTurn(physics: Physics, deg: number, sweep: number | null) {
  const go = (turn: number) => {
    const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); tap("slide"); step(2); if (physics === "core") down.delete("sprint");
    const at = () => (Math.atan2(-p.vel.x, -p.vel.z) * 180) / Math.PI, from = at(), end = (turn * Math.PI) / 180; let rate = 0;
    for (let f = 0; f < 0.45 * HZ; f++) {
      p.yaw = sweep === null ? end : Math.sign(end) * Math.min(Math.abs(end), (sweep * Math.PI / 180) * (f + 1) * DT); step();
      if (f + 1 === Math.round(0.1 * HZ)) rate = (at() - from) / 0.1;
    }
    return { rate, heading: at() - from, speed: p.speed, at: p.move.at };
  };
  const straight = go(0), turned = go(deg);
  return { rate: turned.rate, heading: turned.heading, lost: straight.speed - turned.speed, at: turned.at };
}

type Start = "walk" | "crouch" | "sprint" | "chain";
/** Get going one of these ways, heading -z. A chain is the Phantom Forces chain's first link, with sprint pressed as you touch down and held for a moment. */
function getGoing(physics: Physics, from: Start) {
  const r = rig(physics), { p, down, tap, step } = r;
  down.add("forward"); if (from === "sprint" || from === "chain") down.add("sprint"); if (from === "crouch") tap("slide"); step(HZ);
  if (from === "chain") { tap("jump"); step(); for (let f = 1; p.airborne && f < HZ * 3; f++) { if (f === 4) tap("slide"); if (f === 21) down.delete("sprint"); step(); } down.add("sprint"); tap("sprint"); step(6); }
  down.clear(); return r;
}
/** Get going, then keep holding the same keys and turn the view at `rate` radians/s for 3 s. The fastest you hold over the last 2 s, as a share of going straight. */
export function circle(physics: Physics, from: Start, rate: number) {
  const run = (turn: number) => {
    const { p, down, tap, step } = rig(physics); step(10); if (from === "crouch") { tap("slide"); step(); } down.add("forward"); if (from === "sprint") down.add("sprint"); step(HZ); let top = 0;
    for (let n = 0; n < 3 * HZ; n++) { p.yaw -= turn * DT; step(); if (n >= HZ) top = Math.max(top, p.speed); }
    return top;
  };
  return run(rate) / run(0);
}
/** Come down at `speed` m/s heading -z while holding `keys`, facing `deg` degrees right of the way you go and turning right at `rate` rad/s. Speed every tenth of a second for 1.5 s after touchdown. */
export function coastDown(physics: Physics, keys: Action[], { speed = 13, deg = 0, rate = 0 } = {}) {
  const { p, down, step } = rig(physics); step(10); p.place(new THREE.Vector3(0, 0.4, 150), (-deg * Math.PI) / 180, 0); p.vel.set(0, -2, -speed);
  for (const k of keys) down.add(k); let n = 0; for (; p.airborne && n < HZ; n++) { p.yaw -= rate * DT; step(); }
  const at: number[] = []; for (let f = 1; f <= 1.5 * HZ; f++) { p.yaw -= rate * DT; step(); if (f % (HZ / 10) === 0) at.push(p.speed); }
  return at;
}
/** From standing, hold forward and sprint: seconds to 95% of sprint. Then hold back instead: seconds until you're going back at 95% of what back settles at. */
export function snap(physics: Physics) {
  const { p, down, step } = rig(physics); down.add("forward").add("sprint"); let up = 0; step(); while (up < 3 && p.speed < 0.95 * SPRINT) { step(); up += DT; }
  step(HZ); down.delete("forward"); down.add("back"); const backAt = (() => { const r = rig(physics); r.down.add("back").add("sprint"); r.step(2 * HZ); return r.p.vel.z; })();
  let back = 0; while (back < 3 && p.vel.z < 0.95 * backAt) { step(); back += DT; }
  return { up, back };
}
/** Get going, then let go of everything or press back: seconds and metres until you stand still, or until you stop going forward when pressing back. */
export function stop(physics: Physics, from: Start, then: "let go" | "back") {
  const { p, down, step } = getGoing(physics, from), was = p.speed, z = p.pos.z; if (then === "back") down.add("back");
  let t = 0; while (t < 5 && (then === "back" ? -p.vel.z > 0.05 : p.speed > 0.05)) { step(); t += DT; }
  return { was, seconds: t, metres: z - p.pos.z };
}
/** Get going, then swing to the right strafe key, letting go of the rest. Speed after `seconds`, and how much of it still goes the old way. */
export function turn(physics: Physics, from: Start, seconds = 0.3) {
  const { p, down, step } = getGoing(physics, from), was = p.speed; down.add("right"); step(Math.round(seconds * HZ));
  return { was, left: p.speed, ahead: -p.vel.z };
}

/** Get going, let go, hold `keys` and slide. Where the slide heads just after (degrees right of the run, 180 is straight back), its speed then, and how far it goes before it ends, in all and along that heading. */
export function slideFrom(physics: Physics, from: Start, keys: Action[]) {
  const { p, down, tap, step } = getGoing(physics, from), was = p.pos.clone(); for (const k of keys) down.add(k); tap("slide"); step(2);
  const heading = (Math.atan2(p.vel.x, -p.vel.z) * 180) / Math.PI, speed = p.speed, d = p.vel.clone().setY(0).normalize(); let t = 0;
  while (p.move.at === "slide" && t < 5) { step(); t += DT; }
  const moved = p.pos.clone().sub(was).setY(0); return { heading, speed, seconds: t, metres: moved.length(), along: moved.dot(d) };
}

/** A floor with a box whose face lies along z = 0, facing +z, and a pole 0.15 m round standing at x = 20, z = 0. */
const BUMPS = (() => { const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); k.slab("cobble", -10, 10, 0, 3, -4, 0); k.cyl("cobble", 20, 0, 0, 0.15, 0.15, 3, 24); k.slab("cobble", 30, 39.5, 0, 3, -0.2, 0); k.slab("cobble", 40.5, 50, 0, 3, -0.2, 0); return new Collision(k.soup); })();
/**
 * Run or slide into something and see how much speed you keep. `angle` is degrees off head-on: 0 runs straight into it, 85 grazes it.
 * Into the box, the speed just after you touch it as a share of the speed just before. Past the pole, `angle` is how far off its middle you aim, as a share of a body and a pole's width.
 * Through a doorway a metre wide, `angle` is how many centimetres of the frame your body clips. Past the pole and through the door, the share is of the speed half a metre past it, against the same run with nothing there; none if you never get past.
 */
export function bump(physics: Physics, how: "sprint" | "slide", into: "box" | "pole" | "door", angle: number) {
  const go = (world: Collision) => {
    const { p, down, tap, step } = rig(physics, world), a = into === "box" ? (angle * Math.PI) / 180 : 0, dir = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
    const hit = into === "box" ? new THREE.Vector3(0, 0, 0.34) : into === "pole" ? new THREE.Vector3(20 + angle * 0.49, 0, 0) : new THREE.Vector3(40.5 - BODY_RADIUS + angle / 100, 0, 0), from = hit.clone().addScaledVector(dir, -14);
    p.place(from.setY(0.02), a, 0); down.add("forward").add("sprint"); const near = () => hit.clone().sub(p.pos).setY(0).dot(dir);
    while (near() > (how === "slide" ? 3 : 1.2)) step(); if (how === "slide") { tap("slide"); down.delete("sprint"); }
    for (let n = 0; n < 120; n++) { const was = p.speed, vz = p.vel.clone(); step(); if (into === "box" && Math.abs(p.vel.z) < Math.abs(vz.z) * 0.5) return { was, kept: p.speed / was, sliding: p.sliding }; if (into !== "box" && near() < -0.5) return { was, kept: p.speed, sliding: p.sliding }; }
    return { was: p.speed, kept: 0, sliding: p.sliding };
  };
  if (into === "box") return go(BUMPS);
  const past = go(BUMPS), open = go(FLAT); return { was: past.was, kept: past.kept / open.kept, sliding: past.sliding };
}

/** Sprint, slide holding `keys`, and turn the view `sweep` radians to the left over the slide's first `over` seconds. How far the slide turned left, in degrees, and its speed every tenth of a second until it ends. */
export function slideLook(physics: Physics, keys: Action[], sweep = 0, over = 0.3) {
  const { p, down, tap, step } = rig(physics); down.add("forward").add("sprint"); step(HZ); const heading = () => Math.atan2(-p.vel.x, -p.vel.z);
  tap("slide"); step(); down.clear(); for (const k of keys) down.add(k); const from = heading(), speeds: number[] = []; let turned = 0;
  for (let n = 0; p.sliding && n < 3 * HZ; n++) { if (n < over * HZ) p.yaw += sweep / (over * HZ); if (n % 6 === 0) speeds.push(p.speed); turned = heading() - from; step(); }
  return { turned: (Math.atan2(Math.sin(turned), Math.cos(turned)) * 180) / Math.PI, speeds };
}

if (import.meta.main) {
  const f = (n: number) => n.toFixed(1), both = ["current", "core"] as const;
  console.log("Flow legs. Speeds in m/s, heights and distances in metres.\n");
  for (const ph of both) { const s = slide(ph); console.log(`${ph.padEnd(7)} sprint ${f(s.run)}, slide starts ${f(s.start)}, lasts ${s.seconds.toFixed(2)} s over ${f(s.metres)} m`); }
  console.log("Slide turned with forward held: path turn rate °/s in the first 0.1 s, heading and speed lost 0.45 s on, snapped | swept at 200 °/s");
  for (const deg of [45, 90]) for (const ph of both) { const a = slideTurn(ph, deg, null), b = slideTurn(ph, deg, 200); console.log(`${deg}° ${ph.padEnd(7)} snap ${a.rate.toFixed(0)} °/s, ${a.heading.toFixed(0)}°, -${f(a.lost)} | sweep ${b.rate.toFixed(0)} °/s, ${b.heading.toFixed(0)}°, -${f(b.lost)}`); }
  const c = chain(6, undefined, undefined, undefined, "current"); console.log(`current hop.ts chain (sprint, jump, slide-push, land, sprint, again): best link ${f(Math.max(...c.links))}, ${f(c.metres / c.seconds)} average`);
  console.log("\nHopping for 8 s after a slide-jump: speed at each second, top, and average over the ground");
  for (const style of ["skilled", "sloppy", "strafe, no turning", "forward only"] as Style[]) for (const ph of both) {
    const h = hops(ph, style); console.log(`${style.padEnd(19)} ${ph.padEnd(7)} ${h.at.map(f).join(" ")}  top ${f(h.top)}  avg ${f(h.mean)}`);
  }
  { const h = hops("core", "skilled", 20); console.log(`skilled core, 20 s: top ${f(h.top)}, avg ${f(h.mean)}`); }
  console.log("\nSpeed gained over one sprint jump, by turn rate (rad/s)");
  for (const rate of [1, 1.5, 2, 2.5, 3, 3.5, 4]) console.log(`${rate.toFixed(1)}  ${both.map(ph => `${ph} ${carveHop(ph, rate).toFixed(2)}`).join("   ")}   core with forward ${carveHop("core", rate, true).toFixed(2)}`);
  for (const ph of both) console.log(`${ph.padEnd(7)} dive and slide hop for 10 s: stamina on ${f(spend(ph, "on"))} m, off ${f(spend(ph, "off"))} m`);
  console.log("\nDive in the air: peak height by when it's pressed (plain jump first)");
  for (const ph of both) console.log(`${ph.padEnd(7)} plain ${dive(ph, null).toFixed(2)} | ${[0.05, 0.1, 0.15, 0.2, 0.25, 0.3].map((t) => `${t}s ${dive(ph, t).toFixed(2)}`).join("  ")}`);
  console.log("\nGrapple sling (hook 20 m out, 8 m up, reel 0.5 s, let go with jump)");
  for (const ph of both) { const s = sling(ph); console.log(`${ph.padEnd(7)} leaves at ${f(s.off)}, flies ${f(s.flown)} m, ${f(s.total)} m from where it hooked`); }
  console.log("\nSlide, jump, tap sprint: speed just after");
  for (const ph of both) console.log(`${ph.padEnd(7)} no tap ${f(shift(ph, null))}, tap at 0.1 s ${f(shift(ph, 0.1))}`);
  console.log("\nPhantom Forces chain on the guide's rhythm (jump, slide, let go of sprint in the air, press it after touching down, run, again): average m/s");
  for (const hz of [60, 144]) for (const ph of both) console.log(`${String(hz).padStart(3)} Hz ${ph.padEnd(7)} on time ${f(pfChain(ph, 0, { hz }))}, late slide ${f(pfChain(ph, 0, { slideAt: 0.25, hz }))}, sprint pressed after ${[0.05, 0.1, 0.2, 0.4].map((t) => `${t * 1000} ms ${f(pfChain(ph, t, { hz }))}`).join(", ")}, never ${f(pfChain(ph, null, { hz }))}`);
  console.log("\nSprint jump, slide pressed in the air: metres by touchdown | a second after the jump");
  for (const ph of both) console.log(`${ph.padEnd(7)} never ${f(airSlide(ph, null).landed)} | ${[0.03, 0.1, 0.2, 0.3, 0.4].map((t) => { const a = airSlide(ph, t); return `${t}s ${f(a.landed)}|${f(a.second)}`; }).join("  ")}`);
  console.log("\nOff a wall run after 0.5 s: speed at the press → on touchdown (how you land), metres along the wall by touchdown | 2 s after the press");
  for (const ph of both) for (const how of ["let go", "slide", "dive"] as const) for (const st of ["on", "off", "empty"] as const) { const w = wallOff(ph, how, { stamina: st }); console.log(`${ph.padEnd(7)} ${how.padEnd(6)} stamina ${st.padEnd(3)} ${w ? `${f(w.press)} → ${f(w.landed)} (${w.flat ? "flat" : w.at}), ${f(w.metres)} | ${f(w.second2)} m` : "no wall run"}`); }
  for (const ph of both) console.log(`${ph.padEnd(7)} wall run, slide off, jump back on, 24 times: ${[0.2, 0.5, 1].map((t) => { const c = wallChain(ph, t, 24); return `${t} s on it ${f(c.mps)} m/s (${c.ran} runs)`; }).join(", ")}; same hops with no wall ${f(wallChain(ph, 0, 24, false).mps)}; PF chain ${f(pfChain(ph, 0, { links: 24 }))}`);
  console.log("\nSuper jump, then sprint on landing: metres a second after touchdown, speed then");
  for (const ph of both) console.log(`${ph.padEnd(7)} ${[null, 0, 0.1].map((t) => { const j = superJump(ph, t); return `${t === null ? "no press" : `${t * 1000} ms`} ${f(j.second - j.landed)} m at ${f(j.speed)}`; }).join("  ")}   backwards: ${f(superJump(ph, 0, { back: true }).landed)} m along the run by touchdown`);
  console.log("\nSlide down a slope, sprint let go: speed at the start and 2 s on");
  for (const deg of [5, 10, 20]) for (const ph of both) { const d = downhill(ph, deg); console.log(`${String(deg).padStart(2)}° ${ph.padEnd(7)} run ${f(d.run)}, slide ${f(d.start)} → ${f(d.end)} (${d.at})`); }
  console.log("\nOn the ground, turning the view while holding forward: the fastest you hold, as a share of going straight, by turn rate (rad/s)");
  for (const from of ["walk", "sprint", "crouch"] as const) for (const ph of both) console.log(`${from.padEnd(6)} ${ph.padEnd(7)} ${[2, 4, 6, 8, 10].map((r) => `${r} ${circle(ph, from, r).toFixed(3)}`).join("  ")}`);
  for (const ph of both) { const s = snap(ph); console.log(`${ph.padEnd(7)} standing to 95% sprint ${s.up.toFixed(3)} s, sprint to 95% going back ${s.back.toFixed(3)} s`); }
  console.log("\nStopping: speed you start from, then seconds and metres to a stop letting go of everything | pressing back; speed left 0.3 s into a hard turn to a strafe key");
  for (const from of ["walk", "crouch", "sprint", "chain"] as Start[]) for (const ph of both) {
    const g = stop(ph, from, "let go"), b = stop(ph, from, "back"), t = turn(ph, from);
    console.log(`${from.padEnd(6)} ${ph.padEnd(7)} from ${f(g.was)}: let go ${g.seconds.toFixed(2)} s ${g.metres.toFixed(2)} m | back ${b.seconds.toFixed(2)} s ${b.metres.toFixed(2)} m | turn keeps ${f(t.left)}, ${f(t.ahead)} of it still ahead`);
  }
  console.log("\nSlide with keys held, from a sprint or a chain: heading (° right of the run), speed just after, seconds and metres to the end of the slide");
  for (const from of ["sprint", "chain"] as Start[]) for (const keys of [[], ["forward"], ["right"], ["back"]] as Action[][]) for (const ph of both) {
    const s = slideFrom(ph, from, keys); console.log(`${from.padEnd(6)} ${(keys[0] ?? "no keys").padEnd(7)} ${ph.padEnd(7)} ${s.heading.toFixed(0).padStart(4)}°  ${f(s.speed)}  ${s.seconds.toFixed(2)} s  ${f(s.metres)} m`);
  }
  console.log("\nBumping into things: share of speed kept, into a box at degrees off head-on, and past a round pole aimed off its middle by a share of its width");
  for (const how of ["sprint", "slide"] as const) for (const ph of both) console.log(`${how.padEnd(6)} ${ph.padEnd(7)} box ${[0, 30, 60, 85].map((a) => `${a}° ${bump(ph, how, "box", a).kept.toFixed(2)}`).join("  ")} | pole ${[0, 0.5, 0.9].map((b) => `${b} ${bump(ph, how, "pole", b).kept.toFixed(2)}`).join("  ")} | door ${[2, 5, 10].map((cm) => `${cm} cm ${bump(ph, how, "door", cm).kept.toFixed(2)}`).join("  ")}`);
  if (!process.argv.includes("--quick")) {
    console.log("\nWall to wall: share of 256 jittered tries that climb 8 m, straight | turning");
    for (const gap of [2, 2.5, 3, 3.5, 4]) console.log(`${gap.toFixed(1)} m  ${both.map((ph) => `${ph} ${(100 * measureClimb(gap, "straight", ph).rate).toFixed(0)}% | ${(100 * measureClimb(gap, "turning", ph).rate).toFixed(0)}%`).join("   ")}`);
  }
  process.exit(0);
}
