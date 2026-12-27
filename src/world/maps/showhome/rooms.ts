import type { Kit } from "../../kit";
import type { Built } from "../../parts/buildings";
import { paint, sign, type Dir, type Paint, type V3 } from "../../parts/forms";
import { shade } from "../../steelwork";
import { cut, repaint, type Coat, type Side } from "../stacked/repaint";

/*
 * The insides of the three houses, decorated to sell. Solid shapes, light and dice stay as `building` left them: this only changes what's drawn.
 * Backs of things against walls, and everything inside a floor, are left out, which more than pays for it.
 */

type By = <T>(own: T, theirs: T) => T;
type Within = (p: V3) => number;
const near = (a: number, b: number, by = 0.006) => Math.abs(a - b) < by, T = 0.26, SKIN = 0.04, GLOSS = paint("paint", 0xfbf7ee), CEIL = paint("plaster", 0xf4f8ff);
const past = (i: 0 | 1 | 2, at: number): Within => (p) => p[i] - at, upTo = (i: 0 | 1 | 2, at: number): Within => (p) => at - p[i];
/** Two walls' worth of colour with a rail between them. */
const bands = (y: number, high: number, foot: Paint, rail: Paint, up: Coat[]): Coat[] => [{ ...foot, within: [upTo(1, y + high)] }, { ...rail, within: [past(1, y + high), upTo(1, y + high + 0.05)] }, ...up.map((c) => ({ ...c, within: [...(c.within ?? []), past(1, y + high + 0.05)] }))];
/** Wide stripes along a wall. */
const stripes = (i: 0 | 2, a: number, b: number, w: number, one: Paint, two: Paint): Coat[] => { const n = Math.max(1, Math.round((b - a) / w)); return Array.from({ length: n }, (_, j): Coat => ({ ...(j % 2 ? two : one), within: [past(i, a + ((b - a) * j) / n), upTo(i, a + ((b - a) * (j + 1)) / n)] })); };

/** The walls between which a room stands: the inside faces of what holds it up, not of its lining. */
export interface Shell { x0: number; x1: number; z0: number; z1: number; /** each floor, and the ceiling over it */ floors: readonly (readonly [number, number])[]; thick: number; wall: (side: Dir, level: number, lo: V3, hi: V3) => Coat[]; first?: (s: Side) => Coat[] | null; /** whether nobody can look out of the window there */ shut?: (side: Dir, u: number, y: number) => boolean }
/** What goes for all three: linings painted, trim glossed, reveals the colour of the frames, hidden faces gone. */
function shell(k: Kit, h: Shell, make: () => Built): Built {
  const walls = [["x-", 0, h.x0], ["x+", 0, h.x1], ["z-", 2, h.z0], ["z+", 2, h.z1]] as const, top = h.floors.at(-1)![1];
  return repaint(k, make, (f) => {
    const own = h.first?.(f); if (own) return own; const { surf, n, lo, hi } = f;
    if (hi[0] < h.x0 - h.thick - 0.002 || lo[0] > h.x1 + h.thick + 0.002 || hi[2] < h.z0 - h.thick - 0.002 || lo[2] > h.z1 + h.thick + 0.002 || lo[1] < h.floors[0]![0] - 0.01 || hi[1] > top + 0.3) return null;
    for (const [side, i, at] of walls) {
      const s = sign(side), a = Math.min(lo[i] * s, hi[i] * s) - at * s, b = Math.max(lo[i] * s, hi[i] * s) - at * s, flat = b - a < 0.002, out = n[i] * s;
      if (surf === "siding") {
        if (flat && a > -0.02 && a < 0.004 && out < -0.9) return []; // behind the lining
        if (!flat && a > -0.02 && a < 0.01 && b < h.thick - 0.05) return []; // the edges of the board that shuts a window
        if (!flat && near(a, 0) && near(b, h.thick) && Math.abs(n[1]) < 0.9 && hi[1] - lo[1] > 0.5) return [GLOSS];
        if (!flat && near(a, 0) && near(b, h.thick) && Math.abs(n[1]) > 0.9 && lo[1] > h.floors[0]![0] + 0.1 && hi[1] < top) return [GLOSS];
      }
      if (surf === "limewash") {
        const v = 2 - i as 0 | 2; if (a > -0.2 && a < -0.05 && hi[v] - lo[v] > 1.5 && hi[1] - lo[1] < 0.1 && h.shut?.(side, (lo[v] + hi[v]) / 2, hi[1])) return b < 0.004 ? [] : [cut((p) => p[i] * s - at * s - h.thick)]; // a sill with no window over it
        if (a > -0.2 && a < -0.05 && b > h.thick) return [cut((p) => p[i] * s - at * s - h.thick), { ...GLOSS, within: [(p) => at * s + h.thick - p[i] * s] }];
        if (flat && a > -0.015 && a < 0.004 && out > 0.9) return []; // backs
        if (flat && near(a, -SKIN, 0.004) && out < -0.9 && hi[1] - lo[1] > 0.05) { const level = h.floors.findIndex(([y, c]) => lo[1] > y - 0.05 && hi[1] < c + 0.05); if (level >= 0) return h.wall(side, level, lo, hi); }
        if (h.floors.length > 1 && side === "z+" && !flat && near(a, -SKIN, 0.004) && (n[1] > 0.9 && near(lo[1], h.floors[0]![1]) || n[1] < -0.9 && near(lo[1], h.floors[1]![0]))) return [{ ...GLOSS, within: [past(0, -0.32), upTo(0, 3.3)] }]; // the lips you see from the landing and from the stairs
        if (!flat && near(a, -SKIN, 0.004) && b < 0.004 && (Math.abs(n[1]) > 0.9 && h.floors.some(([y, c]) => near(lo[1], y) || near(lo[1], c)) || Math.abs(n[1]) < 0.9 && hi[1] - lo[1] > 1.6 && Math.abs(b - a) < 0.045 && h.floors.some(([y]) => near(lo[1], y)) && (near(lo[2 - i], i ? h.x0 : h.z0) || near(hi[2 - i], i ? h.x1 : h.z1)))) return [];
        if (a > -0.13 && b < 0.004) return [GLOSS];
      }
      if (surf === "wood" && a > -0.1 && b < 0.004 && hi[1] - lo[1] < 0.14 && h.floors.some(([y]) => near(lo[1], y) || near(lo[1], y + 0.13))) return flat && out > 0.9 ? [] : [GLOSS]; // skirting
    }
    if (surf === "limewash" && lo[0] > h.x0 - 0.02 && hi[0] < h.x1 + 0.02 && lo[2] > h.z0 - 0.02 && hi[2] < h.z1 + 0.02) for (const [, c] of h.floors) if (lo[1] > c - 0.005 && hi[1] < c + 0.185) return n[1] < -0.9 ? [CEIL] : near(lo[1], hi[1], 0.002) ? [] : [GLOSS];
    return null;
  });
}

const H: Omit<Shell, "wall" | "first"> = { x0: -8.74, x1: 4.74, z0: 12.26, z1: 21.74, floors: [[0, 2.76], [3, 5.76]], thick: T };
/** Shade between the slats of the shutters, so they look set at a slant. It's all in the colour: no more faces than before. */
function louvres(k: Kit, x0: number, x1: number, z0: number, z1: number, make: () => Built): Built {
  const from = k.batches.get("enamel")?.idx.length ?? 0, made = make(), b = k.batches.get("enamel"); if (!b) return made;
  const done = new Set<number>(); for (let i = from; i < b.idx.length; i += 3) {
    const t = [b.idx[i]!, b.idx[i + 1]!, b.idx[i + 2]!], v = t[0]! * 3, nx = b.nor[v]!, nz = b.nor[v + 2]!, out = nx > 0.9 ? b.pos[v]! - x1 : nx < -0.9 ? x0 - b.pos[v]! : nz > 0.9 ? b.pos[v + 2]! - z1 : nz < -0.9 ? z0 - b.pos[v + 2]! : -1, slat = near(out, 0.065, 0.002); if (!slat && !near(out, 0.0475, 0.002)) continue;
    const ys = t.map((q) => b.pos[q * 3 + 1]!), mid = (Math.max(...ys) + Math.min(...ys)) / 2;
    t.forEach((q, j) => { if (done.has(q)) return; done.add(q); const f = slat ? (ys[j]! > mid ? 0.8 : 1.3) : 0.3; for (let c = 0; c < 3; c++) b.col[q * 3 + c] = b.col[q * 3 + c]! * f; });
  }
  return made;
}

/** The two you walk through: a front room and a kitchen in one, and two bedrooms over them. */
export function showHouse(k: Kit, by: By, make: () => Built): Built {
  const wall = paint("plaster", by(0xe4f8ff, 0xfaf4ff)), foot = paint("plaster", by(0x98dcf0, 0xffb4b4)), bed = paint("plaster", by(0xf4f2ff, 0xdcf2f4)), stripe = paint("plaster", by(0xf4cc94, 0x9cd8dc)), child = paint("plaster", by(0xc8eaff, 0xfff0cc)), low = paint("plaster", by(0x74c0ff, 0xffc060)), carpet = paint("carpet", by(0xfff4ec, 0xf4f0f4)), carpet2 = paint("carpet", by(0xd0f2ff, 0xffeccc)), board = { ...paint("parquet", 0xf6e6cc), scale: 1.25 }, runner = paint("carpet", by(0xd87a66, 0x4f9a98)), tread = paint("woodLight", 0xe8c8a0), side = paint("paint", by(0xe4efe6, 0xfbeee2));
  return louvres(k, -9, 5, 12, 22, () => shell(k, { ...H, shut: (side, u, y) => side[0] === "x" || !(near(u, -6.6, 0.3) || side === "z-" && y > 3 && near(u, 2, 0.1)),
    wall(at, level, lo, hi) {
      if (!level) return bands(0, 0.92, foot, GLOSS, [wall]); const i = at[0] === "x" ? 2 : 0, back = (within: Within[]): Coat[] => bands(3, 0.8, low, GLOSS, [child]).map((c) => ({ ...c, within: [...(c.within ?? []), ...within] }));
      if (at === "z+") return back([]); const front: Coat[] = at === "x+" ? stripes(2, 12.26, 17, 0.36, bed, stripe) : [bed]; return i === 0 ? front : [...front.map((c) => ({ ...c, within: [...(c.within ?? []), upTo(2, 17)] })), ...(hi[2] > 17 ? back([past(2, 17)]) : [])];
    },
    first({ surf, n, lo, hi }) {
      const in_ = lo[0] > -8.75 && hi[0] < 4.75 && lo[2] > 12.25 && hi[2] < 21.75, flat = near(lo[1], hi[1], 0.002);
      // the strip of wall you pass on the stairs, between one ceiling and the next floor
      if (surf === "siding" && near(lo[2], 21.74, 0.002) && near(hi[2], 21.74, 0.002) && lo[1] < 2.8 && hi[1] > 2.9 && hi[0] > -0.3 && lo[0] < 3.2) return [{ ...GLOSS, within: [past(1, 2.76), upTo(1, 3), past(0, -0.31), upTo(0, 3.25)] }];
      if ((surf === "cloth" || surf === "paint") && !in_ && hi[1] - lo[1] < 0.15 && [2.3, 5.3].some((y) => lo[1] > y && hi[1] < y + 0.2)) return []; // a number that sat half off its plate, and wasn't the one on the post box
      if (!in_) return null;
      if (surf === "parquet") {
        const step = lo[2] > 20.34 && hi[2] < 21.74 && lo[0] > -0.32 && hi[0] < 3.96 && hi[1] < 3.01 && hi[0] - lo[0] < 0.4; // sixteen of them
        if (step && !(flat && near(lo[1], 0.012, 0.003))) {
          if (n[2] > 0.7) return []; if (n[2] < -0.7) return [side]; if (n[1] < -0.3) return [CEIL];
          const mid = (m: Paint, edge: Paint): Coat[] => [{ ...edge, within: [upTo(2, 20.62)] }, { ...m, within: [past(2, 20.62), upTo(2, 21.46)] }, { ...edge, within: [past(2, 21.46)] }]; if (n[1] > 0.9) return mid(runner, tread); return hi[1] - lo[1] > 2 ? [side] : [{ ...GLOSS, within: [past(1, hi[1] - 0.19), upTo(2, 20.62)] }, { ...paint("carpet", shade(runner.tint, 0.92)), within: [past(1, hi[1] - 0.19), past(2, 20.62), upTo(2, 21.46)] }, { ...GLOSS, within: [past(1, hi[1] - 0.19), past(2, 21.46)] }];
        }
        if (flat && n[1] < -0.9) return []; if (flat && near(lo[1], 3, 0.004)) return [{ ...carpet, within: [upTo(2, 17)] }, { ...carpet2, within: [past(2, 17)] }];
        if (flat && hi[1] < 0.02) return [{ ...board, within: [past(0, -5.9)] }, { ...board, within: [upTo(0, -5.9), upTo(2, 18.6)] }, { ...paint("whiteTile", by(0xcfe6e2, 0xf6dcc8)), scale: 1.6, within: [upTo(0, -5.9), past(2, 18.6)] }];
        return hi[1] > 2.9 ? [GLOSS] : null;
      }
      if (surf === "limewash" && lo[2] > 16.92 && hi[2] < 17.08 && lo[1] > 2.99) { if (Math.abs(n[1]) > 0.9 && !near(hi[1], 5.2, 0.2)) return []; if (n[2] < -0.9) return [bed]; if (n[2] > 0.9) return bands(3, 0.8, low, GLOSS, [child]); return [GLOSS]; }
      if (surf === "wood" && lo[2] > 16.85 && hi[2] < 17.15 && lo[1] > 2.99) return near(n[2], lo[2] < 17 ? 1 : -1, 0.1) ? [] : [GLOSS];
      // curtains go up afterwards, only where there's a window somebody might open
      if (surf === "cloth" && (lo[1] > 0.4 && hi[1] < 2.9 || lo[1] > 3.4)) return [];
      if (surf === "wood" && hi[1] - lo[1] < 0.06 && (near(hi[1], 2.3, 0.06) || near(hi[1], 5.3, 0.06)) && (lo[0] < -8.6 || hi[0] > 4.6 || lo[2] < 12.4 || hi[2] > 21.6)) return [];
      if ((surf === "wood" || surf === "zinc") && hi[0] < -8.04 && lo[2] > 19.86 && hi[2] < 21.6 && lo[0] > -8.67) return surf === "zinc" ? null : lo[0] < -8.1 && hi[0] < -8.1 && lo[0] > -8.35 && lo[1] < 1 ? null : n[0] < -0.9 || Math.abs(n[1]) > 0.9 && hi[1] < 2.1 && lo[1] < 1.4 ? [] : [paint("paint", lo[0] > -8.09 && lo[1] > 0.05 && hi[1] < 0.82 ? by(0xa8d4cc, 0xf4c0ac) : by(0x7ab8b4, 0xdc9484))];
      if (surf === "granite") return [paint("paint", 0xf4eee4)];
      if (surf === "lampAmber") return []; // one square log of light
      if (surf === "oldBrick") return n[0] < -0.9 || Math.abs(n[1]) > 0.9 ? [] : [paint("tanBrick", by(0xf8eee4, 0xf4e4dc))];
      return null;
    } }, make));
}
/** Where the car would live if it weren't for everything else. */
export function garageRoom(k: Kit, by: By, make: () => Built): Built {
  const up = paint("paint", 0xf2ede0), foot = paint("paint", by(0x8fb8b4, 0xd8a08c));
  return shell(k, { x0: 5.26, x1: 11.34, z0: 13.26, z1: 20.74, floors: [[0, 2.76]], thick: T, wall: () => bands(0, 1.1, foot, paint("paint", 0xf0c64c), [up]),
    first({ surf, n, lo, hi }) {
      if (surf === "parquet" && hi[1] < 0.1) return n[1] > 0.9 ? [{ ...paint("concrete", 0xd4d2cc), scale: 1.4 }] : n[1] < -0.9 ? [] : [paint("concrete", 0xd4d2cc)];
      if (surf === "siding" && (Math.abs(n[1]) > 0.9 && (near(hi[1], 0) || near(hi[1], 3)) || n[0] < -0.9 && near(lo[0], 5, 0.002))) return []; // inside other walls
      if (lo[0] > 5.32 && hi[0] < 6.2 && (lo[1] > 0.905 || lo[1] > 0.89 && hi[1] > 0.95) && hi[1] < 2.2 && surf !== "limewash" && surf !== "siding" && lo[2] > 18.4 && hi[2] < 20.7) return []; // the board of tools
      if (lo[0] > 10.7 && lo[2] > 18.6 && hi[2] < 20.35 && lo[1] > 0.1 && (surf === "enamel" || surf === "cloth" || surf === "paint")) return []; // tins with nothing on them
      if (lo[0] > 9.9 && hi[0] < 11.25 && lo[2] > 15.3 && hi[2] < 17.7 && lo[1] > -0.01 && hi[1] < 2.2 && surf !== "parquet" && surf !== "limewash" && surf !== "siding") return []; // a lathe made of five boxes
      if (surf === "gravel" && n[1] < -0.9) return [CEIL]; return null;
    } }, make);
}
/** The one on the crane, before anybody has got at it with a brush. */
export function hangingRoom(k: Kit, y: number, make: () => Built): Built {
  return louvres(k, -3.4, 3.4, -2.5, 2.5, () => shell(k, { x0: -3.22, x1: 3.22, z0: -2.32, z1: 2.32, floors: [[y, y + 2.46]], thick: 0.18, wall: () => [paint("plaster", 0xfff0dc)],
    first({ surf, n, lo, hi }) { if (surf === "parquet" && hi[1] < y + 0.02) return n[1] < -0.9 ? [{ ...paint("woodLight", 0xd8b888), scale: 1.5 }] : n[1] > 0.9 ? null : [paint("wood", 0xd0a878)]; if (surf === "cloth" || surf === "blocks") return []; return null; } }, make));
}

const HALL = 1.35, LOW = -3.3, LONG = 16.2 + HALL, DEEP = 3.4;
/** The shelter: gloss along the foot of the walls and distemper over it, lino in the room and bare concrete in the passage. `one` says whose end a spot is. */
export function underground(k: Kit, one: (p: V3) => boolean, passage: boolean, make: () => void) {
  const foot = [paint("plaster", 0x9cdce0), paint("plaster", 0xffc0ac)] as const, up = paint("plaster", 0xf8f4f0), lino = [[paint("whiteTile", 0xd4e8e0), paint("whiteTile", 0x8cc0bc)], [paint("whiteTile", 0xf4e4d4), paint("whiteTile", 0xd8a08c)]] as const;
  repaint(k, make, ({ surf, n, lo, hi }) => {
    if (surf !== "concrete" || lo[1] < LOW - 0.31 || hi[1] > -0.4) return null; const mid: V3 = [(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2];
    if (hi[1] - lo[1] < 0.002) {
      if (n[1] < 0) return near(lo[1], -0.95) ? [CEIL] : []; if (!near(lo[1], LOW, 0.02)) return near(lo[1], -0.5, 0.03) ? [] : null; if (passage) return null;
      // chequered down the middle, and a plain edge
      const side = (e: number, w: Within[]): Coat[] => [{ ...lino[e > 0 ? 0 : 1][0], scale: 2, within: [(p) => p[0] * e, ...w] }]; return [1, -1].flatMap((e) => [...side(e, [(p) => p[2] - 1.5]), ...side(e, [(p) => -1.5 - p[2]]), { ...lino[e > 0 ? 0 : 1][1], scale: 2, within: [(p: V3) => p[0] * e, (p: V3) => 1.5 - p[2], (p: V3) => p[2] + 1.5] }]);
    }
    if (Math.abs(n[1]) > 0.1 || hi[1] - lo[1] < 1.2) return null; const X = Math.abs(n[0]) > 0.9;
    if (passage ? X && near(Math.abs(mid[0] - 16.2), HALL + 0.2) : X ? near(Math.abs(mid[0]), LONG + 0.2) : near(Math.abs(mid[2]), DEEP + 0.2)) return []; // earth on the other side
    const coats = (e: 0 | 1, w: Within[]) => bands(LOW, 1.05, foot[e], GLOSS, [up]).map((c) => ({ ...c, within: [...(c.within ?? []), ...w] }));
    if (passage) return coats(one([16, 0, 10]) ? 0 : 1, []); if (X) return coats(mid[0] > 0 ? 0 : 1, []); return [...(hi[0] > 0 ? coats(0, [past(0, 0)]) : []), ...(lo[0] < 0 ? coats(1, [upTo(0, 0)]) : [])];
  });
}
