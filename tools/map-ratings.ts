/** How each map does in the vote between public matches: how often it came up and won, and its 👍 and 👎 as a choice and after a match on it.
 *  `bun tools/map-ratings.ts [--db data/maps.db]`. For the developer; no page in the game shows it. */
import { existsSync } from "node:fs";
import { openMapVotes } from "../server/mapvotes";
import { cardOf } from "../src/world/catalogue";

const i = process.argv.indexOf("--db"), path = i > 0 ? process.argv[i + 1]! : "data/maps.db";
if (!existsSync(path)) { console.log(`No votes yet: ${path} isn't there.`); process.exit(0); }
const db = openMapVotes(path), rows = db.ratings(); db.close();
if (!rows.length) { console.log("No votes yet."); process.exit(0); }

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const head = ["Map", "Shown", "Won", "Won %", "Pick 👍", "Pick 👎", "Played", "After 👍", "After 👎", "Liked"];
const body = rows.sort((a, b) => b.won / Math.max(1, b.shown) - a.won / Math.max(1, a.shown) || b.shown - a.shown).map((r) => [cardOf(r.map)?.name ?? r.map, r.shown, r.won, pct(r.won, r.shown), r.pickUp, r.pickDown, r.played, r.rateUp, r.rateDown, pct(r.rateUp, r.rateUp + r.rateDown)].map(String));
const wide = head.map((h, c) => Math.max(h.length, ...body.map((r) => r[c]!.length)));
const line = (r: string[]) => r.map((v, c) => (c ? v.padStart(wide[c]!) : v.padEnd(wide[c]!))).join("  ");
console.log([line(head), wide.map((w) => "-".repeat(w)).join("  "), ...body.map(line)].join("\n"));
