import * as THREE from "three";
import type { Credit } from "./credit";
import type { Held } from "./config";
import type { Zone } from "./rig";

/** Where a hit on a giant counts: what wears it down, the back of its neck, a knee or a wrist. */
export const PARTS = ["core", "nape", "kneeL", "kneeR", "wristL", "wristR", "charge"] as const;
export type Part = (typeof PARTS)[number];
export interface Hit { zone: Zone; point: THREE.Vector3; dir: THREE.Vector3; damage: number; from: Actor; weapon: string; distance: number; tags: ShotTags; /** which marked part of a giant it was on, or a bomber's charge, from whoever saw it land */ part?: Part }
export interface ShotTags { scoped: boolean; sinceScoped: number; airborne: boolean; sliding: boolean; walls: number; smoke: boolean; bodies: number; /** walls it came back off, for a round that does */ bounces?: number; /** it went in at the eye */ eye?: boolean; /** how it was done, when it wasn't a bullet */ by?: "knife" | "blunt" | "bayonet" | "backstab" | "ramrod" | "blast" | "cooked" | "firework" }
export const noTags = (): ShotTags => ({ scoped: true, sinceScoped: 9, airborne: false, sliding: false, walls: 0, smoke: false, bodies: 0 });

/** Anyone who can shoot or be shot. */
export interface Actor {
  id: number; name: string; team: 0 | 1; alive: boolean; human: boolean;
  pos: THREE.Vector3; vel: THREE.Vector3;
  kills: number; deaths: number; heads: number; /** kills that somebody else finished */ assists: number; /** who has been hurting them */ credit: Credit;
  head(out: THREE.Vector3): THREE.Vector3;
  chest(out: THREE.Vector3): THREE.Vector3;
  /** first body part a segment crosses, or null */
  trace(a: THREE.Vector3, b: THREE.Vector3, slack: number): { zone: Zone; t: number; point: THREE.Vector3; /** metres under the skin `point` is, for whoever wants the outside of it */ deep?: number; /** it is a head, and right in the eye */ eye?: boolean } | null;
  hurt(h: Hit): boolean;
}

/** Someone at a keyboard, as the bots see them. */
export interface Person extends Actor {
  readonly human: true;
  eye(out: THREE.Vector3): THREE.Vector3;
  /** seconds added before bots react to them, from what's on their rifle */ notice: number;
  /** what they have in their hands, as anyone looking at them sees */ held?: Held;
  /** on the floor waiting for a hand up, so nothing goes for them */ down?: boolean;
  /** where they were before blinking; bots keep shooting at it for a moment */ decoy: { pos: THREE.Vector3; until: number } | null;
}

const u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
/** Closest approach between segments p0-p1 and q0-q1: distance and how far along the first it happens. */
export function segSeg(p0: THREE.Vector3, p1: THREE.Vector3, q0: THREE.Vector3, q1: THREE.Vector3): [dist: number, t: number] {
  u.subVectors(p1, p0); v.subVectors(q1, q0); w.subVectors(p0, q0);
  const a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w), D = a * c - b * b;
  // a segment of no length is a point, so it's the nearest place on the other to that
  if (c < 1e-9) { const s = a < 1e-9 ? 0 : THREE.MathUtils.clamp(-d / a, 0, 1); return [w.addScaledVector(u, s).length(), s]; }
  let s = D < 1e-9 ? 0 : THREE.MathUtils.clamp((b * e - c * d) / D, 0, 1);
  let t = (b * s + e) / c;
  if (t < 0) { t = 0; s = a < 1e-9 ? 0 : THREE.MathUtils.clamp(-d / a, 0, 1); } else if (t > 1) { t = 1; s = a < 1e-9 ? 0 : THREE.MathUtils.clamp((b - d) / a, 0, 1); }
  return [w.addScaledVector(u, s).addScaledVector(v, -t).length(), s];
}
