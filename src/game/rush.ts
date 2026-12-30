import * as THREE from "three";

/** How strong each of the Speed effects is, 1 being as made and 0 none of it. */
export interface SpeedMix { fringe: number; blur: number; view: number; lines: number }
export const AS_MADE: SpeedMix = { fringe: 1, blur: 1, view: 1, lines: 1 }, MOST = 1.5;
/** A saved mix, with anything that isn't a sensible strength put back as made. */
export const mixFrom = (raw: unknown): SpeedMix => { const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>; return Object.fromEntries(Object.entries(AS_MADE).map(([k, stock]) => { const v = o[k]; return [k, typeof v === "number" && Number.isFinite(v) ? THREE.MathUtils.clamp(v, 0, MOST) : stock]; })) as unknown as SpeedMix; };

/** The view widens this much more, as a share of it, when Extra speed effects are at their fullest. */
const PUSH = 0.075;
/** The speeds across the ground, in m/s, where Extra speed effects begin and where they're full, for a slide and for anything else. A slide starts at about 12 and a chain runs at about 12.5. */
const FROM = 8, SLIDING = 6.5, FULL = 12.5;
/** How quickly they come in and how quickly they let go, per second. */
const IN = 9, OUT = 2.2;

/** The old speed feel: how fast you're going past a run, 0 to 1. Always on. */
export const speedOf = (speed: number) => THREE.MathUtils.clamp((speed - 7.8) / 9, 0, 1);

/** How much of the Extra speed effects a moment is worth, 0 to 1, from your speed across the ground, so a plain jump or a fall doesn't count. A slide is worth as much as it's fast, and anything else most of that. */
export function rushFor(across: number, sliding: boolean) {
  const from = sliding ? SLIDING : FROM; return THREE.MathUtils.clamp((across - from) / (FULL - from), 0, 1) * (sliding ? 1 : 0.75);
}

/** Follows `to`, faster on the way in than out, so it never pops. */
export const eased = (now: number, to: number, dt: number) => now + (to - now) * (1 - Math.exp(-(to > now ? IN : OUT) * dt));

/** How much wider the hip view gets as a share of it: the old speed push, and Extra speed effects on top, both as strong as `view` says. Nothing through a scope. */
export const widen = (speedK: number, rush: number, scoped: number, view = 1) => (speedK * 0.08 + rush * PUSH) * (1 - scoped) * view;
