import * as THREE from "three";
import type { Move } from "./player";

/** The view widens this much more, as a share of it, when Extra speed effects are at their fullest. */
const PUSH = 0.075;
/** The speeds across the ground, in m/s, where Extra speed effects begin and where they're full, for a slide and for anything else. A slide starts at about 12 and a chain runs at about 12.5. */
const FROM = 8, SLIDING = 6.5, FULL = 12.5;
/** How quickly they come in and how quickly they let go, per second. */
const IN = 9, OUT = 2.2;

/** The old speed feel: how fast you're going past a run, 0 to 1. Always on. */
export const speedOf = (speed: number) => THREE.MathUtils.clamp((speed - 7.8) / 9, 0, 1);

/** How much of the Extra speed effects a moment is worth, 0 to 1, from your speed across the ground, so a plain jump or a fall doesn't count. A super jump is worth all of it on the way, a slide as much as it's fast, and anything else most of that. */
export function rushFor(across: number, move: Move, sliding: boolean) {
  if (move.at === "air" && move.high) return 1;
  const from = sliding ? SLIDING : FROM; return THREE.MathUtils.clamp((across - from) / (FULL - from), 0, 1) * (sliding ? 1 : 0.75);
}

/** Follows `to`, faster on the way in than out, so it never pops. */
export const eased = (now: number, to: number, dt: number) => now + (to - now) * (1 - Math.exp(-(to > now ? IN : OUT) * dt));

/** How much wider the hip view gets as a share of it: the old speed push, and Extra speed effects on top. Nothing through a scope. */
export const widen = (speedK: number, rush: number, scoped: number) => (speedK * 0.08 + rush * PUSH) * (1 - scoped);
