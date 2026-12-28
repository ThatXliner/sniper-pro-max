/** What adds up from match to match, and what only the best of counts. */
const SUM = ["seconds", "kills", "assists", "heads", "deaths", "shots", "hits", "points", "xp", "triples", "walls", "finished", "won"] as const, BEST = ["longest", "best", "bestMulti"] as const;
/** What's kept for each weapon, added up and best of. Shots and hits count the same way the totals do, so knives and grenades have none. */
const GUN = ["kills", "heads", "shots", "hits"] as const, GUN_BEST = ["longest"] as const;
export type Gun = Record<(typeof GUN)[number] | (typeof GUN_BEST)[number], number>;
export type Guns = Record<string, Gun>;
export const noGun = (): Gun => ({ kills: 0, heads: 0, shots: 0, hits: 0, longest: 0 });
/** `finished` is matches played to the end. `xp` is the points that count toward your level. */
export type Totals = Record<(typeof SUM)[number] | (typeof BEST)[number], number> & { guns: Guns };
export const none = (): Totals => ({ seconds: 0, kills: 0, assists: 0, heads: 0, deaths: 0, shots: 0, hits: 0, points: 0, xp: 0, triples: 0, walls: 0, finished: 0, won: 0, longest: 0, best: 0, bestMulti: 0, guns: {} });

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.min(v, 1e12) : 0), fields = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
/** Totals from storage or the wire. Whatever is missing or makes no sense counts as nothing. */
export function readTotals(raw: unknown): Totals {
  const o = fields(raw), t = none(); for (const k of [...SUM, ...BEST]) t[k] = count(o[k]);
  // totals from before XP had its own count kept every point as XP
  if (!("xp" in o)) t.xp = t.points;
  // names end up as keys and on the page, so only ones that look like a weapon's
  t.guns = Object.fromEntries(Object.entries(fields(o.guns)).filter(([name]) => /^[A-Z0-9][\w .\-]{0,30}$/.test(name)).slice(0, 60).map(([name, g]) => [name, Object.fromEntries([...GUN, ...GUN_BEST].map((k) => [k, count(fields(g)[k])])) as Gun])); return t;
}
/** One lot on top of another. */
export function plus(a: Totals, b: Totals): Totals {
  const t = none(); for (const k of SUM) t[k] = a[k] + b[k]; for (const k of BEST) t[k] = Math.max(a[k], b[k]);
  for (const name of new Set([...Object.keys(a.guns), ...Object.keys(b.guns)])) { const g = (t.guns[name] = noGun()); for (const k of GUN) g[k] = (a.guns[name]?.[k] ?? 0) + (b.guns[name]?.[k] ?? 0); for (const k of GUN_BEST) g[k] = Math.max(a.guns[name]?.[k] ?? 0, b.guns[name]?.[k] ?? 0); } return t;
}
/** What `now` has gained on `was`, with only the records it broke. */
export function since(now: Totals, was: Totals): Totals {
  const t = none(); for (const k of SUM) t[k] = Math.max(0, now[k] - was[k]); for (const k of BEST) t[k] = now[k] > was[k] ? now[k] : 0;
  for (const [name, g] of Object.entries(now.guns)) { const d = noGun(); for (const k of GUN) d[k] = Math.max(0, g[k] - (was.guns[name]?.[k] ?? 0)); for (const k of GUN_BEST) d[k] = g[k] > (was.guns[name]?.[k] ?? 0) ? g[k] : 0; if ([...GUN, ...GUN_BEST].some((k) => d[k])) t.guns[name] = d; } return t;
}
export const empty = (t: Totals) => ![...SUM, ...BEST].some((k) => t[k] > 0);
/** The weapon the longest kill was made with, once the gun's own record says so: kills from before it was kept say nothing. */
export const longestWith = (t: Pick<Totals, "longest" | "guns">) => Object.entries(t.guns).find(([, g]) => g.longest > 0 && Math.round(g.longest) === Math.round(t.longest))?.[0] ?? null;
