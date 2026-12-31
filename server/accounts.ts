import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { plus, readTotals } from "../src/game/totals";
import { cleanUser, type Mine } from "../src/net/protocol";
import { readRun, readSlots, SLOTS, squeeze, type Slot } from "../src/game/runs";
import { openRatings } from "./ratings";

/** Accounts, so your stats and setup follow you between computers. A name and a passkey, nothing else.
 *  The record is the sum of what each browser has sent. Modelled on the one in ThatXliner/jets. */

const COOKIE = "guns_sid", DAY = 86_400_000, STAY = 365 * DAY;
/** A passkey prompt left open longer than this has to start over. */
const PROMPT = 5 * 60_000;
/** Bytes of setup an account can hold. A full set comes to about 3,000. */
const ROOM = 16_000;
/** Prompts one address can start before it has to wait. */
const TRIES = 40, WAIT = 10 * 60_000;

interface User { id: number; name: string; handle: string; totals: string; prefs: string | null }
interface Key { id: string; user_id: number; public_key: Uint8Array; counter: number; transports: string }
/** What a prompt on somebody's screen has to sign, and what for. */
type Prompt = { challenge: string; until: number } & ({ why: "enter" } | { why: "add"; name: string; user: number | null; handle: string });
type Body = Record<string, unknown>;

const say = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } }), no = (error: string, status = 400) => say({ error }, status);
const hash = (s: string) => new Bun.CryptoHasher("sha256").update(s).digest("hex"), secret = (bytes = 32) => Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString("base64url");
const TAKEN = "Somebody has that name. Try another.", NAMES = "Names are 3 to 16 letters, numbers, - or _.", LATE = "That took too long. Try again.", UNSURE = "That passkey didn't check out.", OUT = "You're signed out.";

export function openAccounts(path: string, now = () => Date.now()) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { strict: true, create: true }); db.run("PRAGMA journal_mode = WAL"); db.run("PRAGMA foreign_keys = ON");
  db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, handle TEXT NOT NULL UNIQUE, totals TEXT NOT NULL DEFAULT '{}', prefs TEXT, created INTEGER NOT NULL)");
  db.run("CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, public_key BLOB NOT NULL, counter INTEGER NOT NULL, transports TEXT NOT NULL, created INTEGER NOT NULL)");
  db.run("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, until INTEGER NOT NULL)");
  // a browser resends a batch it never heard back about, and its id makes the second time count for nothing
  db.run("CREATE TABLE IF NOT EXISTS batches (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, id))");
  // a run of zombies for each place an account has, or only when the last one there was cleared out
  db.run("CREATE TABLE IF NOT EXISTS runs (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, place INTEGER NOT NULL, at INTEGER NOT NULL, run TEXT NOT NULL, PRIMARY KEY (user_id, place))");
  const ratings = openRatings(db, now);
  const q = {
    runs: db.query<{ place: number; run: string }, [number]>("SELECT place, run FROM runs WHERE user_id = ?"),
    dropRun: db.query<null, [number, number]>("DELETE FROM runs WHERE user_id = ? AND place = ?"),
    /** whichever was touched last stays */ putRun: db.query<null, [number, number, number, string]>("INSERT INTO runs (user_id, place, at, run) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, place) DO UPDATE SET at = excluded.at, run = excluded.run WHERE excluded.at > at"),
    named: db.query<User, [string]>("SELECT * FROM users WHERE name_key = ?"), user: db.query<User, [number]>("SELECT * FROM users WHERE id = ?"),
    join: db.query<{ id: number }, [string, string, string, number]>("INSERT INTO users (name, name_key, handle, created) VALUES (?, ?, ?, ?) RETURNING id"),
    totals: db.query<null, [string, number]>("UPDATE users SET totals = ? WHERE id = ?"), prefs: db.query<null, [string, number]>("UPDATE users SET prefs = ? WHERE id = ?"),
    key: db.query<Key, [string]>("SELECT * FROM passkeys WHERE id = ?"), keys: db.query<Key, [number]>("SELECT * FROM passkeys WHERE user_id = ?"),
    addKey: db.query<null, [string, number, Uint8Array, number, string, number]>("INSERT INTO passkeys (id, user_id, public_key, counter, transports, created) VALUES (?, ?, ?, ?, ?, ?)"), used: db.query<null, [number, string]>("UPDATE passkeys SET counter = ? WHERE id = ?"),
    session: db.query<{ user_id: number }, [string, number]>("SELECT user_id FROM sessions WHERE token_hash = ? AND until > ?"), enter: db.query<null, [string, number, number]>("INSERT INTO sessions (token_hash, user_id, until) VALUES (?, ?, ?)"), leave: db.query<null, [string]>("DELETE FROM sessions WHERE token_hash = ?"),
    batch: db.query<null, [number, string, number]>("INSERT OR IGNORE INTO batches (user_id, id, at) VALUES (?, ?, ?)"), oldSessions: db.query<null, [number]>("DELETE FROM sessions WHERE until < ?"), oldBatches: db.query<null, [number]>("DELETE FROM batches WHERE at < ?"),
  };
  const prompts = new Map<string, Prompt>(), tries = new Map<string, { n: number; until: number }>();

  const runsOf = (id: number) => {
    const out: unknown[] = []; for (const r of q.runs.all(id)) out[r.place] = JSON.parse(r.run); const all = readSlots(out);
    // a run with friends used to have a place of its own, after the others. It moves to a free one, once there is one
    const old = readRun(out[SLOTS]); if (old && squeeze(all, old)) db.transaction(() => { all.forEach((s, i) => { if (s) q.putRun.run(id, i, s.at, JSON.stringify(s)); }); q.dropRun.run(id, SLOTS); })();
    return all;
  };
  const mine = (u: User): Mine => ({ runs: runsOf(u.id), user: { name: u.name, passkeys: q.keys.all(u.id).length }, totals: readTotals(JSON.parse(u.totals)), prefs: u.prefs === null ? null : JSON.parse(u.prefs), rating: ratings.standing(u.id) });
  const token = (req: Request) => { for (const part of (req.headers.get("cookie") ?? "").split(";")) { const [k, ...v] = part.trim().split("="); if (k === COOKIE) return v.join("="); } return null; };
  const who = (req: Request) => { const t = token(req), s = t ? q.session.get(hash(t), now()) : null; return s ? q.user.get(s.user_id) : null; };
  const local = (req: Request) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.get("host") ?? "");
  const cookie = (req: Request, value: string, seconds: number) => ({ "set-cookie": `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${local(req) ? "" : "; Secure"}` });
  const enter = (req: Request, u: User) => { const t = secret(); q.enter.run(hash(t), u.id, now() + STAY); return say(mine(u), 200, cookie(req, t, STAY / 1000)); };
  /** The site a passkey belongs to, and the page it may be used from: the one this request came through. */
  const site = (req: Request) => { const host = req.headers.get("host") ?? new URL(req.url).host, origin = req.headers.get("origin"); return { rpID: host.replace(/:\d+$/, ""), origins: origin && URL.parse(origin)?.host === host ? [origin] : [`https://${host}`] }; };
  const ask = (p: Prompt) => { for (const [k, v] of prompts) if (v.until < now()) prompts.delete(k); const id = secret(16); prompts.set(id, p); return id; };
  /** Each prompt can be answered once. */
  const answer = <W extends Prompt["why"]>(id: unknown, why: W) => { const p = typeof id === "string" ? prompts.get(id) : undefined; if (p) prompts.delete(id as string); return p && p.until > now() && p.why === why ? (p as Extract<Prompt, { why: W }>) : null; };
  const often = (ip: string) => { for (const [k, v] of tries) if (v.until < now()) tries.delete(k); const t = tries.get(ip) ?? { n: 0, until: now() + WAIT }; tries.set(ip, t); return ++t.n > TRIES; };

  const routes: Record<string, (req: Request, b: Body, ip: string) => Promise<Response> | Response> = {
    "GET /api/me": (req) => { const u = who(req); return say(u ? mine(u) : { user: null }); },
    "POST /api/leave": (req) => { const t = token(req); if (t) q.leave.run(hash(t)); return say({ user: null }, 200, cookie(req, "", 0)); },

    // a passkey for a new account, or one more for the account you're signed in to
    "POST /api/passkey/add": async (req, b, ip) => {
      if (often(ip)) return no("Too many tries. Wait a few minutes.", 429);
      const u = who(req), name = u ? u.name : cleanUser(b.name); if (!name) return no(NAMES); if (!u && q.named.get(name.toLowerCase())) return no(TAKEN, 409);
      const handle = u?.handle ?? secret(), options = await generateRegistrationOptions({ rpName: "Sniper Pro Max", rpID: site(req).rpID, userName: name, userID: new Uint8Array(Buffer.from(handle, "base64url")), attestationType: "none", excludeCredentials: u ? q.keys.all(u.id).map((k) => ({ id: k.id, transports: JSON.parse(k.transports) })) : [], authenticatorSelection: { residentKey: "required", userVerification: "preferred" } });
      return say({ prompt: ask({ why: "add", challenge: options.challenge, until: now() + PROMPT, name, user: u?.id ?? null, handle }), options });
    },
    "POST /api/passkey/added": async (req, b) => {
      const p = answer(b.prompt, "add"), { rpID, origins } = site(req); if (!p) return no(LATE); if (p.user !== null && who(req)?.id !== p.user) return no(OUT, 401);
      const v = await verifyRegistrationResponse({ response: b.response as RegistrationResponseJSON, expectedChallenge: p.challenge, expectedOrigin: origins, expectedRPID: rpID, requireUserVerification: false }).catch(() => null); if (!v?.verified) return no(UNSURE);
      const c = v.registrationInfo.credential;
      try { const id = db.transaction(() => { const id = p.user ?? q.join.get(p.name, p.name.toLowerCase(), p.handle, now())!.id; q.addKey.run(c.id, id, c.publicKey, c.counter, JSON.stringify(c.transports ?? []), now()); return id; })(), u = q.user.get(id)!; return p.user === null ? enter(req, u) : say(mine(u)); }
      catch { return no(p.user === null ? TAKEN : "That passkey is already on your account.", 409); }
    },
    "POST /api/passkey/enter": async (req, _, ip) => {
      if (often(ip)) return no("Too many tries. Wait a few minutes.", 429);
      const options = await generateAuthenticationOptions({ rpID: site(req).rpID, userVerification: "preferred" }); return say({ prompt: ask({ why: "enter", challenge: options.challenge, until: now() + PROMPT }), options });
    },
    "POST /api/passkey/entered": async (req, b) => {
      const p = answer(b.prompt, "enter"), { rpID, origins } = site(req); if (!p) return no(LATE);
      const response = b.response as AuthenticationResponseJSON, k = typeof response?.id === "string" ? q.key.get(response.id) : null; if (!k) return no("No account here uses that passkey.", 401);
      const v = await verifyAuthenticationResponse({ response, expectedChallenge: p.challenge, expectedOrigin: origins, expectedRPID: rpID, credential: { id: k.id, publicKey: new Uint8Array(k.public_key), counter: k.counter, transports: JSON.parse(k.transports) }, requireUserVerification: false }).catch(() => null); if (!v?.verified) return no(UNSURE, 401);
      q.used.run(v.authenticationInfo.newCounter, k.id); return enter(req, q.user.get(k.user_id)!);
    },

    // what a browser has gained since it last sent
    "POST /api/stats": (req, b) => {
      const u = who(req), id = b.id; if (!u) return no(OUT, 401); if (typeof id !== "string" || id.length < 8 || id.length > 64) return no("Bad batch");
      return say({ totals: db.transaction(() => { const had = readTotals(JSON.parse(q.user.get(u.id)!.totals)); if (!q.batch.run(u.id, id, now()).changes) return had; const t = plus(had, readTotals(b.gain)); q.totals.run(JSON.stringify(t), u.id); return t; })() });
    },
    // the setup as you last left it anywhere; the browser that reads it back checks it
    "POST /api/prefs": (req, b) => { const u = who(req); if (!u) return no(OUT, 401); const p = b.prefs, s = JSON.stringify(p ?? null); if (!p || typeof p !== "object" || Array.isArray(p) || s.length > ROOM) return no("Bad setup"); q.prefs.run(s, u.id); return say({ ok: true }); },
    // the runs of zombies somebody has put down, wherever they last played each
    "GET /api/runs": (req) => { const u = who(req); return u ? say({ runs: runsOf(u.id) }) : no(OUT, 401); },
    "POST /api/runs": (req, b) => {
      const u = who(req); if (!u) return no(OUT, 401); if (!Array.isArray(b.runs)) return no("Bad runs");
      // a clock that runs far ahead can't keep a place for good
      db.transaction(() => readSlots(b.runs).forEach((s: Slot, i) => { if (!s) return; const at = Math.min(Math.floor(s.at), now() + 60_000); q.putRun.run(u.id, i, at, JSON.stringify({ ...s, at })); }))(); return say({ runs: runsOf(u.id) });
    },
  };

  return {
    /** Whoever a request is from, if they're signed in. */
    userOf(req: Request): { id: number; name: string } | null { const u = who(req); return u ? { id: u.id, name: u.name } : null; },
    ratings,
    /** The answer to an /api request, or null for anything else. */
    handle(req: Request, ip: string): Promise<Response> | null {
      const { pathname } = new URL(req.url); if (!pathname.startsWith("/api/")) return null;
      return (async () => {
        const at = `${req.method} ${pathname}`; if (!Object.hasOwn(routes, at)) return no("Not found", 404);
        // a form on another site can post here, but it can't send this header
        if (req.method === "POST" && !req.headers.get("content-type")?.startsWith("application/json")) return no("Send JSON", 415);
        const b = req.method === "POST" ? await req.json().catch(() => null) as Body | null : {}; return b && typeof b === "object" ? routes[at]!(req, b, ip) : no("Send JSON");
      })();
    },
    /** Forgets old sessions, and batches nobody will send again. */
    tidy() { q.oldSessions.run(now()); q.oldBatches.run(now() - 90 * DAY); },
    close: () => db.close(),
  };
}
