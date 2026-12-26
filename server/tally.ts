import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DIFFICULTY, GUNS, LEVELS, type Difficulty } from "../src/game/config";

/** Public totals across every player. Each browser sends one record per finished match, kept under a random id and no name.
 *  Umami keeps its own copy of the events; this one can be added up and shown on /stats. */

const SECOND = 1000, DAY = 86_400_000;
/** One match from an address every so often, and this many a day. */
const GAP = 15 * SECOND, PER_DAY = 300;
/** Seconds of a cached answer. */
const CACHE = 60 * SECOND;
/** Short words from a safe set of characters: ids, display names, a few spaces. */
const WORD = /^[\w .:+'-]*$/, ID = /^[\w-]{8,64}$/;
/** The longest each text can be. */
const TEXT = { map: 32, mode: 32, bots: 24, gun: 40, character: 32, legs: 16, second: 40, knife: 40, nade: 40, parts: 160 } as const;
/** The most each number can be. A match over any of these is made up. Seconds are 6 hours. */
/** The most of each a real match could hold. More than that and it was made up, or a tab left open for a day. */
export const MOST = { level: 1000, seconds: 6 * 3600, kills: 1000, assists: 1000, deaths: 1000, streak: 1000, heads: 1000, shots: 100_000, hits: 100_000, points: 10_000_000, xp: 10_000_000, longest: 3000, multi: 100, triples: 1000, walls: 1000 } as const;
const RESULTS = ["won", "lost", "left"], WEAPONS = 40, YEAR = /^\d{4}$/;
/** What each weapon row can hold. */
const SHOTS = { kills: 1000, heads: 1000, shots: MOST.shots, hits: MOST.hits } as const;
const COLUMNS = ["id", "player", "at", ...Object.keys(TEXT), "result", ...Object.keys(MOST)] as const;
type Weapon = { gun: string; kills: number; heads: number; shots: number; hits: number };
/** A finished match. The old ones carried over from Umami have `null` for what they never recorded. */
export type Match = { id: string; player: string; at: number } & Record<keyof typeof TEXT | "result", string | null> & Record<keyof typeof MOST, number | null> & { weapons?: Weapon[] };

export const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS matches (id TEXT PRIMARY KEY, player TEXT NOT NULL, at INTEGER NOT NULL, map TEXT, mode TEXT, bots TEXT, gun TEXT, character TEXT, legs TEXT, second TEXT, knife TEXT, nade TEXT, parts TEXT, result TEXT, level INTEGER, seconds INTEGER, kills INTEGER, assists INTEGER, deaths INTEGER, streak INTEGER, heads INTEGER, shots INTEGER, hits INTEGER, points INTEGER, xp INTEGER, longest INTEGER, multi INTEGER, triples INTEGER, walls INTEGER)",
  "CREATE INDEX IF NOT EXISTS matches_at ON matches (at)",
  "CREATE TABLE IF NOT EXISTS weapons (match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE, gun TEXT NOT NULL, kills INTEGER, heads INTEGER, shots INTEGER, hits INTEGER)",
  "CREATE INDEX IF NOT EXISTS weapons_match ON weapons (match_id)",
];
/** Opens the file (made if missing) with its tables. */
export function openDatabase(path: string) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { strict: true, create: true }); db.run("PRAGMA journal_mode = WAL"); db.run("PRAGMA foreign_keys = ON"); for (const s of SCHEMA) db.run(s); return db;
}
/** The statement that adds one match, then its weapons. A match already there is skipped whole. */
export function adder(db: Database) {
  const one = db.query<null, any[]>(`INSERT OR IGNORE INTO matches (${COLUMNS.join(", ")}) VALUES (${COLUMNS.map(() => "?").join(", ")})`), gun = db.query<null, [string, string, number, number, number, number]>("INSERT INTO weapons (match_id, gun, kills, heads, shots, hits) VALUES (?, ?, ?, ?, ?, ?)");
  /** @returns whether it was new */
  return db.transaction((m: Match) => { if (!one.run(...COLUMNS.map((c) => (m as Record<string, unknown>)[c] ?? null)).changes) return false; for (const w of m.weapons ?? []) gun.run(m.id, w.gun, w.kills, w.heads, w.shots, w.hits); return true; });
}

const text = (v: unknown, most: number) => typeof v === "string" && v.length <= most && WORD.test(v) ? v : null;
const count = (v: unknown, most: number) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= most ? v : null;
/** A match a browser sent, if every part of it is the right kind and size; otherwise null. The server sets `at`. */
export function readMatch(raw: unknown, at: number): Match | null {
  const b = raw as Record<string, unknown> | null; if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const m: Record<string, unknown> = { at }; if (typeof b.id !== "string" || !ID.test(b.id) || typeof b.player !== "string" || !ID.test(b.player)) return null; m.id = b.id; m.player = b.player;
  for (const [k, n] of Object.entries(TEXT)) if ((m[k] = text(b[k], n)) === null) return null;
  if (typeof b.result !== "string" || !RESULTS.includes(b.result)) return null; m.result = b.result;
  for (const [k, n] of Object.entries(MOST)) if ((m[k] = count(b[k], n)) === null) return null;
  if (!Array.isArray(b.weapons) || b.weapons.length > WEAPONS) return null;
  const weapons: Weapon[] = []; for (const w of b.weapons as Record<string, unknown>[]) { const gun = w && text(w.gun, TEXT.gun), nums = w && Object.entries(SHOTS).map(([k, n]) => count(w[k], n)); if (!gun || !nums || nums.includes(null)) return null; weapons.push({ gun, kills: nums[0]!, heads: nums[1]!, shots: nums[2]!, hits: nums[3]! }); }
  m.weapons = weapons; return m as Match;
}

const say = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } }), no = (error: string, status = 400) => say({ error }, status);
const NAMES = new Map(GUNS.map((g) => [g.id, g.name])), per = (kills: number, over: number) => (over > 0 ? Math.round((kills / over) * 100) / 100 : null);
type Row = Record<string, number | string | null>;

export function openTally(path: string, now = () => Date.now()) {
  const db = openDatabase(path), add = adder(db), seen = new Map<string, { last: number; day: number; until: number }>(), cache = new Map<string, { until: number; body: string }>();
  const all = (sql: string) => { const q = db.query<Row, [number, number]>(sql); return (from: number, to: number) => q.all(from, to); };
  const W = "WHERE at >= ?1 AND at < ?2", LIVE = "mode NOT LIKE 'live %' AND mode NOT LIKE '1v1 %'";
  const q = {
    totals: db.query<Row, [number, number]>(`SELECT COUNT(DISTINCT player) players, COUNT(*) matches, TOTAL(seconds) seconds, TOTAL(kills) kills, TOTAL(assists) assists, TOTAL(deaths) deaths, TOTAL(heads) heads, TOTAL(shots) shots, TOTAL(hits) hits, TOTAL(points) points, TOTAL(xp) xp, COALESCE(MAX(longest), 0) longest, COALESCE(MAX(multi), 0) multi, COALESCE(MAX(streak), 0) streak, COALESCE(SUM(result = 'won'), 0) wins, COALESCE(SUM(result = 'lost'), 0) losses FROM matches ${W}`),
    // offline matches only: an online room's bots are whatever the room says, not a level somebody chose
    levels: all(`SELECT bots, COUNT(*) matches, TOTAL(seconds) seconds, TOTAL(kills) kills, TOTAL(deaths) deaths FROM matches ${W} AND bots IS NOT NULL AND ${LIVE} GROUP BY bots`),
    weapons: all(`SELECT w.gun gun, TOTAL(w.kills) kills, TOTAL(w.heads) heads, TOTAL(w.shots) shots, TOTAL(w.hits) hits FROM weapons w JOIN matches m ON m.id = w.match_id WHERE m.at >= ?1 AND m.at < ?2 GROUP BY w.gun HAVING TOTAL(w.kills) > 0 ORDER BY TOTAL(w.kills) DESC LIMIT 25`),
    picks: all(`SELECT gun, COUNT(*) matches FROM matches ${W} AND gun IS NOT NULL GROUP BY gun ORDER BY matches DESC LIMIT 25`),
    maps: all(`SELECT map, COUNT(*) matches FROM matches ${W} AND map IS NOT NULL GROUP BY map ORDER BY matches DESC`),
    legs: all(`SELECT legs, COUNT(*) matches, TOTAL(seconds) seconds, TOTAL(kills) kills, TOTAL(deaths) deaths FROM matches ${W} AND legs IS NOT NULL GROUP BY legs ORDER BY matches DESC`),
    days: all(`SELECT strftime('%Y-%m-%d', at / 1000, 'unixepoch') at, COUNT(*) matches FROM matches ${W} GROUP BY 1 ORDER BY 1`),
    months: all(`SELECT strftime('%Y-%m', at / 1000, 'unixepoch') at, COUNT(*) matches FROM matches ${W} GROUP BY 1 ORDER BY 1`),
    years: db.query<{ year: string }, []>("SELECT DISTINCT strftime('%Y', at / 1000, 'unixepoch') year FROM matches ORDER BY 1 DESC"),
  };
  /** The page's numbers, for one calendar year in UTC or all time. */
  const build = (year: number | null) => {
    const from = year === null ? 0 : Date.UTC(year, 0, 1), to = year === null ? 8.64e15 : Date.UTC(year + 1, 0, 1), t = q.totals.get(from, to)!;
    const order = (b: unknown) => { const i = LEVELS.indexOf(b as never); return i < 0 ? LEVELS.length : i; };
    const rates = <R extends Row>(r: R) => ({ ...r, name: DIFFICULTY[r.bots as Difficulty]?.name ?? String(r.bots), perMinute: per(+r.kills!, +r.seconds! / 60), kd: per(+r.kills!, Math.max(1, +r.deaths!)) });
    return { year, years: q.years.all().map((r) => +r.year), totals: t, accuracy: per(+t.hits!, +t.shots!), levels: q.levels(from, to).map(rates).sort((a, b) => order(a.bots) - order(b.bots)), weapons: q.weapons(from, to), picks: q.picks(from, to).map((r) => ({ ...r, name: NAMES.get(r.gun as string) ?? r.gun })), maps: q.maps(from, to), legs: q.legs(from, to).map(rates), series: year === null ? { unit: "month", rows: q.months(from, to) } : { unit: "day", rows: q.days(from, to) } };
  };
  /** Over the limit for this address? Counts only once the match proves good. */
  const limit = (ip: string) => { for (const [k, v] of seen) if (v.until < now()) seen.delete(k); const s = seen.get(ip); return !!s && (now() - s.last < GAP || s.day >= PER_DAY); };
  const note = (ip: string) => { const s = seen.get(ip) ?? { last: 0, day: 0, until: now() + DAY }; s.last = now(); s.day++; seen.set(ip, s); };

  return {
    /** The answer to POST /api/match and GET /api/stats, or null for anything else. */
    handle(req: Request, ip: string): Promise<Response> | Response | null {
      const { pathname, searchParams } = new URL(req.url);
      if (req.method === "GET" && pathname === "/api/stats") {
        const y = searchParams.get("year"); if (y !== null && !YEAR.test(y)) return no("Bad year"); const key = y ?? "all", hit = cache.get(key);
        let body = hit && hit.until > now() ? hit.body : null; if (!body) { body = JSON.stringify(build(y === null ? null : +y)); cache.set(key, { until: now() + CACHE, body }); }
        return new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
      }
      if (req.method !== "POST" || pathname !== "/api/match") return null;
      return (async () => {
        if (limit(ip)) return no("Slow down", 429);
        // a beacon goes out as plain text, so the body is parsed whatever it's called
        const m = readMatch(await req.text().then((t) => JSON.parse(t)).catch(() => null), now()); if (!m) return no("Bad match");
        note(ip); return say({ ok: true, new: add(m) });
      })();
    },
    close: () => db.close(),
  };
}
