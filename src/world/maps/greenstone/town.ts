import type { Kit } from "../../kit";
import { on, paint, solid, unseen, type Face, type V2, type V3 } from "../../parts/forms";
import { clump, fern, ivy, VINE } from "../../parts/green";
import { ware } from "../../parts/loose";
import { lathe, luck } from "../../parts/hand";
import { rgb } from "../../parts/mesh";
import { hung } from "../../parts/hung";
import { place, type Spot } from "../../parts/plan";
import { weeds } from "../../parts/used";
import { stairs, takeoff } from "../../parts/ways";
import { shade } from "../../steelwork";
import { age, cord, ghost, lying, plank, quad, rock, seen, shed, steps, stone } from "./carve";
import { basket, cob, jar, mat, metate, mural, offerings, peel, pillar } from "./dress";
import { altar, fret, parapet, roofing, type Quarry } from "./temple";

/** The long house by the plaza: five doors on the court side, a roof with a wall to duck behind, and a stair up the end. */
export const HOUSE = { x0: 18, x1: 27, z0: 17.5, z1: 27.5, roof: 4.2 };
export function house(k: Kit, q: Quarry): { doors: Spot[]; gaps: Spot[] } {
  const { x0, x1, z0, z1, roof } = HOUSE, T = 0.7, H = 3.5, o = { tint: q.wall.tint }, doors: Spot[] = [], gaps: Spot[] = [], fronts = [19.6, 22.5, 25.4];
  k.wall(q.wall.surf, "z", x0 + T / 2, z0, z1, 0, H, T, fronts.map((at) => ({ at, w: 1.5, h: 2.4 })), o); k.wall(q.wall.surf, "z", x1 - T / 2, z0, z1, 0, H, T, [{ at: 21, w: 1.5, h: 2.4 }, { at: 25, w: 1.1, h: 1.2, sill: 1 }], o);
  k.wall(q.wall.surf, "x", z0 + T / 2, x0 + T, x1 - T, 0, H, T, [{ at: 20.4, w: 1.1, h: 1.2, sill: 1 }, { at: 24.4, w: 1.5, h: 2.4 }], o); k.wall(q.wall.surf, "x", z1 - T / 2, x0 + T, x1 - T, 0, H, T, [{ at: 22.5, w: 1.5, h: 2.4 }], o); k.wall(q.wall.surf, "z", 22.6, z0 + T, z1 - T, 0, H, 0.5, [{ at: 22.5, w: 1.6, h: 2.4 }], { tint: shade(q.wall.tint, 1.05) });
  pave(k, q, [x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5], 0.06, 0); shed(k, () => k.slab(q.trim.surf, x0 - 0.3, x1 + 0.3, H, roof, z0 - 0.3, z1 + 0.3, { bevel: 0.05, tint: q.trim.tint }), (_x, h, _z, _nx, ny) => ny > 0.9 && h > roof - 0.001);
  for (const at of fronts) doors.push({ at: [x0 + T, 0.06, at], out: [-1, 0], kind: "door" }); const f: Face = { k, side: "x-", at: x0 }, s: Face = { k, side: "z-", at: z0 };
  on(f, q.dye.surf, (z0 + z1) / 2, 2.68, 0.03, z1 - z0, 0.72, 0.08, { tint: q.dye.tint }); on(s, q.dye.surf, (x0 + x1) / 2, 2.68, 0.03, x1 - x0, 0.72, 0.08, { tint: q.dye.tint }); for (let u = z0 + 0.8, i = 0; u < z1 - 0.3; u += 1.42, i++) fret(f, u, 2.76, 0.56, q.trim, 1, i); for (let u = x0 + 0.8, i = 0; u < x1 - 0.3; u += 1.42, i++) fret(s, u, 2.76, 0.56, q.trim, -1, i); peel(f, z0, z1, 2.7, 3.38, q.wall, 0.077); peel(s, x0, x1, 2.7, 3.38, q.wall, 0.077);
  for (const at of fronts) for (const e of [-1, 1]) on(f, q.trim.surf, at + e * 0.9, 0, 0.06, 0.28, 2.4, 0.16, { tint: q.trim.tint }); steps(k, [0, -1], () => stairs(k, 24.6, -0.3, z1 + 0.3 + (roof + 0.3) * 1.42, "z-", 1.9, roof + 0.3, { m: q.wall }));
  for (const [a, b] of [[17.9, 19.6], [21, 23.2], [24.8, 27.2]] as V2[]) { ghost(k, () => k.slab(q.wall.surf, x0 - 0.1, x0 + 0.4, roof, roof + 0.95, a, b, { tint: q.wall.tint, bevel: 0.04 })); parapet(k, q, [x0 + 0.15, a], [x0 + 0.15, b], roof, 0.95, 0.5); } for (const [a, b] of [[18.4, 20.2], [21.8, 24], [25.2, 27]] as V2[]) { ghost(k, () => k.slab(q.wall.surf, a, b, roof, roof + 0.95, z0 - 0.1, z0 + 0.4, { tint: q.wall.tint, bevel: 0.04 })); parapet(k, q, [a, z0 + 0.15], [b, z0 + 0.15], roof, 0.95, 0.5); }
  gaps.push({ at: [x0, roof, 20.3], out: [-1, 0], kind: "gap" }, { at: [x0, roof, 24], out: [-1, 0], kind: "gap" }, { at: [21, roof, z0], out: [0, -1], kind: "gap" }); ghost(k, () => { k.slab(q.wall.surf, 22, 23.6, roof, roof + 1.7, 21.6, 23.4, { tint: q.wall.tint, bevel: 0.06 }); k.slab(q.dye.surf, 21.95, 23.65, roof + 1.2, roof + 1.45, 21.55, 23.45, { solid: false, tint: q.dye.tint }); }); altar(k, q, 22.8, roof, 22.5, 1.6, 1.7, 1.8); roofing(k, q, x1 + 0.25, roof, z0 - 0.25, x1 - x0 + 0.5, z1 - z0 + 0.5, (x, z) => Math.abs(x - 22.8) < 0.9 && Math.abs(z - 22.5) < 1); inHouse(k, q);
  k.lamp([20.6, 2.6, 22.5], 0xffc890, 9, 8); k.lamp([24.8, 2.6, 23], 0xffc890, 9, 8); for (const [x, z] of [[19.4, 26], [25.6, 18.9]] as V2[]) { ghost(k, () => k.box(q.trim.surf, x, 0.05, z, 1.1, 0.6, 0.9, { tint: q.trim.tint })); altar(k, q, x, 0.05, z, 1.1, 0.6, 0.9); ware(k, "antique_ceramic_vase_01", x, 0.65, z); } ware(k, "jug_01", 25.4, 0.06, 26); ware(k, "brass_vase_03", 19.3, 0.06, 18.8);
  ivy(k, [x1 + 0.02, 0, z1 - 1], [x1 + 0.02, 0, z0 + 5], 3, { thick: 0.7 }); return { doors, gaps };
}

/** Square columns that held a roof up. Part of it still is. */
export function hall(k: Kit, q: Quarry) {
  const xs = [-21.6, -18.4, -15.2], zs = [18, 21.2, 24.4, 27.6]; pave(k, q, [-22.9, -15.02, 16.8, 28.9], 0.055, 0.07);
  xs.forEach((x, i) => zs.forEach((z, j) => { const whole = j > 1, h = whole ? 3.1 : [1.7, 3, 2.3, 0.95, 2.2, 3.1][(i * 2 + j) % 6]!; ghost(k, () => { k.box(q.wall.surf, x, 0, z, 0.86, h, 0.86, { tint: shade(q.wall.tint, 0.96 + ((i + j) % 3) * 0.04), bevel: 0.05 }); k.box(q.trim.surf, x, 0, z, 1.12, 0.26, 1.12, { tint: q.trim.tint, bevel: 0.03 }); if (h > 2.8) k.box(q.trim.surf, x, h - 0.26, z, 1.12, 0.26, 1.12, { tint: q.trim.tint, bevel: 0.03 }); if (h > 2) k.box(q.dye.surf, x, 0.8, z, 0.9, 0.5, 0.9, { solid: false, tint: q.dye.tint, bevel: 0.02 }); }); pillar(k, x, z, h, 0.86, q, { cap: h > 2.8, band: h > 2 }); }));
  shed(k, () => k.slab(q.trim.surf, -22.4, -14.4, 3.1, 3.6, 23.6, 28.4, { tint: q.trim.tint, bevel: 0.05 }), (_x, h, _z, _nx, ny) => ny > 0.9 && h > 3.599); ghost(k, () => { k.slab(q.wall.surf, -22.2, -19.4, 3.6, 4.55, 23.7, 24.1, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.wall.surf, -17.6, -14.6, 3.6, 4.55, 23.7, 24.1, { tint: q.wall.tint, bevel: 0.04 }); }); parapet(k, q, [-22.2, 23.9], [-19.4, 23.9], 3.6, 0.95, 0.4); parapet(k, q, [-17.6, 23.9], [-14.6, 23.9], 3.6, 0.95, 0.4); roofing(k, q, -14.45, 3.6, 23.65, 7.9, 4.7); steps(k, [0, -1], () => stairs(k, -18.4, -0.3, 28.4 + 3.9 * 1.42, "z-", 1.8, 3.9, { m: q.wall }));
  for (const [x, z, r, y] of [[-16.8, 19.6, 0.3, 0], [-20, 19.8, -0.5, 0]] as const) { ghost(k, () => k.box(q.wall.surf, x, y, z, 0.8, 0.8, 2.1, { yaw: r, tint: q.wall.tint, bevel: 0.07 })); fallen(k, q, x, z, r); } ivy(k, [-22.42, 0.4, 23.8], [-22.42, 0.4, 28.2], 3.1, { hang: true, thick: 0.8 });
}

/** What's left of a tower: a gate at the bottom to run through and a flat top to land on. */
export function stump(k: Kit, q: Quarry, x0: number, x1: number, top: number, z = 2.1) {
  for (const [a, b] of [[x0, x0 + 1.5], [x1 - 1.5, x1]] as V2[]) { k.slab(q.wall.surf, a, b, -0.4, top - 0.7, -z, z, { tint: q.wall.tint, bevel: 0.05 }); k.slab(q.trim.surf, a - 0.12, b + 0.12, -0.3, 0.35, -z - 0.12, z + 0.12, { tint: q.trim.tint, bevel: 0.04 }); } k.slab(q.wall.surf, x0 + 1.5, x1 - 1.5, 2.8, top - 0.7, -z, z, { tint: shade(q.wall.tint, 0.95), bevel: 0 }); shed(k, () => k.slab(q.trim.surf, x0, x1, top - 0.7, top, -z - 0.2, z + 0.2, { tint: q.trim.tint, bevel: 0 }), (_x, _y, _z, _nx, ny) => ny > 0.9);
  for (const side of ["z-", "z+"] as const) { const f: Face = { k, side, at: side === "z+" ? z : -z }; on(f, q.dye.surf, (x0 + x1) / 2, top - 1.35, 0.03, x1 - x0, 0.6, 0.08, { tint: q.dye.tint }); for (let u = x0 + 0.7, i = 0; u < x1 - 0.3; u += 1.3, i++) fret(f, u, top - 1.28, 0.46, q.trim, 1, i); peel(f, x0, x1, top - 1.33, top - 0.77, q.wall, 0.077, 1.1); ivy(k, side === "z+" ? [x0 + 0.1, 0, z + 0.03] : [x1 - 0.1, 0, -z - 0.03], side === "z+" ? [x0 + 1.4, 0, z + 0.03] : [x1 - 1.4, 0, -z - 0.03], top - 1.6, { thick: 0.7 }); }
  ghost(k, () => k.slab(q.wall.surf, (x0 + x1) / 2 - 0.9, (x0 + x1) / 2 + 0.9, top, top + 0.9, -z - 0.1, -z + 0.35, { tint: q.wall.tint, bevel: 0.05 })); parapet(k, q, [(x0 + x1) / 2 - 0.9, 0.125 - z], [(x0 + x1) / 2 + 0.9, 0.125 - z], top, 0.9, 0.45); roofing(k, q, x1, top, -z - 0.2, x1 - x0, 2 * z + 0.4); for (const x of [x0 + 0.12, x1 - 0.12]) takeoff(k, [x, -1.4], [x, 1.8], top);
}

/** A thatched hut on a stone platform, with no walls at the ends. */
export function hut(k: Kit, x: number, z: number, q: Quarry) {
  const w = 3, d = 2.3; k.box(q.wall.surf, x, -0.5, z, w * 2 + 1.4, 0.95, d * 2 + 1.4, { tint: q.wall.tint, bevel: 0.05 }); const y = 0.45, eave = y + 2.2, top = y + 4.7, straw = paint("thatch", 0xe8d8b0), wood = paint("woodLight", 0xb89470);
  ghost(k, () => {
    for (const a of [-1, 1]) { for (const b of [-1, 0, 1]) k.cyl(wood.surf, x + a * w, y, z + b * d, 0.12, 0.1, 2.35, 8, { tint: wood.tint }); for (let i = 0; i < 16; i++) k.cyl(wood.surf, x - w + (i + 0.5) * (w / 8), y, z + a * d, 0.09, 0.085, i > 5 && i < 10 ? 0.02 : 1.95 + (i % 3) * 0.06, 5, { tint: shade(wood.tint, 0.85 + (i % 4) * 0.08) }); }
  });
  hutLook(k, x, y, z, w, d, eave, top);
  const W = w + 0.7, D = d + 0.7, r = 1.5, e = (sx: number, sz: number): [number, number, number] => [x + sx * W, eave, z + sz * D], A: [number, number, number] = [x - r, top, z], B: [number, number, number] = [x + r, top, z]; ghost(k, () => { solid(k, straw, [[e(-1, 1), e(1, 1), B, A], [e(1, -1), e(-1, -1), A, B], [e(1, 1), e(1, -1), B], [e(-1, -1), e(-1, 1), A], [e(-1, -1), e(1, -1), e(1, 1), e(-1, 1)]]); k.box("thatch", x, top - 0.14, z, r * 2 + 0.7, 0.34, 0.5, { tint: 0xc8b088, bevel: 0.1 }); });
}
/** Paving: one hard sheet with flagstones over it, no two the same. `worn` is how many have gone. */
export function pave(k: Kit, q: Quarry, r: [number, number, number, number], y: number, worn = 0.04) {
  const [x0, x1, z0, z1] = r; k.slab(q.wall.surf, x0, x1, y - 0.5, y - 0.05, z0, z1, { bevel: 0, tint: q.wall.tint }); k.slab("soil", x0 + 0.02, x1 - 0.02, y - 0.05, y - 0.03, z0 + 0.02, z1 - 0.02, { solid: false, bevel: 0, tint: 0xb8b498 }); unseen(k, () => k.slab(q.paving.surf, x0, x1, y - 0.05, y, z0, z1, { bevel: 0 }));
  const rows = Math.max(1, Math.round((z1 - z0) / 1.7)), d = (z1 - z0) / rows; for (let j = 0; j < rows; j++) { const n = Math.max(1, Math.round((x1 - x0) / 2.1)), w = (x1 - x0) / n, off = j % 2 ? 0.5 : 0; for (let i = 0; i < n + (off ? 1 : 0); i++) { const a = Math.max(x0, x0 + (i - off) * w), b = Math.min(x1, x0 + (i + 1 - off) * w), v = k.rand(0.86, 1.08); if (k.rand() < worn) { if (b - a > 1) { fern(k, [(a + b) / 2, y - 0.05, z0 + (j + 0.5) * d], 0.35); clump(k, [a + 0.5, y - 0.04, z0 + (j + 0.6) * d], "grass", 0.6); } continue; } ghost(k, () => k.slab(q.paving.surf, a + 0.02, b - 0.02, y - 0.06, y, z0 + j * d + 0.02, z0 + (j + 1) * d - 0.02, { solid: false, bevel: 0.014, tint: shade(q.paving.tint, v) })); flag(k, q, a, b, y, z0 + j * d, z0 + (j + 1) * d, v); } }
}
/** A low wall of rough stone with dressed slabs along the top. */
export function low(k: Kit, q: Quarry, a: V2, b: V2, y = 0, high = 0.95) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)); place(k, { x: a[0], y, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => { shed(k, () => k.slab(q.wall.surf, -0.24, 0.24, -0.35, high - 0.12, 0, L, { bevel: 0, tint: q.wall.tint }), (_x, _y, _z, _nx, ny) => ny < -0.9); for (let i = 0; i < n; i++) { const tint = shade(q.trim.tint, k.rand(0.86, 1.02)); ghost(k, () => k.slab(q.trim.surf, -0.3, 0.3, high - 0.12, high, (L * i) / n + 0.01, (L * (i + 1)) / n - 0.01, { bevel: 0.03, tint })); seen(k, (g) => { const l = luck([0, high, (L * (i + 0.5)) / n], 33); rock(g, [l(-0.015, 0.015), high - 0.12, (L * (i + 0.5)) / n], 0.6, 0.12, L / n - 0.015, tint, { yaw: l(-0.02, 0.02), foot: true, round: 0.05, rim: 0.03, green: 0.6 }); if (l.one(4)) weeds(g, l, [0.33, 0, (L * (i + 0.5)) / n], 4); }); } });
}


// ---------------------------------------------------------------- how it's drawn

const bright = (hex: number, f = 1) => { const c = rgb(hex, f); return (p: V3): V3 => { const a = age(p, 0.35); return [c[0] * a[0], c[1] * a[1], c[2] * a[2]]; }; };
/** One flagstone: its worn top and the edge that shows in the joint. One in nine has cracked across, one in twelve has sunk at a corner. */
function flag(k: Kit, q: Quarry, a: number, b: number, y: number, z0: number, z1: number, v: number) {
  seen(k, (g) => {
    const l = luck([(a + b) / 2, y, (z0 + z1) / 2], 31), t = bright(shade(q.paving.tint, 0.92), v), at = lying([b, y - 0.03, z0]), w = b - a, d = z1 - z0, uv: V2 = [l(), l()], s = q.paving.surf; if (w < 0.1) return;
    if (w > 1 && l.one(9)) { const m = w * l(0.35, 0.65), n = m + l(-0.3, 0.3), c = (p: number, r: number, h: number): V3 => [b - p, y - 0.03 + h, z0 + r]; for (const P of [[c(0.03, 0.03, 0.03), c(m - 0.015, 0.03, 0.03), c(n - 0.015, d - 0.03, 0.03), c(0.03, d - 0.03, 0.03)], [c(m + 0.015, 0.03, 0.03), c(w - 0.03, 0.03, 0.03), c(w - 0.03, d - 0.03, 0.03), c(n + 0.015, d - 0.03, 0.022)]]) quad(g, s, P, t, uv); return; }
    stone(g, s, at, 0.012, w - 0.012, 0.012, d - 0.012, 0.03, 0.028, t, uv);
  });
}
/** A pillar lying where it fell, in two pieces. */
function fallen(k: Kit, q: Quarry, x: number, z: number, yaw: number) { seen(k, (g) => { const l = luck([x, 0, z], 32), c = Math.cos(yaw), s = Math.sin(yaw); for (const [u, L, w] of [[-0.42, 1.24, 0.8], [0.66, 0.76, 0.77]] as const) rock(g, [x + s * u, 0, z + c * u], w, w === 0.8 ? 0.8 : 0.76, L, shade(q.block, l(0.92, 1.04)), { yaw: yaw + (w === 0.8 ? 0 : 0.05), round: 0.08, rim: 0.07, green: 0.6 }); weeds(g, l, [x + c * 0.5, 0.05, z - s * 0.5], 6); }); }

/** Somebody still lives in the long house: mats, a kitchen, baskets, maize hung up to dry, and a shelf for whoever looks after the rain. */
function inHouse(k: Kit, q: Quarry) {
  const { z0, z1 } = HOUSE, T = 0.7, y = 0.06; mural(k, { k, side: "x-", at: 22.35 }, z0 + T + 0.2, 21.5, 0.75, 2.7, q, 1); mural(k, { k, side: "x+", at: 22.85 }, 23.5, z1 - T - 0.2, 0.75, 2.7, q, 2);
  seen(k, (g) => {
    const l = luck([22, 0, 22], 34); mat(g, lying([21.3, y + 0.012, 24.2], 0.08), 1.1, 1.9, l); mat(g, lying([23.6, y + 0.012, 19.0], Math.PI / 2 + 0.06), 0.9, 1.7, l); metate(g, [21.75, y, 19.0], 0.3); basket(g, [21.95, y, 19.75], 0.25, 0.3, l, (b) => { for (let i = 0; i < 4; i++) cob(b, [21.95 + l(-0.1, 0.1), y + 0.17 + i * 0.03, 19.75 + l(-0.1, 0.1)], l(0, 6), l, 1.2); });
    for (const [x, z, r, h, tint] of [[26.0, 26.4, 0.24, 0.56, 0xa8583a], [25.95, 25.85, 0.17, 0.36, 0xc88a58], [23.15, 26.45, 0.2, 0.44, 0x8a4630], [21.0, 26.5, 0.21, 0.5, 0xb87048], [22.05, 26.55, 0.15, 0.3, 0xd0a070], [19.05, 21.05, 0.16, 0.34, 0xa8583a]] as const) jar(g, r > 0.18 ? "jar" : "bowl", [x, y, z], r, h, l, { tint, seg: 10 });
    basket(g, [23.2, y, 26.0], 0.2, 0.22, l); offerings(g, [19.4, 0.66, 25.72], 0, 0.9, l, true); offerings(g, [25.6, 0.66, 19.2], 0, 0.9, l, false);
    // maize on a pole under the roof, hung by the husk
    for (const [x, a, b] of [[21.85, 17.95, 20.9], [23.35, 23.6, 26.9]] as const) { plank(g, [x, 3.2, a], [x, 3.2, b], 0.05, 0.05, 0x9a7a50, l, { under: true }); for (let z = a + 0.25; z < b - 0.1; z += l(0.2, 0.36)) hung(g, [x, 3.2, z], () => { for (let i = 0; i < 2; i++) cob(g, [x + (i ? 0.045 : -0.045), 3.04 - i * 0.05, z], l(0, 6), l, Math.PI + (i ? 0.25 : -0.25)); }, { ...VINE, most: 0.9 }); }
  });
}
/** The hut: posts with bark on, walls of split cane lashed to two rails, a roof of thatch in four coats on poles, and somebody's hammock. */
function hutLook(k: Kit, x: number, y: number, z: number, w: number, d: number, eave: number, top: number) {
  seen(k, (g) => {
    const l = luck([x, y, z], 35), WOOD = 0x9a8264, CANE = 0xc8a870, HEMP = 0xb89a60; const post = (p: V3, h: number, r: number, tint: number, seg = 6) => { const c = rgb(tint, l(0.42, 0.6)), lean = l(-0.015, 0.015); lathe(g, "bark", p, [[r * 1.08, 0], [r * l(0.9, 1.05), h * 0.5], [r * 0.85, h]], { seg, yaw: l(0, 6), roll: lean, tint: (_u, j) => [c[0] * (j ? 1 : 0.6), c[1] * (j ? 1 : 0.6), c[2] * (j ? 1 : 0.6)] }); };
    for (const a of [-1, 1]) { for (const b of [-1, 0, 1]) { post([x + a * w, y, z + b * d], eave - y + 0.1, 0.12, WOOD, 9); cord(g, Array.from({ length: 6 }, (_, i): V3 => [x + a * w + Math.cos(i * 1.26) * 0.125, eave - 0.12 + i * 0.012, z + b * d + Math.sin(i * 1.26) * 0.125]), 0.02, HEMP, 4); } for (let i = 0; i < 30; i++) { const u = x - w + 0.12 + (i + 0.5) * ((w * 2 - 0.24) / 30), short = i > 10 && i < 19; if (!short || l.one(4)) post([u, y, z + a * d], short ? l(0.04, 0.22) : eave - y - l(0.02, 0.22), l(0.05, 0.075), l.one(7) ? 0x8a7450 : CANE, 5); } for (const h of [0.55, 1.5]) for (const [p, q] of [[-w, -w + 2.25], [w - 2.25, w]] as const) plank(g, [x + p, y + h, z + a * (d + 0.09)], [x + q, y + h, z + a * (d + 0.09)], 0.06, 0.04, WOOD, l, { up: [0, 0, a], ends: true }); plank(g, [x - w - 0.3, eave + 0.06, z + a * d], [x + w + 0.3, eave + 0.06, z + a * d], 0.13, 0.13, WOOD, l, { under: true }); plank(g, [x + a * w, eave + 0.17, z - d - 0.3], [x + a * w, eave + 0.17, z + d + 0.3], 0.13, 0.13, WOOD, l, { under: true }); }
    // thatch: every coat stands proud of the one below, with a ragged edge you can see up under
    const W = w + 0.75, D = d + 0.75, R = 1.5, coats = 4, H = top - eave, c = rgb(0xd8c088), dark = rgb(0x6a5638), ring = (t: number, out: number): V3[] => { const a = W + (R - W) * t + out, b = (D) * (1 - t) + out, h = eave + H * t; return [[x + a, h, z + b], [x - a, h, z + b], [x - a, h, z - b], [x + a, h, z - b]]; };
    for (let i = 0; i < coats; i++) { const lo = ring(Math.max(0, i / coats - 0.05), 0.1), hi = ring((i + 1) / coats, 0.0); for (let s = 0; s < 4; s++) { const n = Math.max(2, Math.round((s % 2 ? D * 2 : W * 2) * (1 - i * 0.22) / 0.62)), A = lo[s]!, B = lo[(s + 1) % 4]!, C = hi[(s + 1) % 4]!, E = hi[s]!, mix3 = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], jag = Array.from({ length: n + 1 }, (_, j) => (j % n ? l(-0.07, 0.05) : 0)); for (let j = 0; j < n; j++) { const p = mix3(A, B, j / n), q = mix3(A, B, (j + 1) / n), u = mix3(E, C, (j + 1) / n), v = mix3(E, C, j / n), f = l(0.8, 1.12); p[1] += jag[j]!; q[1] += jag[j + 1]!; const tone = (_p: V3, _x: number, h: number): V3 => { const m = f * (h ? 0.66 : 1.05); return [c[0] * m, c[1] * m, c[2] * m]; }; quad(g, "thatch", [q, p, v, u], tone); if (!i) { const p2: V3 = [p[0] + (x - p[0]) * 0.06, p[1] + 0.02, p[2] + (z - p[2]) * 0.06], q2: V3 = [q[0] + (x - q[0]) * 0.06, q[1] + 0.02, q[2] + (z - q[2]) * 0.06]; quad(g, "thatch", [p, q, q2, p2], () => dark); } } } }
    // from inside: the underside of it, dark with smoke, on poles
    const lo = ring(0.02, 0), mid: V3[] = [[x + R, top - 0.1, z], [x - R, top - 0.1, z], [x - R, top - 0.1, z], [x + R, top - 0.1, z]]; for (let s = 0; s < 4; s++) { const j = (s + 1) % 4, P: V3[] = s % 2 ? [lo[s]!, lo[j]!, mid[s]!] : [lo[s]!, lo[j]!, mid[j]!, mid[s]!]; quad(g, "thatch", P, (_p, _x, h) => { const m = h ? 0.5 : 1; return [dark[0] * m, dark[1] * m, dark[2] * m]; }); const n = s % 2 ? 3 : 6; for (let i = 0; i <= n; i++) { const t = i / n, a = lo[s]!, b = lo[j]!, e = mid[s]!, h = mid[j]!, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] - 0.02, a[2] + (b[2] - a[2]) * t], q: V3 = [e[0] + (h[0] - e[0]) * t, top - 0.16, z]; cord(g, [p, q], 0.035, 0x8a7050, 4, "woodLight"); } } plank(g, [x - R - 0.1, top - 0.12, z], [x + R + 0.1, top - 0.12, z], 0.12, 0.12, WOOD, l, { under: true });
    rock(g, [x, top - 0.12, z], R * 2 + 0.7, 0.32, 0.5, 0xb89860, { s: "thatch", round: 0.15, rim: 0.12, foot: true, plain: true });
    // a hammock from post to post, a hearth with a pot on it, and the washing-up
    const a: V3 = [x - w + 0.1, y + 1.5, z - d + 0.2], b: V3 = [x - 0.4, y + 1.55, z - d + 0.12]; for (let i = 0; i < 6; i++) { const at = (t: number, s: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * (0.95 - Math.abs(s) * 0.45), a[2] + (b[2] - a[2]) * t + 0.12 * Math.sin(Math.PI * t) + s * 0.42 * (0.12 + Math.sin(Math.PI * t))], t = i / 6, u = (i + 1) / 6; for (const s of [-1, 0]) { const Q = [at(t, s), at(u, s), at(u, s + 1), at(t, s + 1)]; for (const P of [Q, [...Q].reverse()]) quad(g, "thatch", P, () => rgb((i + s) % 2 ? 0xc85a3a : 0xe0c890)); } }
    for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; rock(g, [x + 1.55 + Math.cos(t) * 0.36, y, z + 1.35 + Math.sin(t) * 0.36], 0.2, l(0.11, 0.17), 0.16, 0x9a948a, { yaw: -t + 1.57, round: 0.05, rim: 0.05, green: 0 }); } jar(g, "jar", [x + 1.55, y + 0.1, z + 1.35], 0.19, 0.34, l, { tint: 0x5a3a2c, seg: 10 }); for (const [p, q, s] of [[2.5, -1.7, 0.2], [2.45, -1.2, 0.13], [-2.5, 1.7, 0.22]] as const) jar(g, "jar", [x + p, y, z + q], s, s * 2.2, l, { tint: l.pick([0xa8583a, 0xc88a58]), seg: 9 }); mat(g, lying([x - 1.3, y + 0.012, z + 0.3], 0.1), 0.95, 1.7, l); basket(g, [x - 2.45, y, z + 1.1], 0.22, 0.26, l); cob(g, [x + 2.1, y + 0.03, z + 1.3], 1, l);
  });
}
