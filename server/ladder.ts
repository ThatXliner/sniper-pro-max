import { pairs, type Hail } from "../src/net/queue";

/** Somebody in the queue for a ranked match. `since` is on whatever clock `pump` is given, in seconds. */
export interface Seeker { user: number; name: string; r: number; rd: number; since: number; send(m: Hail): void }

/** Everyone looking for a ranked match, and who they'd be put against. */
export class Ladder<G> {
  private waiting = new Map<number, Seeker>(); /** those whose match is being set up. They still count as waiting */ private paired = new Set<Seeker>();
  /** `prepare` gets somewhere to play. It may take seconds or fail */
  constructor(private prepare: () => Promise<G>, private start: (a: Seeker, b: Seeker, on: G) => void) {}
  get size() { return this.waiting.size; }
  /** One search to an account: starting another elsewhere ends the first. */
  enter(s: Seeker) { this.waiting.get(s.user)?.send({ t: "no", why: "You started another search." }); this.waiting.set(s.user, s); }
  leave(s: Seeker) { if (this.waiting.get(s.user) === s) this.waiting.delete(s.user); }
  /** Puts together everyone who can be, as of `now`. */
  pump(now: number) { for (const [a, b] of pairs([...this.waiting.values()].filter((s) => !this.paired.has(s)), now)) void this.pair(a, b); }
  /** Neither is told about the other until there's somewhere to play. If there never is, or one of them has left by then, whoever is still here is waiting as before. */
  private async pair(a: Seeker, b: Seeker) {
    this.paired.add(a).add(b); let on: G; try { on = await this.prepare(); } catch (e) { console.error("a ranked match", e); return; } finally { this.paired.delete(a); this.paired.delete(b); }
    if ([a, b].some((s) => this.waiting.get(s.user) !== s)) return; this.waiting.delete(a.user); this.waiting.delete(b.user); this.start(a, b, on);
  }
}
