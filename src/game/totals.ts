/** What adds up from match to match, and what only the best of counts. */
const SUM = ["seconds", "kills", "heads", "deaths", "shots", "hits", "points", "xp", "triples", "walls", "finished", "won"] as const, BEST = ["longest", "best", "bestMulti"] as const;
export type Guns = Record<string, { kills: number; heads: number }>;
/** `finished` is matches played to the end. `xp` is the points that count toward your level. */
export type Totals = Record<(typeof SUM)[number] | (typeof BEST)[number], number> & { guns: Guns };
export const none = (): Totals => ({ seconds: 0, kills: 0, heads: 0, deaths: 0, shots: 0, hits: 0, points: 0, xp: 0, triples: 0, walls: 0, finished: 0, won: 0, longest: 0, best: 0, bestMulti: 0, guns: {} });

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.min(v, 1e12) : 0), fields = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
/** Totals from storage or the wire. Whatever is missing or makes no sense counts as nothing. */
export function readTotals(raw: unknown): Totals {
  const o = fields(raw), t = none(); for (const k of [...SUM, ...BEST]) t[k] = count(o[k]);
  // totals from before XP had its own count kept every point as XP
  if (!("xp" in o)) t.xp = t.points;
  // names end up as keys and on the page, so only ones that look like a weapon's
  t.guns = Object.fromEntries(Object.entries(fields(o.guns)).filter(([name]) => /^[A-Z0-9][\w .\-]{0,30}$/.test(name)).slice(0, 60).map(([name, g]) => [name, { kills: count(fields(g).kills), heads: count(fields(g).heads) }])); return t;
}
/** One lot on top of another. */
export function plus(a: Totals, b: Totals): Totals {
  const t = none(); for (const k of SUM) t[k] = a[k] + b[k]; for (const k of BEST) t[k] = Math.max(a[k], b[k]);
  for (const name of new Set([...Object.keys(a.guns), ...Object.keys(b.guns)])) t.guns[name] = { kills: (a.guns[name]?.kills ?? 0) + (b.guns[name]?.kills ?? 0), heads: (a.guns[name]?.heads ?? 0) + (b.guns[name]?.heads ?? 0) }; return t;
}
/** What `now` has gained on `was`, with only the records it broke. */
export function since(now: Totals, was: Totals): Totals {
  const t = none(); for (const k of SUM) t[k] = Math.max(0, now[k] - was[k]); for (const k of BEST) t[k] = now[k] > was[k] ? now[k] : 0;
  for (const [name, g] of Object.entries(now.guns)) { const kills = Math.max(0, g.kills - (was.guns[name]?.kills ?? 0)), heads = Math.max(0, g.heads - (was.guns[name]?.heads ?? 0)); if (kills || heads) t.guns[name] = { kills, heads }; } return t;
}
export const empty = (t: Totals) => ![...SUM, ...BEST].some((k) => t[k] > 0);
