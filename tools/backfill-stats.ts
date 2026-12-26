// Adds matches from a JSON export to a stats.db, skipping any it already has. Umami's old "Match ended" events come out of its database with tools/backfill-stats.sql.
//   bun tools/backfill-stats.ts matches.json data/stats.db
import { Database } from "bun:sqlite";
import { MOST, adder, openDatabase, type Match } from "../server/tally";

/** Every field a match can hold, so one an export has never heard of is left out. */
const TEXT = ["map", "mode", "bots", "gun", "character", "legs", "second", "knife", "nade", "parts", "result"] as const;
const NUMBERS = ["level", "seconds", "kills", "assists", "deaths", "streak", "heads", "shots", "hits", "points", "xp", "longest", "multi", "triples", "walls"] as const;

/** One exported row as a match, or null when it has no id, player or time, was a sandbox, or holds more than a real match could, as the server would turn it away. What it lacks becomes null. */
export function toMatch(row: Record<string, unknown>): Match | null {
  const at = typeof row.at === "string" ? Date.parse(row.at) : Number(row.at), { id, player } = row;
  if ((typeof id !== "string" && typeof id !== "number") || (typeof player !== "string" && typeof player !== "number") || !Number.isFinite(at) || row.mode === "sandbox") return null;
  const m: Record<string, unknown> = { id: String(id), player: String(player), at: Math.round(at) };
  for (const k of TEXT) m[k] = typeof row[k] === "string" ? row[k] : null;
  for (const k of NUMBERS) m[k] = typeof row[k] === "number" && Number.isFinite(row[k]) ? Math.max(0, Math.round(row[k])) : null;
  if (NUMBERS.some((k) => (m[k] as number | null) !== null && (m[k] as number) > MOST[k])) return null;
  m.weapons = Array.isArray(row.weapons) ? row.weapons : []; return m as Match;
}
/** Adds each row not already there. */
export function backfill(db: Database, rows: unknown[]) {
  const add = adder(db), out = { added: 0, same: 0, bad: 0 };
  db.transaction(() => { for (const r of rows) { const m = r && typeof r === "object" ? toMatch(r as Record<string, unknown>) : null; if (!m) out.bad++; else if (add(m)) out.added++; else out.same++; } })();
  return out;
}

if (import.meta.main) {
  const [from, to] = process.argv.slice(2); if (!from || !to) { console.error("bun tools/backfill-stats.ts matches.json data/stats.db"); process.exit(1); }
  const rows = JSON.parse(await Bun.file(from).text()); if (!Array.isArray(rows)) { console.error("The export should be a JSON array."); process.exit(1); }
  const db = openDatabase(to), n = backfill(db, rows); db.close(); console.log(`${n.added} added, ${n.same} already there, ${n.bad} skipped`);
}
