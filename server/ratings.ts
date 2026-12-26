import type { Database } from "bun:sqlite";
import { START, duel, type Rated, type Standing } from "../src/net/glicko";

/** The ranked ladder, kept in the accounts database beside the accounts it rates. */
export function openRatings(db: Database, now = () => Date.now()) {
  db.run("CREATE TABLE IF NOT EXISTS ratings (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, r REAL NOT NULL, rd REAL NOT NULL, vol REAL NOT NULL, wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)");
  // a match is settled once, so a second word about it only repeats the first answer
  db.run("CREATE TABLE IF NOT EXISTS matches (id TEXT PRIMARY KEY, winner INTEGER NOT NULL, loser INTEGER NOT NULL, result TEXT NOT NULL, at INTEGER NOT NULL)");
  interface Row { r: number; rd: number; vol: number; wins: number; losses: number }
  const q = {
    row: db.query<Row, [number]>("SELECT r, rd, vol, wins, losses FROM ratings WHERE user_id = ?"),
    put: db.query<null, [number, number, number, number, number, number, number]>("INSERT INTO ratings (user_id, r, rd, vol, wins, losses, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET r = excluded.r, rd = excluded.rd, vol = excluded.vol, wins = excluded.wins, losses = excluded.losses, at = excluded.at"),
    match: db.query<{ result: string }, [string]>("SELECT result FROM matches WHERE id = ?"), add: db.query<null, [string, number, number, string, number]>("INSERT INTO matches (id, winner, loser, result, at) VALUES (?, ?, ?, ?, ?)"),
  };
  const get = (id: number): Row => q.row.get(id) ?? { ...START, vol: START.vol, wins: 0, losses: 0 };
  return {
    /** Where somebody stands, or null if they have never played a ranked match. */
    standing(id: number): Standing | null { const x = q.row.get(id); return x ? { r: x.r, rd: x.rd, wins: x.wins, losses: x.losses } : null; },
    /** What it takes to be put against somebody: the rating they'd have if they started today. */
    seeded(id: number): Standing { const x = get(id); return { r: x.r, rd: x.rd, wins: x.wins, losses: x.losses }; },
    /** Settles a match for good and says what it did to each. */
    settle(match: string, winner: number, loser: number): { winner: Rated; loser: Rated } {
      return db.transaction(() => {
        const was = q.match.get(match); if (was) return JSON.parse(was.result) as { winner: Rated; loser: Rated };
        const w = get(winner), l = get(loser), [nw, nl] = duel({ r: w.r, rd: w.rd, vol: w.vol }, { r: l.r, rd: l.rd, vol: l.vol }), at = now();
        const out = { winner: { r: nw.r, rd: nw.rd, wins: w.wins + 1, losses: w.losses, change: Math.round(nw.r) - Math.round(w.r) }, loser: { r: nl.r, rd: nl.rd, wins: l.wins, losses: l.losses + 1, change: Math.round(nl.r) - Math.round(l.r) } };
        q.put.run(winner, nw.r, nw.rd, nw.vol, out.winner.wins, out.winner.losses, at); q.put.run(loser, nl.r, nl.rd, nl.vol, out.loser.wins, out.loser.losses, at); q.add.run(match, winner, loser, JSON.stringify(out), at); return out;
      })();
    },
  };
}
