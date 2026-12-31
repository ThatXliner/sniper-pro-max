import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type { Career } from "../game/career";
import { apart, prefsOf, readPrefs, stockPrefs, type Prefs, type Settings } from "../game/config";
import { empty, none, plus, readTotals, since, type Totals } from "../game/totals";
import { readSlots, Runs, type Slot } from "../game/runs";
import type { Mine } from "./protocol";

/** This browser's tally as of the last batch the account took, a batch it hasn't answered yet, and what still waits: a question about old stats, one about the setup, and a setup not sent. */
const SENT = "sniper-pro-max-sent", BATCH = "sniper-pro-max-batch", ASK = "sniper-pro-max-ask", ASK_SETUP = "sniper-pro-max-ask-setup", UNSENT = "sniper-pro-max-unsent", /** what was here before you signed in stays out of the account */ APART = "sniper-pro-max-apart";
/** Milliseconds a changed setup sits still before it's sent. */
const SETTLE = 1500;
interface Batch { id: string; /** whose account it was for */ to: string; gain: Totals; upTo: Totals }
interface Reply extends Partial<Mine> { error?: string; prompt?: string; options?: unknown }
type Shelf = Pick<Storage, "getItem" | "setItem" | "removeItem">;
/** What the browser and the server do for an account, so a test can stand in for both. */
export interface Reach { fetch(path: string, init?: RequestInit): Promise<Response>; make(options: never): Promise<unknown>; use(options: never): Promise<unknown> }
const REAL: Reach = { fetch: (path, init) => fetch(path, init), make: (o) => startRegistration({ optionsJSON: o }), use: (o) => startAuthentication({ optionsJSON: o }) };

/** Who's signed in, and keeping their record in step.
 *  This browser's own tally is never rewritten. What it has gained since it last sent goes up as a batch, and the account adds each batch once. Signing in somewhere with a tally the account hasn't seen asks first, since it could be a friend's computer. The setup is simpler: the last one saved anywhere wins, and signing in where they differ asks which to keep. */
export class Account {
  user: Mine["user"] | null = null; /** how you stand on the ranked ladder */ rating: Mine["rating"] = null; /** the server has said whether you're signed in */ known = false;
  /** stats this browser has and the account doesn't, waiting for an answer */ offer: Totals | null = null;
  /** the account's setup, where this browser's is different, waiting for an answer */ setup: Prefs | null = null;
  onChange: () => void = () => {};
  private total = none(); private theirs: Prefs | null = null; private sending = false; private timer: ReturnType<typeof setTimeout> | undefined; private later: ReturnType<typeof setTimeout> | undefined; /** when each of the account's runs was last touched, as far as this browser has heard */ private heard: number[] = [];
  constructor(private career: Career, private s: Settings, /** puts the account's setup to use here */ private wear: (p: Prefs) => void, private keep: Shelf = localStorage, private reach: Reach = REAL, /** the runs of zombies put down here */ readonly runs = new Runs(keep)) { runs.onPut = () => { if (!this.user) return; clearTimeout(this.later); this.later = setTimeout(() => void this.sendRuns(), SETTLE); }; }

  private read(key: string): unknown { try { return JSON.parse(this.keep.getItem(key) ?? "null"); } catch { return null; } }
  private write(key: string, v: unknown) { try { if (v === null) this.keep.removeItem(key); else this.keep.setItem(key, JSON.stringify(v)); } catch { /* a private window */ } }
  private get sent() { return readTotals(this.read(SENT)); }
  private get batch(): Batch | null { const b = this.read(BATCH) as Partial<Batch> | null; return b && typeof b.id === "string" && typeof b.to === "string" ? { id: b.id, to: b.to, gain: readTotals(b.gain), upTo: readTotals(b.upTo) } : null; }

  /** Your record: the account's, with whatever this browser hasn't sent yet on top. */
  get totals(): Totals { return !this.user ? this.career.totals : this.offer ? this.total : plus(this.total, since(this.career.totals, this.sent)); }
  /** How this browser's setup differs from the account's. */
  get differs() { return this.setup ? apart(this.setup, prefsOf(this.s)) : []; }

  private async call(path: string, body?: unknown): Promise<Reply> {
    // a page on its way out can still finish these
    const r = await this.reach.fetch(path, body === undefined ? undefined : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => { throw new Error("Couldn't reach the server."); }), d = await r.json().catch(() => ({})) as Reply;
    if (!r.ok) { if (r.status === 401 && this.user && (path === "/api/stats" || path === "/api/prefs" || path === "/api/runs")) this.forget(); throw new Error(d.error ?? "Couldn't reach the server."); }
    if (d.user !== undefined) { this.user = d.user; this.known = true; if (!d.user) this.rating = null; this.runs.belong(d.user?.name ?? null); } if (d.runs !== undefined && this.user) this.hear(readSlots(d.runs)); if (d.rating !== undefined) this.rating = d.rating; if (d.totals) this.total = readTotals(d.totals); if (d.prefs !== undefined) this.theirs = d.prefs === null ? null : readPrefs(d.prefs); return d;
  }
  private forget() { this.user = this.offer = this.setup = this.theirs = this.rating = null; this.total = none(); this.heard = []; this.runs.belong(null); this.onChange(); }

  private hear(theirs: Slot[]) { this.heard = theirs.map((s) => s?.at ?? -1); this.runs.merge(theirs); }
  /** Sends the runs the account has an older copy of, or none. False if it couldn't. */
  private async sendRuns() {
    clearTimeout(this.later); if (!this.user) return true; const mine = this.runs.slots; if (!mine.some((s, i) => s && s.at > (this.heard[i] ?? -1))) return true;
    try { await this.call("/api/runs", { runs: mine }); this.heard = this.heard.map((at, i) => Math.max(at, mine[i]?.at ?? -1)); return true; } catch { return false; /* sent at the next visit */ }
  }
  /** Has the runs as they are now, in case you've been playing somewhere else. */
  async pull() { if (!this.user) return; const was = JSON.stringify(this.runs.slots); try { await this.call("/api/runs"); await this.sendRuns(); } catch { /* what's here will do */ } if (JSON.stringify(this.runs.slots) !== was) this.onChange(); }
  private async adopt() { if (!this.user || this.read(ASK) || this.read(APART)) return; this.runs.adopt(); await this.sendRuns(); }

  /** Finds out who's signed in here and catches up both ways. */
  async refresh() {
    try {
      await this.call("/api/me"); if (!this.user) return;
      if (this.read(ASK_SETUP)) this.askSetup(); else if (this.theirs && !this.read(UNSENT)) this.follow(); else await this.sendSetup();
      if (this.read(ASK)) this.ask(); else await this.sync(); await this.adopt();
    } catch { /* the game plays on without it */ } finally { this.known = true; this.onChange(); }
  }

  /** Sends what this browser has gained. A batch left over from before goes first. */
  async sync() {
    if (!this.user || this.offer || this.sending) return; this.sending = true;
    try {
      for (let i = 0; i < 2 && this.user; i++) {
        let b = this.batch;
        if (!b) { const now = this.career.totals, gain = since(now, this.sent); if (empty(gain)) break; b = { id: crypto.randomUUID(), to: this.user.name, gain, upTo: now }; this.write(BATCH, b); }
        await this.call("/api/stats", { id: b.id, gain: b.gain });
        // another tab may have finished this one and moved on
        if (this.batch?.id === b.id) { this.write(SENT, b.upTo); this.write(BATCH, null); }
      }
    } catch { /* it waits for the next try */ } finally { this.sending = false; this.onChange(); }
  }

  /** Settings were saved. Call it as often as they are. */
  changed() { if (!this.user || this.setup || (this.theirs && this.same(this.theirs))) return; this.write(UNSENT, true); clearTimeout(this.timer); this.timer = setTimeout(() => void this.sendSetup(), SETTLE); }
  private same(p: Prefs) { return JSON.stringify(p) === JSON.stringify(prefsOf(this.s)); }
  private async sendSetup() { clearTimeout(this.timer); if (!this.user || this.setup) return; const p = prefsOf(this.s); if (this.theirs && this.same(this.theirs)) { this.write(UNSENT, null); return; } this.write(UNSENT, true); try { await this.call("/api/prefs", { prefs: p }); this.theirs = p; if (this.same(p)) this.write(UNSENT, null); } catch { /* sent at the next visit */ } }
  /** Sends anything still waiting, for a page about to close. */
  flush() { void this.sync(); void this.sendRuns(); if (this.read(UNSENT)) void this.sendSetup(); }
  private follow() { const p = this.theirs!; this.write(UNSENT, null); if (!this.same(p)) this.wear(structuredClone(p)); }

  private askSetup() {
    const mine = prefsOf(this.s), p = this.theirs; this.write(ASK_SETUP, null);
    if (!p) return void this.sendSetup(); if (!apart(p, mine).length || !apart(stockPrefs(), mine).length) return this.follow();
    this.write(ASK_SETUP, true); this.setup = p;
  }
  private ask() { const gain = since(this.career.totals, this.sent); this.write(BATCH, null); if (!(gain.kills || gain.shots || gain.deaths)) { this.write(ASK, null); return; } this.write(ASK, true); this.offer = gain; }
  /** Adds this browser's stats to the account, or leaves them out of it for good. */
  async answer(add: boolean) { if (!add) { this.write(SENT, this.career.totals); this.write(APART, true); } this.write(ASK, null); this.offer = null; await this.adopt(); await this.sync(); }
  /** Takes the account's setup, or makes this browser's the account's. */
  async settle(theirs: boolean) { this.write(ASK_SETUP, null); this.setup = null; if (theirs) this.follow(); else await this.sendSetup(); this.onChange(); }

  /** Makes an account with a passkey. What this browser has is what you're keeping, so it all goes in. */
  async create(name: string) { await this.prompt("add", { name }); this.write(BATCH, null); this.write(ASK, null); if (!this.s.name) this.wear({ ...prefsOf(this.s), name: this.user!.name }); await this.sendSetup(); await this.adopt(); await this.sync(); }
  /** Another passkey for the same account, for a computer the first one doesn't reach. */
  async another() { await this.prompt("add", {}); this.onChange(); }
  async enter() {
    await this.prompt("enter", {});
    // a batch for this same account may have arrived without this browser hearing so; its id sorts that out before anyone is asked anything
    const b = this.batch; if (b && b.to === this.user!.name) try { await this.call("/api/stats", { id: b.id, gain: b.gain }); this.write(SENT, b.upTo); } catch { /* it becomes part of the question */ }
    this.askSetup(); this.ask(); await this.adopt(); await this.sync(); this.onChange();
  }
  private async prompt(why: "add" | "enter", body: object) { const { prompt, options } = await this.call(`/api/passkey/${why}`, body), response = await (why === "add" ? this.reach.make : this.reach.use)(options as never); await this.call(`/api/passkey/${why}ed`, { prompt, response }); }
  /** This browser keeps its own tally, which the account has already counted. */
  async leave() { if (await this.sendRuns()) this.runs.forget(); await this.sync(); if (this.read(UNSENT)) await this.sendSetup(); await this.call("/api/leave", {}); for (const k of [ASK, ASK_SETUP, UNSENT, APART]) this.write(k, null); this.forget(); }
}

/** A failed passkey prompt in plain words, or nothing when somebody just closed it. */
export const excuse = (e: unknown) => { const { name, message } = e instanceof Error ? e : { name: "", message: "Something went wrong." }; return name === "NotAllowedError" || name === "AbortError" ? "" : name === "InvalidStateError" ? "This device already has a passkey for your account." : message; };
