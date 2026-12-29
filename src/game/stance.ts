import * as THREE from "three";
import { THROW, grip, type Act } from "./manner";
import { JUMP, PRONE } from "./player";
import type { PoseInput } from "./rig";
import { bracedIn } from "./bipod";
import { ACTS, FLAG, MOVES, last, type Me } from "./tape";

/** How your body stood in one frame, as an outside camera sees it. None of it was ever drawn, so it's worked out for the whole clip at once, and a clip can start anywhere. */
export interface Stance { slide: number; air: number; aim: number; reach: number; recoil: number; dive: number; /** lying on the floor */ prone: number; /** a hand on the ledge you're going over */ climb: number; /** where that ledge is */ edge: THREE.Vector3 | null }

export function stances(me: readonly Me[], shots: readonly { t: number }[]): Stance[] {
  let s: Stance = { slide: 0, air: 0, aim: 0, reach: 0, recoil: 0, dive: 0, prone: 0, climb: 0, edge: null }, diving = false, over = -1; return me.map((m, i) => {
    const was = me[i - 1], dt = was ? Math.min(0.1, m.t - was.t) : 0, at = MOVES[m.move], k = (r: number) => 1 - Math.exp(-r * dt), knife = ACTS[m.act] === "swing" || ACTS[m.act] === "lunge", n = last(shots, m.t), shot = shots[n]?.t, soon = shots[n + 1]?.t, firing = (shot !== undefined && m.t - shot < 0.7) || (soon !== undefined && soon - m.t < 0.16);
    // nothing else sends you up like a dive does, going this fast: a jump off the ground is quicker and a second one in the air always the same
    const up = was ? m.vy - was.vy : 0, off = m.vy / JUMP; if (at !== "air") diving = false; else if (was && up > 0.5 && Math.hypot(m.vx, m.vz) > 10.4 && (MOVES[was.move] === "air" ? Math.abs(off - 0.95) > 0.03 : off < 0.9)) diving = true;
    // nothing but lying flat makes you this short, which in the air is a dive and on the floor is lying there
    const flat = m.tall < PRONE + 0.1; if (at === "air" && flat) diving = true;
    if (at === "mantle" && over < i) { over = i; while (me[over + 1] && MOVES[me[over + 1]!.move] === "mantle") over++; } const e = at === "mantle" ? me[over]! : null;
    return (s = { slide: s.slide + (+(at === "slide") - s.slide) * k(13), air: s.air + (+(at === "air" || at === "hook" || at === "mantle") - s.air) * k(14), aim: s.aim + (Math.max(m.ads, +(firing && !knife)) - s.aim) * k(18), reach: s.reach + (+(at === "hook" && !!m.hx) - s.reach) * k(20), recoil: shot !== undefined ? Math.exp(-14 * (m.t - shot)) : 0, dive: s.dive + (+diving - s.dive) * k(11), prone: s.prone + (+(flat && at === "ground") - s.prone) * k(11), climb: s.climb + (+(at === "mantle") - s.climb) * k(18), /* the hand comes off it in its own time */ edge: e ? new THREE.Vector3(e.x, e.y, e.z) : s.climb > 0.02 ? s.edge : null });
  });
}
/** Moments you came to an end. */
export const deaths = (me: readonly Me[]) => me.filter((m, i) => i > 0 && !(m.flags & FLAG.alive) && !!(me[i - 1]!.flags & FLAG.alive));

/** What your body is told for a moment `u` of the way from one stance to the next. `hands` is what they're doing when it isn't what the tape says. */
export function standing(dt: number, m: Me, a: Stance, b: Stance, u: number, hands?: { act: Act; at: number }): PoseInput {
  const mix = (k: Exclude<keyof Stance, "edge">) => a[k] + (b[k] - a[k]) * u, slide = mix("slide"), climb = a.edge ? mix("climb") : 0;
  // over a ledge the left hand goes down on it
  const rope = a.edge ? grip(a.edge, m.turn) : new THREE.Vector3(m.hx, m.hy, m.hz);
  return { dt, pos: new THREE.Vector3(m.x, m.y, m.z), yaw: m.turn, pitch: THREE.MathUtils.clamp(m.tilt, -0.9, 0.9), vel: new THREE.Vector3(m.vx, m.vy, m.vz), crouch: THREE.MathUtils.clamp((1.78 - m.tall) / 0.78, 0, 1) * (1 - slide), aim: mix("aim"), recoil: mix("recoil"), air: mix("air"), flinch: 0, slide, braced: bracedIn(new THREE.Vector3(m.vx, m.vy, m.vz), m.tall < 1.3, mix("air"), slide), dive: mix("dive"), prone: mix("prone"), tilt: MOVES[m.move] === "wall" ? m.roll * 2 : 0, reach: Math.max(climb, mix("reach")), rope, climb, act: hands?.act ?? ACTS[m.act]!, at: hands?.at ?? m.at, n: m.n, broken: !(m.flags & FLAG.loaded) };
}
/** How far through a throw it is, `since` seconds after the thing left the hand, or before it does. */
export const throwing = (since: number, gone: number) => { const at = since / THROW + gone; return at >= 0 && at < 1 ? { act: "throw" as const, at } : undefined; };
