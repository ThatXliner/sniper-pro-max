/** How far off, in rating, somebody may be to start with, how much that grows at each step, how many seconds a step is, and when everyone will do. */
export const REACH = 75, WIDEN = 40, STEP = 10, ANYONE = 120;
/** How far from your own rating you'll take a match after `waited` seconds. */
export const reach = (waited: number) => (waited >= ANYONE ? Infinity : REACH + WIDEN * Math.floor(waited / STEP));
/** Somebody looking for a match, and since when (seconds on any one clock). */
export interface Seeker { r: number; since: number }
/** Whoever can be matched, as pairs. The longest waiting pick first, each takes the nearest rating that fits, and two fit when either's reach covers the gap. */
export function pairs<T extends Seeker>(all: readonly T[], now: number): [T, T][] {
  const out: [T, T][] = [], left = [...all].sort((a, b) => a.since - b.since);
  while (left.length > 1) {
    const a = left.shift()!; let at = -1;
    for (let i = 0; i < left.length; i++) { const b = left[i]!, gap = Math.abs(a.r - b.r); if (gap <= Math.max(reach(now - a.since), reach(now - b.since)) && (at < 0 || gap < Math.abs(a.r - left[at]!.r))) at = i; }
    if (at >= 0) out.push([a, left.splice(at, 1)[0]!]);
  }
  return out;
}

/** What the queue says to somebody in it. */
export type Hail =
  | { t: "in"; r: number; rd: number }
  | { t: "found"; room: string; map: string; foe: { name: string; r: number; rd: number } }
  | { t: "no"; why: string };
