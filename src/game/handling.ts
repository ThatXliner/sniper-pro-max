import * as THREE from "three";
import type { Rifle, Style } from "./config";
import type { Act } from "./manner";
import { SWIG } from "./melee";
import { BREAK, POD, POUR, ROCKET, SHUT, SPUD } from "./reload";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Up between `a` and `b`, down again between `c` and `d`. */
const bump = (a: number, b: number, c: number, d: number, x: number) => S(a, b, x) * (1 - S(c, d, x));
/** Where a hand is when it's off its usual place: on the gun, on the body, or on its way between the two. */
export interface Hand { /** how far it has left */ off: number; /** a spot on the gun, in its own space */ gun: THREE.Vector3; /** 0 at that spot, 1 at `body` */ away: number; /** from its own shoulder, as the chest sees it */ body: THREE.Vector3 }
/** What a job does to the pose. The gun's place is from the right shoulder, as the chest sees it. */
export interface Job { /** how much of the gun's usual place it gives up */ move: number; at: THREE.Vector3; dir: THREE.Vector3; /** which way a blade's length runs, upright to the body, for as much as `move` */ up: THREE.Vector3; /** radians the gun leans over, clockwise as its owner sees it */ roll: number; /** radians the chest turns, to the left */ twist: number; /** the hips, which start a blow and have the chest follow */ hips: number; /** -1 to 1: weight back on the heel for a blow, or thrown forward into it */ drive: number; /** radians the head tips back, to drink */ tip: number; /** radians whatever the left hand holds is tipped back to the mouth */ sup: number; /** what a bottle is held by: 0 its neck, 1 its body */ body: number; left: Hand; right: Hand; load: Load }
/** Something a silly gun's reload puts in the left fist. */
export type Prop = "potato" | "spray" | "pod" | "rocket" | "lighter" | "tube";
/** A silly gun's reload, besides the hands: what the left fist has (and while it has something, `left` says where the middle of the fist goes, not the wrist), radians that's tipped over about the gun's length,
 * whether it's pouring, spraying or alight, radians a hopper's lid is open, and whether what the gun fires is in it. */
export interface Load { prop: Prop | null; lean: number; flow: boolean; lid: number; fed: boolean }
const hand = (): Hand => ({ off: 0, gun: V(), away: 0, body: V() });
export const job = (): Job => ({ move: 0, at: V(), dir: V(0, 0, -1), up: V(0, 1, 0), roll: 0, twist: 0, hips: 0, drive: 0, tip: 0, sup: 0, body: 0, left: hand(), right: hand(), load: { prop: null, lean: 0, flow: false, lid: 0, fed: true } });

/** Works out where hands and gun are, `t` of the way through something. `long` is false for a pistol, `feed` is where what a gun fires goes in, in its own space, and `out` is written over. */
export function work(out: Job, act: Act, t: number, n: number, long: boolean, muzzle: THREE.Vector3, butt: number, g?: Rifle, feed = muzzle): Job {
  const { left: L, right: R, at, dir, load } = out; out.move = out.roll = out.twist = out.hips = out.drive = out.tip = out.sup = out.body = L.off = L.away = R.off = R.away = load.lean = load.lid = 0; out.up.set(0, 1, 0); load.prop = null; load.flow = false; load.fed = true;
  switch (act) {
    case "bolt": {
      if (g?.action === "pump") { L.off = bump(0, 0.12, 0.8, 1, t); L.gun.set(-0.035, -0.02, -0.3 + 0.13 * bump(0.12, 0.38, 0.48, 0.78, t)); out.roll = 0.12 * bump(0, 0.2, 0.7, 1, t); break; }
      R.off = bump(0, 0.2, 0.82, 1, t); if (g?.action === "lever") { const down = bump(0.12, 0.4, 0.5, 0.82, t); R.gun.set(0.02, -0.06 - 0.12 * down, 0.12 - 0.1 * down); break; }
      out.roll = 0.28 * bump(0, 0.25, 0.75, 1, t); R.gun.set(0.06, 0.035 + 0.035 * bump(0.18, 0.3, 0.72, 0.82, t), 0.02 + 0.13 * bump(0.28, 0.45, 0.54, 0.72, t)); break;
    }
    case "sip": {
      // up in front of the chest, a jolt as it cracks, then tipped back to the mouth with the head until it's empty, and down again: the beats of the one you see in your own hand
      const crack = Math.sin(Math.PI * S(0.22, 0.34, t)), back = S(0.34, 0.52, t) * (1 - S(0.86, 1, t)); L.off = L.away = bump(0, 0.18, 0.9, 1, t);
      L.body.set(0.13 + 0.04 * back, -0.22 + 0.31 * back + 0.02 * crack, -0.3 + 0.07 * back); out.sup = 1.9 * back - 0.15 * crack; out.tip = 0.6 * back; break;
    }
    case "reload": {
      if (g?.blade?.breaks) { swig(out, t); break; }
      out.move = bump(0, 0.1, 0.88, 1, t); if (g?.flint) { muzzleLoad(out, t, muzzle, butt); break; }
      if (g?.throws) { SILLY[g.throws.what](out, t, feed); break; }
      if (g?.bead) { bbs(out, t, feed); break; }
      if (g?.action === "single") {
        // nothing to change: a round goes in by hand at the breech
        const u = bump(0.05, 0.18, 0.86, 0.98, t); at.set(-0.12, -0.2, -0.26); dir.set(-0.3, 0.12, -0.94).normalize(); out.roll = 0.35; const h = R;
        // a bolt is thrown on the way there, and shoved shut on the way back
        if (g?.turnbolt) { h.off = bump(0.03, 0.1, 0.86, 0.96, t); h.away = bump(0.17, 0.26, 0.29, 0.4, t); h.body.set(0.03, -0.5, 0.02); h.gun.set(0.06, 0.045, 0.07 + 0.12 * bump(0.11, 0.155, 0.7, SHUT + 0.015, t)); h.gun.lerp(PORT, bump(0.2, 0.28, 0.52, 0.64, t)); break; }
        h.off = u; h.away = bump(0.1, 0.24, 0.32, 0.52, t); h.gun.set(0.03, 0.06, 0.02); h.body.set(0.03, -0.5, 0.02); break;
      }
      at.set(-0.13, long ? -0.17 : -0.2, long ? -0.24 : -0.38); dir.set(-0.42, 0.34, -0.84).normalize(); out.roll = 0.4 * bump(0.05, 0.2, 0.72, 0.9, t); const shells = g?.action === "pump" || g?.action === "lever" || g?.action === "break";
      if (shells) { const u = Math.min(0.999, Math.max(0, (t - 0.08) / 0.78)) * (g?.action === "break" ? BREAK.in.length : 3), k = u % 1; L.off = bump(0.02, 0.12, 0.88, 0.98, t); L.away = bump(0, 0.3, 0.42, 0.75, k); L.gun.set(0, -0.06, -0.1 - 0.05 * bump(0.75, 0.88, 0.9, 1, k)); L.body.set(0.03, -0.48, -0.04); break; }
      L.off = bump(0.04, 0.17, 0.8, 0.94, t); L.away = bump(0.24, 0.36, 0.44, 0.6, t); L.gun.set(-0.012, long ? -0.13 : -0.12, long ? -0.13 : 0.05).y -= 0.1 * bump(0.18, 0.27, 0.56, 0.68, t); L.body.set(0.02, -0.5, -0.02);
      if (long) { R.off = bump(0.72, 0.8, 0.92, 0.99, t); R.gun.set(0.055, 0.05, 0.0 + 0.1 * bump(0.8, 0.85, 0.87, 0.91, t)); } break;
    }
    case "draw": out.move = 1 - S(0.1, 0.85, t); at.set(0, -0.48, -0.12); dir.set(-0.35, -0.85, -0.4).normalize(); break;
    case "cook": out.move = 0.7; at.set(-0.02, -0.34, -0.2); dir.set(-0.2, -0.2, -0.96).normalize(); L.off = L.away = 1; L.body.set(-0.06, -0.06, -0.2); out.twist = 0.25; break;
    case "throw": {
      // wound up behind the ear, then the hips and chest pull it through
      const back = 1 - S(0.2, 0.46, t), past = S(0.42, 0.72, t); out.move = 0.7 * (1 - S(0.75, 1, t)); at.set(-0.02, -0.34, -0.2); dir.set(-0.2, -0.2, -0.96).normalize(); L.off = 1 - S(0.72, 1, t); L.away = 1; L.body.set(-0.1 * back + 0.16 * past, 0.2 - 0.34 * past, 0.16 * back - 0.46 * (1 - back)); out.twist = (0.55 * S(0, 0.18, t) * back - 0.4 * (1 - back)) * (1 - S(0.7, 1, t)); break;
    }
    case "swing": {
      const style = g?.blade?.style;
      if (style === "bat" || style === "stick" || style === "bottle") { /* wound up behind the shoulder and swept across level */ const wind = bump(0, 0.22, 0.24, 0.46, t), cut = S(0.22, 0.52, t) * (1 - S(0.62, 1, t)); out.move = bump(0, 0.12, 0.7, 1, t); at.set(-0.06 + 0.2 * wind - 0.3 * cut, -0.14 + 0.06 * wind, -0.34 + 0.1 * wind - 0.14 * cut); dir.set(0.6 * wind - 0.8 * cut, 0.5 - 0.35 * cut, -0.6 - 0.3 * cut).normalize(); out.roll = 0.5 * wind - 1.1 * cut; out.twist = 0.7 * wind * -1 + 0.9 * cut; break; }
      if (style === "hammer") { /* up over the head, then brought down */ const wind = bump(0, 0.22, 0.24, 0.42, t), cut = S(0.22, 0.46, t) * (1 - S(0.6, 1, t)); out.move = bump(0, 0.12, 0.7, 1, t); at.set(-0.08, -0.04 + 0.3 * wind - 0.26 * cut, -0.28 + 0.06 * wind - 0.12 * cut); dir.set(-0.1, 0.9 * wind + 0.2 * (1 - wind) - 1.1 * cut, -0.5 - 0.5 * cut).normalize(); out.twist = 0.2 * wind; break; }
      const way = n % 2 ? -1 : 1, wind = bump(0, 0.18, 0.2, 0.42, t), cut = S(0.2, 0.46, t) * (1 - S(0.6, 1, t)); out.move = bump(0, 0.12, 0.62, 1, t); at.set(-0.06 + 0.26 * wind * way - 0.34 * cut * way, -0.1 + 0.16 * wind - 0.14 * cut, -0.3 + 0.14 * wind - 0.24 * cut); dir.set(-0.7 * cut * way + 0.5 * wind * way, 0.25, -0.8).normalize(); out.roll = -0.9 * way * cut; out.twist = (0.55 * cut - 0.4 * wind) * way; break;
    }
    case "lunge": { const back = bump(0, 0.2, 0.22, 0.4, t), jab = bump(0.2, 0.42, 0.55, 1, t); out.move = bump(0, 0.15, 0.7, 1, t); at.set(-0.12, -0.16, -0.25 + 0.12 * back - 0.3 * jab); dir.set(-0.1, 0.04, -1).normalize(); out.twist = 0.4 * jab - 0.2 * back; break; }
  }
  if (act === "swing" || act === "lunge" || act === "throw") lead(out, act, t, n, g?.blade?.style); return out;
}
/** How far ahead of the chest the hips are in a blow, as a share of it. The blade keeps its own time: what hurts, and when, isn't up to the body. */
const LEAD = 0.09;
/** Winds the hips up and throws them into a blow ahead of the chest and arm, with the weight going from the back foot to the front. */
function lead(out: Job, act: "swing" | "lunge" | "throw", t: number, n: number, style?: Style) {
  const u = t + LEAD * (1 - S(0.6, 1, t)), way = act !== "swing" || style === "bat" || style === "stick" || style === "bottle" || n % 2 === 0 ? 1 : -1, wind = act === "throw" ? S(0, 0.18, t) * (1 - S(0.2, 0.46, u)) : bump(0, 0.16, 0.22, 0.4, u) * S(0, 0.06, t), go = act === "throw" ? S(0.2, 0.46, u) * (1 - S(0.7, 1, t)) : S(0.2, 0.44, u) * (1 - S(0.6, 1, t)), most = act === "throw" ? -0.45 : style === "hammer" ? 0.12 : style === "bat" ? 0.6 : 0.42;
  out.hips = most * way * (go - 0.7 * wind); out.drive = go - 0.6 * wind;
}
/** A bottle that went to pieces, by the beats of the one you see in your own hand (`SWIG`): the neck cocked back by the ear and flung out to the right, the hand down to the hip for a fresh one,
 * up in front by its body, tipped up to the mouth with the head back for the swallows, down again and flipped end over end to be caught by the neck. `up` is turned `a` radians forward from upright. */
function swig(out: Job, t: number) {
  const { at, up, dir } = out, { wind: w, toss, reach, rise, tip: tp, untip, flip } = SWIG, k = (a: number, b: number) => S(a, b, t), pose = (x: number, y: number, z: number, a: number, u: number) => { if (u <= 0) return; at.lerp(V2.set(x, y, z), u); A = A + (a - A) * u; };
  let A = 0.3; at.set(0.04, -0.1, -0.2); out.move = bump(0, 0.03, 0.97, 1, t);
  pose(0.06, 0.16, 0.12, -0.9, k(w[0], w[1]));
  pose(0.32, 0.04, -0.3, 0.9, k(w[1], toss + 0.01));
  pose(0.02, -0.56, 0.06, 2.6, k(reach[0], reach[1]));
  pose(-0.1, -0.12, -0.3, Math.PI, k(rise[0], rise[1]));
  // its mouth at the lips, and a little more of it goes up with each swallow
  const sw = 0.85 - 0.2 * k(tp[1], untip[0]); pose(LIPS.x, LIPS.y + MOUTH * Math.cos(sw), LIPS.z - MOUTH * Math.sin(sw), sw, k(tp[0], tp[1]));
  pose(-0.06, -0.1, -0.32, Math.PI, k(untip[0], untip[1] + 0.02));
  // the hand lets go for the flip and waits under it
  const spin = k(flip[0], flip[1] - 0.02), R = out.right; R.off = R.away = bump(flip[0], flip[0] + 0.03, flip[1] - 0.03, flip[1], t); R.body.set(at.x, at.y - 0.07, at.z + 0.02); A -= 3 * Math.PI * spin; at.y += 0.12 * Math.sin(Math.PI * spin);
  pose(0.04, -0.1, -0.2, 0.3 - 2 * Math.PI, k(SWIG.catch, 1));
  up.set(0, Math.cos(A), -Math.sin(A)); dir.set(0, -Math.sin(A), -Math.cos(A)); out.tip = 0.7 * k(tp[0], tp[1]) * (1 - k(untip[0], untip[1])); out.body = k(SWIG.swap, rise[0]) * (1 - k(SWIG.catch - 0.06, SWIG.catch));
}
const V2 = V(), LIPS = V(-0.19, 0.2, -0.05);
/** Metres up a bottle from where its neck is held to where its body is, and from there to its mouth. */
export const BELLY = 0.09, MOUTH = BELLY + 0.05;
/** A musket, by the book: prime the pan, stand it on its butt, ram the ball home, bring it up and cock it. It keeps the same time as the hands you see on your own (`drill.ts`). */
function muzzleLoad(out: Job, t: number, muzzle: THREE.Vector3, butt: number) {
  const { left: L, right: R, at, dir } = out, up = bump(0.26, 0.33, 0.85, 0.9, t), bite = bump(0.02, 0.06, 0.11, 0.15, t); at.set(-0.12, -0.2, -0.24).lerp(STOOD.set(-0.22, butt - 1.36, -0.4), up); dir.set(-0.4, 0.12, -0.9).lerp(UP, up).normalize(); out.roll = 0.35 * (1 - up);
  L.off = up; L.gun.set(-0.03, 0.02, muzzle.z * 0.45); const ram = bump(0.44, 0.5, 0.52, 0.55, t) + bump(0.56, 0.6, 0.61, 0.64, t) + bump(0.72, 0.77, 0.79, 0.84, t); R.off = bump(0, 0.05, 0.92, 0.97, t); R.away = bite; R.body.set(-0.12, 0.08, -0.2);
  R.gun.set(0.05, 0.09, -0.04).lerp(PIPE.set(0.02, 0.05, muzzle.z + 0.12 - 0.3 * ram), up);
}
const PORT = V(0.035, 0.07, -0.02), UP = V(-0.06, 1, 0.06), STOOD = V(), PIPE = V();
/** Where the left fist takes hold of what goes in a silly gun, from where that sits loaded, in the gun's own space: in front of a potato to shove it, round a firework's head, round a pod above its mouth, and partway up a cardboard tube from its spout. */
export const GRIP = { potato: V(0, 0, -0.06), rocket: V(0, 0.014, -0.14), pod: V(0, 0.1, 0), tube: V(0.4, 0.75, 0.35).setLength(0.07) };
/** A pocket at the left hip, from the shoulder: where whatever's put in a silly gun comes from. */
const HIP = V(-0.08, -0.46, -0.1);
/** The potato cannon, by `SPUD`: stood up in front by its barrel, while a potato is fetched from the hip and shoved down it; let down again while the hairspray comes out and the back end gets a squirt. */
function potato(out: Job, t: number, feed: THREE.Vector3) {
  const { left: L, right: R, at, dir, load } = out, { take, up, push, go, spray } = SPUD, shove = S(push[0], push[1], t), down = S(go[0], spray[0] + 0.03, t); at.set(0.054, -0.84, 0.13).lerp(LOW.set(-0.06, -0.38, -0.42), down); dir.set(-0.35, 0.8, -0.5).normalize().lerp(DOWN, down).normalize();
  R.off = out.move * (1 - down); R.gun.set(0.055, 0.04, -0.5);
  L.off = bump(take[0] - 0.01, 0.1, 0.86, 0.97, t); L.away = bump(take[0] - 0.01, 0.09, up[0] + 0.02, up[1], t) + bump(go[0], go[0] + 0.06, go[0] + 0.07, spray[1], t) + S(spray[2], spray[2] + 0.07, t); L.body.copy(HIP);
  if (t < go[0] + 0.065) L.gun.copy(feed).add(GRIP.potato).z -= 0.11 * (1 - shove); else L.gun.copy(BACK); L.gun.y += 0.003 * Math.sin(t * 90) * bump(spray[1], spray[1] + 0.01, spray[2] - 0.01, spray[2], t);
  load.prop = t > 0.09 && t < push[1] ? "potato" : t > go[0] + 0.06 && t < spray[2] + 0.07 ? "spray" : null; load.flow = t > spray[1] && t < spray[2]; load.fed = t >= push[1];
}
/** Where the fist with the hairspray goes, at the potato cannon's back end, in its own space, and how the gun's held for it. */
const BACK = V(-0.11, 0.08, 0.18), LOW = V(), DOWN = V(0.1, -0.45, -0.89).normalize();
/** The firework, by `ROCKET`: held up in front while one is fetched from the hip and slid into the bottle, then a lighter from the same pocket to its fuse. */
function firework(out: Job, t: number, feed: THREE.Vector3) {
  const { left: L, at, dir, load } = out, { take, up, push, go, light } = ROCKET, shove = S(push[0], push[1], t), level = S(go[0], light[1], t); at.set(-0.18, -0.38, -0.24).lerp(NEAR, level); dir.set(-0.25, 0.78, -0.55).lerp(LEVEL, level).normalize();
  L.off = bump(take[0] - 0.01, 0.1, 0.86, 0.97, t); L.away = bump(take[0] - 0.01, 0.09, up[0] + 0.02, up[1], t) + bump(go[0], go[0] + 0.05, go[0] + 0.06, light[1], t) + S(light[2], light[2] + 0.06, t); L.body.copy(HIP);
  if (t < go[0] + 0.055) L.gun.copy(feed).add(GRIP.rocket).z -= 0.17 * (1 - shove); else L.gun.copy(feed).add(LIT);
  load.prop = t > 0.09 && t < push[1] ? "rocket" : t > go[0] + 0.05 && t < light[2] + 0.06 ? "lighter" : null; load.flow = t > light[1] - 0.02 && t < light[2]; load.fed = t >= push[1];
}
/** Metres from the middle of a fist holding a lighter up to its flame, and where that fist goes to light a firework, from where the firework sits. The gun's brought level for it, so its up is up. */
export const FLAME = 0.085;
const LIT = V(-0.04, -FLAME, -0.01), LEVEL = V(-0.25, 0.2, -0.95), NEAR = V(-0.22, -0.34, -0.12);
/** The paintball gun, by `POD`: held low in front with the hopper up, the lid flipped open, a pod fetched from the hip and tipped up over the hopper till it's empty, and the lid shut on it. */
function paint(out: Job, t: number, feed: THREE.Vector3) {
  const { left: L, at, dir, load } = out, { lid, take, pour, go } = POD, up = S(pour[0], pour[1], t) * (1 - S(pour[2], pour[3], t)); at.set(-0.12, -0.32, -0.3); dir.set(-0.5, 0.12, -0.86).normalize();
  load.lid = POD.open * bump(lid[0], lid[1], lid[2], lid[3], t); L.off = bump(take[0] - 0.01, 0.09, go[0] + 0.02, go[1] + 0.02, t); L.away = bump(take[0] - 0.01, 0.08, 0.1, pour[1] - 0.03, t) + S(pour[3] - 0.06, go[0] + 0.01, t); L.body.copy(HIP);
  L.gun.copy(feed).add(GRIP.pod).y += LIFT + 0.004 * Math.sin(t * 70) * up; load.lean = 0.9 * (1 - up);
  load.prop = t > 0.09 && t < go[0] + 0.015 ? "pod" : null; load.flow = up > 0.9;
}
/** How far over what it's poured into a pod or tube is held, so what runs out can be seen going in. */
const LIFT = 0.04;
/** The BB gun, by `POUR`: held up in front while a cardboard tube comes from the hip, held over the little door till it's run dry, and put back. */
function bbs(out: Job, t: number, feed: THREE.Vector3) {
  const { left: L, at, dir, load } = out; at.set(-0.1, -0.38, -0.2); dir.set(-0.45, 0.45, -0.75).normalize();
  L.off = bump(0, 0.02, 0.9, 0.98, t); L.away = bump(0, 0.03, 0.045, POUR[0], t) + S(POUR[1], POUR[1] + 0.04, t); L.body.copy(HIP);
  L.gun.copy(GRIP.tube).setLength(GRIP.tube.length() + LIFT).add(feed).y += 0.0015 * Math.sin(t * 600);
  load.prop = t > 0.03 && t < POUR[1] + 0.035 ? "tube" : null; load.flow = t > POUR[0] && t < POUR[1];
}
const SILLY = { potato, firework, paint };
