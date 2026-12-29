import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Actor } from "./actor";
import { GUNS, type Throw } from "./config";

/** Somebody close enough to where a silly gun's shot landed to feel it. `near` is 1 right on top of it and 0 at the edge. */
export interface Caught { who: Actor; near: number; /** away from it */ push: THREE.Vector3 }
/** How far from where it lands a thing still does something, in metres. */
export const reach = (t: Throw, hot = false) => (t.what === "potato" ? (hot ? t.hot.reach : t.near) : t.what === "firework" ? t.burst : 0);
/** Whether this potato comes out hot. */
export const heats = (t: Throw | undefined) => t?.what === "potato" && Math.random() < t.hot.odds;
/** Everyone near enough, with nothing solid in between. `n` is the way the wall it hit faces. */
export function caught(t: Throw, at: THREE.Vector3, n: THREE.Vector3, all: Actor[], world: Collision, hot = false): Caught[] {
  const far = reach(t, hot), from = at.clone().addScaledVector(n, 0.12), out: Caught[] = []; if (!far) return out;
  for (const who of all) {
    if (!who.alive || who.pos.distanceTo(at) > far + 2) continue; const chest = who.chest(new THREE.Vector3()), head = who.head(new THREE.Vector3()), near = 1 - Math.min(chest.distanceTo(at), head.distanceTo(at), who.pos.distanceTo(at)) / far;
    if (near > 0 && (world.clear(from, chest) || world.clear(from, head))) { const push = chest.sub(at).setY(0); if (push.lengthSq() < 1e-4) push.copy(n).setY(0); out.push({ who, near, push: push.normalize() }); }
  }
  return out;
}
/** Metres a second a potato shoves you and lifts you, and seconds before a bot is over the fright. */
export const SHOVE = 9, HOP = 3.4, FRIGHT = 0.9;
/** The gun behind a name in the feed, if it throws something. */
export const thrower = (name: string) => GUNS.find((r) => r.name === name && r.throws);
/** Seconds one hit blinds for. */
export const blinds = (t: Throw | undefined, head: boolean) => (t?.what === "paint" && head ? t.blind : 0);

/** Everyone's paint is their own colour, whoever is looking. */
const INKS = [0x23b7ff, 0xff2f86, 0xffb81f, 0x6fd633, 0xff6420, 0x9a5bff];
export const inkOf = (id: number) => INKS[id % INKS.length]!;
