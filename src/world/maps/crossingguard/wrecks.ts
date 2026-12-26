/** What's left standing in Crossing Guard: flats with their fronts blown off, heaps to climb, and a steeple lying in the road. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { glazing, surround } from "../../parts/buildings";
import { beam, paint, pole, unseen, type Dir, type Front, type Gap, type Paint, type V3 } from "../../parts/forms";
import { item } from "../../parts/inside";
import { clamp, limb, mix, noise, skin, smooth } from "../../parts/mesh";
import { rail, stairs } from "../../parts/ways";

export type Height = (x: number, z: number) => number;

/** Bricks, beams and plaster heaped up. `how` is how far, 0 to 1, each spot has got from the ground to `top`. */
export function heap(k: Kit, x: [number, number], z: [number, number], ground: Height, top: number, how: Height, tint = 0xd8c4b4) {
  const e = 0.75, nx = Math.ceil((x[1] - x[0]) / e), nz = Math.ceil((z[1] - z[0]) / e), y: Height = (u, v) => { const q = clamp(how(u, v)); return mix(ground(u, v) - 0.06, top, q) + (q > 0.05 && q < 0.93 ? 0.22 * (noise(u * 1.1, v * 1.1) - 0.5) : 0); };
  k.field("gravel", { x0: x[0], z0: z[0], step: e, nx, nz }, y, (u, v) => { const c = 0.82 + 0.4 * noise(u / 1.3, v / 1.3); return [((tint >> 16) / 255) * c, (((tint >> 8) & 255) / 255) * c * 0.9, ((tint & 255) / 255) * c * 0.85]; }, { skip: (u, v) => Math.max(how(u, v), how(u + e, v), how(u, v + e), how(u + e, v + e)) < 0.015 });
  for (let i = 0; i < nx * nz * 0.8; i++) { const u = k.rand(...x), v = k.rand(...z), q = how(u, v); if (q < 0.02 || q > 0.97) continue; const s = 0.1 + 0.3 * k.rand() ** 2; k.box(k.pick(["oldBrick", "oldBrick", "limewash", "concrete"] as const), u, y(u, v) - s * 0.3, v, s * k.rand(1, 2.2), s, s * k.rand(0.8, 1.4), { yaw: k.rand(0, 3), pitch: k.rand(-0.4, 0.4), roll: k.rand(-0.4, 0.4), solid: false, bevel: 0, tint: k.pick([0xffffff, 0xe8d8cc, 0xd0c0b4]) }); }
  return y;
}

export interface Flats { x0: number; x1: number; z0: number; z1: number; y: number; storey: number; wall: Paint; /** which end the front still stands at */ keep: "x0" | "x1"; /** wallpapers, room by room */ papers: Paint[]; /** ways through the side walls: which wall, z, storey */ side: ["x0" | "x1", number, number][]; frame: number }
/** Three storeys of flats with the front gone. It faces z-. Returns the storeys, where the open part is, how ragged each floor's edge is, and the walls still up. */
export function flats(k: Kit, f: Flats) {
  const { x0, x1, z0, z1, y: F, storey: H } = f, T = 0.34, m = f.wall, tops = [0, 1, 2, 3].map((i) => F + H * i), west = f.keep === "x0", gone: [number, number] = west ? [x0 + 4.4, x1 - 1.1] : [x0 + 1.1, x1 - 4.4], mid = west ? x0 + 8.6 : x1 - 8.6, edge = (i: number, x: number) => z0 + [0, 2, 3.1, 5.6][i]! + 1.7 * noise(x / 1.3 + i * 9, i * 5), sx = west ? x0 + 1.9 : x1 - 1.9, dir = west ? 1 : -1, run = H * 1.42, zs = z1 - T - 0.72;
  const cut = (at: number, w: number, h: number, sill = 0) => ({ at, w, h, sill }), paper = (i: number, room: 0 | 1) => f.papers[(i * 2 + room) % f.papers.length]!;
  k.slab("blocks", x0, x1, F - 2.2, F - 0.02, z0, z1, { bevel: 0, tint: 0xc8bcb0 }); k.slab("parquet", x0 + T, x1 - T, F - 0.02, F, z0 + 0.1, z1 - T, { bevel: 0, tint: 0xd8c8b8 });
  // back and sides
  const fronts: Front[] = [], front = (side: Dir, at: number, from: number, to: number, y0: number, y1: number, gaps: Gap[]) => fronts.push({ face: { k, side, at }, from, to, y0, y1, wall: m, gaps }), opening = (o: { at: number; w: number; h: number; sill: number }, i: number): Gap => ({ at: o.at, w: o.w + 0.2, lo: tops[i]! + o.sill, hi: tops[i]! + o.sill + o.h, door: !o.sill }), behind: Gap[] = [], bay: Gap[] = [];
  for (let i = 0; i < 3; i++) {
    const back = i ? [cut(west ? x1 - 3.4 : x0 + 3.4, 1.25, 1.5, 0.9)] : [cut(west ? x1 - 3.4 : x0 + 3.4, 1.5, 2.4)]; k.wall(m.surf, "x", z1 - T / 2, x0, x1, tops[i]!, tops[i + 1]!, T, back, { tint: m.tint });
    behind.push(opening(back[0]!, i)); for (const u of [0.24, 0.5]) behind.push({ at: mix(sx, west ? x1 : x0, u), w: 1.35, lo: tops[i]! + 0.85, hi: tops[i]! + 2.45, shut: true }); surround({ k, side: "z+", at: z1 }, back[0]!.at, tops[i]! + back[0]!.sill, back[0]!.w, back[0]!.h, { thick: T, sill: !!i }); for (const u of [0.24, 0.5]) glazing({ k, side: "z+", at: z1 }, "sash", mix(sx, west ? x1 : x0, u), tops[i]! + 0.9, 1.15, 1.5, 0.03, f.frame);
    for (const e of ["x0", "x1"] as const) { const x = e === "x0" ? x0 + T / 2 : x1 - T / 2, s = e === "x0" ? 1 : -1, from = z0 + [0, 0, 2.4][i]!, open = f.side.filter((q) => q[0] === e && q[2] === i).map((q) => cut(q[1], 1.4, 2.3)); k.wall(m.surf, "z", x, from, z1, tops[i]!, tops[i + 1]!, T, open, { tint: m.tint }); const p = paper(i, (e === "x0") === west ? 0 : 1); k.wall(p.surf, "z", x + s * (T / 2 + 0.015), from + 0.12, z1 - T, tops[i]! + 0.02, tops[i + 1]! - 0.24, 0.03, open, { tint: p.tint, solid: false }); if (i !== 1) front(e === "x0" ? "x-" : "x+", e === "x0" ? x0 : x1, i ? from + 0.1 : z0, z1, tops[i]!, tops[i ? 3 : 2]!, f.side.filter((q) => q[0] === e && (i ? q[2] === 2 : q[2] < 2)).map((q) => opening(cut(q[1], 1.4, 2.3), q[2]))); for (const o of open) surround({ k, side: e === "x0" ? "x-" : "x+", at: e === "x0" ? x0 : x1 }, o.at, tops[i]!, o.w, o.h, { thick: T }); if (from > z0) for (let j = 0; j < 4; j++) k.box(m.surf, x, tops[i]!, from - 0.25 - j * 0.42, T, H * (0.62 - j * 0.17) * k.rand(0.8, 1.1), 0.44, { bevel: 0, tint: m.tint }); }
    for (const [a, b, r] of west ? ([[x0, mid, 0], [mid, x1, 1]] as const) : ([[mid, x1, 0], [x0, mid, 1]] as const)) { const p = paper(i, r); k.wall(p.surf, "x", z1 - T - 0.015, Math.max(a, x0 + T), Math.min(b, x1 - T), tops[i]! + 0.02, tops[i + 1]! - 0.24, 0.03, back.filter((q) => q.at > a && q.at < b), { tint: p.tint, solid: false }); k.wall("limewash", "x", z1 - T - 0.03, Math.max(a, x0 + T), Math.min(b, x1 - T), tops[i]!, tops[i]! + 0.16, 0.04, back.filter((q) => !q.sill && q.at > a && q.at < b), { tint: 0xf0e8dc, solid: false }); }
    // the wall between the two rooms, bitten off short of the edge
    const from = i ? edge(i, mid) + 0.3 : z0 + 3.4; k.wall("limewash", "z", mid, from, z1 - T, tops[i]!, tops[i + 1]! - 0.02, 0.14, [cut(z1 - 4.2, 1.5, 2.3)], { tint: 0xf0e4d8 }); for (const s of [-1, 1] as const) { const p = paper(i, (s < 0) === west ? 0 : 1); k.wall(p.surf, "z", mid + s * 0.085, from + 0.06, z1 - T, tops[i]! + 0.02, tops[i + 1]! - 0.24, 0.03, [cut(z1 - 4.2, 1.5, 2.3)], { tint: p.tint, solid: false }); } for (let j = 0; j < 3; j++) k.box("oldBrick", mid, tops[i]!, from - 0.16 - j * 0.3, 0.14, H * (0.55 - j * 0.19), 0.32, { bevel: 0 });
    // what's left of the front
    const stub: [number, number] = west ? [x0, gone[0]] : [gone[1], x1], c = (stub[0] + stub[1]) / 2, win = [cut(c + (west ? -0.2 : 0.2), 1.3, i ? 1.6 : 2.4, i ? 0.85 : 0)]; { const h = i === 2 ? H * 0.94 : H; k.wall(m.surf, "x", z0 + T / 2, ...stub, tops[i]!, tops[i]! + h, T, win, { tint: m.tint }); bay.push(opening(win[0]!, i)); surround({ k, side: "z-", at: z0 }, win[0]!.at, tops[i]! + win[0]!.sill, win[0]!.w, win[0]!.h, { thick: T, sill: !!i }); const e = west ? stub[1] : stub[0]; for (let j = 0; j < 7; j++) { const w = 0.15 + 0.65 * k.rand() * (1 - i * 0.2); k.box(m.surf, e + dir * w / 2, tops[i]! + (j * h) / 7, z0 + T / 2, w, h / 7, T, { bevel: 0, tint: m.tint }); } }
    const far = west ? [gone[1], x1] : [x0, gone[0]]; for (let j = 0; j < 7; j++) { const w = far[1]! - far[0]! + 0.5 * k.rand() - i * 0.3; k.box(m.surf, west ? x1 - w / 2 : x0 + w / 2, tops[i]! + (j * H) / 7, z0 + T / 2, w, H / 7, T, { bevel: 0, tint: m.tint }); }
  }
  front("z+", z1, x0, x1, F, tops[3]!, behind); front("z-", z0, west ? x0 : gone[1], west ? gone[0] : x1, F, tops[3]! - 0.3, bay);
  // floors, a board or two at a time, with the well for the stairs
  const well: [number, number] = [sx + dir * 0.9, sx + dir * run], [w0, w1] = [Math.min(...well), Math.max(...well)], z2 = z1 - T - 1.5;
  for (let i = 1; i < 4; i++) {
    const s: SurfaceId = i === 3 ? "tarRoof" : "parquet", y = tops[i]!, n = 18; for (let j = 0; j < n; j++) { const a = mix(x0 + T, x1 - T, j / n), b = mix(x0 + T, x1 - T, (j + 1) / n), c = (a + b) / 2, whole = i < 3 && (west ? c < gone[0] : c > gone[1]), e = whole ? z0 + T : edge(i, c); k.slab(s, a, b, y - 0.06, y, e, z2, { bevel: 0, tint: i === 3 ? 0xe8e0d8 : 0xd8c0a4 }); k.slab("limewash", a, b, y - 0.26, y - 0.06, e + 0.14 * k.rand(), z2, { bevel: 0, tint: 0xe0d4c8 }); if (!whole && j % 2) beam(k, paint("wood", 0x8a6a50), [c, y - 0.1, e + 0.4], [c, y - 0.12 - 0.25 * k.rand(), e - 0.35 - 0.9 * k.rand()], 0.12, 0.18); }
    for (const [a, b] of [[x0 + T, w0], [w1, x1 - T]] as const) { k.slab(s, a, b, y - 0.26, y, z2, z1 - T, { bevel: 0, tint: i === 3 ? 0xe8e0d8 : 0xd8c0a4 }); }
    stairs(k, sx, tops[i - 1]!, zs, west ? "x+" : "x-", 1.36, H, { kind: "open", above: i > 1, m: paint("woodLight", 0xc8a888) }); rail(k, [w0, y, z2 - 0.03], [w1, y, z2 - 0.03], "wood"); /* the next flight goes over this end of the well, so only the roof has a rail across it */ if (i === 3) rail(k, [well[0], y, z2], [well[0], y, z1 - T], "wood");
  }
  // the roof has a parapet where there's still a wall under it
  k.wall(m.surf, "x", z1 - T / 2, x0, x1, tops[3]!, tops[3]! + 0.9, T, [], { tint: m.tint }); k.slab("limewash", x0 - 0.06, x1 + 0.06, tops[3]! + 0.9, tops[3]! + 1, z1 - T - 0.06, z1 + 0.06, { tint: 0xe8dccb }); for (const x of [x0 + T / 2, x1 - T / 2]) for (let j = 0; j < 6; j++) k.box(m.surf, x, tops[3]!, z1 - 0.5 - j, T, j < 3 ? 0.95 : 0.95 - (j - 2) * k.rand(0.1, 0.24), 1, { bevel: 0, tint: m.tint }); k.box("oldBrick", west ? x1 - 2.2 : x0 + 2.2, tops[3]!, z1 - 1, 1.6, 1.9, 0.8, {}); for (const e of [-0.4, 0.4]) k.cyl("terracotta", (west ? x1 - 2.2 : x0 + 2.2) + e, tops[3]! + 1.9, z1 - 1, 0.17, 0.13, 0.5, 10, { solid: false });
  // people lived here
  const put = (id: Parameters<typeof item>[1], i: number, u: number, z: number, yaw: number) => item(k, id, west ? x0 + u : x1 - u, tops[i]!, z, west ? yaw : -yaw), W = x1 - x0; put("sofa", 1, 8.9, z0 + 6.4, Math.PI / 2); put("bookcase", 1, W - T - 0.02, z0 + 8.2, -Math.PI / 2); put("hearth", 2, W - T - 0.02, z0 + 7.4, -Math.PI / 2); put("wardrobe", 2, 8.4, z0 + 6.6, -Math.PI / 2); put("bed", 2, 10.6, z1 - T - 0.05, Math.PI); put("kitchen", 0, W - T - 0.02, z0 + 7.6, -Math.PI / 2); put("cabinet", 0, 5.2, z0 + T + 0.03, 0); put("desk", 1, 1.6, z0 + T + 0.6, 0); put("bookcase", 2, T + 0.03, z0 + 6, Math.PI / 2);
  const bx = west ? x1 - 3 : x0 + 3; k.box("enamel", bx, tops[2]!, edge(2, bx) + 1.3, 0.8, 0.58, 1.7, { tint: 0xfaf8f4, bevel: 0.12 }); k.box("rubber", bx, tops[2]! + 0.575, edge(2, bx) + 1.3, 0.62, 0.012, 1.5, { solid: false, tint: 0xc8d4d8 });
  return { tops, gone, mid, edge, dir, fronts };
}

/** The top of the church, lying where it fell: copper gone green, its point down the hill. You can run up its back. */
export function steeple(k: Kit, base: V3, tip: V3, r: number) {
  const n = 15, at = (t: number): V3 => [mix(base[0], tip[0], t), mix(base[1], tip[1], t), mix(base[2], tip[2], t)], R = (t: number) => mix(r, 0.28, t), d = tip[0] < base[0] ? -1 : 1;
  const rings = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = at(t), dent = 1 - 0.1 * smooth(0.5, 0.9, noise(i * 0.8, 3)); return Array.from({ length: 9 }, (_, j): V3 => { const a = ((j % 8) / 8) * Math.PI * 2 + Math.PI / 8, q = (R(t) / Math.cos(Math.PI / 8)) * dent; return [p[0], p[1] + Math.sin(a) * q, p[2] + Math.cos(a) * q]; }); }), P = Array.from({ length: 9 }, (_, j) => rings.map((q) => q[j]!));
  skin(k, "enamel", P, { crease: 0.95, flip: d > 0, tint: (i, j) => { const v = 0.75 + 0.5 * noise(i * 2.3 + j * 0.6, j * 1.9); return [0.4 * v, 0.86 * v, 0.68 * v]; } });
  for (let j = 0; j < 8; j++) limb(k, "zinc", [0, 0.33, 0.66, 0.99].map((t) => rings[Math.round(t * n)]![j]!), () => 0.07, 5, { solid: false, soup: false, tint: 0x4a9a80 });
  // broken end: boards and beams, and the bell frame inside
  const b = at(0); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = r * 0.85; beam(k, paint("wood", 0x8a6a50), [b[0] - d * -0.8, b[1] + Math.sin(a) * q * 0.9, b[2] + Math.cos(a) * q * 0.9], [b[0] - d * k.rand(0.2, 1.2), b[1] + Math.sin(a) * q, b[2] + Math.cos(a) * q], 0.14); } unseen(k, () => k.box("wood", b[0] + d * 0.2, b[1] - r, b[2], 0.2, r * 2, r * 1.6, { bevel: 0 }));
  const e = at(1); pole(k, paint("enamel", 0xd8b04a), e, [e[0] + d * 1.6, e[1] - 0.1, e[2]], 0.05); pole(k, paint("enamel", 0xd8b04a), [e[0] + d * 0.9, e[1] - 0.1, e[2] - 0.5], [e[0] + d * 0.9, e[1] - 0.1, e[2] + 0.5], 0.05);
}
/** A crack-edged slab of concrete or wall, leaning on something. */
export const lean = (k: Kit, p: V3, w: number, d: number, yaw: number, pitch: number, s: SurfaceId = "concrete", tint = 0xd8d0c8) => { k.box(s, ...p, w, 0.24, d, { yaw, pitch, tint, bevel: 0.03 }); for (const e of [-0.3, 0.1, 0.35]) k.box("rust", p[0] + Math.cos(yaw) * e * w, p[1] + 0.1, p[2] - Math.sin(yaw) * e * w, 0.03, 0.03, d + 0.7, { yaw, pitch, solid: false, bevel: 0 }); };
