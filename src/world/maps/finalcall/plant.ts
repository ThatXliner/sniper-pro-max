import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { blend, lathe, luck, near } from "../../parts/hand";
import { poster } from "../../parts/inside";
import { cup, write } from "../../parts/odds";
import { hazard } from "./ramp";
import { block, disc, inner, ribbon, sheet, shell, spotAt, wheel, type Spot } from "./shape";

/*
 * The big quiet things that stand about outside: the loader's running gear, a power cart, fans on the roof, the fence, bus shelters and other people's cars. Drawn only.
 */
const PI = Math.PI, BLACK = 0x1e2024, YELLOW = 0xe8b830, IRON = 0x59626a;
const card = (s: Spot, x: number, y: number, z: number, w: number, h: number, tint: number) => sheet(s, "paint", [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], tint);
/** The same, lying flat, seen from above. */
const lid = (s: Spot, x0: number, x1: number, y: number, z0: number, z1: number, tint: number) => sheet(s, "paint", [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], tint);
const louvres = (s: Spot, x: number, y: number, z: number, w: number, h: number, n: number, bar: number) => { card(s, x - w / 2, y, z, w, h, 0x101113); for (let i = 0; i < n; i++) { const q = y + ((i + 0.15) / n) * h; sheet(s, "paint", [[x - w / 2, q, z + 0.022], [x + w / 2, q, z + 0.022], [x + w / 2, q + (h / n) * 0.72, z + 0.003], [x - w / 2, q + (h / n) * 0.72, z + 0.003]], bar); } };

/** The cargo loader's wheels, the pins its legs turn on, and the stripes that ask you to stand back. */
export function gear(g: Kit, x0: number, x1: number, z0: number, z1: number, y: number) {
  for (const [x, out] of [[x0 + 0.1, -1], [x1 - 0.1, 1]] as const) {
    for (const z of [z0 + 0.8, z1 - 0.8]) wheel(g, [x - out * 0.15, 0.4, z], 0.4, 0.3, out, 0xd8d0b8); const s = spotAt(g, [out > 0 ? x1 : x0, 0, (z0 + z1) / 2], out * (PI / 2)), L = (z1 - z0) / 2; hazard(s, -L, y - 0.385, 0.004, 2 * L, 0.24, 0.3);
    const p = inner(s, [0, 0, -0.3 + 0.13]), mid = (0.6 + y - 0.4) / 2; for (const [u, h] of [[0, mid], [-L + 0.66, 0.72], [L - 0.66, 0.72], [-L + 0.66, y - 0.52], [L - 0.66, y - 0.52]] as const) { lathe(g, "paint", p.put([u, h, -0.03]), [[0.085, 0], [0.085, 0.04], [0, 0.045]], { seg: 8, roll: -out * (PI / 2), tint: 0x9aa2a6 }); }
  }
  const e = spotAt(g, [(x0 + x1) / 2, 0, z0 + 0.2], PI); card(e, -1.2, 0.4, 0.004, 2.4, 0.22, 0x25282c); for (const u of [-1.0, 1.0]) disc(e, "paint", [u, 0.51, 0.008], 0.08, 0xf0e8d0, 10); write(g, "KEEP CLEAR", e.put([0, 0.45, 0.008]), e.way([1, 0, 0]), [0, 1, 0], 0.13, YELLOW, { middle: true });
}
/** The feet of the bridge: two tyres and the beam between them. */
export function bogie(g: Kit, x: number, z: number, tint: number) {
  for (const e of [-1, 1]) for (const out of [-1, 1] as const) wheel(g, [x - 0.3, 0.42, z + e * 1.6], 0.42, 0.15, out, 0xcfc8b4); shell(spotAt(g, [x, 0.3, z], PI / 2), "paint", [0, 0, 0], [2.8, 0.5, 1.2], { r: 0.09, b: 0.05, tint, low: 0.6 });
  for (const out of [-1, 1]) { const s = spotAt(g, [x, 0.3, z], out * (PI / 2)); hazard(s, -1.25, 0.08, 0.606, 2.5, 0.12, 0.22); card(s, -0.3, 0.26, 0.604, 0.6, 0.17, 0x2a2e32); for (const u of [-1.15, 1.15]) for (const h of [0.28, 0.4]) disc(s, "paint", [u, h, 0.606], 0.022, 0x9aa2a6, 6); }
}
/** A cart that hums and keeps the plane's lights on. The solid part is `w` by 0.9 by `d`, 0.35 up. */
export function power(g: Kit, [x, , z]: V3, w: number, d: number) {
  const s = spotAt(g, [x, 0.35, z]), l = luck([x, 0, z]), body = 0xd8d4c4; shell(s, "paint", [0, 0, 0], [w, 0.9, d], { r: 0.08, b: 0.05, tint: body, low: 0.6 }); block(s, "paint", 0, -0.09, 0, w - 0.2, 0.12, d - 0.1, BLACK, { bare: "t" });
  for (const f of [0, 1]) { const q = inner(s, [0, 0, 0], f * PI); louvres(q, 0.42, 0.24, d / 2 + 0.004, 0.72, 0.5, 6, blend(body, 0, 0.25)); card(q, -0.8, 0.24, d / 2 + 0.004, 0.62, 0.5, 0x2a2e32); for (let i = 0; i < 3; i++) disc(q, "paint", [-0.66 + i * 0.17, 0.6, d / 2 + 0.008], 0.06, 0xe8e4d4, 10); for (let i = 0; i < 5; i++) card(q, -0.72 + i * 0.1, 0.38, d / 2 + 0.008, 0.045, 0.06, l.pick([0xc83428, 0x3a9a4a, 0xd8a83c])); hazard(q, -w / 2 + 0.1, 0.06, d / 2 + 0.004, w - 0.2, 0.1, 0.2); }
  for (const e of [-1, 1] as const) for (const f of [-1, 1]) wheel(g, [x + e * 0.72, 0.26, z + f * 0.5], 0.26, 0.16, e, 0xc8c0a8, { seg: 12, plain: true }); const t = inner(s, [0, 0, 0], PI / 2); write(g, "HUM", t.put([0, 0.36, w / 2 + 0.004]), t.way([1, 0, 0]), [0, 1, 0], 0.26, 0xb84830, { middle: true, l });
  lathe(g, "paint", [x + 0.45, 1.24, z - 0.35], [[0.05, 0], [0.05, 0.26], [0.035, 0.26]], { seg: 8, tint: 0x4a4440 }); ribbon(s, "paint", [[-0.4, -0.02, d / 2], [-0.5, -0.3, d / 2 + 0.35], [-0.2, -0.34, d / 2 + 0.8], [0.3, -0.34, d / 2 + 0.7]], [0.7, 0, 0.7], 0.06, BLACK);
}
/** What the belt loader drives about on. `w` by 0.7 by `d`, its nose to +z. */
export function truck(g: Kit, [x, , z]: V3, w: number, d: number) {
  const s = spotAt(g, [x, 0, z]), body = 0xe0b038; shell(s, "paint", [0, 0.16, 0], [w, 0.54, d], { r: 0.08, b: 0.07, tint: body, low: 0.55 }); block(s, "paint", 0, 0.08, 0, w - 0.16, 0.12, d - 0.3, BLACK, { bare: "t" }); for (const f of [0, 1]) { const q = inner(s, [0, 0, 0], f * PI); hazard(q, -w / 2 + 0.1, 0.22, d / 2 + 0.004, w - 0.2, 0.11, 0.2); for (const e of [-1, 1]) disc(q, "paint", [e * (w / 2 - 0.2), 0.5, d / 2 + 0.004], 0.07, f ? 0xb02820 : 0xf0e8d0, 10); }
  for (const e of [-1, 1] as const) { for (const f of [-1, 1]) wheel(g, [x + e * (w / 2 - 0.15), 0.28, z + f * (d / 2 - 0.6)], 0.28, 0.18, e, 0xd0c8b4, { seg: 12, plain: true }); const q = inner(s, [0, 0, 0], e * (PI / 2)); write(g, "UP", q.put([e * 0.3, 0.36, w / 2 + 0.004]), q.way([1, 0, 0]), [0, 1, 0], 0.2, 0x2a2e32, { middle: true }); }
}

/** A cooler on the roof, `w` by `h` by `d`: slatted sides, and a fan under a guard. */
export function cooler(g: Kit, [x, y, z]: V3, [w, h, d]: V3) {
  const l = luck([x, y, z]), s = spotAt(g, [x, y, z]), pale = near(l, 0xc4c8c4, 0.07); block(s, "paint", 0, 0, 0, w - 0.1, 0.14, d - 0.1, BLACK, { bare: "tu" }); block(s, "paint", 0, 0.12, 0, w, h - 0.12, d, pale, { bare: "u", low: 0.7 });
  for (const [long, deep, yaw] of [[w, d, 0], [w, d, PI], [d, w, PI / 2], [d, w, -PI / 2]] as const) { const q = inner(s, [0, 0, 0], yaw); block(q, "paint", 0, h - 0.06, deep / 2 + 0.01, long + 0.04, 0.06, 0.04, blend(pale, IRON, 0.6), { bare: "b" }); if (yaw < 2 && yaw >= 0) louvres(q, 0, 0.3, deep / 2 + 0.004, long - 0.4, h - 0.6, 6, blend(pale, 0, 0.2)); else for (let i = 1; i < 3; i++) card(q, -long / 2 + (i / 3) * long, 0.14, deep / 2 + 0.003, 0.014, h - 0.2, 0x4a5054); }
  const R = 0.7, T = h + 0.004, a0 = l(0, 6); lathe(g, "paint", [x, y + h, z], [[R + 0.05, 0], [R + 0.05, 0.12], [R, 0.12], [R - 0.02, 0.01], [0, 0.01]], { seg: 16, tint: (_, j) => (j > 2 ? [0.012, 0.012, 0.014] : [0.4, 0.41, 0.4]) }); for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * 2 * PI, P = (q: number, r: number, u: number): V3 => [Math.cos(a + q) * r, T + u, Math.sin(a + q) * r]; sheet(s, "paint", [P(0.55, 0.12, 0.03), P(0.62, R - 0.07, 0.03), P(0, R - 0.07, 0.07), P(0, 0.12, 0.05)], 0x8a9294, { both: true }); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI, c = Math.cos(a) * R, q = Math.sin(a) * R; ribbon(s, "paint", [[-c, T + 0.12, -q], [c, T + 0.12, q]], [-Math.sin(a), 0, Math.cos(a)], 0.018, 0x3a4044); } disc(inner(s, [0, T + 0.125, 0], 0, -PI / 2), "paint", [0, 0, 0], 0.13, 0x4a5054, 8);
}
/** Which posters there are, and how much of its painted size each is printed at. */
const WIDE = [["orbit", 0.26], ["moth", 0.28], ["sardine", 0.225], ["soap", 0.225]] as const, TALL = [["pigeons", 1.9], ["dancing", 1.9]] as const;
/** One panel of the boundary fence and the post after it, seen from inside. */
export function fence(g: Kit, x: number, z: number, long: number, gap: number, tint: number) {
  const l = luck([x, 0, z]), s = spotAt(g, [x, 0, z + long / 2], -PI / 2), t = near(l, tint, 0.12), H = 1.9, low = blend(t, 0x4a3a28, 0.5), L = long / 2; sheet(s, "corrugated", [[-L, 0, 0], [L, 0, 0], [L, 0.35, 0], [-L, 0.35, 0]], [low, low, t, t]); sheet(s, "corrugated", [[-L, 0.35, 0], [L, 0.35, 0], [L, H, 0], [-L, H, 0]], t);
  // rails along the top and the middle, and a post that closes the gap to the next one
  block(s, "paint", 0, H - 0.05, 0, long, 0.08, 0.09, IRON, { bare: "bu" }); block(s, "paint", 0, 0.85, 0.01, long, 0.07, 0.04, blend(t, IRON, 0.6), { bare: "bu" }); block(s, "paint", L + gap / 2, 0, -0.03, gap + 0.04, H + 0.12, 0.14, IRON, { bare: "bu", low: 0.6 });
  if (l.one(8)) { const [id, scale] = l.pick([...WIDE, ...TALL]); poster({ k: g, side: "x-", at: x }, id, z + long / 2 + l(-0.5, 0.5), 1.38, scale, 0.06); } else if (l.one(6)) { card(s, -0.5, 1.05, 0.03, 1, 0.52, 0xe8e2d0); write(g, l.pick(["KEEP OUT", "NO PLANES", "THIS IS IT"]), s.put([0, 1.22, 0.034]), s.way([1, 0, 0]), [0, 1, 0], 0.13, 0xa83020, { middle: true, l }); }
}
/** Trim for a bus shelter: the board you read while it doesn't come, a rail to lean on and an edge to the roof. `z` is where the board stands. */
export function shelter(g: Kit, x: number, y: number, z: number, tint: number, side: 1 | -1) {
  const l = luck([x, y, z]); for (const f of [0, 1]) { const s = spotAt(g, [x, y, z], f * PI), D = 0.1; for (const e of [-1, 1]) block(s, "paint", e * 0.79, 0, D, 0.06, 2.3, 0.05, IRON, { bare: "bu" }); block(s, "paint", 0, 0, D, 1.54, 0.3, 0.03, IRON, { bare: "bulr" }); card(s, -0.77, 0.3, D + 0.004, 1.54, 2, 0xc8ccc4);
    if (f === 0) { card(s, -0.62, 0.62, D + 0.01, 0.84, 1.3, 0xf2ecda); card(s, -0.62, 1.72, D + 0.013, 0.84, 0.2, tint); write(g, "BUS 9", s.put([-0.2, 1.76, D + 0.016]), s.way([1, 0, 0]), [0, 1, 0], 0.11, 0xf4f0e4, { middle: true }); for (let i = 0; i < 9; i++) { const u = 1.6 - i * 0.1; card(s, -0.57, u, D + 0.013, l(0.12, 0.24), 0.03, 0x34383c); card(s, -0.26, u, D + 0.013, l(0.2, 0.42), 0.03, i % 3 ? 0x7a7c78 : 0xb03828); } card(s, 0.32, 1.1, D + 0.01, 0.34, 0.46, l.pick([0x3a7a8a, 0xd8a03c, 0xb84a3a])); card(s, 0.36, 1.14, D + 0.013, 0.26, 0.1, 0xf0ead8); }
    else { const [id, scale] = l.pick(WIDE); poster({ k: g, side: "z-", at: z - D }, id, x, 1.6 + y, scale, 0.02); card(s, -0.7, 0.5, D + 0.01, 1.4, 0.5, tint); write(g, l.pick(["IT WILL COME", "WAIT HERE", "ANY MINUTE"]), s.put([0, 0.68, D + 0.014]), s.way([1, 0, 0]), [0, 1, 0], 0.14, 0xf4f0e4, { middle: true, l }); }
  }
  const s = spotAt(g, [x - 0.6, y + 2.3, z + 1.6]); block(s, "paint", 0, 0, 0, 3.2, 0.12, 4, 0x7a8286, { bare: "" }); for (const [w, d, yaw] of [[3.2, 4, 0], [3.2, 4, PI], [4, 3.2, PI / 2], [4, 3.2, -PI / 2]] as const) block(inner(s, [0, 0, 0], yaw), "paint", 0, -0.06, d / 2 + 0.015, w + 0.06, 0.24, 0.03, tint, { bare: "b" }); for (let i = 1; i < 4; i++) lid(s, -1.6, 1.6, 0.123, -2 + i - 0.01, -2 + i + 0.01, 0x3a4044);
  // a perch along the back, between two uprights, and somebody's tea
  const b = spotAt(g, [x + 0.62, y, z + 1.75], -PI / 2 * side); for (const u of [-1.1, 1.1]) block(b, "paint", u, 0, 0, 0.06, 0.74, 0.06, IRON, { bare: "u" }); block(b, "paint", 0, 0.72, 0.02, 2.6, 0.05, 0.24, 0xa86a3c, {}); cup(g, b.put([l(-0.9, 0.9), 0.77, 0.02]), l);
}
/** A car seen over a parapet, its nose to +x. 40 triangles. */
export function parked(g: Kit, [x, y, z]: V3, yaw: number, hex: number) {
  const l = luck([x, y, z]), s = spotAt(g, [x, y, z], yaw + l(-0.03, 0.03)), t = near(l, hex, 0.1), van = l.one(5), top = van ? 1.75 : 1.38, a0 = -1.75, a1 = van ? 1.0 : 0.55, b0 = van ? -1.72 : -1.35, b1 = van ? 0.55 : 0.05; block(s, "paint", 0, 0.28, 0, 3.8, 0.56, 1.68, t, { bare: "u", low: 0.6 });
  const P = (u: number, h: number, w: number): V3 => [u, h, w], G = 0x1c242a; for (const f of [1, -1]) { const W = 0.8 * f, V = 0.68 * f, q = [P(a0, 0.84, W), P(a1, 0.84, W), P(b1, top, V), P(b0, top, V)], w = [P(a0 + 0.22, 0.9, W * 1.004), P(a1 - 0.16, 0.9, W * 1.004), P(b1 - 0.06, top - 0.08, V * 1.03), P(b0 + 0.12, top - 0.08, V * 1.03)]; sheet(s, "paint", f > 0 ? q : q.reverse(), t); sheet(s, "paint", f > 0 ? w : w.reverse(), G); for (const u of [-1.15, 1.2]) disc(inner(s, [u, 0.32, 0.85 * f], f > 0 ? 0 : PI), "paint", [0, 0, 0], 0.32, 0x1a1a1c, 10); }
  sheet(s, "paint", [P(a1, 0.84, 0.8), P(a1, 0.84, -0.8), P(b1, top, -0.68), P(b1, top, 0.68)], G); sheet(s, "paint", [P(a0, 0.84, -0.8), P(a0, 0.84, 0.8), P(b0, top, 0.68), P(b0, top, -0.68)], van ? t : G); sheet(s, "paint", [P(b0, top, 0.68), P(b1, top, 0.68), P(b1, top, -0.68), P(b0, top, -0.68)], t);
}
/** A block of concrete somebody wants you to notice. */
export function blockade(g: Kit, [x, y, z]: V3, [w, h, d]: V3) { for (const f of [0, 1]) { const s = spotAt(g, [x, y, z], f * PI), l = luck([x, y, z], f); hazard(s, -w / 2 + 0.06, h - 0.3, d / 2 + 0.004, w - 0.12, 0.2, 0.26); card(s, -w / 2 + 0.3, 0, d / 2 + 0.003, 0.34, 0.13, 0x16161a); card(s, w / 2 - 0.64, 0, d / 2 + 0.003, 0.34, 0.13, 0x16161a); write(g, l.pick(["MOVED", "NOT A BENCH", "ASK FIRST"]), s.put([0, 0.36, d / 2 + 0.004]), s.way([1, 0, 0]), [0, 1, 0], 0.17, 0x6a6660, { middle: true, l }); } for (const e of [-1, 1]) ribbon(spotAt(g, [x, y, z]), "paint", [[e * 0.7 - 0.09, h, 0], [e * 0.7 - 0.06, h + 0.12, 0], [e * 0.7 + 0.06, h + 0.12, 0], [e * 0.7 + 0.09, h, 0]], [0, 0, 1], 0.03, 0x7a4a34); }
/** Paving slabs laid over loose stones, so there's a way to walk that isn't ankle deep. */
export function pavers(g: Kit, y: number, line: readonly (readonly [number, number])[]) { for (const [x, z] of line) { const l = luck([x, y, z]), s = spotAt(g, [x, y, z], l(-0.05, 0.05)), t = near(l, 0xc8c4b8, 0.12), q = 0.36, h = 0.03; sheet(s, "slab", [[-q, h, q], [q, h, q], [q, h, -q], [-q, h, -q]], t); for (let i = 0; i < 4; i++) sheet(inner(s, [0, 0, 0], i * (PI / 2)), "slab", [[-q, 0, q], [q, 0, q], [q, h, q], [-q, h, q]], blend(t, 0, 0.45)); } }
