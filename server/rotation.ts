import { net, type Count, type Pick, type Poll, type Thumb } from "../src/net/poll";

/** Maps on offer each time, and how many matches a map that was played sits out. */
export const OFFER = 3, SIT_OUT = 3;

/** `n` maps at random, none of them one of `out` unless there aren't enough without them. */
export function draw(maps: readonly string[], out: readonly string[], n = OFFER, rng = Math.random): string[] {
  const fresh = maps.filter((m) => !out.includes(m)), spare = maps.filter((m) => out.includes(m)), pool = [...shuffle(fresh, rng), ...shuffle(spare, rng)];
  return pool.slice(0, n);
}
function shuffle<T>(list: T[], rng: () => number) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; }

/** Most 👍 less 👎 wins. A tie goes to the map that came up longest ago, by `seen`, which is lower for longer ago. */
export function winner(picks: readonly Pick[], seen: (map: string) => number): string {
  return [...picks].sort((a, b) => net(b) - net(a) || seen(a.map) - seen(b.map))[0]!.map;
}

/** Which maps a room has had, so the same few don't keep coming round. */
export class Rotation {
  /** maps played here, the latest first */ readonly played: string[] = [];
  /** the break each map last came up in, offered or played */ private seen = new Map<string, number>(); private breaks = 0;
  constructor(readonly maps: readonly string[], private rng = Math.random) {}
  /** A match on `map` has begun. */
  play(map: string) { this.played.unshift(map); this.played.length = Math.min(this.played.length, 12); this.seen.set(map, this.breaks); }
  /** The maps to vote on now. Those played lately sit it out. */
  offer() { return draw(this.maps, this.played.slice(0, SIT_OUT), OFFER, this.rng); }
  /** The vote is over: the winner of `picks`, and every map on offer counts as having come up. */
  close(picks: readonly Pick[]) { const won = winner(picks, (m) => this.seen.get(m) ?? -1); this.breaks++; for (const p of picks) this.seen.set(p.map, this.breaks); return won; }
}

/** A finished vote, as it's kept. */
export interface Closed { room: string; played: string; rated: Thumb[]; picks: { map: string; thumbs: Thumb[] }[]; won: string }

/** Everybody's say in one break: on the map just played, and on each map on offer. Bots have none. */
export class Ballots {
  private rates = new Map<number, Thumb>(); private picks = new Map<number, Map<string, Thumb>>(); offered: string[] = []; next: string | null = null;
  /** something changed since everyone was last told */ dirty = false;
  constructor(readonly played: string) {}
  rate(who: number, v: Thumb) { if (this.rates.get(who) === v) return; if (v) this.rates.set(who, v); else this.rates.delete(who); this.dirty = true; }
  pick(who: number, map: string, v: Thumb) {
    if (!this.offered.includes(map) || this.next) return; const mine = this.picks.get(who) ?? new Map<string, Thumb>(); if ((mine.get(map) ?? 0) === v) return;
    if (v) mine.set(map, v); else mine.delete(map); this.picks.set(who, mine); this.dirty = true;
  }
  /** Somebody left, and their say goes with them. */
  drop(who: number) { const rated = this.rates.delete(who), picked = this.picks.delete(who); this.dirty ||= rated || picked; }
  private count(thumbs: Iterable<Thumb>): Count { const c = { up: 0, down: 0 }; for (const t of thumbs) if (t > 0) c.up++; else if (t < 0) c.down++; return c; }
  private on(map: string) { return [...this.picks.values()].flatMap((m) => m.get(map) ?? []); }
  get poll(): Poll { return { played: this.played, rated: this.count(this.rates.values()), picks: this.offered.map((map) => ({ map, ...this.count(this.on(map)) })), next: this.next }; }
  /** What to keep of it, once it's closed. */
  closed(room: string): Closed { return { room, played: this.played, rated: [...this.rates.values()], picks: this.offered.map((map) => ({ map, thumbs: this.on(map) })), won: this.next ?? "" }; }
}
