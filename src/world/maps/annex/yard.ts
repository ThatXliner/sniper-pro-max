/** The yard outside and the roof over the rooms. All of it is only looked at. */
import { Kit, linear } from "../../kit";
import { surfaceOf } from "../../surfaces";
import { beam, paint, prism, type Face } from "../../parts/forms";
import { lathe, luck, near } from "../../parts/hand";
import { batch, type V2, type V3 } from "../../parts/mesh";
import { shade, textWidth } from "../../steelwork";
import { arrow, box, coat, CREAM, DEEP, dotAt, hang, HIDE, INK, on, placed, plate, print, RED, say, STEEL, strokes, SUN } from "./bits";

/** Cooling plant on the roof, `w` by `d` and 1.35 high, with a fan in its lid. */
export function cooler(g: Kit, p: V3, w: number, d: number) {
  const l = luck(p); placed(g, p, 0, () => {
    const t = near(l, 0xaab0a8, 0.05); box(g, "paint", 0, 0.12, 0, w - 0.06, 1.2, d - 0.06, t); for (const x of [-1, 1]) box(g, "paint", x * (w / 2 - 0.25), 0, 0, 0.16, 0.12, d - 0.02, 0x3a4246); box(g, "paint", 0, 1.3, 0, w + 0.02, 0.05, d + 0.02, shade(t, 0.8), 0.01);
    for (const [turn, wide, deep] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]] as const) placed(g, [0, 0, 0], turn, () => {
      const z = deep / 2 - 0.03; for (const e of [-1, 1]) box(g, "paint", e * (wide / 2 - 0.04), 0.12, z, 0.08, 1.18, 0.06, shade(t, 0.85)); const n = Math.max(2, Math.round(wide / 1.1)), each = (wide - 0.16) / n;
      for (let i = 0; i < n; i++) { const x = -wide / 2 + 0.08 + (i + 0.5) * each, r = each / 2 - 0.04; if ((i + (turn ? 1 : 0)) % 2 === 0) { plate(g, [x - r, x + r, 0.24, 1.2], z + 0.002, 0x14181a, 1, "matt"); for (let j = 0; j < 6; j++) { const y = 0.25 + j * 0.159; g.poly("paint", [[x - r, y, z + 0.05], [x + r, y, z + 0.05], [x + r, y + 0.1, z + 0.004], [x - r, y + 0.1, z + 0.004]], [0, 0.42, 0.91], [[x - r, y], [x + r, y], [x + r, y + 0.1], [x - r, y + 0.1]], shade(t, 0.95), false, false); } } else { box(g, "paint", x, 0.22, z, r * 2, 1.0, 0.035, near(l, t, 0.05), 0.008); for (const [a, b] of [[-1, 0.28], [1, 0.28], [-1, 1.14], [1, 1.14]] as const) dotAt(g, x + a * (r - 0.05), b, z + 0.0185, 0.013, 0x5a6266, 1, 5); box(g, "paint", x + r - 0.1, 0.62, z + 0.03, 0.03, 0.13, 0.02, 0x3a4246); if (turn === 0) { plate(g, [x - 0.12, x + 0.08, 0.84, 0.98], z + 0.0185, SUN); print(g, [[x - 0.05, 0.855, z + 0.019], [x + 0.01, 0.855, z + 0.019], [x - 0.02, 0.965, z + 0.019]], INK); } } }
    });
    lathe(g, "paint", [0, 1.35, 0], [[0.62, 0], [0.62, 0.03], [0.56, 0.05], [0.56, 0.2], [0.53, 0.2], [0.53, 0.06], [0, 0.06]], { seg: 16, tint: (_, j) => (j > 4 ? [0.012, 0.013, 0.015] : [0.2, 0.22, 0.23]) });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + l(0, 1), c = Math.cos(a), s = Math.sin(a), y = 1.46; print(g, [[c * 0.09 + s * 0.07, y, s * 0.09 - c * 0.07], [c * 0.09 - s * 0.07, y + 0.05, s * 0.09 + c * 0.07], [c * 0.5 - s * 0.14, y + 0.06, s * 0.5 + c * 0.14], [c * 0.5 + s * 0.14, y, s * 0.5 - c * 0.14]], 0x6a7478, 1, "metal"); } lathe(g, "paint", [0, 1.4, 0], [[0.1, 0], [0.1, 0.11], [0, 0.13]], { seg: 8, tint: 0x4a5256 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; box2(g, a, 1.555, 1.1); }
  });
}
const box2 = (g: Kit, yaw: number, y: number, long: number) => g.box("paint", 0, y, 0, long, 0.012, 0.018, { yaw, solid: false, bevel: 0, tint: 0x9aa2a5 });
/** Pipes from one cooler to the next, on blocks. */
export function pipes(g: Kit, a: V3, b: V3) { for (const [o, r, t] of [[-0.1, 0.05, 0x9aa2a5], [0.08, 0.035, 0xa8643a]] as const) { const x = a[0] + o; g.cyl("paint", x, a[1] + 0.16, a[2], r, r, b[2] - a[2], 6, { pitch: Math.PI / 2, solid: false, caps: false, tint: t }); } for (let z = a[2] + 0.4; z < b[2]; z += 2.2) box(g, "woodLight", a[0], a[1], z, 0.42, 0.11, 0.12, 0x8a7a68); }

interface Side { o: V3; u: V3; v: V3; n: V3 }
interface Mark { shape: V2[]; tint: number; from: number; to: number }
const mark = (shapes: V2[][], tint: number): Mark[] => shapes.map((shape) => { let from = 1e9, to = -1e9; for (const q of shape) { from = Math.min(from, q[0]); to = Math.max(to, q[0]); } return { shape, tint, from, to }; });
/** What's left of a flat shape on one side of a line across it. */
function cut(p: readonly V2[], at: number, keep: 1 | -1): V2[] { const out: V2[] = []; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!, A = (a[0] - at) * keep, B = (b[0] - at) * keep; if (A >= 0) out.push(a); if (A * B < 0) out.push([at, a[1] + ((b[1] - a[1]) * A) / (A - B)]); } return out; }
/** Pressed sheet with folded ribs, and paint that follows the folds. A piece of lettering is only cut by the folds it lies on. */
function ribs(g: Kit, f: Side, w: number, h: number, depth: number, tint: number, marks: readonly Mark[] = [], y0 = 0, pitch = 0.278) {
  const b0 = batch(g, "shipPaint"), c0 = linear(tint), tile = surfaceOf("shipPaint").tile, n = Math.max(1, Math.round(w / pitch)), p = w / n, line: V2[] = [[0, 0]]; for (let i = 0; i < n; i++) line.push([(i + 0.14) * p, 0], [(i + 0.36) * p, -depth], [(i + 0.64) * p, -depth], [(i + 0.86) * p, 0]); line.push([w, 0]);
  const at = (u: number, v: number, d: number): V3 => [f.o[0] + f.u[0] * u + f.v[0] * v + f.n[0] * d, f.o[1] + f.u[1] * u + f.v[1] * v + f.n[1] * d, f.o[2] + f.u[2] * u + f.v[2] * v + f.n[2] * d];
  for (let i = 0; i + 1 < line.length; i++) {
    const [u0, d0] = line[i]!, [u1, d1] = line[i + 1]!, L = Math.hypot(u1 - u0, d1 - d0), a = (d0 - d1) / L, b = (u1 - u0) / L, nor: V3 = [f.u[0] * a + f.n[0] * b, f.u[1] * a + f.n[1] * b, f.u[2] * a + f.n[2] * b];
    const o = b0.pos.length / 3; for (let q = 0; q < 4; q++) { const u = q === 1 || q === 2 ? u1 : u0, v = q > 1 ? h : y0, d = u === u1 ? d1 : d0; b0.pos.push(f.o[0] + f.u[0] * u + f.v[0] * v + f.n[0] * d, f.o[1] + f.u[1] * u + f.v[1] * v + f.n[1] * d, f.o[2] + f.u[2] * u + f.v[2] * v + f.n[2] * d); b0.nor.push(nor[0], nor[1], nor[2]); b0.uv.push(u / tile, v / tile); b0.col.push(c0[0], c0[1], c0[2]); } b0.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    for (const m of marks) { if (m.to <= u0 || m.from >= u1) continue; const c = cut(cut(m.shape, u0, 1), u1, -1); if (c.length > 2) g.poly("shipPaint", c.map(([u, v]) => at(u, v, d0 + ((d1 - d0) * (u - u0)) / (u1 - u0) + 0.005)), nor, c, m.tint, false, false); }
  }
}
/** What goes apart from the rest of a closed container, so each one is only given what somebody can see of it. */
interface Parts { /** its lettered sides, +x first */ sides: readonly [Kit, Kit]; /** the same two bare, for one that faces a wall and is only seen along it */ bare: readonly [Kit, Kit]; /** what's under one that stands on another */ under: Kit }
/** A flat piece facing down. */
const below = (g: Kit, x: number, y: number, z: number, w: number, d: number, tint: number) => { const v: V3[] = [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]]; g.poly("shipPaint", v, [0, -1, 0], v.map((p): V2 => [p[0], p[2]]), tint, false, false); };
/** A 20 ft container round 0, 0 with its doors at +z, or open from end to end. Drawn the way the shared one is, short of the edges that are turned away from everybody. */
function crate(g: Kit, tint: number, brand: string, ink: number, code: string, open = false, parts?: Parts) {
  const hw = 1.22, hl = open ? 3 : 3.025, H = 2.6, L = hl * 2, w = L - 0.26, frame = shade(tint, 0.82), dark = shade(frame, 0.6), S = "shipPaint", { right, left, top, under, front, back } = HIDE;
  for (const a of [1, -1]) for (const l of [1, -1]) { const inner = open ? 0 : l > 0 ? back : front; box(g, S, a * (hw - 0.075), 0.1, l * (hl - 0.075), 0.15, H - 0.2, 0.15, frame, 0, top | under | inner); for (const b of [0, H - 0.118]) box(g, S, a * (hw - 0.083), b, l * (hl - 0.09), 0.178, 0.122, 0.19, dark, 0, (b ? 0 : under) | inner | (open ? 0 : a > 0 ? left : right)); }
  for (const a of [1, -1]) { const inner = open ? 0 : a > 0 ? left : right; box(g, S, a * (hw - 0.045), 0.012, 0, 0.09, 0.15, L - 0.36, frame, 0, top | under | front | back | inner); box(g, S, a * (hw - 0.035), H - 0.09, 0, 0.07, 0.085, L - 0.36, frame, 0, under | front | back | inner); }
  for (const l of [1, -1]) { const inner = open ? 0 : l > 0 ? back : front; box(g, S, 0, 0.012, l * (hl - 0.05), 2.1, open ? 0.1 : 0.15, 0.1, frame, 0, under | left | right | inner); box(g, S, 0, H - 0.115, l * (hl - 0.05), 2.1, 0.11, 0.1, frame, 0, (open ? 0 : under) | left | right | inner); }
  const text = (t: string, x: number, y: number, size: number) => strokes(t, 0.16).map((q) => q.map(([u, v]): V2 => [x + u * size, y + v * size])), number = code.slice(4), words = [...mark(text(brand, (w - textWidth(brand, 1.15)) / 2, 0.585, 1.15), ink), ...mark(text(number, w - textWidth(number, 0.15) - 0.25, 2.02, 0.15), ink)];
  for (const s of [1, -1] as const) { const i = s > 0 ? 0 : 1, f: Side = { o: [s * (hw - 0.012), 0.16, (s * w) / 2], u: [0, 0, -s], v: [0, 1, 0], n: [s, 0, 0] }; ribs(parts?.sides[i] ?? g, f, w, H - 0.2, 0.036, tint, words, -0.14); if (parts) ribs(parts.bare[i], f, w, H - 0.2, 0.036, tint, [], -0.14); if (open) ribs(g, { o: [s * (hw - 0.055), 0.12, (-s * w) / 2], u: [0, 0, s], v: [0, 1, 0], n: [-s, 0, 0] }, w, H - 0.17, -0.036, shade(tint, 0.9)); }
  const lid = (up: 1 | -1, y: number, t: number, to = g) => ribs(to, { o: [up * (hw - 0.05), y, w / 2], u: [0, 0, -1], v: [-up, 0, 0], n: [0, up, 0] }, w, 2.34, 0.016, t, [], 0, 0.6); lid(1, H - 0.004, shade(tint, 0.9));
  if (open) {
    lid(-1, H - 0.05, shade(tint, 0.85)); box(g, "woodLight", 0, 0.03, 0, 2.32, 0.09, L - 0.04, 0x8a745c, 0, under);
    for (const l of [1, -1]) for (const a of [1, -1]) { box(g, S, a * (hw + 0.045), 0.14, l * (hl - 0.62), 0.05, H - 0.3, 1.1, shade(tint, 0.95)); for (const t of [0.35, 0.8]) g.cyl("shipPaint", a * (hw + 0.095), 0.12, l * (hl - t), 0.018, 0.018, H - 0.26, 6, { solid: false, caps: false, tint: 0xb9c0c2 }); }
    return;
  }
  // what hangs over your head: the lips of the frame and the door gear on every one, and the whole floor of one that stands on another
  for (const a of [1, -1]) { below(g, a * (hw - 0.035), H - 0.09, 0, 0.07, L - 0.36, frame); for (const t of [0.24, 0.8]) for (const b of [1.75, H - 0.2]) below(g, a * t, b, hl + 0.012, 0.1, 0.05, frame); for (const b of [1.5, 2.1]) below(g, a * (hw - 0.13), b, hl + 0.004, 0.12, 0.04, shade(frame, 0.8)); } for (const l of [1, -1]) below(g, 0, H - 0.115, l * (hl - 0.05), 2.1, 0.1, frame);
  if (parts) {
    const { under: u } = parts; lid(-1, 0.05, shade(tint, 0.55), u); below(u, 0, 0.07, 0, 2.4, L - 0.06, shade(tint, 0.4)); for (const a of [1, -1]) { below(u, a * (hw - 0.045), 0.012, 0, 0.09, L - 0.36, frame); box(u, S, a * (hw - 0.045), 0.012, 0, 0.09, 0.15, L - 0.36, frame, 0, 63 ^ (a > 0 ? left : right)); for (const l of [1, -1]) { below(u, a * (hw - 0.083), 0, l * (hl - 0.09), 0.178, 0.19, dark); box(u, S, a * (hw - 0.083), 0, l * (hl - 0.09), 0.178, 0.122, 0.19, dark, 0, 63 ^ (a > 0 ? left : right) ^ (l > 0 ? back : front)); } for (const t of [0.24, 0.8]) { for (const b of [0.1, 0.55]) below(u, a * t, b, hl + 0.012, 0.1, 0.05, frame); below(u, a * (t + 0.13), 1.02 + (t > 0.5 ? 0.12 : 0), hl + 0.034, 0.32, 0.022, 0xc3c9ca); } for (const b of [0.3, 0.9]) below(u, a * (hw - 0.13), b, hl + 0.004, 0.12, 0.04, shade(frame, 0.8)); }
    for (const l of [1, -1]) { below(u, 0, 0.012, l * (hl - 0.05), 2.1, 0.1, frame); box(u, S, 0, 0.012, l * (hl - 0.05), 2.1, 0.15, 0.1, frame, 0, 63 ^ (l > 0 ? back : front)); }
  }
  ribs(g, { o: [hw - 0.15, 0.16, -(hl - 0.012)], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] }, 2.14, H - 0.2, 0.036, tint, [], -0.03);
  box(g, "rubber", 0, 0.08, hl - 0.075, 2.36, H - 0.13, 0.04, 0x222222, 0, 63 ^ front);
  for (const a of [1, -1]) {
    box(g, S, a * 0.532, 0.18, hl - 0.045, 1.04, H - 0.32, 0.05, tint, 0, back | under); for (const b of [0.36, 0.95, 1.54]) box(g, S, a * 0.532, b, hl - 0.018, 0.86, 0.44, 0.012, shade(tint, 0.96), 0, back | under);
    for (const t of [0.24, 0.8]) { g.cyl("shipPaint", a * t, 0.09, hl + 0.022, 0.017, 0.017, H - 0.17, 6, { solid: false, caps: false, tint: 0xc3c9ca }); for (const b of [0.1, 0.55, 1.75, H - 0.2]) box(g, S, a * t, b, hl + 0.012, 0.1, 0.07, 0.05, frame, 0, back | under); box(g, "shipPaint", a * (t + 0.13), 1.02 + (t > 0.5 ? 0.12 : 0), hl + 0.034, 0.32, 0.035, 0.022, 0xc3c9ca, 0, back | under); }
    for (const b of [0.3, 0.9, 1.5, 2.1]) box(g, S, a * (hw - 0.13), b, hl + 0.004, 0.12, 0.08, 0.04, shade(frame, 0.8), 0, back | under);
  }
  for (const q of [...text(code, 1.345, 2.2, 0.068), ...text("MAX 30400", 1.345, 2.09, 0.058)]) g.poly(S, q.map(([u, v]): V3 => [u - 1.07, v, hl - 0.004]), [0, 0, 1], q, ink, false, false);
}
/** The one you can run straight through. */
export function through(g: Kit, p: V3, tint: number) { placed(g, p, 0, () => crate(g, tint, "NOX", 0x2a4a50, "NOX 4172", true)); }

/** Four firms' containers, each built once and then set down as often as it's needed. `turn` counts quarter turns, and no two get the same scuffs or quite the same colour. One that stands along a wall has no lettering on the side that faces it: `blind` is 1 for its own +x and -1 for its -x. */
export function containers(): (g: Kit, p: V3, turn: 0 | 1 | 2 | 3, tint: number, blind?: 1 | -1) => void {
  const LIVERY: Record<number, [brand: string, ink: number, code: string]> = { 0x3f8f92: ["OWL", 0xe8e2d0, "OWL 2047"], 0xc4623a: ["TARDY", 0xe8e2d0, "TAR 5301"], 0xd8b066: ["KELP", 0x2a4a50, "KEL 1173"], 0xcfd3cf: ["NOX", 0x2a4a50, "NOX 3410"] }, built = new Map<number, Parts & { body: Kit }>();
  return (g, p, turn, tint, blind) => {
    let made = built.get(tint); if (!made) { const kit = () => { const q = new Kit(); q.drawnOnly = true; return q; }; made = { body: kit(), sides: [kit(), kit()], bare: [kit(), kit()], under: kit() }; crate(made.body, tint, ...LIVERY[tint]!, false, made); built.set(tint, made); }
    const l = luck(p), c = [1, 0, -1, 0][turn]!, s = [0, 1, 0, -1][turn]!, f0 = l(0.82, 1.1), f1 = l(0.86, 1.08), f2 = l(0.82, 1.1), du = l(0, 1), dv = l(0, 1);
    for (const part of [made.body, (blind === 1 ? made.bare : made.sides)[0], (blind === -1 ? made.bare : made.sides)[1], ...(p[1] > 0 ? [made.under] : [])]) for (const [id, { pos, nor, uv, col, idx }] of part.batches) {
      const b = batch(g, id), v0 = b.pos.length / 3;
      for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) { const x = pos[i]!, z = pos[i + 2]!, m = nor[i]!, n = nor[i + 2]!; b.pos.push(p[0] + c * x + s * z, p[1] + pos[i + 1]!, p[2] - s * x + c * z); b.nor.push(c * m + s * n, nor[i + 1]!, c * n - s * m); b.col.push(col[i]! * f0, col[i + 1]! * f1, col[i + 2]! * f2); b.uv.push(uv[j]! + du, uv[j + 1]! + dv); }
      for (let i = 0; i < idx.length; i += 3) b.idx.push(v0 + idx[i]!, v0 + idx[i + 1]!, v0 + idx[i + 2]!);
    }
  };
}

/** Pole with a door in its foot, stays, and a lamp head tipped at the yard. `s` is the way it leans out over. */
export function floodlight(g: Kit, x: number, z: number, s: 1 | -1, n: number) {
  box(g, "paint", x, 0, z, 0.42, 0.03, 0.42, 0x4a5256); for (const a of [-1, 1]) for (const b of [-1, 1]) lathe(g, "paint", [x + a * 0.15, 0.03, z + b * 0.15], [[0.026, 0], [0.026, 0.03], [0.012, 0.032], [0.012, 0.06], [0, 0.06]], { seg: 6, tint: 0x8d9698 }); lathe(g, "paint", [x, 0.03, z], [[0.11, 0], [0.11, 1.15], [0.075, 1.22], [0.055, 7.25]], { seg: 10, tint: 0x5a686a });
  placed(g, [x, 0, z], (s * Math.PI) / 2, () => { plate(g, [-0.055, 0.055, 0.42, 0.78], 0.111, 0x3f4c4e); dotAt(g, 0.035, 0.6, 0.112, 0.01, 0xb0b8ba, 1, 5); plate(g, [-0.055, 0.055, 1.0, 1.1], 0.111, SUN); say(g, `L${n}`, 0, 1.018, 0.112, 0.06, INK, { mid: true }); box(g, "paint", 0, 7.12, 0.2, 0.05, 0.05, 0.42, 0x5a686a);
    placed(g, [0, 7.2, 0.62], 0, () => { box(g, "paint", 0, 0, 0, 0.5, 0.13, 0.98, 0x4a5256, 0.03); for (let i = 0; i < 7; i++) box(g, "paint", 0, 0.12, -0.36 + i * 0.12, 0.42, 0.07, 0.02, 0x3a4246); for (const e of [-1, 1]) box(g, "paint", e * 0.23, -0.07, -0.02, 0.02, 0.08, 0.84, 0x3a4246); }); });
}

/** Way up to the roof: concrete steps with worn yellow noses, and a rail along the wall. The ramp under your feet is as wide and as long. */
export function steps(g: Kit, x: number, z: number, way: 1 | -1, width: number, run: number, rise: number) {
  const n = Math.round(rise / 0.2), sr = run / n, sh = rise / n, at = (t: number) => z + way * t, C = 0xc4c2b8; prism(g, paint("concrete", C), "x", x - width / 2 + 0.03, x + width / 2 - 0.03, [[z, 0], [at(run), 0], [at(run), rise - sh * 0.5], [at(run - sr), rise - sh], [z, 0]].slice(0, 4) as V2[], false);
  for (let i = 0; i < n; i++) { const y = sh * i; g.box("concrete", x, Math.max(0, y - 0.03), at(sr * (i + 0.5)), width, sh + (i ? 0.03 : 0), sr, { solid: false, bevel: 0, tint: shade(C, 0.94 + 0.06 * Math.sin(i * 7.3)) }); box(g, "paint", x, y + sh - 0.03, at(sr * i + 0.025), width + 0.01, 0.034, 0.07, i % 7 === 4 ? 0xb89a50 : 0xe8b02e); }
  const r = x + width / 2 + 0.02; beam(g, paint("paint", 0x4a5a5c), [r, 0.08, z], [r, rise + 0.08, at(run)], 0.05, 0.3); /** the rail starts past the plant room's door, which opens beside the south flight */ const h = 12.37, t0 = way > 0 ? 0.25 : 0; for (const t of [t0 + 0.04, 0.5, 0.96]) box(g, "paint", h - 0.03, rise * t + 0.88, at(run * t), 0.1, 0.03, 0.03, 0x4a5a5c); beam(g, paint("paint", SUN), [h, rise * t0 + 0.94, at(run * t0)], [h, rise + 0.94, at(run)], 0.045);
}
/** The landing at its head: plate on a frame, held up by two brackets. */
export function landing(g: Kit, z: number, y: number) { g.box("tread", 13.2, y - 0.045, z, 1.8, 0.045, 2, { solid: false, bevel: 0, tint: 0xb8c0c0 }); box(g, "paint", 14.075, y - 0.17, z, 0.05, 0.17, 2, 0x4a5a5c); for (const e of [-0.975, 0, 0.975]) box(g, "paint", 13.2, y - 0.15, z + e, 1.7, 0.11, 0.05, 0x4a5a5c); for (const e of [-0.8, 0.8]) beam(g, paint("paint", 0x4a5a5c), [12.34, y - 0.85, z + e], [13.9, y - 0.12, z + e], 0.06); print(g, [[14.0, y + 0.002, z + 1], [14.1, y + 0.002, z + 1], [14.1, y + 0.002, z - 1], [14.0, y + 0.002, z - 1]], SUN); }

/** Roof over a way in, 7.2 by 2.2, with its name along the front. `s` is the way out. */
export function canopy(g: Kit, s: 1 | -1, name: string) {
  const f: Face = { k: g, side: s > 0 ? "z+" : "z-", at: s * 32.2 }; g.box("paint", 0, 3.06, s * 31.1, 7.1, 0.13, 2.16, { solid: false, bevel: 0, tint: 0x3a5a5c }); on(f, "paint", 0, 2.98, 0.0, 7.24, 0.4, 0.08, { tint: DEEP, bevel: 0.01 }); for (const y of [2.99, 3.33]) on(f, "paint", 0, y, 0.045, 7.24, 0.03, 0.02, { tint: STEEL }); for (const e of [-1, 1]) { box(g, "paint", e * 3.58, 2.98, s * 31.1, 0.08, 0.4, 2.2, DEEP); beam(g, paint("paint", 0x5a686a), [e * 3.0, 3.2, s * 31.9], [e * 3.0, 3.95, s * 30.35], 0.035); for (let i = 0; i < 3; i++) box(g, "paint", e * (0.9 + i * 1.1), 2.985, s * 31.1, 0.05, 0.08, 2.1, 0x2c4446); }
  hang(f, 0, 3.18, (q) => { say(q, name, 0, -0.1, 0.0415, 0.2, 0xe8fff8, { lit: 2.4, mid: true }); arrow(q, -2.3, 0, 0.0415, 0.22, 1, SUN); arrow(q, 2.3, 0, 0.0415, 0.22, -1, SUN); });
  // the wall under it: bumpers on the corners and a scraper to wipe your feet on
  const w: Face = { k: g, side: s > 0 ? "z+" : "z-", at: s * 30.28 }; for (const e of [-1, 1]) { on(w, "paint", e * 2.68, 0, 0.02, 0.16, 1.2, 0.05, { tint: SUN }); hang(w, e * 2.68, 0, (q) => { for (let i = 0; i < 4; i++) print(q, [[-0.08, 0.1 + i * 0.28, 0.046], [0.08, 0.22 + i * 0.28, 0.046], [0.08, 0.36 + i * 0.28, 0.046], [-0.08, 0.24 + i * 0.28, 0.046]], INK, 1, "matt"); }); } box(g, "rubber", 0, 0, s * 30.85, 3.2, 0.025, 0.9, 0x6a7276);
}
/** What's painted, bolted and strung along the walls of the yard. */
export function walls(g: Kit) {
  const east: Face = { k: g, side: "x-", at: 25.25 }, inner: Face = { k: g, side: "x+", at: 12.3 }; const piers = Array.from({ length: 15 }, (_, i): V2 => [-42.25 + i * 6, -41.75 + i * 6]);
  coat(east, "paint", -43.4, 43.4, 0, 1.25, 0x86a09e, piers, { dirt: 0.5, step: 2.8 }); coat(east, "paint", -43.4, 43.4, 1.28, 1.36, SUN, piers, { dirt: 0.45, step: 5.5 });
  for (let i = 0; i < 14; i++) hang(east, -39 + i * 6, 2.4, (q) => say(q, `${14 - i}`, 0, 0, 0.012, 1.1, 0x2f4c50, { mid: true, bold: 0.17, s: "paint" }));
  for (const s of [-1, 1] as const) { const f: Face = { k: g, side: s > 0 ? "z-" : "z+", at: s * 43.45 }; coat(f, "paint", -12.3, 25.2, 0, 1.25, 0x86a09e, [], { dirt: 0.5, step: 2.8 }); coat(f, "paint", -12.3, 25.2, 1.28, 1.36, SUN, [], { dirt: 0.45, step: 5.5 }); hang(f, 1, 2.5, (q) => { say(q, s > 0 ? "NIGHT BAYS" : "NO EXIT", 0, 0, 0.012, 1.3, 0x2f4c50, { mid: true, bold: 0.17, s: "paint" }); }); hang(f, 15.5, 2.4, (q) => { box(q, "paint", 0, -0.4, 0.02, 1.9, 0.9, 0.03, 0xe4decc, 0.006); plate(q, [-0.88, 0.88, 0.2, 0.44], 0.0355, RED); say(q, "KEEP CLEAR", 0, 0.25, 0.036, 0.14, 0xf4ecd8, { mid: true }); say(q, "DAY AND NIGHT", 0, 0.03, 0.036, 0.1, INK, { mid: true }); say(q, "MOSTLY NIGHT", 0, -0.2, 0.036, 0.1, INK, { mid: true }); }); }
  // three strands of wire over the wall
  for (let i = 0; i < 3; i++) box(g, "paint", 25.24 - i * 0.07, 6.34 + i * 0.13, 0, 0.012, 0.012, 87, 0x8d9698); for (let z = -42; z <= 42; z += 6) beam(g, paint("paint", 0x5a6266), [25.3, 6.2, z], [25.06, 6.68, z], 0.045);
  // the building side: doors with a number over them, a drip course, and cables from lamp to lamp
  const doors: V2[] = [24.6, 2.2, -10.4, -21].map((z): V2 => [z - 0.98, z + 0.98]); coat(inner, "paint", -30, 30, 0.02, 1.0, 0x7fa8a6, [...doors, ...[1, -1].map((s): V2 => (s > 0 ? [14.9, 21.5] : [-21.5, -14.9]))], { dirt: 0.5, step: 2.5 }); on(inner, "concrete", 0, 3.5, 0.03, 60, 0.12, 0.06, { tint: 0xb0b0a8 });
  for (const [z, t] of [[24.6, "WORKSHOP"], [2.2, "CONTROL"], [-10.4, "WASHROOM"], [-21, "PLANT"]] as const) hang(inner, z, 2.86, (q) => { const w = t.length * 0.13 + 0.24; box(q, "paint", 0, -0.14, 0.02, w, 0.28, 0.03, DEEP, 0.005); say(q, t, 0, -0.065, 0.036, 0.13, CREAM, { mid: true }); });
  for (const z of [27, 8, -6, -25]) { on(inner, "paint", z, 3.28, 0.06, 1.44, 0.2, 0.12, { tint: 0x4a5256, bevel: 0.01 }); on(inner, "paint", z + 0.5, 3.0, 0.03, 0.05, 0.3, 0.05, { tint: 0x5a6266 }); }
  g.cyl("paint", 12.36, 3.44, -29.5, 0.022, 0.022, 59, 5, { pitch: Math.PI / 2, solid: false, caps: false, tint: 0x5a6266 });
}
/** What the wheels wait behind: bays, an arrow and some oil, on the tarmac. */
export function ground(g: Kit) {
  const flat = (x0: number, x1: number, z0: number, z1: number, t: number) => { const v: V3[] = [[x0, 0.006, z1], [x1, 0.006, z1], [x1, 0.006, z0], [x0, 0.006, z0]]; g.poly("paint", v, [0, 1, 0], v.map((p): V2 => [p[0], p[2]]), t, false, false); }, W = 0xb8b4a4;
  for (let i = 0; i < 26; i++) { const z = -38 + i * 3; if (i % 9 !== 4) flat(15.93, 16.07, z, z + 1.7, i % 4 ? W : 0x9a978a); } for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) flat(-10 + i * 5 - 0.05, -10 + i * 5 + 0.05, Math.min(s * 38.4, s * 43), Math.max(s * 38.4, s * 43), W); for (let i = 0; i < 6; i++) flat(-2.4 + i * 0.86, -2.0 + i * 0.86, Math.min(s * 33.7, s * 35.3), Math.max(s * 33.7, s * 35.3), W); }
}
/** A tower, of which only two sides are ever seen: rows of dark windows on the two sides you can see, and something on its roof. */
/** A lit window: which way it looks, and where. */
export type Lit = ["x" | "z", x: number, y: number, z: number];
export function tower(g: Kit, x: number, z: number, w: number, h: number, d: number, lit: Lit[]) {
  const away = (x < 0 ? HIDE.left : HIDE.right) | (z < 0 ? HIDE.back : HIDE.front); box(g, "concrete", x, -1, z, w, h, d, 0x8088a0, 0, away | HIDE.top | HIDE.under);
  for (const [way, a, b, c] of lit) box(g, "lampWarm", a, b, c, way === "x" ? 0.1 : 0.9, 1.1, way === "x" ? 0.9 : 0.1, 0x6a6a6a, 0, 63 ^ (way === "x" ? (x < 0 ? HIDE.right : HIDE.left) : z < 0 ? HIDE.front : HIDE.back));
  const sx = -Math.sign(x), sz = -Math.sign(z), l = luck([x, 0, z]), t = l.pick([0x343c50, 0x2c3448, 0x3c4254]), X = x + sx * (w / 2 + 0.03), Z = z + sz * (d / 2 + 0.03);
  for (let y = 5; y + 1.6 < h; y += 3) {
    const a = z - d / 2 + 0.7, b = z + d / 2 - 0.7, c = x - w / 2 + 0.7, e = x + w / 2 - 0.7, n: V3 = [sx, 0, 0], m: V3 = [0, 0, sz];
    g.poly("concrete", sx > 0 ? [[X, y, b], [X, y, a], [X, y + 1.1, a], [X, y + 1.1, b]] : [[X, y, a], [X, y, b], [X, y + 1.1, b], [X, y + 1.1, a]], n, [[a, y], [b, y], [b, y + 1.1], [a, y + 1.1]], t, false, false);
    g.poly("concrete", sz > 0 ? [[c, y, Z], [e, y, Z], [e, y + 1.1, Z], [c, y + 1.1, Z]] : [[e, y, Z], [c, y, Z], [c, y + 1.1, Z], [e, y + 1.1, Z]], m, [[c, y], [e, y], [e, y + 1.1], [c, y + 1.1]], t, false, false);
  }
  g.box("concrete", x + l(-2, 2), h - 1, z + l(-2, 2), w * 0.4, l(1.5, 3), d * 0.35, { solid: false, bevel: 0, tint: 0x707890 }); if (l.one(2)) box(g, "paint", x + l(-3, 3), h - 1, z + l(-3, 3), 0.25, l(4, 8), 0.25, 0x5a6070);
}
