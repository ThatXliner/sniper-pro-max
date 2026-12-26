import type { Kit } from "../../kit";
import { on, paint, solid, unseen, type Face, type V2 } from "../../parts/forms";
import { clump, fern, ivy } from "../../parts/green";
import { place, type Spot } from "../../parts/plan";
import { stairs, takeoff } from "../../parts/ways";
import { shade } from "../../steelwork";
import { fret, type Quarry } from "./temple";

/** The long house by the plaza: five doors on the court side, a roof with a wall to duck behind, and a stair up the end. */
export const HOUSE = { x0: 18, x1: 27, z0: 17.5, z1: 27.5, roof: 4.2 };
export function house(k: Kit, q: Quarry): { doors: Spot[]; gaps: Spot[] } {
  const { x0, x1, z0, z1, roof } = HOUSE, T = 0.7, H = 3.5, o = { tint: q.wall.tint }, doors: Spot[] = [], gaps: Spot[] = [], fronts = [19.6, 22.5, 25.4];
  k.wall(q.wall.surf, "z", x0 + T / 2, z0, z1, 0, H, T, fronts.map((at) => ({ at, w: 1.5, h: 2.4 })), o); k.wall(q.wall.surf, "z", x1 - T / 2, z0, z1, 0, H, T, [{ at: 21, w: 1.5, h: 2.4 }, { at: 25, w: 1.1, h: 1.2, sill: 1 }], o);
  k.wall(q.wall.surf, "x", z0 + T / 2, x0 + T, x1 - T, 0, H, T, [{ at: 20.4, w: 1.1, h: 1.2, sill: 1 }, { at: 24.4, w: 1.5, h: 2.4 }], o); k.wall(q.wall.surf, "x", z1 - T / 2, x0 + T, x1 - T, 0, H, T, [{ at: 22.5, w: 1.5, h: 2.4 }], o); k.wall(q.wall.surf, "z", 22.6, z0 + T, z1 - T, 0, H, 0.5, [{ at: 22.5, w: 1.6, h: 2.4 }], { tint: shade(q.wall.tint, 1.05) });
  pave(k, q, [x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5], 0.06, 0); k.slab(q.trim.surf, x0 - 0.3, x1 + 0.3, H, roof, z0 - 0.3, z1 + 0.3, { bevel: 0.05, tint: q.trim.tint });
  for (const at of fronts) doors.push({ at: [x0 + T, 0.06, at], out: [-1, 0], kind: "door" }); const f: Face = { k, side: "x-", at: x0 }, s: Face = { k, side: "z-", at: z0 };
  on(f, q.dye.surf, (z0 + z1) / 2, 2.68, 0.03, z1 - z0, 0.72, 0.08, { tint: q.dye.tint }); on(s, q.dye.surf, (x0 + x1) / 2, 2.68, 0.03, x1 - x0, 0.72, 0.08, { tint: q.dye.tint }); for (let u = z0 + 0.8; u < z1 - 0.3; u += 1.42) fret(f, u, 2.76, 0.56, q.trim); for (let u = x0 + 0.8; u < x1 - 0.3; u += 1.42) fret(s, u, 2.76, 0.56, q.trim, -1);
  for (const at of fronts) for (const e of [-1, 1]) on(f, q.trim.surf, at + e * 0.9, 0, 0.06, 0.28, 2.4, 0.16, { tint: q.trim.tint }); stairs(k, 24.6, -0.3, z1 + 0.3 + (roof + 0.3) * 1.42, "z-", 1.9, roof + 0.3, { m: q.wall });
  for (const [a, b] of [[17.9, 19.6], [21, 23.2], [24.8, 27.2]] as V2[]) k.slab(q.wall.surf, x0 - 0.1, x0 + 0.4, roof, roof + 0.95, a, b, { tint: q.wall.tint, bevel: 0.04 }); for (const [a, b] of [[18.4, 20.2], [21.8, 24], [25.2, 27]] as V2[]) k.slab(q.wall.surf, a, b, roof, roof + 0.95, z0 - 0.1, z0 + 0.4, { tint: q.wall.tint, bevel: 0.04 });
  gaps.push({ at: [x0, roof, 20.3], out: [-1, 0], kind: "gap" }, { at: [x0, roof, 24], out: [-1, 0], kind: "gap" }, { at: [21, roof, z0], out: [0, -1], kind: "gap" }); k.slab(q.wall.surf, 22, 23.6, roof, roof + 1.7, 21.6, 23.4, { tint: q.wall.tint, bevel: 0.06 }); k.slab(q.dye.surf, 21.95, 23.65, roof + 1.2, roof + 1.45, 21.55, 23.45, { solid: false, tint: q.dye.tint });
  k.lamp([20.6, 2.6, 22.5], 0xffc890, 9, 8); k.lamp([24.8, 2.6, 23], 0xffc890, 9, 8); for (const [x, z] of [[19.4, 26], [25.6, 18.9]] as V2[]) { k.box(q.trim.surf, x, 0.05, z, 1.1, 0.6, 0.9, { tint: q.trim.tint }); k.prop("antique_ceramic_vase_01", x, 0.65, z); } k.prop("jug_01", 25.4, 0.06, 26); k.prop("brass_vase_03", 19.3, 0.06, 18.8);
  ivy(k, [x1 + 0.02, 0, z1 - 1], [x1 + 0.02, 0, z0 + 5], 3, { thick: 0.7 }); return { doors, gaps };
}

/** Square columns that held a roof up. Part of it still is. */
export function hall(k: Kit, q: Quarry) {
  const xs = [-21.6, -18.4, -15.2], zs = [18, 21.2, 24.4, 27.6]; pave(k, q, [-22.9, -15.02, 16.8, 28.9], 0.055, 0.07);
  xs.forEach((x, i) => zs.forEach((z, j) => { const whole = j > 1, h = whole ? 3.1 : [1.7, 3, 2.3, 0.95, 2.2, 3.1][(i * 2 + j) % 6]!; k.box(q.wall.surf, x, 0, z, 0.86, h, 0.86, { tint: shade(q.wall.tint, 0.96 + ((i + j) % 3) * 0.04), bevel: 0.05 }); k.box(q.trim.surf, x, 0, z, 1.12, 0.26, 1.12, { tint: q.trim.tint, bevel: 0.03 }); if (h > 2.8) k.box(q.trim.surf, x, h - 0.26, z, 1.12, 0.26, 1.12, { tint: q.trim.tint, bevel: 0.03 }); if (h > 2) k.box(q.dye.surf, x, 0.8, z, 0.9, 0.5, 0.9, { solid: false, tint: q.dye.tint, bevel: 0.02 }); }));
  k.slab(q.trim.surf, -22.4, -14.4, 3.1, 3.6, 23.6, 28.4, { tint: q.trim.tint, bevel: 0.05 }); k.slab(q.wall.surf, -22.2, -19.4, 3.6, 4.55, 23.7, 24.1, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.wall.surf, -17.6, -14.6, 3.6, 4.55, 23.7, 24.1, { tint: q.wall.tint, bevel: 0.04 }); stairs(k, -18.4, -0.3, 28.4 + 3.9 * 1.42, "z-", 1.8, 3.9, { m: q.wall });
  for (const [x, z, r, y] of [[-16.8, 19.6, 0.3, 0], [-20, 19.8, -0.5, 0]] as const) { k.box(q.wall.surf, x, y, z, 0.8, 0.8, 2.1, { yaw: r, tint: q.wall.tint, bevel: 0.07 }); } ivy(k, [-22.42, 0.4, 23.8], [-22.42, 0.4, 28.2], 3.1, { hang: true, thick: 0.8 });
}

/** What's left of a tower: a gate at the bottom to run through and a flat top to land on. */
export function stump(k: Kit, q: Quarry, x0: number, x1: number, top: number, z = 2.1) {
  for (const [a, b] of [[x0, x0 + 1.5], [x1 - 1.5, x1]] as V2[]) { k.slab(q.wall.surf, a, b, -0.4, top - 0.7, -z, z, { tint: q.wall.tint, bevel: 0.05 }); k.slab(q.trim.surf, a - 0.12, b + 0.12, -0.3, 0.35, -z - 0.12, z + 0.12, { tint: q.trim.tint, bevel: 0.04 }); } k.slab(q.wall.surf, x0 + 1.5, x1 - 1.5, 2.8, top - 0.7, -z, z, { tint: shade(q.wall.tint, 0.95), bevel: 0 }); k.slab(q.trim.surf, x0, x1, top - 0.7, top, -z - 0.2, z + 0.2, { tint: q.trim.tint, bevel: 0 });
  for (const side of ["z-", "z+"] as const) { const f: Face = { k, side, at: side === "z+" ? z : -z }; on(f, q.dye.surf, (x0 + x1) / 2, top - 1.35, 0.03, x1 - x0, 0.6, 0.08, { tint: q.dye.tint }); for (let u = x0 + 0.7; u < x1 - 0.3; u += 1.3) fret(f, u, top - 1.28, 0.46, q.trim); ivy(k, side === "z+" ? [x0 + 0.1, 0, z + 0.03] : [x1 - 0.1, 0, -z - 0.03], side === "z+" ? [x0 + 1.4, 0, z + 0.03] : [x1 - 1.4, 0, -z - 0.03], top - 1.6, { thick: 0.7 }); }
  k.slab(q.wall.surf, (x0 + x1) / 2 - 0.9, (x0 + x1) / 2 + 0.9, top, top + 0.9, -z - 0.1, -z + 0.35, { tint: q.wall.tint, bevel: 0.05 }); for (const x of [x0 + 0.12, x1 - 0.12]) takeoff(k, [x, -1.4], [x, 1.8], top);
}

/** A thatched hut on a stone platform, with no walls at the ends. */
export function hut(k: Kit, x: number, z: number, q: Quarry) {
  const w = 3, d = 2.3; k.box(q.wall.surf, x, -0.5, z, w * 2 + 1.4, 0.95, d * 2 + 1.4, { tint: q.wall.tint, bevel: 0.05 }); const y = 0.45, eave = y + 2.2, top = y + 4.7, straw = paint("thatch", 0xe8d8b0), wood = paint("woodLight", 0xb89470);
  for (const a of [-1, 1]) { for (const b of [-1, 0, 1]) k.cyl(wood.surf, x + a * w, y, z + b * d, 0.12, 0.1, 2.35, 8, { tint: wood.tint }); for (let i = 0; i < 16; i++) k.cyl(wood.surf, x - w + (i + 0.5) * (w / 8), y, z + a * d, 0.09, 0.085, i > 5 && i < 10 ? 0.02 : 1.95 + (i % 3) * 0.06, 5, { tint: shade(wood.tint, 0.85 + (i % 4) * 0.08) }); }
  const W = w + 0.7, D = d + 0.7, r = 1.5, e = (sx: number, sz: number): [number, number, number] => [x + sx * W, eave, z + sz * D], A: [number, number, number] = [x - r, top, z], B: [number, number, number] = [x + r, top, z]; solid(k, straw, [[e(-1, 1), e(1, 1), B, A], [e(1, -1), e(-1, -1), A, B], [e(1, 1), e(1, -1), B], [e(-1, -1), e(-1, 1), A], [e(-1, -1), e(1, -1), e(1, 1), e(-1, 1)]]); k.box("thatch", x, top - 0.14, z, r * 2 + 0.7, 0.34, 0.5, { tint: 0xc8b088, bevel: 0.1 });
}
/** Paving: one hard sheet with flagstones over it, no two the same. `worn` is how many have gone. */
export function pave(k: Kit, q: Quarry, r: [number, number, number, number], y: number, worn = 0.04) {
  const [x0, x1, z0, z1] = r; k.slab(q.wall.surf, x0, x1, y - 0.5, y - 0.05, z0, z1, { bevel: 0, tint: q.wall.tint }); k.slab("soil", x0 + 0.02, x1 - 0.02, y - 0.05, y - 0.03, z0 + 0.02, z1 - 0.02, { solid: false, bevel: 0, tint: 0xb8b498 }); unseen(k, () => k.slab(q.paving.surf, x0, x1, y - 0.05, y, z0, z1, { bevel: 0 }));
  const rows = Math.max(1, Math.round((z1 - z0) / 1.7)), d = (z1 - z0) / rows; for (let j = 0; j < rows; j++) { const n = Math.max(1, Math.round((x1 - x0) / 2.1)), w = (x1 - x0) / n, off = j % 2 ? 0.5 : 0; for (let i = 0; i < n + (off ? 1 : 0); i++) { const a = Math.max(x0, x0 + (i - off) * w), b = Math.min(x1, x0 + (i + 1 - off) * w), v = k.rand(0.86, 1.08); if (k.rand() < worn) { if (b - a > 1) { fern(k, [(a + b) / 2, y - 0.05, z0 + (j + 0.5) * d], 0.35); clump(k, [a + 0.5, y - 0.04, z0 + (j + 0.6) * d], "grass", 0.6); } continue; } k.slab(q.paving.surf, a + 0.02, b - 0.02, y - 0.06, y, z0 + j * d + 0.02, z0 + (j + 1) * d - 0.02, { solid: false, bevel: 0.014, tint: shade(q.paving.tint, v) }); } }
}
/** A low wall of rough stone with dressed slabs along the top. */
export function low(k: Kit, q: Quarry, a: V2, b: V2, y = 0, high = 0.95) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)); place(k, { x: a[0], y, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => { k.slab(q.wall.surf, -0.24, 0.24, -0.35, high - 0.12, 0, L, { bevel: 0, tint: q.wall.tint }); for (let i = 0; i < n; i++) k.slab(q.trim.surf, -0.3, 0.3, high - 0.12, high, (L * i) / n + 0.01, (L * (i + 1)) / n - 0.01, { bevel: 0.03, tint: shade(q.trim.tint, k.rand(0.86, 1.02)) }); });
}
