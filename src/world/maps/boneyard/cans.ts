import type { Kit } from "../../kit";
import type { V2, V3 } from "../../parts/forms";
import { CAN_H as H, CAN_W as W, letters, shade, textWidth, type Can } from "../../steelwork";
import type { SurfaceId } from "../../surfaces";
import { face } from "./skin";
import { solidly, squared } from "./solid";

/** `p` between `a` and `b` along its first number. */
function between(p: V2[], a: number, b: number): V2[] {
  for (const [at, keep] of [[a, 1], [b, -1]] as const) { const out: V2[] = []; for (let i = 0; i < p.length; i++) { const q = p[i]!, r = p[(i + 1) % p.length]!, A = (q[0] - at) * keep, B = (r[0] - at) * keep; if (A >= 0) out.push(q); if (A * B < 0) { const t = A / (A - B); out.push([at, q[1] + (r[1] - q[1]) * t]); } } p = out; } return p;
}
/**
 * The shipping container of steelwork.ts with both ends off, the same to feet, bullets, the bake and the dice.
 * Its roof and ceiling are pressed 16 mm deep, which shows as well on the scan as folded and costs hundreds of triangles less. Its small edges are square, and only the letters that cross a fold are cut at it: here that's most of what a container takes to build.
 */
export function openCan(k: Kit, x: number, y: number, z: number, L: number, axis: "x" | "z", c: Can) {
  const hw = W / 2, hl = L / 2, tint = shade(c.tint, k.rand(0.88, 1.08)), frame = shade(tint, 0.82), foot = shade(frame, 0.6), ink = c.ink ?? 0xe8e6dc, turn = axis === "x", w = L - 0.3;
  const at = (a: number, b: number, l: number): V3 => (turn ? [x + l, y + b, z - a] : [x + a, y + b, z + l]), bit = (s: SurfaceId, a: number, b: number, l: number, wide: number, high: number, deep: number, t: number) => { const p = at(a, b, l); squared(k, s, p[0], p[1], p[2], turn ? deep : wide, high, turn ? wide : deep, { tint: t, solid: false }); }, block = (a: number, b: number, wide: number, high: number) => { const p = at(a, b, 0); k.box("shipPaint", p[0], p[1], p[2], turn ? L : wide, high, turn ? wide : L, { tint }); };
  solidly(k, () => { for (const s of [1, -1]) block(s * (hw - 0.05), 0, 0.1, H); block(0, H - 0.1, W, 0.1); block(0, 0, W, 0.12); });
  for (const a of [1, -1]) for (const l of [1, -1]) { bit("shipPaint", a * (hw - 0.075), 0.1, l * (hl - 0.075), 0.15, H - 0.2, 0.15, frame); for (const b of [0, H - 0.118]) bit("shipPaint", a * (hw - 0.083), b, l * (hl - 0.09), 0.178, 0.122, 0.19, foot); }
  for (const a of [1, -1]) { bit("shipPaint", a * (hw - 0.045), 0.012, 0, 0.09, 0.15, L - 0.36, frame); bit("shipPaint", a * (hw - 0.035), H - 0.09, 0, 0.07, 0.085, L - 0.36, frame); } for (const l of [1, -1]) { bit("shipPaint", 0, 0.012, l * (hl - 0.05), W - 0.34, 0.1, 0.1, frame); bit("shipPaint", 0, H - 0.115, l * (hl - 0.05), W - 0.34, 0.11, 0.1, frame); }
  const big = L > 8 ? 1.5 : 1.15, code = `${(c.brand ?? "KELP").slice(0, 3)}U ${Math.floor(k.rand(100000, 999999))}`.replace(/[689]/g, "4"), flip = k.mirrored, words = [...(c.brand ? letters(c.brand, (w - textWidth(c.brand, big)) / 2, (H - 0.28 - big) / 2, big, 0.15) : []), ...letters(code, w - textWidth(code, 0.13) - 0.25, 2.02, 0.13, 0.17)].map((q) => (flip ? q.map(([u, v]): V2 => [w - u, v]).reverse() : q)).map((q) => ({ q, lo: Math.min(...q.map((p) => p[0])), hi: Math.max(...q.map((p) => p[0])) }));
  for (const s of [1, -1] as const) { ribs(k, (u, v, d) => at(s * (hw - 0.012 + d), 0.16 + v, s * (w / 2 - u)), w, H - 0.25, 0.036, tint, words, ink); ribs(k, (u, v, d) => at(s * (hw - 0.055 - d), 0.12 + v, s * (u - w / 2)), w, H - 0.22, -0.036, shade(tint, 0.9), [], ink); }
  for (const [up, h, t] of [[1, H - 0.004, shade(tint, 0.9)], [-1, H - 0.05, shade(tint, 0.85)]] as const) { const e = up * (hw - 0.05), m = w / 2, p = [at(e, h, m), at(e, h, -m), at(-e, h, -m), at(-e, h, m)]; face(k, "profile", p, t, p.map((v) => (turn ? [v[0], v[2]] : [v[2], v[0]]))); }
  bit("wood", 0, 0.03, 0, W - 0.12, 0.09, L - 0.04, 0xb8a48c); for (const l of [1, -1]) for (const a of [1, -1]) { bit("shipPaint", a * (hw + 0.045), 0.14, l * (hl - 0.62), 0.05, H - 0.3, 1.1, shade(tint, 0.95)); for (const t of [0.35, 0.8]) { const p = at(a * (hw + 0.095), 0.12, l * (hl - t)); k.cyl("plating", p[0], p[1], p[2], 0.018, 0.018, H - 0.26, 6, { solid: false, tint: 0xb9c0c2 }); } }
}
/** Pressed steel in folds, with writing that follows them. `P` goes right, up and out. */
function ribs(k: Kit, P: (u: number, v: number, d: number) => V3, w: number, h: number, depth: number, tint: number, words: readonly { q: V2[]; lo: number; hi: number }[], ink: number) {
  const n = Math.max(1, Math.round(w / 0.278)), p = w / n, line: V2[] = [[0, 0]]; for (let i = 0; i < n; i++) line.push([(i + 0.14) * p, 0], [(i + 0.36) * p, -depth], [(i + 0.64) * p, -depth], [(i + 0.86) * p, 0]); line.push([w, 0]);
  for (let i = 0; i + 1 < line.length; i++) {
    const [u0, d0] = line[i]!, [u1, d1] = line[i + 1]!; face(k, "shipPaint", [P(u0, 0, d0), P(u1, 0, d1), P(u1, h, d1), P(u0, h, d0)], tint, [[u0, 0], [u1, 0], [u1, h], [u0, h]]);
    for (const { q, lo, hi } of words) { if (hi <= u0 || lo >= u1) continue; const c = between(q, u0, u1); if (c.length > 2) face(k, "shipPaint", c.map(([u, v]) => P(u, v, d0 + ((d1 - d0) * (u - u0)) / (u1 - u0) + 0.005)), ink, c.map(([u, v]) => [k.mirrored ? w - u : u, v])); }
  }
}
