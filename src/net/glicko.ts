/** Ratings for ranked 1v1, by Glicko-2 (Glickman, 2013). Every match is a rating period of its own. */
export interface Rating { r: number; rd: number; vol: number }
/** A rating and how many matches went each way. */
export interface Standing { r: number; rd: number; wins: number; losses: number }
/** What a match did to one of its players: where they stand now and how many whole points that moved them. */
export interface Rated extends Standing { change: number }
/** Where everyone starts: level with Normal bots. */
export const START: Rating = { r: 1000, rd: 350, vol: 0.06 }, TAU = 0.5;
/** Past this much doubt a player is still placing, and shows no tier. About nine matches against even players get there. */
export const PLACED = 110;
/** Glicko-2 works in its own scale, where 1500 is 0 and 173.7 points are one unit. */
const Q = 173.7178, EPS = 1e-6;
const weigh = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / Math.PI ** 2), expect = (mu: number, other: number, phi: number) => 1 / (1 + Math.exp(-weigh(phi) * (mu - other)));

/** A player's rating after a period of games. `score` is 1 for a win and 0 for a loss. */
export function update(p: Rating, games: { opp: Rating; score: number }[], tau = TAU): Rating {
  const mu = (p.r - 1500) / Q, phi = p.rd / Q;
  // nobody played: only the doubt grows
  if (!games.length) return { r: p.r, rd: Math.sqrt(phi * phi + p.vol * p.vol) * Q, vol: p.vol };
  const rows = games.map(({ opp, score }) => { const g = weigh(opp.rd / Q), e = expect(mu, (opp.r - 1500) / Q, opp.rd / Q); return { g, e, score }; });
  const v = 1 / rows.reduce((n, { g, e }) => n + g * g * e * (1 - e), 0), gain = rows.reduce((n, { g, e, score }) => n + g * (score - e), 0), delta = v * gain;
  const a = Math.log(p.vol * p.vol), f = (x: number) => { const ex = Math.exp(x), t = phi * phi + v + ex; return (ex * (delta * delta - t)) / (2 * t * t) - (x - a) / (tau * tau); };
  let A = a, B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v); else { let k = 1; while (f(a - k * tau) < 0) k++; B = a - k * tau; }
  // the Illinois method, which is what the paper asks for
  let fA = f(A), fB = f(B); while (Math.abs(B - A) > EPS) { const C = A + ((A - B) * fA) / (fB - fA), fC = f(C); if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2; B = C; fB = fC; }
  const vol = Math.exp(A / 2), star = Math.sqrt(phi * phi + vol * vol), next = 1 / Math.sqrt(1 / (star * star) + 1 / v);
  return { r: Q * (mu + next * next * gain) + 1500, rd: Q * next, vol };
}
/** What a match between two does to each. Both are worked out from before it. */
export const duel = (won: Rating, lost: Rating): [Rating, Rating] => [update(won, [{ opp: lost, score: 1 }]), update(lost, [{ opp: won, score: 0 }])];

/** Where each tier starts, set by the bot ladder (tools/bot-ladder.ts, Normal anchored at 1000): Silver beats Normal, Gold beats Sharp, Platinum beats Sweaty, and Diamond and Master are past every bot. Each but the last has three divisions, with I the highest. */
export const TIERS: [name: string, from: number][] = [["Bronze", 0], ["Silver", 1000], ["Gold", 1250], ["Platinum", 1500], ["Diamond", 1750], ["Master", 2000]], DIVISIONS = ["III", "II", "I"];
/** How many points the divisions of tier `i` cover. Bronze has no floor, so its divisions take Silver's span. */
const span = (i: number) => (i === 0 ? TIERS[2]![1] - TIERS[1]![1] : TIERS[i + 1]![1] - TIERS[i]![1]);
const place = (r: number) => { const i = TIERS.findLastIndex(([, from]) => r >= from), top = TIERS[i + 1]?.[1]; if (top === undefined) return { i, top, into: 0, step: 0 }; const step = span(i) / 3; return { i, top, step, into: Math.min(2, Math.max(0, Math.floor((r - (top - 3 * step)) / step))) }; };
/** The tier a rating is in, as the ladder shows it: "Gold II", or "Not ranked yet" while there's too much doubt to say. */
export function tier(r: number, rd: number = 0): string {
  if (rd > PLACED) return "Not ranked yet";
  const { i, top, into } = place(r); return top === undefined ? TIERS[i]![0] : `${TIERS[i]![0]} ${DIVISIONS[into]}`;
}
/** Where the next division starts, and what it's called, or null at the top. */
export function next(r: number): { at: number; name: string } | null {
  const { top, into, step } = place(r); if (top === undefined) return null;
  const at = into === 2 ? top : Math.ceil(top - 3 * step + (into + 1) * step);
  return { at, name: tier(at) };
}
/** "Gold II · 1240", or just "Not ranked yet". */
export const label = (r: number, rd: number) => (rd > PLACED ? "Not ranked yet" : `${tier(r, rd)} · ${Math.round(r)}`);
/** How far through its division a rating is, from 0 to 1, and where the next begins. Null at the top. */
export function progress(r: number): { frac: number; to: { at: number; name: string } } | null { const to = next(r), { step } = place(r); return to ? { frac: Math.min(1, Math.max(0, 1 - (to.at - r) / step)), to } : null; }
