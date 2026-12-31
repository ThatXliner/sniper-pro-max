import * as THREE from "three";
import type { Actor } from "./actor";
import { SPOT, type Haunt } from "./haunts";

export const GRUDGE_TIME = 45;

/** A bot remembers where its killer was when it went down, and where it got caught. */
export interface Grudge extends Pick<Haunt, "at" | "watch"> {
  killer: Actor;
  t: number;
  deaths: number;
  fell: THREE.Vector3[];
  goes: boolean;
}

export function resent(old: Grudge | null, killer: Actor, at: THREE.Vector3, fell: THREE.Vector3, now: number, spite: number, roll: number): Grudge {
  const recent = old?.killer === killer && now - old.t < GRUDGE_TIME;
  const same = recent && old.at.distanceTo(at) <= SPOT;
  const deaths = 1 + (recent ? old.deaths * (same ? 1 : 0.5) : 0);
  return {
    killer, at: at.clone(), watch: new THREE.Vector3().subVectors(fell, at).setY(0).normalize(), t: now,
    deaths, fell: [...(same ? old.fell.slice(-2) : []), fell.clone()], goes: roll < 1 - (1 - spite) ** deaths,
  };
}
