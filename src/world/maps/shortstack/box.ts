/** Shipping containers for this yard. Feet, bullets and the baked light get the same plain blocks as from `container` in steelwork.ts, and the kit's dice roll as often. What's drawn is this map's own: no two sides carry the same dent, castings have their holes, doors have panels, seals and hinges, and faces nobody can get to see are plain. */
import type { Kit } from "../../kit";
import { linear, vertex } from "../../kit";
import { CAN_H, CAN_W, shade, unseen } from "../../steelwork";
import { luck, type Luck } from "../../parts/hand";
import { batch, rgb } from "../../parts/mesh";
import type { SurfaceId } from "../../surfaces";
import type { Dir, V2, V3 } from "../../parts/forms";
import { at, badge, cut, letter, tidy, type Face } from "./letters";

export interface Box { tint: number; brand?: string; ink?: number; /** which end the doors are on */ doors?: 1 | -1; /** no ends: run straight through */ open?: boolean; /** sides nobody can look at from inside the fence */ plain?: Dir[]; /** a box stands on it, so its roof is hidden */ covered?: boolean; /** its underside shows */ under?: boolean; /** too far away for small things */ far?: boolean; /** it stands outside the fence, so its ends are only ever seen aslant */ outside?: boolean }
type C3 = Readonly<V3>;
const H = CAN_H, HW = CAN_W / 2, RUST: C3 = [0.115, 0.042, 0.016], MUD: C3 = [0.052, 0.04, 0.03], BLACK = 0x17181a, STEEL = 0xaab0b0;
const blend = (a: C3, b: C3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A flat piece of a face: `u0` to `u1`, `v0` to `v1`, `d` out. */
export function flat(k: Kit, f: Face, u0: number, u1: number, v0: number, v1: number, d: number, tint: number, s: SurfaceId = "shipPaint", top = tint) {
  const b = batch(k, s), q = b.pos.length / 3, lo = linear(tint), hi = linear(top), t = TILE[s] ?? 3, U = f.o[0] * 1.31 + f.o[2] * 0.77, V = f.o[1] * 0.93;
  for (const [u, v, c] of [[u0, v0, lo], [u1, v0, lo], [u1, v1, hi], [u0, v1, hi]] as const) { const p = at(f, u, v, d); vertex(b, p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], (u + U) / t, (v + V) / t, c); }
  b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
}
const TILE: Partial<Record<SurfaceId, number>> = { shipPaint: 3.4, plating: 3.6, wood: 1.6, woodLight: 1.6, rubber: 2, enamel: 7, paint: 3, tread: 1, corrugated: 1.6, zinc: 1.6, chequer: 1, concrete: 3.2, pane: 9 };
/** A plate standing on a face, its sides leaning in by `e` so they catch the light. It has no back. */
export function chip(k: Kit, f: Face, u: number, v: number, w: number, h: number, d0: number, d1: number, tint: number, s: SurfaceId = "shipPaint", e = Math.min(0.006, (d1 - d0) * 0.6)) {
  const u0 = u - w / 2, u1 = u + w / 2, v0 = v, v1 = v + h, b = batch(k, s), c = linear(tint), t = TILE[s] ?? 3, [n, r, up] = [f.n, f.u, f.v], U = f.o[0] * 1.31 + f.o[2] * 0.77;
  const put = (pts: readonly (readonly [number, number, number])[], m: C3) => { const q = b.pos.length / 3; for (const [x, y, d] of pts) { const p = at(f, x, y, d); vertex(b, p[0], p[1], p[2], m[0], m[1], m[2], (x + U + d) / t, (y + d) / t, c); } b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); };
  const lean = (a: C3, s2: number): V3 => { const g = 0.9 * s2, i = 0.436; return [a[0] * g + n[0] * i, a[1] * g + n[1] * i, a[2] * g + n[2] * i]; }, a0 = u0 + e, a1 = u1 - e, b0 = v0 + e, b1 = v1 - e;
  put([[a0, b0, d1], [a1, b0, d1], [a1, b1, d1], [a0, b1, d1]], n);
  put([[u0, v0, d0], [u1, v0, d0], [a1, b0, d1], [a0, b0, d1]], lean(up, -1)); put([[u1, v1, d0], [u0, v1, d0], [a0, b1, d1], [a1, b1, d1]], lean(up, 1));
  put([[u1, v0, d0], [u1, v1, d0], [a1, b1, d1], [a1, b0, d1]], lean(r, 1)); put([[u0, v1, d0], [u0, v0, d0], [a0, b0, d1], [a0, b1, d1]], lean(r, -1));
}
/** A face between two others, `n` out of it: the step from one depth to another along a line. `way` is 1 when it looks toward +u or +v. */
export function stepU(k: Kit, f: Face, u: number, v0: number, v1: number, d0: number, d1: number, way: 1 | -1, tint: number, s: SurfaceId = "shipPaint") { flat(k, { o: at(f, u, 0, way > 0 ? d1 : d0), u: way > 0 ? neg(f.n) : f.n, v: f.v, n: way > 0 ? f.u : neg(f.u) }, 0, d1 - d0, v0, v1, 0, tint, s); }
export function stepV(k: Kit, f: Face, v: number, u0: number, u1: number, d0: number, d1: number, way: 1 | -1, tint: number, s: SurfaceId = "shipPaint") { flat(k, { o: at(f, 0, v, way > 0 ? d1 : d0), u: f.u, v: way > 0 ? neg(f.n) : f.n, n: way > 0 ? f.v : neg(f.v) }, u0, u1, 0, d1 - d0, 0, tint, s); }
/** The narrow slope where a face turns a corner, at a line up it or along its top. */
function bevel(f: Face, u: number, v: number, s: 1 | -1, up: boolean): Face { const r = Math.SQRT1_2, j = [0, 1, 2] as const, ax = up ? f.u : f.v, m = up ? -s : 1, n = j.map((i) => (f.n[i]! + ax[i]! * m) * r) as V3, along = j.map((i) => (ax[i]! * m - f.n[i]!) * r) as V3; return up ? { o: at(f, m > 0 ? u : u - 0.008, v, m > 0 ? 0 : -0.008), u: m > 0 ? along : neg(along), v: f.v, n } : { o: at(f, u, v, 0), u: f.u, v: along, n }; }
const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];
/** A dark hole with round ends. */
function hole(k: Kit, f: Face, u: number, v: number, w: number, h: number, d: number) { const r = Math.min(w, h) / 2, a = w / 2 - r, b = h / 2 - r, p: V2[] = []; for (let i = 0; i < 8; i++) { const t = (i + 0.5) * (Math.PI / 4), x = Math.cos(t), y = Math.sin(t); p.push([u + Math.sign(x) * a + x * r, v + Math.sign(y) * b + y * r]); } k.poly("rubber", p.map(([x, y]) => at(f, x, y, d)), f.n, p, 0x101010, false, false); }
/** A round bar up a face with no ends. */
export function rail(k: Kit, f: Face, u: number, v0: number, v1: number, d: number, r: number, tint: number, s: SurfaceId = "plating", seg = 6) {
  const b = batch(k, s), c = linear(tint), q = b.pos.length / 3, t = TILE[s] ?? 3, [m, w, n] = [f.u, f.v, f.n], left = (m[1] * w[2] - m[2] * w[1]) * n[0] + (m[2] * w[0] - m[0] * w[2]) * n[1] + (m[0] * w[1] - m[1] * w[0]) * n[2] < 0; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); for (const v of [v0, v1]) { const p = at(f, u + x * r, v, d + y * r); vertex(b, p[0], p[1], p[2], f.u[0] * x + f.n[0] * y, f.u[1] * x + f.n[1] * y, f.u[2] * x + f.n[2] * y, (a * r + u) / t, v / t, c); } }
  for (let i = 0; i < seg; i++) { const j = q + i * 2; if (left) b.idx.push(j, j + 2, j + 3, j, j + 3, j + 1); else b.idx.push(j, j + 3, j + 2, j, j + 1, j + 3); }
}

interface Mark { shapes: V2[][]; tint: number }
/** Pressed sheet with folded ribs. Rust comes down some folds from the top and mud comes up from the ground, and paint on it follows the folds. */
export function ribs(k: Kit, f: Face, w: number, h: number, depth: number, tint: number, l: Luck, o: { marks?: Mark[]; rust?: number; mud?: number } = {}) {
  const n = Math.max(1, Math.round(w / 0.278)), p = w / n, b = batch(k, "shipPaint"), c = linear(tint), mud = o.mud ?? 0, U = l(0, 40), V = l(0, 40), way = l.one(2) ? 1 : -1, line: V2[] = [[0, 0]];
  for (let i = 0; i < n; i++) line.push([(i + 0.14) * p, 0], [(i + 0.36) * p, -depth], [(i + 0.64) * p, -depth], [(i + 0.86) * p, 0]);
  line.push([w, 0]);
  const side = line.slice(1).map((q, i): V3 => { const du = q[0] - line[i]![0], dd = q[1] - line[i]![1], L = Math.hypot(du, dd), a = -dd / L, m = du / L; return [f.u[0] * a + f.n[0] * m, f.u[1] * a + f.n[1] * m, f.u[2] * a + f.n[2] * m]; });
  const quad = (i: number, v0: number, v1: number, lo: C3, hi: C3) => { const [u0, d0] = line[i]!, [u1, d1] = line[i + 1]!, m = side[i]!, q = b.pos.length / 3; for (const [u, v, d, e] of [[u0, v0, d0, lo], [u1, v0, d1, lo], [u1, v1, d1, hi], [u0, v1, d0, hi]] as const) { const x = at(f, u, v, d); vertex(b, x[0], x[1], x[2], m[0], m[1], m[2], (u * way + U) / 3.4, (v + V) / 3.4, e); } b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); };
  let wet = 0, soft = 0; for (let i = 0; i < side.length; i++) {
    if (i % 4 === 1) { wet = o.rust && l() < o.rust ? l(0.35, 0.8) : 0; soft = l(0.92, 1.05); }
    const g: V3 = [c[0] * soft, c[1] * soft, c[2] * soft], low = blend(g, MUD, mud * l(0.5, 1)), d = Math.min(line[i]![1], line[i + 1]![1]) < 0;
    if (wet && d) { const drop = h * l(0.25, 0.7); quad(i, 0, h - drop, low, g); quad(i, h - drop, h, g, blend(g, RUST, wet)); } else quad(i, 0, h, low, g);
  }
  for (const m of o.marks ?? []) { const ink = m.tint; for (const q of m.shapes) {
    let lo = Infinity, hi = -Infinity; for (const [u] of q) { lo = Math.min(lo, u); hi = Math.max(hi, u); }
    for (let i = Math.max(0, Math.floor(lo / p) * 4); i < side.length && line[i]![0] < hi; i++) {
      const [u0, d0] = line[i]!, [u1, d1] = line[i + 1]!; if (u1 <= lo) continue; const c2 = tidy(cut(cut(q, 0, u0, 1), 0, u1, -1)); if (c2.length < 3) continue;
      k.poly("shipPaint", c2.map(([u, v]) => at(f, u, v, d0 + ((d1 - d0) * (u - u0)) / (u1 - u0) + 0.004)), side[i]!, c2.map(([u, v]) => [u + U, v + V]), ink, false, false);
    }
  } }
}

/** What everybody on this quay calls their boxes. */
const OWNERS = ["KELU", "MOTU", "TUNU", "GULU", "HERU", "FATU", "PAPU"], SIZES = { short: "22G1", long: "42G1" };
/** A container with its base centred on x, y, z. */
export function container(k: Kit, x: number, y: number, z: number, L: number, axis: "x" | "z", c: Box) {
  const hl = L / 2, tint = shade(c.tint, k.rand(0.88, 1.08)), frame = shade(tint, 0.8), ink = c.ink ?? 0xe8e6dc, turn = axis === "x", l = luck([x, y, z], 61), no = `${Math.floor(k.rand(100000, 999999))}`;
  const pt = (a: number, b: number, d: number): V3 => (turn ? [x + d, y + b, z - a] : [x + a, y + b, z + d]), dir = (a: number, d: number): V3 => (turn ? [d, 0, -a] : [a, 0, d]);
  const block = (a: number, b: number, w: number, h: number) => { const p = pt(a, b, 0); k.box("shipPaint", p[0], p[1], p[2], turn ? L : w, h, turn ? w : L, { tint, bevel: 0 }); };
  unseen(k, () => { if (c.open) { for (const s of [1, -1]) block(s * (HW - 0.05), 0, 0.1, H); block(0, H - 0.1, CAN_W, 0.1); block(0, 0, CAN_W, 0.12); } else block(0, 0, CAN_W, H); });

  const plain = (a: number, d: number) => { const n = dir(a, d); return c.plain?.some((q) => (q[0] === "x" ? n[0] : n[2]) * (q[1] === "+" ? 1 : -1) > 0.5); }, ground = y < 0.02, w = L - 0.3, dark = shade(frame, 0.62), owner = c.brand ? `${c.brand.replace(/[^A-Z]/g, "").slice(0, 3)}U` : l.pick(OWNERS), check = `${(+no[0]! * 3 + +no[3]! * 7 + +no[5]!) % 10}`;
  const long2 = [1, -1] as const;
  /** posts, rails and castings round one side */
  const edge = (f: Face, W: number, sill: number, head: number, small: boolean) => {
    for (const [u0, u1, s] of [[0.008, 0.15, 1], [W - 0.15, W - 0.008, -1]] as const) { flat(k, f, u0, u1, 0.11, H - 0.11, 0, frame); if (!c.far) stepU(k, f, s > 0 ? 0.15 : W - 0.15, 0.12, H - 0.1, -0.05, 0, s, frame); }
    flat(k, f, 0.15, W - 0.15, 0, sill, 0, blendHex(frame, 0x4a3c30, ground ? 0.35 : 0.1), "shipPaint", frame); stepV(k, f, sill, 0.15, W - 0.15, -0.05, 0, 1, frame);
    flat(k, f, 0.15, W - 0.15, H - head, c.covered ? H + 0.004 : H - 0.006, 0, frame); if (!c.far) stepV(k, f, H - head, 0.15, W - 0.15, -0.05, 0, -1, frame);
    // rounded over to the end and to the roof
    if (W > 3) for (const s of [1, -1] as const) flat(k, bevel(f, s > 0 ? 0.008 : L - 0.008, 0, s, true), 0, 0.0113, 0, H, 0, frame);
    if (!c.covered) flat(k, bevel(f, 0, H - 0.006, 1, false), 0, W, 0, 0.0085, 0, frame);
    for (const u of [0.083, W - 0.083]) for (const v of [0, H - 0.118]) { if (c.far) { flat(k, f, u - 0.089, u + 0.089, v, v + 0.12, 0.005, dark); continue; } chip(k, f, u, v, 0.178, 0.12, -0.01, 0.008, dark); hole(k, f, u, v + 0.06, small ? 0.052 : 0.09, small ? 0.085 : 0.056, 0.0088); }
  };
  for (const s of long2) {
    const f: Face = { o: pt(s * HW, 0, s * hl), u: dir(0, -s), v: [0, 1, 0], n: dir(s, 0) }; if (plain(s, 0)) { flat(k, f, 0, L, 0, H, 0, tint); if (!c.open) continue; } else {
      edge(f, L, 0.16, 0.09, false);
      const inset = c.open ? 1.12 : 0, marks: Mark[] = c.brand ? [{ tint: ink, shapes: badge(c.brand, 0.55 + inset, w - 0.55 - inset, 1.13, L > 8 ? 1.45 : 1.1) }] : [];
      ribs(k, { ...f, o: at(f, 0.15, 0.16, -0.012) }, w, H - 0.25, 0.036, tint, l, { marks: marks.map((m) => ({ ...m, shapes: m.shapes.map((q) => q.map(([a, b]): V2 => [a, b - 0.16])) })), rust: c.far ? 0.12 : 0.2, mud: ground ? 0.35 : 0.08 });
      // the number goes on a smooth panel let into the sheet, or half of it would be down in the folds
      if (!c.far || y > 2) {
        const end = L - 0.42 - inset, q = 1.32, u0 = end - q, tone = shade(tint, 0.97), [R, G] = rgb(tone), /* dark on a pale box, or nobody could read it */ small = R * 0.3 + G * 0.7 > 0.3 ? 0x2c2e30 : ink, g: Face = { ...f, o: at(f, 0, 0, 0) }, put = (t: string, u: number, v: number, z: number) => { for (const e of letter(t, u, v, z)) k.poly("shipPaint", e.map(([a, b]) => at(f, a, b, 0.001)), f.n, e, small, false, false); };
        chip(k, g, end - q / 2, 1.99, q, 0.42, -0.03, -0.003, tone, "shipPaint", 0.012); put(`${owner} ${no}`, u0 + 0.06, 2.22, 0.12); const z = end - 0.14; put(check, z, 2.22, 0.12); if (!c.far) for (const e of [[z - 0.035, end - 0.028, 2.2, 2.21], [z - 0.035, end - 0.028, 2.35, 2.36], [z - 0.035, z - 0.025, 2.21, 2.35], [end - 0.038, end - 0.028, 2.21, 2.35]] as const) flat(k, f, e[0], e[1], e[2], e[3], 0.001, small); put(L > 8 ? SIZES.long : SIZES.short, u0 + 0.06, 2.05, 0.1);
      }
      if (!c.far) {
        // where a fork goes in, on the short ones
        if (L < 8) for (const u of [hl - 1.02, hl + 1.02]) { flat(k, f, u - 0.2, u + 0.2, 0.018, 0.142, 0.003, shade(frame, 0.7)); flat(k, f, u - 0.18, u + 0.18, 0.026, 0.13, 0.004, 0x101010, "rubber"); }
        // somebody's repair: a plate welded over a hole
        if (!c.brand && l.one(2)) { const u = l(1.6, L - 1.8), v = l(0.35, 1.1), a = l(0.36, 0.62), e = l(0.3, 0.5), t = l.one(3) ? 0x7a4a34 : shade(tint, l.pick([0.78, 1.16])); flat(k, f, u - a / 2 - 0.016, u + a / 2 + 0.016, v - 0.016, v + e + 0.016, -0.008, shade(t, 0.55)); chip(k, f, u, v, a, e, -0.008, 0.001, t); }
      }
    }
    if (!c.open) continue;
    // the way through: the same sheet from behind, a rail along its foot with rings to lash to, and the doors swung right round
    const g: Face = { o: pt(s * (HW - 0.055), 0.12, -s * hl), u: dir(0, s), v: [0, 1, 0], n: dir(-s, 0) }; ribs(k, { ...g, o: at(g, 0.15, 0, 0) }, w, H - 0.16, -0.036, shade(tint, 0.92), l, { rust: 0.14, mud: 0.3 });
    for (const u of [0, L]) flat(k, { ...g, o: at(g, 0, 0, 0.095) }, u ? L - 0.15 : 0, u ? L : 0.15, 0, H - 0.16, 0, frame); for (const [u, q] of [[0.15, 1], [L - 0.15, -1]] as const) stepU(k, g, u, 0, H - 0.16, 0, 0.095, q, frame);
    for (let u = 1.1; u < L - 0.6; u += 1.22) for (const v of [0.035, H - 0.4]) { chip(k, g, u, v, 0.07, 0.05, 0.03, 0.05, shade(frame, 0.7)); flat(k, g, u - 0.055, u + 0.055, v - 0.035, v - 0.02, 0.052, STEEL, "plating"); flat(k, g, u - 0.055, u - 0.041, v - 0.035, v + 0.03, 0.052, STEEL, "plating"); flat(k, g, u + 0.041, u + 0.055, v - 0.035, v + 0.03, 0.052, STEEL, "plating"); }
    if (!plain(s, 0)) for (const e of long2) swung(k, f, e > 0 ? 0.62 : L - 0.62, e, tint, l);
  }
  // roof and floor
  const top: Face = { o: pt(HW, H, hl), u: dir(0, -1), v: dir(-1, 0), n: [0, 1, 0] };
  if (!c.covered) {
    const roof = shade(tint, 0.9); for (const [v0, v1] of [[0.006, 0.06], [CAN_W - 0.06, CAN_W - 0.006]] as const) flat(k, top, 0.15, L - 0.15, v0, v1, 0, frame); for (const [u0, u1] of [[0.006, 0.15], [L - 0.15, L - 0.006]] as const) flat(k, top, u0, u1, 0.006, CAN_W - 0.006, 0, frame);
    ribs(k, { ...top, o: at(top, 0.15, 0.05, -0.004) }, w, CAN_W - 0.1, 0.016, roof, l, { rust: 0.06 });
    if (!c.far) { for (const u of [0.083, L - 0.083]) for (const v of [0.083, CAN_W - 0.083]) { chip(k, top, u, v - 0.083, 0.178, 0.166, -0.004, 0.008, dark); hole(k, top, u, v, 0.1, 0.055, 0.0088); } if (l.one(2)) { const u = l(1.5, L - 1.7), v = l(0.4, 1.3), a = l(0.4, 0.7), t = shade(roof, l.pick([0.8, 0.92])); flat(k, top, u - a / 2 - 0.015, u + a / 2 + 0.015, v - 0.015, v + 0.485, 0.001, shade(t, 0.55)); flat(k, top, u - a / 2, u + a / 2, v, v + 0.47, 0.004, t); } }
  }
  if (c.under) { const f: Face = { o: pt(-HW, 0, hl), u: dir(0, -1), v: dir(1, 0), n: [0, -1, 0] }; flat(k, f, 0, L, 0, CAN_W, -0.06, 0x2c2a28, "rubber"); if (!c.far) for (let u = 0.3; u < L; u += L > 8 ? 0.83 : 0.6) chip(k, f, u, 0.05, 0.05, CAN_W - 0.1, -0.06, -0.005, shade(frame, 0.7)); }
  if (c.open) {
    ribs(k, { o: pt(-(HW - 0.05), H - 0.05, w / 2), u: dir(0, -1), v: dir(1, 0), n: [0, -1, 0] }, w, CAN_W - 0.1, 0.016, shade(tint, 0.85), l);
    const f: Face = { o: pt(HW - 0.06, 0.12, hl), u: dir(0, -1), v: dir(-1, 0), n: [0, 1, 0] }; flat(k, f, 0.12, L - 0.12, 0, CAN_W - 0.12, 0, 0xb8a48c, "wood"); for (const u of [0.0, L - 0.12]) flat(k, f, u, u + 0.12, 0, CAN_W - 0.12, 0.002, 0x8a8478, "tread");
    for (const u of [0.42, L - 0.42]) for (let v = 0.1; v < CAN_W - 0.15; v += 0.3) flat(k, f, u - 0.009, u + 0.009, v, v + 0.018, 0.002, 0x4a4640, "plating");
  }
  // the ends
  for (const e of long2) {
    const f: Face = { o: pt(-e * HW, 0, e * hl), u: dir(e, 0), v: [0, 1, 0], n: dir(0, e) }, doors = e === (c.doors ?? 1), far = c.far || c.outside;
    if (c.open) { edge(f, CAN_W, 0.12, 0.13, true); const q: Face = { o: pt(e * HW, H - 0.13, e * hl), u: dir(-e, 0), v: dir(0, -e), n: [0, -1, 0] }; flat(k, q, 0.15, CAN_W - 0.15, 0, 0.15, 0.014, frame); continue; }
    if (plain(0, e)) { flat(k, f, 0, CAN_W, 0, H, 0, tint); continue; }
    edge(f, CAN_W, 0.16, 0.11, true);
    if (!doors) { ribs(k, { ...f, o: at(f, 0.15, 0.16, -0.012) }, CAN_W - 0.3, H - 0.27, 0.036, tint, l, { rust: 0.15, mud: ground ? 0.35 : 0.08 }); continue; }
    flat(k, f, 0.15, CAN_W - 0.15, 0.16, H - 0.11, -0.045, BLACK, "rubber");
    for (const a of [-1, 1] as const) {
      const m = HW + a * 0.532, leaf: Face = { ...f, o: at(f, 0, 0, -0.012) }; press(k, leaf, m, 0.19, 1.03, H - 0.32, tint, frame, far);
      for (const t of [0.24, 0.8]) {
        const u = HW + a * t; rail(k, f, u, 0.09, H - 0.06, 0.03, 0.017, 0xb4babb, "plating", far ? 4 : 6); if (far) continue;
        for (const v of [0.07, H - 0.105]) chip(k, f, u, v, 0.11, 0.075, 0.001, 0.05, shade(frame, 0.75)); for (const v of [0.6, 1.72]) chip(k, f, u, v, 0.09, 0.05, 0, 0.049, frame);
        const y0 = 1.02 + (t > 0.5 ? 0.13 : 0), way = t > 0.5 ? -a : a; chip(k, f, u + way * 0.15, y0, 0.3, 0.03, 0.036, 0.052, STEEL, "plating", 0.003); chip(k, f, u + way * 0.26, y0 - 0.035, 0.06, 0.11, 0, 0.038, frame);
      }
      if (!far) for (const v of [0.32, 0.92, 1.52, 2.12]) chip(k, f, HW + a * (HW - 0.13), v, 0.15, 0.09, -0.004, 0.022, shade(frame, 0.85));
    }
    if (far) continue;
    // the paperwork: whose it is and what it may weigh on the right leaf, a plate and a seal on the left and right
    const g = HW + 0.3, put = (t: string, v: number, s: number) => { for (const q of letter(t, g, v, s, 0.16, 1)) k.poly("shipPaint", q.map(([a, b]) => at(f, a, b, -0.007)), f.n, q, ink, false, false); };
    put(owner, 2.16, 0.1); put(no, 2.03, 0.085); put("MAX 30400", 1.9, 0.052); put("TARE 2250", 1.83, 0.052);
    chip(k, f, HW - 0.53, 1.26, 0.2, 0.26, -0.012, -0.004, 0xb4bab6, "enamel", 0.003); for (let i = 0; i < 5; i++) flat(k, f, HW - 0.61, HW - 0.61 + l(0.08, 0.16), 1.3 + i * 0.04, 1.312 + i * 0.04, -0.003, 0x3a3c3e, "paint");
    if (l.one(2)) { chip(k, f, HW + 0.39, 1.0, 0.03, 0.06, 0.05, 0.07, l.pick([0xd8b030, 0xb8302a, 0x3a7ab0]), "paint"); }
  }
}
const blendHex = (a: number, b: number, t: number) => [16, 8, 0].reduce((c, s) => c | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s), 0);
/** One leaf of a door: a flat rim round three panels pressed into it. `u` is its middle. */
function press(k: Kit, f: Face, u: number, v: number, w: number, h: number, tint: number, frame: number, far = false) {
  const u0 = u - w / 2, line: V2[] = [[0, 0]]; for (let i = 0; i < 3; i++) { const a = w * (0.07 + i * 0.3); line.push([a, 0], [a + 0.035, -0.028], [a + w * 0.26 - 0.035, -0.028], [a + w * 0.26, 0]); } line.push([w, 0]);
  const lo = v + 0.13, hi = v + h - 0.13; flat(k, f, u0, u0 + w, v, lo, 0, shade(tint, 0.9), "shipPaint", tint); flat(k, f, u0, u0 + w, hi, v + h, 0, tint);
  for (let i = 0; i < line.length - 1; i++) { const [a, d0] = line[i]!, [b, d1] = line[i + 1]!, L = Math.hypot(b - a, d1 - d0), nu = -(d1 - d0) / L, nn = (b - a) / L, n = [0, 1, 2].map((j) => f.u[j]! * nu + f.n[j]! * nn) as V3; k.poly("shipPaint", [at(f, u0 + a, lo, d0), at(f, u0 + b, lo, d1), at(f, u0 + b, hi, d1), at(f, u0 + a, hi, d0)], n, [[a, lo], [b, lo], [b, hi], [a, hi]].map(([p, q]): V2 => [p! + f.o[0] + f.o[2], q! + f.o[1]]), i % 4 === 2 ? shade(tint, 0.96) : tint, false, false); }
  // the lower lip of each panel, which the light catches
  if (!far) for (let i = 0; i < 3; i++) { const a = u0 + w * (0.07 + i * 0.3) + 0.018, b = a + w * 0.26 - 0.036; stepV(k, f, lo, a, b, -0.028, 0, 1, frame); stepV(k, f, hi, a, b, -0.028, 0, -1, frame); }
}
/** A door folded right back against the side, so what shows is its inside: three ribs, the black seal all round and the straps it hangs on. `e` says which end of the side it hangs from. */
function swung(k: Kit, f: Face, u: number, e: 1 | -1, tint: number, l: Luck) {
  const w = 1.08, h = H - 0.32, v = 0.16, t = shade(tint, 0.95), u0 = u - w / 2, u1 = u + w / 2; chip(k, f, u, v, w, h, 0.022, 0.062, t);
  for (let i = 0; i < 3; i++) chip(k, f, u0 + w * (0.215 + i * 0.285), v + 0.16, 0.22, h - 0.32, 0.062, 0.078, shade(t, l(0.94, 1.04)), "shipPaint", 0.012);
  for (const q of [[u0 + 0.02, u0 + 0.05, v + 0.02, v + h - 0.02], [u1 - 0.05, u1 - 0.02, v + 0.02, v + h - 0.02], [u0 + 0.05, u1 - 0.05, v + 0.02, v + 0.05], [u0 + 0.05, u1 - 0.05, v + h - 0.05, v + h - 0.02]] as const) flat(k, f, q[0], q[1], q[2], q[3], 0.066, BLACK, "rubber");
  for (const y of [0.32, 0.92, 1.52, 2.12]) chip(k, f, e > 0 ? u0 : u1, y, 0.16, 0.09, 0, 0.074, shade(tint, 0.68)); for (const a of [-0.22, 0.24]) for (const y of [v - 0.07, v + h]) chip(k, f, u + a, y, 0.06, 0.07, 0.012, 0.045, 0xa8aeae, "plating");
}
