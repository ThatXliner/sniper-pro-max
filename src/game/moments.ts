import { DONE, chainName, type KillInfo } from "./score";

/** Seconds kept before a moment and after it. */
export const BEFORE = 3.5, AFTER = 1.6;
/** Moments no farther apart than this share a clip. */
const JOIN = BEFORE + AFTER;
/** The most seconds in one clip. A longer run keeps its end, where the big number is. */
export const LONGEST = 20;
/** Anything worth less isn't kept at all. */
export const LEAST = 30;
/** What a second clip of the same kind is worth beside the first, so a reel isn't five of one thing. */
const AGAIN = 0.6;

/** Something you just did: a kill, or a jump off a wall. */
export interface Moment { /** seconds, on the recording's clock */ at: number; /** different walls you've jumped off in a row to get here */ hops: number; kill?: KillInfo & { /** kills in this chain so far */ chain: number; /** kills in this life so far */ run: number }; /** and it won the match */ won?: boolean }
export interface Clip { id: string; from: number; to: number; worth: number; /** what stands out most in it */ kind: string; caption: string }

type Kill = NonNullable<Moment["kill"]>;
const LONG = 45, far = (k: Kill) => k.distance > LONG, RUNS: Record<number, number> = { 5: 25, 10: 60, 15: 85, 20: 110, 30: 140 };
/** What a moment is worth and what it's called, best first. `n` is how much of it there was, and nothing at 0. This is the place to tune the reel. */
const TABLE: { kind: string; n: (m: Moment, k: Kill) => number; worth: (n: number, k: Kill) => number; say: (n: number, k: Kill) => string }[] = [
  { kind: "multi", n: (_, k) => (k.chain > 1 ? k.chain : 0), worth: (n) => (n === 2 ? 35 : n * 50 - 50), say: chainName },
  { kind: "ramrod", n: (_, k) => +(k.tags.by === "ramrod"), worth: () => 120, say: () => "Fired the ramrod" },
  { kind: "wall jump", n: (m) => m.hops, worth: (n) => 85 + n * 10, say: (n) => (n > 1 ? `${n} wall jumps` : "Wall jump") },
  { kind: "eye", n: (_, k) => +!!k.tags.eye, worth: () => 90, say: () => "Shot your eye out" },
  { kind: "firework", n: (_, k) => +(k.tags.by === "firework"), worth: () => 90, say: () => "Went out with a bang" },
  { kind: "winner", n: (m) => +!!m.won, worth: () => 80, say: () => "Winning kill" },
  { kind: "collateral", n: (_, k) => (k.tags.by ? 0 : k.tags.bodies), worth: (n) => 40 + n * 40, say: (n) => (n > 1 ? `Collateral ×${n + 1}` : "Collateral") },
  { kind: "ricochet", n: (_, k) => k.tags.bounces ?? 0, worth: () => 70, say: () => "Ricochet" },
  { kind: "silly", n: (_, k) => +(k.weapon in DONE && k.zone !== "head"), worth: () => 55, say: (_, k) => DONE[k.weapon]! },
  { kind: "wallbang", n: (_, k) => k.tags.walls, worth: () => 55, say: () => "Through the wall" },
  { kind: "no scope", n: (_, k) => +(!k.tags.by && !k.tags.scoped), worth: (_, k) => 45 + k.distance / 2, say: () => "No scope" },
  { kind: "blade", n: (_, k) => +(k.tags.by === "backstab" || k.tags.by === "knife" || k.tags.by === "blunt" || k.tags.by === "bayonet"), worth: () => 45, say: (_, k) => (k.tags.by === "backstab" ? "Backstab" : k.tags.by === "knife" ? "Knifed" : k.tags.by === "blunt" ? "Clubbed" : "Bayoneted") },
  { kind: "air", n: (m, k) => +(k.tags.airborne && !m.hops), worth: () => 40, say: () => "Mid-air" },
  { kind: "slide", n: (_, k) => +(k.tags.sliding && !k.tags.airborne), worth: () => 35, say: () => "Sliding" },
  { kind: "quickscope", n: (_, k) => +(!k.tags.by && k.tags.scoped && k.tags.sinceScoped < 0.28), worth: () => 25, say: () => "Quickscope" },
  /* there's nothing to see in smoke */ { kind: "smoke", n: (_, k) => +k.tags.smoke, worth: () => 15, say: () => "Through smoke" },
  { kind: "blast", n: (_, k) => +(k.tags.by === "blast" || k.tags.by === "cooked"), worth: (_, k) => (k.tags.by === "cooked" ? 40 : 20), say: (_, k) => (k.tags.by === "cooked" ? "Well cooked" : "Blown up") },
  { kind: "streak", n: (_, k) => (RUNS[k.run] ? k.run : 0), worth: (n) => RUNS[n]!, say: (n) => `${n} in a row` },
  { kind: "shot", n: (_, k) => +(far(k) || k.zone === "head"), worth: (_, k) => (far(k) ? k.distance * 0.6 : 0) + (k.zone === "head" ? 15 : 0), say: (_, k) => [far(k) ? `${Math.round(k.distance)} m` : "", k.zone === "head" ? "headshot" : ""].filter(Boolean).join(" ") },
];
/** Jumping from wall to wall with nobody shot at the end of it. */
const CLIMB = { least: 3, worth: (n: number) => Math.min(90, 30 + (n - 3) * 12), say: (n: number) => `${n} wall jumps` };

type Part = { kind: string; worth: number; say: string };
const parts = (m: Moment): Part[] => { const k = m.kill; if (!k) return m.hops >= CLIMB.least ? [{ kind: "wall jump", worth: CLIMB.worth(m.hops), say: CLIMB.say(m.hops) }] : []; return TABLE.flatMap((r) => { const n = r.n(m, k); return n ? [{ kind: r.kind, worth: r.worth(n, k), say: r.say(n, k) }] : []; }); };

/** What a run of moments adds up to. The biggest chain and the longest climb count once, and each lesser kill adds half as much as the one before, so a triple with style beats three plain doubles. */
export function judge(all: Moment[]): Pick<Clip, "worth" | "kind" | "caption"> {
  const best = new Map<string, Part>(), rest: number[] = []; let multi = 0, climb = 0;
  for (const m of all) { let sum = 0; for (const p of parts(m)) { if (p.kind === "multi") multi = Math.max(multi, p.worth); else if (!m.kill) climb = Math.max(climb, p.worth); else sum += p.worth; if (p.worth > (best.get(p.kind)?.worth ?? 0)) best.set(p.kind, p); } rest.push(sum); }
  const top = [...best.values()].sort((a, b) => b.worth - a.worth), said = top.slice(0, 2).map((p) => p.say).join(", ");
  return { worth: Math.round(multi + climb + rest.sort((a, b) => b - a).reduce((s, w, i) => s + w / 2 ** i, 0)), kind: top[0]?.kind ?? "", caption: said && said[0]!.toUpperCase() + said.slice(1).replace(/, (.)/g, (_, c: string) => `, ${c.toLowerCase()}`) };
}

/** Turns moments into clips as they happen. Nothing is cut until it's too late for another moment to join. */
export class Clipper {
  private open: { from: number; to: number; all: Moment[] } | null = null; private made = 0;
  constructor(private onClip: (c: Clip) => void, private name = "clip") {}
  add(m: Moment) {
    if (!m.kill && m.hops < CLIMB.least) return; const o = (this.open ??= { from: m.at - BEFORE, to: 0, all: [] }), last = o.all.at(-1);
    // one more wall is the same climb getting longer, and a kill at the end of it says so itself
    if (last && !last.kill && m.hops > last.hops) o.all.pop(); o.all.push(m); o.to = m.at + AFTER; o.from = Math.max(o.from, o.to - LONGEST);
  }
  /** The match ended on the last kill. */
  won() { const m = this.open?.all.at(-1); if (m?.kill) m.won = true; }
  /** Call every frame. `growing` holds the clip open while a chain of kills can still go on. */
  tick(now: number, growing = false) { const o = this.open; if (o && !growing && now > o.to - AFTER + JOIN) this.cut(); }
  /** No more moments are coming. True once there's nothing left to wait for. */
  finish(now: number) { if (this.open && now >= this.open.to) this.cut(); return !this.open; }
  /** Takes what there is, right now. */
  stop(now: number) { if (this.open) { this.open.to = Math.min(this.open.to, now); this.cut(); } }
  private cut() { const { from, to, all } = this.open!, j = judge(all); this.open = null; if (j.worth >= LEAST) this.onClip({ id: `${this.name}-${++this.made}`, from, to, ...j }); }
  /** Where the clip being made begins, if there is one. */
  get since() { return this.open?.from ?? null; }
  /** What to call it so far, for as long as it lasts. */
  caption(now: number) { const o = this.open; if (!o || now > o.to) return ""; const j = judge(o.all); return j.worth >= LEAST ? j.caption : ""; }
}

type Ranked = Pick<Clip, "worth" | "kind" | "from" | "to">;
/** The best few that fit in `seconds`, in the order they happened. */
export function pick<T extends Ranked>(all: readonly T[], most: number, seconds: number): T[] {
  const left = [...all], out: T[] = [], seen = new Map<string, number>(); let room = seconds;
  while (left.length && out.length < most) {
    const value = (c: T) => c.worth * AGAIN ** (seen.get(c.kind) ?? 0), at = left.reduce((b, c, i) => (value(c) > value(left[b]!) ? i : b), 0), [c] = left.splice(at, 1) as [T], long = c.to - c.from;
    if (long > room && out.length) continue; room -= long; seen.set(c.kind, (seen.get(c.kind) ?? 0) + 1); out.push(c);
  }
  return out.sort((a, b) => a.from - b.from);
}

/** What has to go for the rest to fit in `room` bytes: the weakest first, and the older of two equals. Anything `mine` stays, and if it won't all fit even so, there's no answer. */
export function spill<T extends { worth: number; bytes: number; when: number; mine: boolean }>(all: readonly T[], room: number): T[] | null {
  let over = all.reduce((s, c) => s + c.bytes, 0) - room; const out: T[] = [];
  for (const c of all.filter((q) => !q.mine).sort((a, b) => a.worth - b.worth || a.when - b.when)) { if (over <= 0) break; over -= c.bytes; out.push(c); } return over > 0 ? null : out;
}
