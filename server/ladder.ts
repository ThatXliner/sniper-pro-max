import { pairs, type Hail } from "../src/net/queue";

/** Somebody in the queue for a ranked match. `since` is on whatever clock `pump` is given, in seconds. */
export interface Seeker { user: number; name: string; r: number; rd: number; since: number; send(m: Hail): void }

/** Everyone looking for a ranked match, and who they'd be put against. */
export class Ladder {
  private waiting = new Map<number, Seeker>();
  constructor(private start: (a: Seeker, b: Seeker) => void) {}
  get size() { return this.waiting.size; }
  /** One search to an account: starting another elsewhere ends the first. */
  enter(s: Seeker) { this.waiting.get(s.user)?.send({ t: "no", why: "You started another search." }); this.waiting.set(s.user, s); }
  leave(s: Seeker) { if (this.waiting.get(s.user) === s) this.waiting.delete(s.user); }
  /** Puts together everyone who can be, as of `now`. */
  pump(now: number) { for (const [a, b] of pairs([...this.waiting.values()], now)) { this.waiting.delete(a.user); this.waiting.delete(b.user); this.start(a, b); } }
}
