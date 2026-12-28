import { PARTS, PAINTS, PISTOL, RIFLES, picture, rapid, takes, weaponOf, type Held, type Slot } from "./config";

/** How a bot works a gun. All of it follows from the gun, so one added to RIFLES needs nothing here. */
export interface Drill {
  /** metres it likes to fight at */ range: number;
  /** rounds per pull of the trigger, and the seconds it waits between pulls */ pull: [least: number, most: number]; rest: [least: number, most: number];
  /** seconds longer it peeks with a scope, to line up a shot, and 0 for guns that just fire */ charge: number;
}

const drills = new Map<string, Drill>();
/** Trigger discipline only. What a round does is the gun's, as it is for a person. */
export function drillOf(id: string): Drill {
  let d = drills.get(id); if (d) return d;
  const r = weaponOf(id) ?? PISTOL;
  if (rapid(r)) {
    const n = r.auto?.burst, pull: Drill["pull"] = n ? [n, n] : [Math.round(0.26 / r.cycle), Math.round(0.46 / r.cycle)], rest: Drill["rest"] = [0.55, 1.3];
    d = { range: r.falloff ? r.falloff[0]![0] : n ? 30 : 22, pull, rest, charge: 0 };
  } else {
    // a quick semi-auto follows its first round with a second
    const twice = r.cycle < 0.4;
    d = { range: 46, pull: twice ? [2, 2] : [1, 1], rest: [0.6, 0.6 + r.cycle * 0.5], charge: 1.25 };
  }
  drills.set(id, d); return d;
}

/** It's a sniper game: of one side's bots, at most this share carry a scoped rifle at a time, and a fresh pick is scoped about as often. The rest bring something fast for up close. */
export const SNIPERS = 0.75;
/** How many of a side of `side` bots may be out with scopes. */
export const snipersFor = (side: number) => Math.max(1, Math.round(side * SNIPERS));
export const scoped = (h: Held) => { const r = RIFLES.find((q) => q.id === h.id); return !!r && picture(r); };
/** Parts that suit each kind of gun. A bot never hides the scope that gives it away. */
const FITS: Record<"scoped" | "rapid", string[]> = { scoped: ["bipod", "brake", "extended", "quickmag"], rapid: ["reddot", "acog", "suppressor", "brake", "foregrip", "laser", "extended", "quickmag"] };

/** Picks what a bot carries into its next life. Most keep what they had, the way people do. */
export function choose(o: { /** scoped rifles its side already has out */ snipers: number; last?: Held | null; /** and the most it may have; four of a side of five when left out */ most?: number; /** wants to get in close */ push?: boolean; rand?: () => number; /** what this room lets anyone carry */ allow?: (id: string) => boolean }): Held {
  const ok = (id: string) => o.allow?.(id) ?? true, rand = o.rand ?? Math.random, pick = <T>(xs: T[]) => xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))]!, most = o.most ?? snipersFor(5), full = o.snipers >= most || !!o.push;
  if (o.last && !(full && scoped(o.last)) && rand() < 0.6) return o.last;
  const far = !full && rand() < SNIPERS, pool = RIFLES.filter((q) => ok(q.id) && (far ? picture(q) : rapid(q))), r = pick(pool.length ? pool : RIFLES.filter((q) => ok(q.id) && (picture(q) || rapid(q)))), kind = picture(r) ? "scoped" : "rapid", parts: Partial<Record<Slot, string>> = {};
  const fits = FITS[kind].filter((q) => ok(q) && takes(r, PARTS.find((p) => p.id === q)!)); if (fits.length && rand() < 0.3) { const id = pick(fits), p = PARTS.find((q) => q.id === id)!; parts[p.slot] = id; }
  return { id: r.id, parts, paint: rand() < 0.25 ? pick(PAINTS) : r.paint };
}
