import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Closed } from "./rotation";

/** Every vote between public matches, with its map: what people thought of the one they'd just played, and of each one on offer for the next.
 *  Nothing says who voted. `bun tools/map-ratings.ts` adds it up. */

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS breaks (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, room TEXT NOT NULL, played TEXT NOT NULL, won TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS offered (break_id INTEGER NOT NULL REFERENCES breaks(id) ON DELETE CASCADE, map TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS votes (break_id INTEGER NOT NULL REFERENCES breaks(id) ON DELETE CASCADE, map TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('rate', 'pick')), vote INTEGER NOT NULL CHECK (vote IN (-1, 1)))",
  "CREATE INDEX IF NOT EXISTS offered_map ON offered (map)",
  "CREATE INDEX IF NOT EXISTS votes_map ON votes (map, kind)",
];

/** How a map has done: how often it was on offer and won, and its 👍 and 👎 as a choice and after a match on it. */
export interface Rating { map: string; shown: number; won: number; pickUp: number; pickDown: number; played: number; rateUp: number; rateDown: number }

export function openMapVotes(path: string, now = () => Date.now()) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { strict: true, create: true }); db.run("PRAGMA journal_mode = WAL"); db.run("PRAGMA foreign_keys = ON"); for (const s of SCHEMA) db.run(s);
  const brk = db.query<{ id: number }, [number, string, string, string]>("INSERT INTO breaks (at, room, played, won) VALUES (?, ?, ?, ?) RETURNING id"), offer = db.query<null, [number, string]>("INSERT INTO offered (break_id, map) VALUES (?, ?)"), vote = db.query<null, [number, string, string, number]>("INSERT INTO votes (break_id, map, kind, vote) VALUES (?, ?, ?, ?)");
  const save = db.transaction((c: Closed) => {
    const id = brk.get(now(), c.room, c.played, c.won)!.id;
    for (const v of c.rated) if (v) vote.run(id, c.played, "rate", v);
    for (const p of c.picks) { offer.run(id, p.map); for (const v of p.thumbs) if (v) vote.run(id, p.map, "pick", v); }
  });
  const sum = (kind: string, v: number) => `(SELECT COUNT(*) FROM votes WHERE votes.map = m.map AND kind = '${kind}' AND vote = ${v})`;
  const ratings = db.query<Rating, []>(`SELECT m.map map, (SELECT COUNT(*) FROM offered o WHERE o.map = m.map) shown, (SELECT COUNT(*) FROM breaks b WHERE b.won = m.map) won, ${sum("pick", 1)} pickUp, ${sum("pick", -1)} pickDown, (SELECT COUNT(*) FROM breaks b WHERE b.played = m.map) played, ${sum("rate", 1)} rateUp, ${sum("rate", -1)} rateDown
    FROM (SELECT map FROM offered UNION SELECT played FROM breaks UNION SELECT map FROM votes) m ORDER BY m.map`);
  return {
    /** Keeps a finished vote. Never throws: a vote that couldn't be kept is no reason to stop the match. */
    save(c: Closed) { try { save(c); } catch (e) { console.error("map vote", e); } },
    ratings: () => ratings.all(),
    close: () => db.close(),
  };
}
