import { baseOf, HOME, partsOf, sitesOf } from "./bases";
import { GUNS, PARTS } from "./config";
import { soundKit, type Pack } from "./pack";
import { GRADES as STEPS, type Kept } from "./works";
import { BREEDS, DIRECTOR, type KeptGiant } from "./zombies";

/** A run put down between two waves. */
export interface Saved {
  /** the map it stands on, and the last wave dealt with */ site: string; wave: number; clock: number; killed: number; giants?: KeptGiant[]; works: Kept; /** what you were carrying */ kit?: Pack;
  /** what the end of a run shows of how you shot */ score: { kills: number; heads: number; shots: number; hits: number; longest: number }; /** when, in milliseconds */ at: number;
}
/** How many runs are kept side by side. Friends can come into any of them. */
export const SLOTS = 3;
/** The number whoever a run belongs to goes by in its `gear`, on their own or in a room, where everybody has another number each time. */
export const MINE = 1;
/** What a place holds: a run, when the one in it was cleared out, or nothing yet. When it was cleared is kept so another computer's older copy doesn't bring it back. */
export type Slot = Saved | { at: number } | null;
const GRADES = STEPS.length, KEY = "sniper-pro-max-runs", WHOSE = "sniper-pro-max-runs-of", SPARE = "sniper-pro-max-runs-spare", number = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
/** Validate the giants that can be carried across a lull. */
function readGiants(x: unknown): KeptGiant[] | null {
  if (!Array.isArray(x) || x.length > DIRECTOR.giants) return null;
  const giants: KeptGiant[] = [];
  for (const g of x as KeptGiant[]) {
    if (!g || (g.kind !== "titan" && g.kind !== "behemoth")) return null;
    const { hp, giant } = BREEDS[g.kind];
    if (!Array.isArray(g.at) || g.at.length !== 3 || !g.at.every((n) => typeof n === "number" && Math.abs(n) < 1e4)
      || !Number.isFinite(g.yaw) || !number(g.hp) || g.hp === 0 || g.hp > hp || typeof g.called !== "boolean") return null;
    const limbs = (pair: unknown, max: number) => Array.isArray(pair) && pair.length === 2 && pair.every((n) => number(n) && n <= max);
    if (g.kind === "behemoth" && (!limbs(g.knees, giant!.knee!) || !limbs(g.wrists, giant!.wrist!))) return null;
    giants.push({ kind: g.kind, at: [...g.at], yaw: g.yaw, hp: g.hp, called: g.called,
      ...(g.kind === "behemoth" && { knees: [...g.knees!], wrists: [...g.wrists!] }) });
  }
  return giants;
}
/** The run in what was read, if it can still be played. */
export function readRun(x: unknown): Saved | null {
  const r = x as Saved | null, w = r?.works, s = r?.score; if (!r || !w || !s || typeof r.site !== "string" || !sitesOf(HOME).includes(partsOf(r.site).map) || !baseOf(r.site)) return null;
  if (![r.wave, r.clock, r.killed, r.at, w.money, s.kills, s.heads, s.shots, s.hits, s.longest].every(number) || !Number.isInteger(r.wave) || r.wave > 1e5 || !Array.isArray(w.built) || w.built.length > 100) return null;
  if (!w.built.every((b) => Array.isArray(b) && typeof b[0] === "string" && b[0].length < 32 && Number.isInteger(b[1]) && b[1] > 0 && number(b[2]) && b[2] <= 1)) return null;
  const gear = (Array.isArray(w.gear) ? w.gear : []).filter((g) => Array.isArray(g) && number(g[0]) && Number.isInteger(g[1]) && g[1] >= 0 && g[1] < GRADES && Array.isArray(g[2]) && g[2].length < 100 && g[2].every((p) => PARTS.some((q) => q.id === p) || GUNS.some((q) => q.id === p))).slice(0, 64), kit = soundKit(r.kit);
  const giants = r.giants === undefined ? undefined : readGiants(r.giants); if (giants === null) return null;
  // only what a run is made of, since other people's computers are sent it
  return { site: r.site, wave: r.wave, clock: r.clock, killed: r.killed, ...(giants && { giants }), works: { money: w.money, built: w.built.map(([id, level, share]) => [id, level, share]), gear: gear.map(([id, grade, parts]) => [id, grade, [...parts]]) }, ...(kit && { kit }), score: { kills: s.kills, heads: s.heads, shots: s.shots, hits: s.hits, longest: s.longest }, at: r.at };
}
/** Every place there is, from what was stored or sent. */
export const readSlots = (x: unknown): Slot[] => Array.from({ length: SLOTS }, (_, i) => { const s: unknown = Array.isArray(x) ? x[i] : null, at = (s as Slot)?.at; return readRun(s) ?? (number(at) && !(s as Saved).works ? { at } : null); });
/** Two copies of the same places as one: whichever was touched last, place by place. */
export const newest = (a: readonly Slot[], b: readonly Slot[]): Slot[] => a.map((s, i) => { const o = b[i] ?? null; return (o?.at ?? -1) > (s?.at ?? -1) ? o : s; });
/** Puts a run in the first place with nothing in it. False if there's none. */
export function squeeze(all: Slot[], run: Saved) { const i = all.findIndex((s) => !runIn(s)); if (i < 0) return false; all[i] = { ...run, at: Math.max(run.at, (all[i]?.at ?? -1) + 1) }; return true; }
const runIn = (s: Slot | undefined): Saved | null => (s && "works" in s ? s : null);

/** The runs you've put down. This browser keeps them, apart for each account that has signed in on it, and `Account` keeps an account's the same everywhere. */
export class Runs {
  /** a place was filled or cleared here */ onPut: () => void = () => {};
  constructor(private store: Pick<Storage, "getItem" | "setItem"> = localStorage) { this.rescue(); }
  private get(key: string) { try { return this.store.getItem(key); } catch { return null; /* blocked */ } }
  private set(key: string, v: string) { try { this.store.setItem(key, v); } catch { /* storage is full or blocked, and the run goes on */ } }
  private raw(key: string): unknown { try { return JSON.parse(this.get(key) ?? "[]"); } catch { return null; /* not ours */ } }
  private read(key: string) { return readSlots(this.raw(key)); }
  /** A run with friends used to have a place of its own, after the others. It moves to a free one, and waits for one if there isn't any. `server/accounts.ts` does the same for an account's. */
  private rescue() {
    const raw = this.raw(KEY), run = readRun(Array.isArray(raw) ? raw[SLOTS] : null), was = run ?? readRun(this.raw(SPARE)); if (!was) return; const all = readSlots(raw), fits = squeeze(all, was);
    if (fits) this.set(KEY, JSON.stringify(all)); if (fits || run) this.set(SPARE, JSON.stringify(fits ? null : was));
  }
  /** whose are being shown: an account's name, or nobody's */
  private get key() { const who = this.get(WHOSE); return who ? `${KEY}:${who}` : KEY; }
  /** Read fresh every time, because another tab may have played one. */
  get slots(): Slot[] { return this.read(this.key); }
  get all(): (Saved | null)[] { return this.slots.map(runIn); }
  put(slot: number, run: Saved | null) {
    if (slot < 0 || slot >= SLOTS) return; const all = this.slots, after = (all[slot]?.at ?? -1) + 1;
    // later than what it replaces even if this computer's clock is behind the one that saved that
    all[slot] = run ? { ...run, at: Math.max(run.at, after) } : { at: Math.max(Date.now(), after) }; this.set(this.key, JSON.stringify(all)); this.onPut();
  }
  /** The one played last, or else the first with nothing in it. */
  get latest() { const all = this.all; let best = 0; all.forEach((r, i) => { if ((r?.at ?? 0) > (all[best]?.at ?? 0)) best = i; }); return best; }
  /** The first with nothing in it, or -1. */
  get empty() { return this.all.indexOf(null); }

  /** Shows the runs of whoever is signed in, or with nobody, this browser's own. */
  belong(who: string | null) { if ((this.get(WHOSE) ?? "") !== (who ?? "")) this.set(WHOSE, who ?? ""); }
  /** Takes in the account's copy. True if that changed anything here. */
  merge(theirs: readonly Slot[]) { const was = JSON.stringify(this.slots), now = JSON.stringify(newest(this.slots, theirs)); if (was === now) return false; this.set(this.key, now); return true; }
  /** Moves what was played here before anybody signed in to the account's free places. What there's no room for stays where it is. */
  adopt() {
    if (this.key === KEY) return; const own = this.read(KEY), all = this.slots; let moved = false;
    own.forEach((s, i) => { const run = runIn(s), to = runIn(all[i]) ? all.findIndex((q) => !runIn(q)) : i; if (!run || to < 0) return; all[to] = { ...run, at: Math.max(run.at, (all[to]?.at ?? -1) + 1) }; own[i] = null; moved = true; });
    if (moved) { this.set(this.key, JSON.stringify(all)); this.set(KEY, JSON.stringify(own)); }
  }
  /** Leaves nothing of an account's behind on a computer it has signed out of. */
  forget() { if (this.key !== KEY) this.set(this.key, "[]"); }
}
