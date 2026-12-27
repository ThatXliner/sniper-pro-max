import type { Actor } from "./actor";

/** Seconds a hurt stays yours to be paid for when somebody else finishes them. */
export const ASSIST_WINDOW = 10;
/** More than this share of someone's health taken by one person, and their death counts as a kill for them too. Less is an assist. */
export const ASSIST_KILL = 0.5;
const HEALTH = 100;
export interface Helper { who: Actor; weapon: string; /** what they took off, rounded, no more than a whole life */ damage: number }

/** Who has been hurting one body lately, so whoever didn't land the last blow can still be paid. */
export class Credit {
  private log: { from: Actor; damage: number; at: number; weapon: string }[] = [];
  constructor(/** seconds, on whatever clock the match runs on */ public now = () => performance.now() / 1000) {}
  /** `from` took `damage` off `owner`. Their own side's doesn't count, and neither does their own. */
  hurt(owner: Actor, from: Actor, damage: number, weapon: string) {
    if (from === owner || from.team === owner.team || !(damage > 0)) return;
    const t = this.now(); this.log = this.log.filter((e) => t - e.at <= ASSIST_WINDOW); this.log.push({ from, damage, at: t, weapon });
  }
  /** `owner` is dead and `killer` did it: who helped, and who did enough to be counted as having killed them too. Each is paid once. */
  settle(owner: Actor, killer: Actor): { kills: Helper[]; assists: Helper[] } {
    const t = this.now(), by = new Map<Actor, { sum: number; weapon: string }>();
    for (const e of this.log) if (t - e.at <= ASSIST_WINDOW && e.from !== killer && e.from !== owner) { const o = by.get(e.from); by.set(e.from, { sum: Math.min(HEALTH, (o?.sum ?? 0) + e.damage), weapon: e.weapon }); }
    this.log = []; const kills: Helper[] = [], assists: Helper[] = [];
    for (const [who, { sum, weapon }] of by) (sum > ASSIST_KILL * HEALTH ? kills : assists).push({ who, weapon, damage: Math.round(sum) });
    return { kills, assists };
  }
}
