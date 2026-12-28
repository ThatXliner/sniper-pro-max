/** What a wall comes down as: lumps with the plaster still on one side, loose bricks, laths, and the odd thing that was on a shelf. Drawn only. */
import type { Kit } from "../../kit";
import { paint, type Paint, type V2, type V3 } from "../../parts/forms";
import { luck, near, pare, turned, type Luck } from "../../parts/hand";
import { clamp, mix, noise, rgb } from "../../parts/mesh";
import { duck, mug, scrap } from "../../parts/odds";
import { flat } from "../../shapes";
import { buried } from "./thin";

export type Height = (x: number, z: number) => number;
const BRICK = [0xb8a888, 0xa89470, 0xd0b48c, 0x8c7c64, 0xc8c0a8, 0xb09c74], DUST = 0xe6dccc;

/** One brick, a whole one or most of one. */
export function brick(g: Kit, l: Luck, p: V3, yaw = l(0, 6), pitch = l(-0.35, 0.35), roll = l(-0.35, 0.35), tint = near(l, l.pick(BRICK), 0.12)) { g.box("rosePlaster", p[0], p[1], p[2], l.one(3) ? l(0.09, 0.15) : 0.215, 0.068, 0.102, { solid: false, bevel: 0, tint, yaw, pitch, roll }); }

/** A piece of wall as it broke: bricks at the back and round the edge, and a smaller skin of plaster on the front. */
export function chunk(g: Kit, l: Luck, p: V3, r: number, thick: number, front: Paint, turn: V3 = [l(0, 6), l(-1.5, -0.5), l(0, 6)], back: Paint = paint("oldBrick", near(l, 0xf0e0d4))) {
  const n = 5 + Math.floor(l(0, 2.2)), { put, way } = turned(p, ...turn), out = Array.from({ length: n }, (_, i): V2 => { const a = (i / n) * Math.PI * 2 + l(-0.3, 0.3), q = r * l(0.62, 1.05); return [Math.cos(a) * q, Math.sin(a) * q * 0.8]; }), t = thick / 2, u0 = l(0, 5), v0 = l(0, 5);
  const inner = out.map(([x, y]): V2 => { const q = l(0.72, 0.98); return [x * q, y * q]; }), uv = (q: V2): V2 => [q[0] + u0, q[1] + v0];
  // fanned from the middle, since an edge that bites inward turns a fan from a corner inside out
  const face = (ring: V2[], z: number, m: Paint) => { const q: V2[] = [[0, 0], ...ring, ring[0]!]; g.poly(m.surf, q.map(([x, y]) => put([x, y, z])), way([0, 0, Math.sign(z)]), q.map(uv), m.tint, false, false); }; face(inner, t, front); face([...out].reverse(), -t, back);
  for (let i = 0; i < n; i++) { const a = out[i]!, b = out[(i + 1) % n]!, c = inner[(i + 1) % n]!, d = inner[i]!, L = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1; g.poly(back.surf, [put([a[0], a[1], -t]), put([b[0], b[1], -t]), put([c[0], c[1], t]), put([d[0], d[1], t])], way([(b[1] - a[1]) / L, (a[0] - b[0]) / L, 0.15]), [[u0, v0], [u0 + L, v0], [u0 + L, v0 + thick], [u0, v0 + thick]], back.tint, false, false); }
}
/** A lath or a floorboard, snapped. */
const plank = (g: Kit, l: Luck, p: V3, long = l(0.5, 1.7)) => g.box("woodLight", p[0], p[1], p[2], l.one(3) ? 0.05 : l(0.1, 0.17), 0.026, long, { solid: false, bevel: 0, tint: near(l, l.pick([0xc09468, 0xa07850, 0xd8b890]), 0.12), yaw: l(0, 6), pitch: l(-0.35, 0.35), roll: l(-0.25, 0.25) });
/** A sheet of paper, or a strip of what was on the wall. */
const sheet = (g: Kit, l: Luck, p: V3, tint: number, w = 0.105, d = 0.148) => { const a = l(0, 6), c = Math.cos(a), s = Math.sin(a), k = l(0, 0.03); scrap(g, ([[-w, d], [w, d], [w, -d], [-w, -d]] as V2[]).map(([u, v], i): V3 => [p[0] + u * c - v * s, p[1] + (i % 2 ? k : 0), p[2] + u * s + v * c]), tint); };
/** A book, shut or open on its face. */
const book = (g: Kit, l: Luck, p: V3) => { const yaw = l(0, 6), tint = l.pick([0x8a3a30, 0x3a5a6a, 0x4a6a48, 0xc8a050]); if (l.one(2)) g.box("paint", ...p, 0.14, 0.03, 0.2, { solid: false, bevel: 0, tint, yaw, roll: l(-0.2, 0.2) }); else for (const s of [-1, 1]) g.box("paint", p[0] + Math.cos(yaw) * 0.062 * s, p[1] + 0.014, p[2] - Math.sin(yaw) * 0.062 * s, 0.13, 0.012, 0.2, { solid: false, bevel: 0, tint, yaw, roll: s * -0.3 }); };

/** The look of a heap whose shape is `y`. `papers` are what was on the walls it came from. */
export function spill(g: Kit, x: [number, number], z: [number, number], y: Height, how: Height, tint: number, papers: Paint[]) {
  const e = 0.5, nx = Math.ceil((x[1] - x[0]) / e), nz = Math.ceil((z[1] - z[0]) / e), base = rgb(tint), red = rgb(0xc88a6c), l = luck([x[0], y(x[0], z[0]), z[0]], g.mirrored ? 21 : 20), wash = l(0, 60);
  // settled rather than poured: ridges and pockets, white where it's plaster and red where it's brick
  const rough: Height = (u, v) => { const q = how(u, v); return y(u, v) + (q > 0.04 && q < 0.96 ? 0.34 * (noise(u * 1.7 + wash, v * 1.7) - 0.62) + 0.12 * (noise(u * 4.1, v * 4.1 + wash) - 0.5) : 0); };
  g.field("soil", { x0: x[0], z0: z[0], step: e, nx, nz }, rough, (u, v) => { const c = 1.1 + 1.5 * noise(u * 1.9 + wash, v * 1.9), r = clamp((noise(u * 0.8 + 40, v * 0.8 + wash) - 0.35) * 2.2) * 0.5; return [0, 1, 2].map((i) => mix(base[i]!, red[i]!, r) * c * [0.92, 1.12, 1.4][i]!) as V3; }, { solid: false, skip: (u, v) => Math.max(how(u, v), how(u + e, v), how(u, v + e), how(u + e, v + e)) < 0.015 });
  // as it's drawn: flat between the corners of its grid, so things lie on it and don't hang over a dip that isn't there
  // The pieces on the ground and their buried corners query the same grid points.
  const stride = nx + 3, heights = new Float64Array(stride * (nz + 3)).fill(NaN);
  const sample = (i: number, j: number) => {
    if (i < -1 || i > nx + 1 || j < -1 || j > nz + 1) return rough(x[0] + i * e, z[0] + j * e);
    const index = (j + 1) * stride + i + 1, h = heights[index]!;
    return Number.isNaN(h) ? heights[index] = rough(x[0] + i * e, z[0] + j * e) : h;
  };
  const lies: Height = (u, v) => {
    const a = (u - x[0]) / e, b = (v - z[0]) / e, i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j;
    const h0 = sample(i, j), h1 = sample(i + 1, j + 1);
    if (t > s) { const h = sample(i, j + 1); return h0 + t * (h - h0) + s * (h1 - h); }
    const h = sample(i + 1, j);
    return h0 + s * (h - h0) + t * (h1 - h);
  };
  const place = (n: number, lo: number, hi: number, make: (p: V3, i: number) => void) => { for (let i = 0; i < n; i++) for (let t = 0; t < 6; t++) { const u = l(...x), v = l(...z), q = how(u, v); if (q <= lo || q >= hi) continue; make([u, lies(u, v), v], i); break; } }, area = (x[1] - x[0]) * (z[1] - z[0]), faced = () => (l.one(3) ? paint("limewash", near(l, DUST)) : l.pick(papers));
  buried(g, lies, () => {
    // bricks lie in drifts, thin on the ridges
    place(Math.round(area * 1.55), 0.004, 0.95, (p) => { if (noise(p[0] * 0.9 + wash, p[2] * 0.9) > 0.34) brick(g, l, [p[0], p[1] - l(0.02, 0.06), p[2]], l(0, 6), l(-0.7, 0.7), l(-0.7, 0.7)); });
    // and lumps of wall stand out of it at every size, sunk to about the middle, most of them bare brick or dust
    place(Math.round(area * 0.95), 0.03, 0.96, (p) => { const r = 0.13 + 0.29 * l() ** 2, m = l(); chunk(g, l, [p[0], p[1] + r * l(-0.25, 0.05), p[2]], r, r * l(0.4, 0.7), m < 0.45 ? paint("oldBrick", near(l, 0xe0c8b8, 0.14)) : m < 0.75 ? paint("limewash", near(l, DUST, 0.12)) : faced(), [l(0, 6), l(-1.9, -0.2), l(0, 6)], l.one(4) ? paint("concrete", near(l, 0xd8ccc0)) : paint("oldBrick", near(l, 0xf0e0d4, 0.12))); });
    place(Math.round(area * 0.07), 0.05, 0.9, (p) => plank(g, l, [p[0], p[1] - 0.02, p[2]]));
  });
  place(Math.round(area * 0.05), 0.02, 0.9, (p) => sheet(g, l, [p[0], p[1] + 0.03, p[2]], near(l, l.pick([0xe8dcc0, 0xd8b8a8, 0xb8ccd0]))));
  if (area < 60) return;
  // a shelf's worth of somebody's things
  place(4, 0.1, 0.9, (p) => book(g, l, [p[0], p[1] - 0.02, p[2]])); place(1, 0.2, 0.8, (p) => duck(g, [p[0], p[1] + 0.02, p[2]], l(0, 6), 1.3)); place(1, 0.1, 0.8, (p) => mug(g, p, l));
  place(1, 0.3, 0.8, (p) => { const yaw = l(0, 6), { put, way } = turned([p[0], p[1] + 0.04, p[2]], yaw, -1.2, l(-0.3, 0.3)), b = (u: number, v: number, w: number, h: number, t: number, over = 0) => { const q = [[u, v], [u + w, v], [u + w, v + h], [u, v + h]] as V2[]; flat(g, "paint", q.map(([a, c]) => put([a, c, 0.02 + over])), t, false); }; g.poly("wood", ([[-0.32, -0.24], [0.32, -0.24], [0.32, 0.24], [-0.32, 0.24]] as V2[]).map(([a, c]) => put([a, c, 0.012])), way([0, 0, 1]), [[0, 0], [0.6, 0], [0.6, 0.4], [0, 0.4]], 0xd8a850, false, false); b(-0.27, -0.19, 0.54, 0.38, 0x8aa8b0); b(-0.27, -0.19, 0.54, 0.13, 0x5a7a4a, 0.004); b(0.05, -0.08, 0.14, 0.12, 0xe8e0cc, 0.008); });
}

/** Bits in the road: most of it bricks, with plaster, paper and slates. `at` says where the ground is. */
export function strewn(g: Kit, spots: V2[], at: Height, papers: Paint[]) {
  buried(g, at, () => spots.forEach(([x, z], i) => { const l = luck([x, 0, z], (g.mirrored ? 60 : 50) + i), p: V3 = [x, at(x, z), z], kind = l();
    if (kind < 0.5) { const n = l.one(4) ? 3 : 1; for (let j = 0; j < n; j++) { const q: V3 = [x + l(-0.3, 0.3) * (n > 1 ? 1 : 0), 0, z + l(-0.3, 0.3) * (n > 1 ? 1 : 0)]; q[1] = at(q[0], q[2]) - 0.008; brick(g, l, q, l(0, 6), l(-0.06, 0.06), l(-0.06, 0.06)); } }
    else if (kind < 0.68) { const r = l(0.07, 0.2); chunk(g, l, [x, p[1] + 0.03, z], r, l(0.04, 0.09), l.one(3) ? l.pick(papers) : paint("limewash", near(l, DUST)), [l(0, 6), l(-1.6, -1.45), l(0, 6)]); }
    else if (kind < 0.8) sheet(g, l, [x, p[1] + 0.012, z], near(l, l.pick([0xf0e8d4, 0xd8d0b8, 0xc8d4d8])));
    else if (kind < 0.9) g.box("slate", x, p[1] - 0.002, z, l(0.12, 0.24), 0.014, l(0.16, 0.3), { solid: false, bevel: 0, tint: near(l, 0xd0d4dc), yaw: l(0, 6), roll: l(-0.05, 0.05) });
    else plank(g, l, [x, p[1] + 0.004, z], l(0.25, 0.7)); }));
}

/** Bricks left sticking out where a wall was torn: `p` is the bottom of the edge, `d` the way it faces, along x or z. */
export function teeth(g: Kit, p: V3, d: V2, high: number, thick: number, own: Paint, bare = false) {
  const l = luck(p, 5 + (g.mirrored ? 1 : 0)), n = Math.max(1, Math.round(high / 0.3));
  pare(g, () => { for (let i = 0; i < n; i++) { const o = l(0.02, 0.16), y = p[1] + ((i + l(0.1, 0.8)) * high) / n, side = l(-0.5, 0.5) * Math.max(0, thick - 0.12), w = l(0.16, 0.24), red = bare || !l.one(4); g.box(red ? "rosePlaster" : own.surf, p[0] + d[0] * (o - 0.05) + Math.abs(d[1]) * side, y, p[2] + d[1] * (o - 0.05) + Math.abs(d[0]) * side, d[0] ? 0.2 : w * 0.6, l.one(3) ? 0.15 : 0.072, d[0] ? w * 0.6 : 0.2, { solid: false, bevel: 0, tint: red ? near(l, l.pick(BRICK), 0.1) : own.tint, yaw: l(-0.12, 0.12) }); } }, (nx, _y, nz) => nx * d[0] + nz * d[1] < -0.9);
}
