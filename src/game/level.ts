/** How much you've played, as a number. Mostly a flex: the only thing that reads it is how good Normal and Sharp bots are, `seasoned` in config.ts. Online it's the average of everyone there, `typicalLevel`, and a rank counts before a level. */
/** XP in one typical match on Normal. */
const MATCH = 5550, MOST = 1e12;
/** How many matches it takes to get from level `n` to the next: two levels a match at first, settling at five matches a level. */
const matches = (n: number) => 0.4 + 4.6 / (1 + Math.exp(-(n - 20) / 5));
/** Matches played by the time each level starts, `PLAYED[0]` being level 1. Past the end of this a level costs the same to within a float. */
const PLAYED = [0]; for (let n = 1; n < 256; n++) PLAYED.push(PLAYED[n - 1]! + matches(n));
const LAST = PLAYED.length, END = PLAYED[LAST - 1]!, EACH = matches(LAST);
/** The XP a level starts at. Whole numbers, so a level never starts between two points. */
export const startOf = (level: number) => (level > 1 ? Math.round(MATCH * (level <= LAST ? PLAYED[level - 1]! : END + EACH * (level - LAST))) : 0);
/** Never below 1, and junk counts as nothing. */
export function levelFor(xp: number) {
  const x = Number.isFinite(xp) && xp > 0 ? Math.min(xp, MOST) : 0, m = x / MATCH; let n: number;
  if (m >= END) n = LAST + Math.floor((m - END) / EACH);
  else { let lo = 0, hi = LAST - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (PLAYED[mid]! <= m) lo = mid; else hi = mid - 1; } n = lo + 1; }
  // rounding a start to whole XP can move a boundary a hair either way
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
/** Says when your total crosses into a new level, and never says the same one twice. Switching accounts changes which total you're looking at, and that is not a level-up. */
export class Watch {
  private seen = 0; private who: string | null = null;
  constructor(private xp: () => number, private account: () => string | null, private up: (level: number) => void) { this.rebase(); }
  /** Takes the level as it is now as the one to beat. */
  rebase() { this.seen = levelFor(this.xp()); this.who = this.account(); }
  /** XP was earned or banked. */
  bank() { const now = levelFor(this.xp()), who = this.account(); if (who === this.who && now > this.seen) this.up(now); this.seen = who === this.who ? Math.max(this.seen, now) : now; this.who = who; }
}
