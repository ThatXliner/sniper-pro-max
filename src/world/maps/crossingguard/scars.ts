/** What the shelling did to the walls in Crossing Guard. The flats took it, their neighbours caught some, and a few people still paint. Pictures only: nothing here is solid. */
import type { Built } from "../../parts/buildings";
import type { Dir, Gap } from "../../parts/forms";
import { mark, weatherHouse, type Weather } from "../../parts/wear";

type House = Pick<Built, "fronts">;
export interface Row { low: House; high: House; hotel: House; bank: House; bar: { below: House; above: House; den: House }; attics: [low: House, high: House]; /** what's in front of each house, such as awnings and balconies */ keep: Record<"low" | "high" | "hotel" | "bank", (Gap & { side: Dir })[]>; /** stretches with another house against them */ hidden: Record<"low" | "bar", [Dir, number, number][]> }
const PAINT = { pipes: 0, clutter: 0, bars: 0, tags: 0 } as const satisfies Weather;
const HIT = { ...PAINT, cracks: 1, brick: 1, streaks: 0.9, grime: 1, coat: 0 } as const, NEAR = { ...PAINT, cracks: 0.8, brick: 0.55, streaks: 0.8, coat: 0 } as const, FAR = { ...PAINT, cracks: 0.35, brick: 0.2, streaks: 0.7, coat: 0.5 } as const, CLEAN = { ...PAINT, cracks: 0, brick: 0, fade: 0.2, streaks: 0.35, grime: 0.4, coat: 0 } as const;

/** Black up the wall over the openings that burned. */
const burned = (h: House, side: Dir, every: number, strength = 0.62) => { for (const f of h.fronts) if (f.face.side === side) f.gaps.forEach((g, i) => { if (i % every || g.hi + 0.7 > f.y1) return; mark(f.face, "blotch", g.at, g.hi + 0.62, { wide: g.w * 2.1, tint: 0x140e0a, strength, flip: i % 2 > 0, gaps: f.gaps }); }); };

/** Plaster shaken off in sheets, more of it toward the street, where the shells came in. `set` picks which patches, so no two walls match. */
const shaken = (h: House, sides: Dir[], set: number, keep: (Gap & { side: Dir })[] = [], hidden: [Dir, number, number][] = []) => {
  const PATCHES = [["flakeB", 0.2, 0.62, 3.6], ["flakeA", 0.12, 0.86, 2.3], ["flakeB", 0.62, 0.8, 3], ["flakeA", 0.42, 0.36, 2.2], ["flakeC", 0.85, 0.5, 1.2], ["flakeB", 0.34, 0.9, 2.8], ["flakeA", 0.72, 0.42, 2]] as const;
  for (const f of h.fronts) if (sides.includes(f.face.side)) { const long = f.to - f.from, high = f.y1 - f.y0, few = long < 6; const cut = [...f.gaps, ...keep.filter((g) => g.side === f.face.side), ...hidden.filter(([d]) => d === f.face.side).map(([, a, b]) => ({ at: (a + b) / 2, w: b - a, lo: f.y0, hi: f.y1 })), ...[f.from - 5, f.to + 5].map((at) => ({ at, w: 10, lo: f.y0 - 9, hi: f.y1 + 9 })), { at: (f.from + f.to) / 2, w: long, lo: f.y1, hi: f.y1 + 9 }, { at: (f.from + f.to) / 2, w: long, lo: f.y0 - 9, hi: f.y0 }];
    PATCHES.forEach(([id, u, v, w], i) => { if ((i + set) % 3 === 0 || (few && i % 2)) return; mark(f.face, id, f.from + u * long, f.y0 + v * high, { wide: Math.min(w, long * 0.62), flip: (i + set) % 2 > 0, gaps: cut }); }); }
};
/** A shed in a yard: dirty, and that's all. */
export const grubby = (h: House) => weatherHouse(h, { ...FAR, grime: 1, streaks: 0.9 });

export function scars(r: Row, south: boolean) {
  // the flats: the brick shows most, and there's a second coat on whichever of them had the money
  weatherHouse(r.low, { ...HIT, keep: r.keep.low, hidden: r.hidden.low, seed: south ? 3 : 11, fade: 0.7 }); weatherHouse(r.high, { ...HIT, keep: r.keep.high, seed: south ? 7 : 5, brick: south ? 0.75 : 1, coat: south ? 1 : 0 });
  shaken(r.low, ["x-", "x+", "z-"], south ? 0 : 1, r.keep.low, r.hidden.low); shaken(r.high, ["x-", "x+", "z-"], south ? 2 : 0, r.keep.high); shaken(r.low, ["z+"], 1); shaken(r.high, ["z+"], 2); if (!south) shaken(r.bank, ["x+"], 1, r.keep.bank);
  burned(r.low, "z-", south ? 1 : 2); burned(r.high, "z-", south ? 2 : 1);
  // brick and stone crack without shedding much. The ends that face the flats have the worst of it
  for (const [h, near, keep] of [[r.hotel, "x-", r.keep.hotel], [r.bank, "x+", r.keep.bank]] as const) { weatherHouse(h, { ...HIT, sides: [near], keep, seed: south ? 2 : 9, brick: 0.8 }); weatherHouse({ fronts: h.fronts.filter((f) => f.face.side !== near) }, { ...((h === r.bank) === south ? CLEAN : NEAR), keep, seed: south ? 4 : 8 }); }
  if (!south) burned(r.bank, "x-", 2, 0.5);
  // the bar at the bottom of the hill: one side is still open, the other has let itself go
  const bar = south ? CLEAN : FAR; weatherHouse(r.bar.below, { ...FAR, hidden: r.hidden.bar, seed: south ? 1 : 6, coat: 1 }); weatherHouse(r.bar.above, { ...bar, streaks: 0.6, hidden: r.hidden.bar, seed: 5 }); weatherHouse(r.bar.den, { ...FAR, seed: south ? 1 : 2 });
  weatherHouse(r.attics[0], { ...(south ? NEAR : FAR), seed: 4 }); weatherHouse(r.attics[1], { ...(south ? FAR : NEAR), seed: 7 });
}
