/** A flex and nothing more: how much you've played, as a number. Nothing in the game reads it. */
const BASE = 5000, STEP = 10, MOST = 1e12;
/** The XP a level starts at. Whole numbers, so a level never starts between two points. */
export const startOf = (level: number) => (level > 1 ? Math.ceil(BASE * (2 ** ((Math.min(level, 1e4) - 1) / STEP) - 1)) : 0);
/** One more level for every 7% more XP than the last. Never below 1, and junk counts as nothing. */
export function levelFor(xp: number) {
  const x = Number.isFinite(xp) && xp > 0 ? Math.min(xp, MOST) : 0; let n = 1 + Math.floor(STEP * Math.log2(1 + x / BASE));
  // the log can land a hair either side of a boundary the inverse puts on the other
  while (x >= startOf(n + 1)) n++; while (n > 1 && x < startOf(n)) n--; return n;
}
/** The highest level anyone's total can reach, which is what a level sent over the wire is held to. */
export const TOP = levelFor(MOST);
/** Where you stand in your level. */
export function progress(xp: number) { const level = levelFor(xp), from = startOf(level), to = startOf(level + 1), x = Math.max(0, Math.min(Number.isFinite(xp) ? xp : 0, MOST)); return { level, into: x - from, left: Math.max(0, to - x), span: to - from, frac: Math.min(1, (x - from) / (to - from)) }; }
/** A level from somebody else, or 0 if it isn't one. */
export const cleanLevel = (v: unknown) => (typeof v === "number" || typeof v === "string") && Number.isInteger(+v) && +v >= 1 && +v <= TOP ? +v : 0;
/** How the badge looks: a new look every ten levels, then every hundred. */
export const tierOf = (level: number) => (level < 100 ? Math.floor(level / 10) : 9 + Math.min(Math.floor(level / 100), 5));
/** Says when banking a match raised your level. Switching accounts changes which total you're looking at, and that is not a level-up. */
export class Watch {
  private seen = 0; private who: string | null = null;
  constructor(private xp: () => number, private account: () => string | null, private up: (level: number) => void) { this.rebase(); }
  /** Takes the level as it is now as the one to beat. */
  rebase() { this.seen = levelFor(this.xp()); this.who = this.account(); }
  /** Something was banked. */
  bank() { const now = levelFor(this.xp()), who = this.account(); if (who === this.who && now > this.seen) this.up(now); this.seen = now; this.who = who; }
}
