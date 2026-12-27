import type { Kit } from "../../kit";
import { glazing, surround } from "../../parts/buildings";
import { beam, on, paint, prism, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { seen } from "../../parts/hand";
import { unseen } from "../../shapes";
import { clock } from "./outside";
import { face } from "./rooms";

/** Bits that go on a plain house so no two in a street have the same outline. Stockfish uses them too. */
type Side = Face["side"];
const sgn = (s: Side) => (s[1] === "+" ? 1 : -1), WHITE = 0xf4f0e6;
/** `u` along the wall, `d` out from `at`. */
const spot = (s: Side, at: number, u: number, d: number, y: number): V3 => (s[0] === "x" ? [at + sgn(s) * d, y, u] : [u, y, at + sgn(s) * d]);
const block = (k: Kit, m: Paint, s: Side, at: number, u0: number, u1: number, d0: number, d1: number, y0: number, y1: number, solid = true) => { const a = spot(s, at, u0, d0, 0), b = spot(s, at, u1, d1, 0); k.slab(m.surf, Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]), { bevel: 0, tint: m.tint, solid }); };
/** A shape seen from the end of the wall, `[out, height]`, drawn along it. */
const along = (k: Kit, m: Paint, s: Side, at: number, u0: number, u1: number, shape: V2[], solid = true) => prism(k, m, s[0] === "x" ? "z" : "x", u0, u1, shape.map(([d, y]): V2 => [at + sgn(s) * d, y]), solid);
/** A shape seen from in front, `[along, height]`, drawn out from the wall. */
const outward = (k: Kit, m: Paint, s: Side, at: number, d0: number, d1: number, shape: V2[], solid = true) => { const a = at + sgn(s) * d0, b = at + sgn(s) * d1; prism(k, m, s[0] === "x" ? "x" : "z", Math.min(a, b), Math.max(a, b), shape, solid); };

/** A little gabled house on a roof slope, or a porch on the ground. `at` is where its front is and `deep` how far it goes back. A `loft` has doors, a beam and a rope for hauling things up. */
export function dormer(k: Kit, side: Side, u: number, at: number, y: number, o: { wall: Paint; roof: Paint; w?: number; h?: number; deep?: number; kind?: "window" | "loft" | "door"; frame?: number; tint?: number }) {
  const w = o.w ?? 2, h = o.h ?? 1.4, deep = o.deep ?? 2.4, rise = w * 0.38, f: Face = { k, side, at }, trim = o.frame ?? WHITE, half = w / 2 + 0.22;
  outward(k, o.wall, side, at, -deep, 0, [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u, y + h + rise], [u - w / 2, y + h]]);
  for (const e of [-1, 1]) { const low = y + h - 0.22 * 0.76; outward(k, o.roof, side, at, -deep, 0.3, [[u, y + h + rise + 0.02], [u, y + h + rise + 0.14], [u + e * half, low + 0.14], [u + e * half, low + 0.02]]); outward(k, paint("limewash", trim), side, at, 0.3, 0.35, [[u, y + h + rise - 0.06], [u, y + h + rise + 0.16], [u + e * half, low + 0.16], [u + e * half, low - 0.06]], false); on(f, "limewash", u + e * (w / 2 - 0.06), y, 0.02, 0.12, h, 0.06, { tint: trim }); }
  seen(k, (g) => { for (const e of [-1, 1]) { const n = Math.hypot(half, rise + 0.22 * 0.76), a = y + h + rise + 0.01, b = y + h - 0.22 * 0.76 + 0.01; face(g, "wood", [spot(side, at, u, 0, a), spot(side, at, u, 0.3, a), spot(side, at, u + e * half, 0.3, b), spot(side, at, u + e * half, 0, b)], side[0] === "x" ? [0, -half / n, (-e * (a - b)) / n] : [(-e * (a - b)) / n, -half / n, 0], 0xc8a078); } });
  if ((o.kind ?? "window") === "window") { const ww = w * 0.5, wh = h * 0.68; surround(f, u, y + h * 0.2, ww, wh, { m: paint("limewash", trim), inside: false }); glazing(f, "casement", u, y + h * 0.2, ww, wh, 0.02, trim); return; }
  const dw = o.kind === "door" ? 1.2 : w * 0.62, dh = o.kind === "door" ? 2.15 : h * 0.92, tint = o.tint ?? 0x3a5a58; surround(f, u, y, dw, dh, { m: paint("limewash", trim), inside: false }); for (let i = 0; i < 6; i++) on(f, "wood", u - dw / 2 + (dw * (i + 0.5)) / 6, y, 0.03, dw / 6 - 0.012, dh, 0.05, { tint: i % 2 ? tint : tint + 0x080808 });
  if (o.kind === "door") seen(k, (g) => { const q: Face = { ...f, k: g }; on(q, "wood", u, y, 0.012, dw, dh, 0.02, { tint: 0x2a221c }); for (const t of [0.3, dh - 0.5]) { on(q, "plating", u - 0.14, y + t, 0.062, 0.86, 0.07, 0.014, { tint: 0x3a3e44 }); on(q, "plating", u - dw / 2 + 0.02, y + t - 0.04, 0.066, 0.08, 0.15, 0.03, { tint: 0x3a3e44 }); } on(q, "plating", u + dw / 2 - 0.16, y + 0.92, 0.06, 0.12, 0.26, 0.012, { tint: 0x3a3e44 }); on(q, "plating", u + dw / 2 - 0.16, y + 1.0, 0.1, 0.035, 0.12, 0.06, { tint: 0xc8a860 }); on(q, "blocks", u, y - 0.1, 0.3, dw + 0.5, 0.12, 0.6, { tint: 0xd4d0c8 }); });
  if (o.kind === "loft") { const top = y + h + rise * 0.45; beam(k, paint("wood", 0xa08c70), spot(side, at, u, -0.2, top), spot(side, at, u, 1.5, top), 0.16); k.cable(spot(side, at, u, 1.35, top - 0.1), spot(side, at, u, 1.35, y - 0.9), 0, 0.02); k.box("plating", ...spot(side, at, u, 1.35, y - 1.1), 0.12, 0.22, 0.12, { solid: false, bevel: 0, tint: 0x3a3e42 }); }
}

/** A room hung on the outside of an upper storey, so you can stand under it. */
export function oriel(k: Kit, side: Side, u: number, at: number, y: number, o: { wall: Paint; roof: Paint; w?: number; h?: number; deep?: number; frame?: number; kind?: "casement" | "sash" | "lattice" }) {
  const w = o.w ?? 3, h = o.h ?? 2.2, d = o.deep ?? 1.1, trim = o.frame ?? WHITE, f: Face = { k, side, at: at + sgn(side) * d }, n = Math.max(1, Math.round(w / 1.5));
  block(k, o.wall, side, at, u - w / 2, u + w / 2, 0, d, y, y + h); block(k, paint("wood", 0xb09070), side, at, u - w / 2 - 0.06, u + w / 2 + 0.06, 0, d + 0.08, y - 0.14, y);
  along(k, o.roof, side, at, u - w / 2 - 0.2, u + w / 2 + 0.2, [[0, y + h + 0.62], [d + 0.25, y + h], [d + 0.25, y + h - 0.1], [0, y + h - 0.02]]);
  for (let i = 0; i < n; i++) { const c = u - w / 2 + (w * (i + 0.5)) / n; surround(f, c, y + 0.6, 0.85, 1.2, { m: paint("limewash", trim), inside: false }); glazing(f, o.kind ?? "lattice", c, y + 0.6, 0.85, 1.2, 0.02, trim); }
  for (const e of [-1, 1]) { on(f, "limewash", u + e * (w / 2 - 0.06), y, 0.02, 0.12, h, 0.06, { tint: trim }); beam(k, paint("wood", 0x9a7a5c), spot(side, at, u + e * (w / 2 - 0.3), 0.03, y - 0.95), spot(side, at, u + e * (w / 2 - 0.3), d - 0.1, y - 0.12), 0.14); }
}

/** A shed built against a wall, its roof sloping away: a step up for somebody. */
export function leanTo(k: Kit, side: Side, a: number, b: number, at: number, y: number, o: { wall: Paint; roof: Paint; deep?: number; high?: number; low?: number; door?: number; tint?: number }) {
  const d = o.deep ?? 2.4, hi = o.high ?? 2.5, lo = o.low ?? 1.8, f: Face = { k, side, at: at + sgn(side) * d }, u = o.door ?? (a + b) / 2, tint = o.tint ?? 0x7a5a44, drop = (hi - lo) / d;
  along(k, o.wall, side, at, a, b, [[0, y - 0.4], [d, y - 0.4], [d, y + lo], [0, y + hi]]); along(k, o.roof, side, at, a - 0.2, b + 0.2, [[0, y + hi], [d + 0.3, y + lo - drop * 0.3], [d + 0.3, y + lo - drop * 0.3 + 0.1], [0, y + hi + 0.1]]);
  for (let i = 0; i < 6; i++) on(f, "wood", u - 0.5 + (i + 0.5) / 6, y, 0.03, 1 / 6 - 0.012, lo - 0.22, 0.05, { tint: i % 2 ? tint : tint + 0x080808 }); seen(k, (g) => { const q: Face = { ...f, k: g }; for (const h of [0.22, lo - 0.55]) { on(q, "plating", u - 0.12, y + h, 0.062, 0.7, 0.07, 0.014, { tint: 0x4a4e54 }); on(q, "plating", u - 0.47, y + h - 0.03, 0.066, 0.08, 0.13, 0.03, { tint: 0x4a4e54 }); } on(q, "plating", u + 0.36, y + lo * 0.42, 0.1, 0.035, 0.18, 0.035, { tint: 0xb8bcc0 }); on(q, "wood", u, y - 0.02, 0.12, 1.3, 0.06, 0.24, { tint: 0x9a7a5c }); }); for (const e of [-1, 1]) { on(f, "limewash", u + e * 0.56, y, 0.03, 0.1, lo - 0.12, 0.07, { tint: WHITE }); on(f, "limewash", e < 0 ? a + 0.06 : b - 0.06, y - 0.3, 0.02, 0.12, lo + 0.25, 0.06, { tint: WHITE }); }
}

/** A square tower with louvres near the top and an onion, a spire or a low cap over it. */
export function belfry(k: Kit, x: number, z: number, y: number, o: { w: number; h: number; wall: Paint; roof: Paint; cap: "onion" | "spire" | "cap"; frame?: number; clock?: boolean }) {
  const { w, h } = o, r = w * 0.72, top = y + h, trim = o.frame ?? WHITE; k.box(o.wall.surf, x, y, z, w, h, w, { tint: o.wall.tint, bevel: 0 }); k.box("limewash", x, top - 0.02, z, w + 0.4, 0.2, w + 0.4, { tint: trim, bevel: 0.03 });
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const f: Face = { k, side, at: (side[0] === "x" ? x : z) + (sgn(side) * w) / 2 }, u = side[0] === "x" ? z : x, ww = w * 0.42, wh = Math.min(1.7, h * 0.5), low = top - wh - 0.35; surround(f, u, low, ww, wh, { m: paint("limewash", trim), inside: false, arch: w > 2.4 }); const round = w > 2.4, rise = ww * 0.4, top0 = wh - (round ? rise + 0.05 : 0), wide = (h0: number) => (h0 < top0 ? ww : ww * Math.sqrt(Math.max(0, 1 - ((h0 - top0) / (rise + 0.04)) ** 2)));
    unseen(k, () => { on(f, "rubber", u, low, 0.01, ww, wh, 0.02); for (let i = 0; i < 7; i++) on(f, "wood", u, low + (wh * (i + 0.2)) / 7, 0.04, ww, wh / 12, 0.06); }); seen(k, (g) => { const q: Face = { ...f, k: g }, n: V3 = side[0] === "x" ? [sgn(side), 0, 0] : [0, 0, sgn(side)]; face(g, "rubber", [[-ww / 2, 0], [ww / 2, 0], ...(round ? [0, 1, 2, 3, 4, 5, 6].map((i) => [Math.cos((i * Math.PI) / 6) * (ww / 2), top0 + Math.sin((i * Math.PI) / 6) * rise]) : [[ww / 2, wh], [-ww / 2, wh]])].map(([a, b]) => spot(side, f.at, u + a!, 0.02, low + b!)), n, 0x24282a); for (let i = 0; i < 7; i++) { const h0 = (wh * (i + 0.2)) / 7, b = wide(h0 + wh / 12); if (b > 0.15) on(q, "wood", u, low + h0, 0.04, b, wh / 12, 0.06, { tint: i % 2 ? 0xa89880 : 0xb8a890 }); } }); for (const e of [-1, 1]) on(f, "limewash", u + e * (w / 2 - 0.08), y, 0.02, 0.16, h, 0.06, { tint: trim });
    if (o.clock) { const q = spot(side, f.at, u, 0.05, low - 1.1), turn = side[0] === "x" ? { roll: Math.PI / 2 } : { pitch: Math.PI / 2 }; unseen(k, () => k.cyl("limewash", ...q, 0.62, 0.62, 0.06, 20, { solid: false, ...turn })); seen(k, (g) => clock(g, spot(side, f.at, u, 0.05, low - 1.1), side[0] === "x" ? [sgn(side), 0, 0] : [0, 0, sgn(side)], 0.66, { dial: 0x2a3440, ink: 0xf4d070, hour: 10, min: 8 })); } }
  const m = o.roof, ring = (y0: number, y1: number, a: number, b: number, seg = 12, yaw = 0) => k.cyl(m.surf, x, top + y0, z, a, b, y1 - y0, seg, { tint: m.tint, yaw });
  if (o.cap === "onion") { const P: V2[] = [[0.18, 0.92], [0.4, 0.62], [0.62, 0.66], [0.95, 1.02], [1.35, 1.14], [1.75, 1.0], [2.1, 0.68], [2.5, 0.34], [3.1, 0.13], [3.9, 0.05]]; const g = r * 0.9; for (let i = 0; i + 1 < P.length; i++) ring(P[i]![0] * g, P[i + 1]![0] * g, P[i]![1] * g, P[i + 1]![1] * g); k.dome("paint", x, top + 3.9 * g, z, 0.16, 1, 0xf0c050, false); }
  else ring(0.18, o.cap === "spire" ? w * 1.9 : w * 0.7, r + 0.1, 0.04, 4, Math.PI / 4);
}
