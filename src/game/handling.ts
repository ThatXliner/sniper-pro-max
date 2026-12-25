import * as THREE from "three";
import type { Rifle } from "./config";
import type { Act } from "./manner";
import { SWIG } from "./melee";
import { BREAK, SHUT } from "./reload";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Up between `a` and `b`, down again between `c` and `d`. */
const bump = (a: number, b: number, c: number, d: number, x: number) => S(a, b, x) * (1 - S(c, d, x));
/** Where a hand is when it's off its usual place: on the gun, on the body, or on its way between the two. */
export interface Hand { /** how far it has left */ off: number; /** a spot on the gun, in its own space */ gun: THREE.Vector3; /** 0 at that spot, 1 at `body` */ away: number; /** from its own shoulder, as the chest sees it */ body: THREE.Vector3 }
/** What a job does to the pose. The gun's place is from the right shoulder, as the chest sees it. */
export interface Job { /** how much of the gun's usual place it gives up */ move: number; at: THREE.Vector3; dir: THREE.Vector3; /** which way a blade's length runs, upright to the body, for as much as `move` */ up: THREE.Vector3; /** radians the gun leans over, clockwise as its owner sees it */ roll: number; /** radians the chest turns, to the left */ twist: number; /** radians the head tips back, to drink */ tip: number; /** radians whatever the left hand holds is tipped back to the mouth */ sup: number; /** what a bottle is held by: 0 its neck, 1 its body */ body: number; left: Hand; right: Hand }
const hand = (): Hand => ({ off: 0, gun: V(), away: 0, body: V() });
export const job = (): Job => ({ move: 0, at: V(), dir: V(0, 0, -1), up: V(0, 1, 0), roll: 0, twist: 0, tip: 0, sup: 0, body: 0, left: hand(), right: hand() });

/** Works out where hands and gun are, `t` of the way through something. `long` is false for a pistol, `out` is written over. */
export function work(out: Job, act: Act, t: number, n: number, long: boolean, muzzle: THREE.Vector3, butt: number, g?: Rifle): Job {
  const { left: L, right: R, at, dir } = out; out.move = out.roll = out.twist = out.tip = out.sup = out.body = L.off = L.away = R.off = R.away = 0; out.up.set(0, 1, 0);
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
      if (g?.throws || g?.action === "single") {
        // nothing to change: whatever it fires goes in by hand, down the front or in at the breech
        const front = !!g.throws, u = bump(0.05, 0.18, 0.86, 0.98, t); at.set(-0.12, front ? -0.42 : -0.2, -0.26); dir.set(-0.3, front ? 0.85 : 0.12, front ? -0.45 : -0.94).normalize(); out.roll = front ? 0 : 0.35; const h = front ? L : R;
        // a bolt is thrown on the way there, and shoved shut on the way back
        if (g?.turnbolt) { h.off = bump(0.03, 0.1, 0.86, 0.96, t); h.away = bump(0.17, 0.26, 0.29, 0.4, t); h.body.set(0.03, -0.5, 0.02); h.gun.set(0.06, 0.045, 0.07 + 0.12 * bump(0.11, 0.155, 0.7, SHUT + 0.015, t)); h.gun.lerp(PORT, bump(0.2, 0.28, 0.52, 0.64, t)); break; }
        h.off = u; h.away = bump(0.1, 0.24, 0.32, 0.52, t); h.gun.set(front ? 0 : 0.03, front ? 0.06 : 0.06, front ? Math.max(-0.5, muzzle.z) - 0.05 + 0.09 * bump(0.56, 0.64, 0.7, 0.8, t) : 0.02); h.body.set(front ? 0 : 0.03, -0.5, 0.02); break;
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
  return out;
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
