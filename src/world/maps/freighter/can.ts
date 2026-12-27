import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { seen } from "../../parts/hand";
import type { V2, V3 } from "../../parts/mesh";
import { CAN_H, CAN_W, letters, shade, textWidth, unseen, type Can } from "../../steelwork";
import { hide } from "./fittings";

type Gone = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => boolean;
interface Panel { o: V3; u: V3; v: V3; n: V3 }
interface Mark { tint: number; q: V2[]; from: number; to: number }

/** The part of a shape on one side of `at`. */
const cut = (p: V2[], at: number, keep: 1 | -1): V2[] => {
  const out: V2[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[i + 1 === p.length ? 0 : i + 1]!, A = (a[0] - at) * keep, B = (b[0] - at) * keep; if (A >= 0) out.push(a);
    if (A * B < 0) out.push([at, a[1] + ((b[1] - a[1]) * A) / (A - B)]);
  }
  return out;
};
const on = (f: Panel, u: number, v: number, d: number): V3 => [f.o[0] + f.u[0] * u + f.v[0] * v + f.n[0] * d, f.o[1] + f.u[1] * u + f.v[1] * v + f.n[1] * d, f.o[2] + f.u[2] * u + f.v[2] * v + f.n[2] * d];
const mark = (tint: number, shapes: V2[][]): Mark[] => shapes.map((q) => { let from = 1e9, to = -1e9; for (const [u] of q) { if (u < from) from = u; if (u > to) to = u; } return { tint, q, from, to }; });

/** Pressed steel sheet with folded ribs. The writing follows the folds, and only the letters that cross a fold are cut to it. */
function ribs(k: Kit, f: Panel, w: number, h: number, depth: number, tint: number, gone: Gone, marks: Mark[] = []) {
  const n = Math.max(1, Math.round(w / 0.278)), p = w / n, line: V2[] = [[0, 0]];
  for (let i = 0; i < n; i++) line.push([(i + 0.14) * p, 0], [(i + 0.36) * p, -depth], [(i + 0.64) * p, -depth], [(i + 0.86) * p, 0]);
  line.push([w, 0]);
  for (let i = 0; i + 1 < line.length; i++) {
    const [u0, d0] = line[i]!, [u1, d1] = line[i + 1]!, L = Math.hypot(u1 - u0, d1 - d0), nu = (d0 - d1) / L, nn = (u1 - u0) / L, m = on(f, (u0 + u1) / 2, h / 2, (d0 + d1) / 2);
    const nor: V3 = [f.u[0] * nu + f.n[0] * nn, f.u[1] * nu + f.n[1] * nn, f.u[2] * nu + f.n[2] * nn]; if (gone(m[0], m[1], m[2], nor[0], nor[1], nor[2])) continue;
    k.poly("shipPaint", [on(f, u0, 0, d0), on(f, u1, 0, d1), on(f, u1, h, d1), on(f, u0, h, d0)], nor, [[u0, 0], [u1, 0], [u1, h], [u0, h]], tint, false, false);
    for (const { tint, q, from, to } of marks) {
      if (to <= u0 || from >= u1) continue;
      let c = q; if (from < u0) c = cut(c, u0, 1); if (to > u1) c = cut(c, u1, -1); if (c.length < 3) continue;
      k.poly("shipPaint", c.map(([u, v]) => on(f, u, v, d0 + ((d1 - d0) * (u - u0)) / (u1 - u0) + 0.005)), nor, c, tint, false, false);
    }
  }
}

/**
 * This ship's containers: the shared one (`container` in steelwork.ts) as feet, bullets, the bake and the kit's dice know it, drawn for less.
 * Small bevels are left off, faces nobody can see aren't drawn, the slot at each end of the roof is stopped, and the number on the doors stands clear of the lock bars.
 * `top` is hidden under another one, and the side at x = `wall` nearly touches its neighbour.
 */
export function shipCan(k: Kit, x: number, y: number, z: number, L: number, axis: "x" | "z", c: Can, top: boolean, wall: number) {
  const hw = CAN_W / 2, hl = L / 2, H = CAN_H, tint = shade(c.tint, k.rand(0.88, 1.08)), frame = shade(tint, 0.82), ink = c.ink ?? 0xe8e6dc, turn = axis === "x", W = CAN_W, P = "shipPaint" as const;
  const at = (a: number, b: number, l: number): V3 => (turn ? [x + l, y + b, z - a] : [x + a, y + b, z + l]), dir = (a: number, l: number): V3 => (turn ? [l, 0, -a] : [a, 0, l]);
  const bit = (s: SurfaceId, a: number, b: number, l: number, w: number, h: number, d: number, t: number, bevel = 0) => { const p = at(a, b, l); k.box(s, p[0], p[1], p[2], turn ? d : w, h, turn ? w : d, { tint: t, solid: false, bevel }); };
  const block = (a: number, b: number, l: number, w: number, h: number, d: number) => { const p = at(a, b, l); k.box(P, p[0], p[1], p[2], turn ? d : w, h, turn ? w : d, { tint, bevel: 0 }); };
  const gone: Gone = (px, py, pz, nx, ny, nz) => {
    if (ny < -0.7) return py < y + 0.2 || Math.abs(px - wall) < 0.09; if (ny > 0.3) return top && py > y + H - 0.14; if (Math.abs(px - wall) < 0.09 && Math.abs(nz) < 0.9) return true; if (c.open || ny < -0.3) return false;
    // the insides of the frame of a shut one, which its panels cover
    const l = turn ? px - x : pz - z, a = turn ? pz - z : px - x, nl = turn ? nx : nz, na = turn ? nz : nx, m = Math.abs(l); if (m >= hl - 0.02) return false;
    return Math.abs(na) > 0.95 ? Math.abs(a) > hw - 0.2 && na * a < 0 : Math.abs(nl) > 0.95 && m > hl - 0.17 && nl * l < 0;
  };
  unseen(k, () => { if (c.open) { for (const s of [1, -1]) block(s * (hw - 0.05), 0, 0, 0.1, H, L); block(0, H - 0.1, 0, W, 0.1, L); block(0, 0, 0, W, 0.12, L); } else block(0, 0, 0, W, H, L); });

  const e = c.doors ?? 1;
  hide(k, () => {
    for (const a of [1, -1]) for (const l of [1, -1]) {
      bit(P, a * (hw - 0.075), 0.1, l * (hl - 0.075), 0.15, H - 0.2, 0.15, frame, 0.012);
      for (const b of [0, H - 0.118]) bit(P, a * (hw - 0.083), b, l * (hl - 0.09), 0.178, 0.122, 0.19, shade(frame, 0.6), 0.02);
    }
    for (const a of [1, -1]) { bit(P, a * (hw - 0.045), 0.012, 0, 0.09, 0.15, L - 0.36, frame, 0.012); bit(P, a * (hw - 0.035), H - 0.09, 0, 0.07, 0.085, L - 0.36, frame, 0.012); }
    for (const l of [1, -1]) { bit(P, 0, 0.012, l * (hl - 0.05), W - 0.34, c.open ? 0.1 : 0.15, 0.1, frame, 0.012); bit(P, 0, H - 0.115, l * (hl - 0.05), W - 0.34, 0.11, 0.1, frame, 0.012); }
    if (c.open) {
      bit("wood", 0, 0.03, 0, W - 0.12, 0.09, L - 0.04, 0xb8a48c, 0.012);
      for (const l of [1, -1]) for (const a of [1, -1]) { bit(P, a * (hw + 0.045), 0.14, l * (hl - 0.62), 0.05, H - 0.3, 1.1, shade(tint, 0.95), 0.012); for (const t of [0.35, 0.8]) { const p = at(a * (hw + 0.095), 0.12, l * (hl - t)); k.cyl("plating", p[0], p[1], p[2], 0.018, 0.018, H - 0.26, 6, { solid: false, tint: 0xb9c0c2 }); } }
      return;
    }
    bit("rubber", 0, 0.02, 0, W - 0.2, 0.05, L - 0.2, 0x333333); bit("rubber", 0, 0.15, e * (hl - 0.075), W - 0.28, H - 0.26, 0.04, 0x222222);
    for (const a of [1, -1]) {
      bit(P, a * 0.532, 0.18, e * (hl - 0.045), 1.04, H - 0.32, 0.05, tint, 0.016);
      for (const b of [0.36, 0.95, 1.54]) bit(P, a * 0.532, b, e * (hl - 0.018), 0.86, 0.44, 0.012, shade(tint, 0.96));
      for (const t of [0.24, 0.8]) {
        const p = at(a * t, 0.09, e * (hl + 0.022)); k.cyl("plating", p[0], p[1], p[2], 0.017, 0.017, H - 0.17, 7, { solid: false, tint: 0xc3c9ca });
        for (const b of [0.1, 0.55, 1.75, H - 0.2]) bit(P, a * t, b, e * (hl + 0.012), 0.1, 0.07, 0.05, frame);
        bit("plating", a * (t + 0.13), 1.02 + (t > 0.5 ? 0.12 : 0), e * (hl + 0.034), 0.32, 0.035, 0.022, 0xc3c9ca);
      }
      for (const b of [0.3, 0.9, 1.5, 2.1]) bit(P, a * (hw - 0.13), b, e * (hl + 0.004), 0.12, 0.08, 0.04, shade(frame, 0.8));
    }
  }, gone);

  const w = L - 0.3, big = L > 8 ? 1.5 : 1.15, owner = `${(c.brand ?? "KELP").slice(0, 3)}U`, serial = `${Math.floor(k.rand(100000, 999999))}`.replace(/[689]/g, "4"), code = `${owner} ${serial}`;
  for (const s of [1, -1] as const) {
    const f: Panel = { o: at(s * (hw - 0.012), 0.16, s * (w / 2)), u: dir(0, -s), v: [0, 1, 0], n: dir(s, 0) };
    ribs(k, f, w, H - 0.25, 0.036, tint, gone, [...(c.brand ? mark(ink, letters(c.brand, (w - textWidth(c.brand, big)) / 2, (H - 0.28 - big) / 2, big, 0.15)) : []), ...mark(ink, letters(code, w - textWidth(code, 0.13) - 0.25, 2.02, 0.13, 0.17))]);
    if (c.open) ribs(k, { o: at(s * (hw - 0.055), 0.12, -s * (w / 2)), u: dir(0, s), v: [0, 1, 0], n: dir(-s, 0) }, w, H - 0.22, -0.036, shade(tint, 0.9), gone);
  }
  const lid = (up: 1 | -1, b: number, t: number) => ribs(k, { o: at(up * (hw - 0.05), b, w / 2), u: dir(0, -1), v: dir(-up, 0), n: [0, up, 0] }, w, W - 0.1, 0.016, t, gone);
  lid(1, H - 0.004, shade(tint, 0.9)); if (c.open) lid(-1, H - 0.05, shade(tint, 0.85));
  // the slots, level with the top: any lower is in the dark, inside the solid
  if (!top) seen(k, (g) => { for (const l of [1, -1]) { const m = l * (hl - 0.125), a = hw - 0.17, q = [at(-a, H + 0.001, m + 0.035), at(a, H + 0.001, m + 0.035), at(a, H + 0.001, m - 0.035), at(-a, H + 0.001, m - 0.035)]; g.poly(P, q, [0, 1, 0], [[0, 0], [2, 0], [2, 0.07], [0, 0.07]], shade(tint, 0.85), false, false); } });
  if (c.open) return;
  ribs(k, { o: at(e * (hw - 0.15), 0.16, -e * (hl - 0.012)), u: dir(-e, 0), v: [0, 1, 0], n: dir(0, -e) }, W - 0.3, H - 0.27, 0.036, tint, gone);
  const f: Panel = { o: at(-e * (hw - 0.15), 0, e * (hl - 0.02)), u: dir(e, 0), v: [0, 1, 0], n: dir(0, e) };
  for (const [text, v, size] of [[owner, 2.24, 0.09], [serial, 2.12, 0.09], ["MAX 30400", 2.03, 0.048], ["TARE 2250", 1.95, 0.048]] as const) for (const q of letters(text, 1.38, v, size, 0.17)) k.poly(P, q.map(([a, b]) => on(f, a, b, 0.016)), f.n, q, ink, false, false);
}
