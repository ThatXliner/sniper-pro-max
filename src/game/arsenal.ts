import { PARTS, PAINTS, PISTOL, RIFLES, picture, rapid, slotsOf, weaponOf, type Held, type Rifle, type Slot } from "./config";

/** How a bot works a gun. All of it follows from the gun, so one added to RIFLES needs nothing here. */
export interface Drill {
  /** metres it likes to fight at */ range: number;
  /** rounds per pull of the trigger, and the seconds it waits between pulls */ pull: [least: number, most: number]; rest: [least: number, most: number];
  /** seconds its scope glints before a shot, 0 for guns that just fire */ charge: number;
  /** what a round does to a person, in units of the difficulty's damage */ round: Pick<Rifle, "damage" | "name" | "falloff">;
}
/** Units of damage a second a rapid gun deals if every round lands, whatever its rate, magazine or reload. */
const PACE = 1.85;
/** The most one scoped round takes. At 18 a unit that leaves you standing, so a bot can't drop you out of nowhere. */
const HEAVY = 3.7;
const mid = ([a, b]: [number, number]) => (a + b) / 2;

const drills = new Map<string, Drill>();
/** Worked out from the bare gun, so parts change how it handles but not how hard it hits you. */
export function drillOf(id: string): Drill {
  let d = drills.get(id); if (d) return d;
  const r = weaponOf(id) ?? PISTOL;
  if (rapid(r)) {
    const n = r.auto?.burst, pull: Drill["pull"] = n ? [n, n] : [Math.round(0.26 / r.cycle), Math.round(0.46 / r.cycle)], rest: Drill["rest"] = [0.55, 1.3];
    const each = (mid(pull) - 1) * r.cycle + mid(rest), torso = (PACE * (each + (r.reload * mid(pull)) / r.mag)) / mid(pull);
    d = { range: r.falloff ? r.falloff[0] : n ? 30 : 22, pull, rest, charge: 0, round: { name: r.name, falloff: r.falloff, damage: { head: torso * 1.5, torso, limb: torso * 0.8 } } };
  } else {
    // a quick semi-auto follows its first round with a second, so each does less
    const twice = r.cycle < 0.4, torso = twice ? 2.2 : HEAVY;
    d = { range: 46, pull: twice ? [2, 2] : [1, 1], rest: [0.6, 0.6 + r.cycle * 0.5], charge: 1.25, round: { name: r.name, falloff: r.falloff, damage: { head: torso * 1.24, torso, limb: torso * 0.7 } } };
  }
  drills.set(id, d); return d;
}

/** Most scoped rifles one side's bots carry at a time. */
export const SNIPERS = 2;
export const scoped = (h: Held) => { const r = RIFLES.find((q) => q.id === h.id); return !!r && picture(r); };
/** Parts that suit each kind of gun. A bot never hides the scope that gives it away. */
const FITS: Record<"scoped" | "rapid", string[]> = { scoped: ["bipod", "brake", "extended", "quickmag"], rapid: ["reddot", "acog", "suppressor", "brake", "foregrip", "laser", "extended", "quickmag"] };

/** Picks what a bot carries into its next life. Most keep what they had, the way people do. */
export function choose(o: { /** scoped rifles its side already has out */ snipers: number; last?: Held | null; /** and the most it may have */ most?: number; /** wants to get in close */ push?: boolean; rand?: () => number }): Held {
  const rand = o.rand ?? Math.random, pick = <T>(xs: T[]) => xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))]!, most = o.most ?? SNIPERS, full = o.snipers >= most || !!o.push;
  if (o.last && !(full && scoped(o.last)) && rand() < 0.6) return o.last;
  const far = !full && rand() < 0.14 * most, r = pick(RIFLES.filter(far ? picture : rapid)), kind = picture(r) ? "scoped" : "rapid", parts: Partial<Record<Slot, string>> = {};
  if (rand() < 0.3) { const slots = slotsOf(r).map((s) => s.slot), id = pick(FITS[kind].filter((q) => slots.includes(PARTS.find((p) => p.id === q)!.slot))), p = PARTS.find((q) => q.id === id)!; parts[p.slot] = id; }
  return { id: r.id, parts, paint: rand() < 0.25 ? pick(PAINTS) : r.paint };
}
