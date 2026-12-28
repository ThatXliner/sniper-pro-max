import type { Kit } from "../../kit";
import { ROOF_FINISH, type Built } from "../../parts/buildings";
import { paint, sign, type Dir, type Paint, type V3 } from "../../parts/forms";
import { runOf } from "../../parts/ways";
import { shade } from "../../steelwork";
import { repaint, type Coat, type Side } from "./repaint";

/*
 * The insides of the houses, done the way whoever lives there would have done them. Solid shapes, light and dice stay as `building` left them: all of this is what's drawn.
 */

/** How a storey is done up. */
export interface Room { wall: Paint; /** gloss paint or tiles along the foot of the wall, up to `high` */ dado?: Paint & { high?: number }; /** the stripe over it */ line?: number; floor: Paint & { scale?: number }; ceiling?: number; /** the stripes of its rug */ rug?: number[] }
/** What the stairs are made of: the steps, their fronts, and the side you see from the room. */
export interface Steps { tread: Paint; riser: Paint; flank: Paint; nose?: number }
export interface Inside { x0: number; x1: number; z0: number; z1: number; y: number; /** from the ground up */ rooms: Room[]; steps?: Steps; /** the stairs, as `building` was told them */ stairs?: { side: "z+" | "z-"; from: number }[]; /** what the roof is laid with, which is what there'd be for a ceiling under it */ roof?: Paint["surf"]; /** asked before anything else, for what's only wrong with one house */ first?: (s: Side) => Coat[] | null; /** things to leave out of the picture: anything of these inside the box x0, x1, y0, y1, z0, z1 */ gone?: { box: readonly [number, number, number, number, number, number]; of: readonly Paint["surf"][] }[]; /** what brick is done over in: a stove for burning wood wants whitewash, not a chimney piece */ stove?: number; /** what the floors were laid with */ was?: Paint["surf"] }

const H = 3, T = 0.3, SKIN = 0.04, WIDE = 1.44, near = (a: number, b: number, by = 0.006) => Math.abs(a - b) < by;
const roofed = (r: Room) => paint("paint", r.ceiling ?? 0xf8f4ee);
/** Draws a house and then does up its rooms. Faces nobody can get to see are left out, which pays for the rest. */
export function indoors(k: Kit, h: Inside, make: () => Built): Built {
  const [x0, x1, z0, z1] = [h.x0 + T, h.x1 - T, h.z0 + T, h.z1 - T], top = h.y + H * h.rooms.length, was = h.was ?? "floorTile", stairs = h.stairs ?? [];
  const wall = (level: number, side: Dir): Coat[] => {
    const r = h.rooms[level]!, y = h.y + H * level, high = r.dado?.high ?? 1.05, slide: [number, number] = [level * 0.37 + sign(side) * 0.21, level * 0.43 + (side[0] === "x" ? 0.5 : 0)], up: Coat = { ...r.wall, slide }; if (!r.dado) return [up];
    const foot: Coat = { ...r.dado, slide }, line = r.line === undefined ? null : paint("paint", r.line), bands = (edge: (p: V3) => number, within: Coat["within"] = []): Coat[] => [{ ...foot, within: [...within, (p) => edge(p) - p[1]] }, ...(line ? [{ ...line, within: [...within, (p: V3) => p[1] - edge(p), (p: V3) => edge(p) + 0.045 - p[1]] }] : []), { ...up, within: [...within, (p) => p[1] - edge(p) - (line ? 0.045 : 0)] }];
    const s = stairs.find((q) => q.side === side); if (!s) return bands(() => y + high);
    // beside a flight it goes up with the steps
    const run = runOf(H), end = s.from + run, climb = (base: number) => (p: V3) => base + ((p[0] - s.from) / run) * H + high + 0.1, lift = s.from - (0.1 / H) * run;
    return [...bands(() => y + high, [(p) => lift - p[0]]), ...bands(climb(y), [(p) => p[0] - lift, (p) => end - p[0]]), ...bands(() => y + high, [(p) => p[0] - end])];
  };
  const rule = (face: Side): Coat[] | null => {
    const { surf, n, lo, hi } = face, own = h.first?.(face); if (own) return own;
    if (hi[0] < x0 - 0.01 || lo[0] > x1 + 0.01 || hi[2] < z0 - 0.01 || lo[2] > z1 + 0.01 || lo[1] < h.y - 0.4 || hi[1] > top + 0.3) return null;
    if (h.gone?.some(({ box: b, of }) => of.includes(surf) && lo[0] > b[0] && hi[0] < b[1] && lo[1] > b[2] && hi[1] < b[3] && lo[2] > b[4] && hi[2] < b[5])) return [];
    // The short slab ends run into the full-width slab across the stairwell.
    if (surf === h.roof && Math.abs(n[2]) > 0.99 && near(lo[1], top - 0.26) && near(hi[1], top + ROOF_FINISH) && hi[0] - lo[0] < h.x1 - h.x0 - 0.03 && stairs.some((s) => {
      const edge = s.side === "z+" ? z1 : z0, inner = s.side === "z+" ? edge - 1.4 : edge + 1.4;
      return near(lo[2], edge, 0.02) || near(lo[2], inner, 0.02);
    })) return [];
    const flat = near(lo[1], hi[1], 0.002), level = Math.max(0, Math.min(h.rooms.length - 1, Math.floor((lo[1] - h.y + 0.3) / H))), y = h.y + H * level, r = h.rooms[level]!;
    if (surf === "lampAmber" && h.stove) return []; // one square log of light
    if (surf === "oldBrick" && h.stove && lo[0] > x0 && hi[0] < x1 && lo[2] > z0 && hi[2] < z1) return n[1] < -0.9 ? [] : [paint("limewash", h.stove)];
    if (flat && Math.abs(n[1]) > 0.9) {
      if (surf === "cloth" && n[1] > 0 && r.rug && (near(hi[1], y + 0.022, 0.003) || near(hi[1], y + 0.014, 0.003)) && hi[0] - lo[0] > 2) {
        if (hi[0] - lo[0] > 2.5) return [{ ...paint("cloth", r.rug[0]), scale: 5 }]; const m = 9, w = (hi[0] - lo[0]) / m, wide = [0.6, 1.2, 0.5, 1.5, 1.4, 1.5, 0.5, 1.2, 0.6]; let a = lo[0]; return wide.map((q, i): Coat => { const from = a, to = (a += q * w); return { ...paint("cloth", r.rug![(i < 5 ? i : 8 - i) % r.rug!.length]), scale: 5, within: [(p) => p[0] - from, (p) => to - p[0]] }; });
      }
      if (surf === was) {
        if (n[1] > 0 && (near(hi[1], y) || near(hi[1], y + 0.012)) && (hi[0] - lo[0]) * (hi[2] - lo[2]) > 2) return [{ ...r.floor, slide: [level * 0.31, level * 0.17] }];
        if (n[1] < 0 && (near(hi[1], y - 0.06) || near(hi[1], h.y - 0.3))) return [];
      }
      if (surf === h.roof && n[1] < 0 && near(hi[1], top - 0.26)) return [roofed(h.rooms.at(-1)!)];
      if (surf === "limewash") {
        if (n[1] > 0 && near(hi[1], y - 0.06)) return [];
        const under = h.rooms[Math.round((hi[1] + 0.24 - h.y) / H) - 1]; if (n[1] < 0 && under && near(hi[1], h.y + H * Math.round((hi[1] + 0.24 - h.y) / H) - 0.24)) return [roofed(under)];
      }
    }
    for (const [side, i, at] of [["x-", 0, x0], ["x+", 0, x1], ["z-", 2, z0], ["z+", 2, z1]] as const) {
      const s = sign(side); if (!near(lo[i], hi[i], 0.002)) continue;
      if (surf === "limewash" && near(lo[i], at - s * SKIN, 0.004) && n[i] * s < -0.9 && hi[1] - lo[1] > 0.05) return wall(level, side);
      if (near(lo[i], at, 0.004) && hi[1] - lo[1] > 0.01) {
        if (n[i] * s > 0.9) return []; // backs of things, against the wall
        // the wall itself, which only shows between one storey's lining and the next
        if (n[i] * s < -0.9 && lo[1] > h.y - 0.35) return h.rooms.map((q, l): Coat => { const a = h.y + H * (l + 1); return { ...paint(q.dado?.surf ?? q.wall.surf, q.line ?? q.dado?.tint ?? q.wall.tint), within: [(p) => p[1] - a + 0.24, (p) => a - p[1]] }; });
      }
    }
    if (h.steps && surf === was) for (const s of stairs) {
      const at = s.side === "z+" ? z1 : z0, [c, d] = s.side === "z+" ? [at - WIDE, at] : [at, at + WIDE]; if (lo[2] < c - 0.03 || hi[2] > d + 0.03 || lo[0] < s.from - 0.1 || hi[0] > s.from + runOf(H) + 0.1) continue;
      const { tread, riser, flank, nose } = h.steps, thin = hi[1] - lo[1] < 0.06 && hi[0] - lo[0] < 0.08; if (thin) return [paint(tread.surf, nose ?? shade(tread.tint, 0.8))];
      if (n[1] > 0.9) return [tread]; if (n[1] < -0.3) return [roofed(r)]; return [Math.abs(n[2]) > 0.7 || hi[1] - lo[1] > 1 ? flank : riser];
    }
    return null;
  };
  return repaint(k, make, rule);
}

type Pick = <T>(own: T, theirs: T) => T;
const cream = paint("paint", 0xf8f0e4);
/** Whose rooms they are. Each side of the hill has its own paint, because it's the same five houses twice. */
export const lives = (by: Pick) => {
  const matt = (a: number, b: number) => paint("paint", by(a, b)), gloss = (a: number, b: number, high = 1.05) => ({ ...paint("paint", by(a, b)), high }), tiles = (a: number, b: number, high: number) => ({ ...paint("whiteTile", by(a, b)), high }), wax = (a: number, b: number) => ({ ...paint("concrete", by(a, b)), scale: 1.6 });
  const rug = { a1: by([0x9c4a3c, 0xe8d8b8, 0x3f7a80, 0xe0b050, 0xb8604a], [0x3f6a88, 0xe8dcc4, 0xb8604a, 0x8cb0b8, 0xe0b050]), b1: by([0x3f7a80, 0xe8d8b8, 0xc87858, 0xe8c070, 0x5a8a90], [0x7a4a6a, 0xe8dcc4, 0xd89060, 0xb8788c, 0xe8c070]), c2: by([0xb85a48, 0xe8d8b8, 0xe0a848, 0x4a8a80, 0xe8d8b8], [0x4a6a98, 0xe8dcc4, 0xe0a848, 0xc87058, 0xe8dcc4]) };
  return {
    /** the corner shop, and the family over it */
    a1: { rooms: [{ rug: rug.a1, wall: cream, dado: tiles(0xb8e0dc, 0xf4d8bc, 1.3), line: by(0x4a8a88, 0xb8705a), floor: paint("terracotta", 0xe8dcd8) }, { rug: rug.a1, wall: matt(0xf0dcd0, 0xd0e4e8), dado: gloss(0xd89a88, 0x7cacb8), line: 0xf4ece0, floor: wax(0xc89080, 0x9cb4b0) }], steps: { tread: wax(0xc89080, 0x9cb4b0), riser: paint("paint", 0xf4ece0), flank: matt(0xe4b8a8, 0xa8ccd4) } },
    /** the joiner, who sleeps over the shop */
    a2: { rooms: [{ wall: paint("limewash", by(0xe8e4dc, 0xdce4e0)), dado: gloss(0x88a8a4, 0xb8a084, 1.4), line: 0x54605c, floor: paint("concrete", 0xcfc8c0) }, { wall: matt(0xf0e4c4, 0xd0dcf0), floor: paint("woodLight", 0xd8b898) }], steps: { tread: paint("woodLight", 0xd8b898), riser: paint("paint", 0xf4ece0), flank: matt(0xb4ccc8, 0xd8c4ac) } },
    /** three generations and a kitchen */
    b1: { rooms: [{ rug: rug.b1, wall: matt(0xf0e8cc, 0xdce8d8), dado: gloss(0x8cb4bc, 0xd8a48c), line: 0xf4ece0, floor: { ...paint("floorTile", by(0xf0e4dc, 0xdce4e8)), scale: 0.8 } }, { rug: rug.b1, wall: matt(0xecd4d4, 0xd8d8ec), floor: paint("woodLight", 0xc8a488) }], steps: { tread: wax(0x90a8b0, 0xc89080), riser: tiles(0xf4f0e8, 0xf4f0e8, 1), flank: matt(0xb8d0d4, 0xe4c4b4) } },
    bar: { rooms: [{ wall: matt(0xf0e8d4, 0xe8ece0), dado: tiles(0x94c0b0, 0x94b0d0, 1.45), line: by(0xd8b860, 0xd8b860), floor: { ...paint("floorTile", by(0xe8c8bc, 0xc0d0dc)), scale: 0.6 } }] },
    /** and the kite maker's, with the residents' association upstairs */
    c2: { rooms: [{ rug: rug.c2, wall: matt(0xd0e4dc, 0xf0dcd4), dado: gloss(0xe8e4dc, 0xe8e4dc), line: by(0x5a8a80, 0xb8705a), floor: wax(0xc08878, 0xb89484) }, { rug: rug.c2, wall: cream, dado: gloss(0x98b0c4, 0xa4bca4, 1.2), line: 0x5a6068, floor: { ...paint("floorTile", 0xe0e4e4), scale: 0.7 } }], steps: { tread: wax(0xc08878, 0xb89484), riser: paint("paint", 0xf4ece0), flank: matt(0xa8ccc0, 0xe4c0b0) } },
    station: { rooms: [{ wall: cream, dado: { ...paint("whiteTile", 0xf0a898), high: 1.3 }, line: 0xc05a4c, floor: { ...paint("floorTile", 0xf4ece4), scale: 1.2 } }, { wall: cream, dado: { ...paint("paint", 0x80a8b4), high: 1.2 }, line: 0xd8b860, floor: paint("concrete", 0xc8c0b8) }], steps: { tread: paint("concrete", 0xd8d0c8), riser: paint("whiteTile", 0xf4dca0), flank: paint("paint", 0xe8b0a4), nose: 0xc8a850 } },
  } satisfies Record<string, { rooms: Room[]; steps?: Steps }>;
};
