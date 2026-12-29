/**
 * The movement rules: one small set of rules for the ground, a slide and the air, so the moves come out of how they meet instead of a rule each.
 * - The ground grips at running speed and lets faster movement coast while you hold the way you're going. Your legs only push you up to running speed, so turning as you run never gains. Let go or push back and it grips you to a stop. Sliding trades grip for momentum. A slope can carry a slide as fast as normal slide speed, but only the way your keys point down it, and it slows one going up it.
 * - The air only adds speed along your input and up to a cap, so turning through a strafe builds speed.
 * - A slide starts you at slide speed wherever you press it, the air included, so the sooner in a jump the further it carries. Pressed in the air it also tucks you for a low landing, which redirects some of the fall along the ground, with less room to gain as you approach the cap.
 * - A slide turns toward the way you're holding at a fixed rate and skids while it lags behind, so snapping round costs more speed than sweeping round.
 * - A slide rubs harder than running coasts, so standing up out of one sooner keeps more speed. Sprint or jump stands you up, so a slide never goes straight into the air: the next press jumps.
 * - Each stance has its own grip. Lying flat grips hardest, so a dive puts you down and stops you, and only a slide turns a fall into speed. A dive in the air turns your speed the way you're holding.
 * Player moves by them. `bun tools/core.ts` measures them.
 */
import type * as THREE from "three";

/** How hard the ground slows you, per second, and the speed under which it stops you as fast as from this. */
const RUB = 7, STOP = 2.5;
const LATERAL_GRIP = 6;
/** Speed lost per second when coasting above sprint speed, holding the way you're going. */
const COAST_DRAG = 2.8;
/** How many times harder than on your feet the ground holds you when you lie flat. */
export const PRONE_GRIP = 6;
/** How fast you get up to speed on the ground, as multiples of that speed per second. */
export const ACCEL = 12;
/** What a slide loses each second on the flat, in m/s. */
export const SLIDE_RUB = 7.5;
/** A slide's opening speed and the ceiling for redirecting a fall into it, in m/s. */
export const SLIDE_START = 11.7, LAND_TOP = 13.5;
/** How quickly the redirected impact fills the available speed, per m/s of fall. */
const LAND_TRANSFER = 0.14;
/** How fast a slide's path turns toward the way you're holding, in rad/s. A slide skids while its path and that way part, losing this share of its speed per second when fully sideways. */
export const SLIDE_TURN = 4, SLIDE_SKID = 1.2;
/** Air acceleration redirects you quickly. The cap along the input limits the speed that redirection can add. */
export const AIR = 54, AIR_CAP = 0.82, AIR_TOP = 13.95;

/** Speed above `run` coasts while you hold the way you're going, and drags harder the further your keys turn from it. Let go or push back and it all gets normal grip, which stops you. Grip also pulls you across onto the way you're holding. `grip` scales all of it for a stance that holds you harder. */
export function rub(vel: THREE.Vector3, wish: THREE.Vector3, run: number, dt: number, grip = 1) {
  const speed = Math.hypot(vel.x, vel.z);
  if (speed < 1e-4) return;
  const along = (vel.x * wish.x + vel.z * wish.z) / speed, drop = (COAST_DRAG * grip) / along;
  const coast = along > 0 ? Math.min(dt, Math.max(0, speed - run) / drop) : 0;
  const s = speed - (coast > 0 ? drop * coast : 0);
  const k = Math.max(0, s - Math.max(s, STOP) * RUB * grip * (dt - coast)) / speed;
  vel.x *= k;
  vel.z *= k;
  const cross = vel.x * wish.z - vel.z * wish.x;
  const pull = cross * (1 - Math.exp(-LATERAL_GRIP * dt));
  vel.x -= wish.z * pull;
  vel.z += wish.x * pull;
}

/** Redirects a harder landing into more speed, tapering at the slide's landing ceiling. */
export function carryLanding(speed: number, fall: number, top: number) {
  const share = -Math.expm1(-fall * LAND_TRANSFER);
  return speed + Math.max(0, top - speed) * share;
}

/** Takes speed off in a straight line, `drop` m/s each second. */
export function drag(vel: THREE.Vector3, drop: number, dt: number) {
  const s = Math.hypot(vel.x, vel.z); if (s < 1e-4) return;
  const k = Math.max(0, s - drop * dt) / s; vel.x *= k; vel.z *= k;
}
/** Adds up to `accel * dt` along `wish` (a unit vector or zero), but only while speed along it is under `cap`. Never takes speed over `top` that wasn't already there. */
export function accelerate(vel: THREE.Vector3, wish: THREE.Vector3, cap: number, accel: number, top: number, dt: number) {
  if (wish.lengthSq() === 0) return;
  const was = Math.hypot(vel.x, vel.z), add = cap - (vel.x * wish.x + vel.z * wish.z); if (add <= 0) return;
  const a = Math.min(add, accel * dt); vel.x += wish.x * a; vel.z += wish.z * a;
  const s = Math.hypot(vel.x, vel.z), most = Math.max(was, top); if (s > most) { vel.x *= most / s; vel.z *= most / s; }
}
/** Turns the path toward `wish` (a unit vector or zero) by up to `turn * dt` radians, and rubs off speed for as long as the path is across it: `skid` per second at fully sideways. */
export function steer(vel: THREE.Vector3, wish: THREE.Vector3, turn: number, skid: number, dt: number) {
  if (wish.lengthSq() === 0 || Math.hypot(vel.x, vel.z) < 1e-4) return;
  const a = Math.atan2(vel.x * wish.z - vel.z * wish.x, vel.x * wish.x + vel.z * wish.z), r = Math.max(-turn * dt, Math.min(turn * dt, a)), x = vel.x;
  const k = Math.exp(-skid * Math.sin(Math.min(Math.abs(a), Math.PI / 2)) * dt);
  vel.x = (x * Math.cos(r) - vel.z * Math.sin(r)) * k; vel.z = (x * Math.sin(r) + vel.z * Math.cos(r)) * k;
}
