/** What you only notice from a metre away. Nearly all of it is drawn and nothing else: feet, bullets, the bake and the kit's dice never hear of it. */
import { Kit, linear, Turned, vertex } from "../../kit";
import { beam, paint, prism, type Paint, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, luck, near, seen, sizes, squeeze, uneven } from "../../parts/hand";
import { batch, limb, mix, noise, placed, rgb, skin } from "../../parts/mesh";
import { surfaceOf, type SurfaceId } from "../../surfaces";

const OAK = 0x8a6448, IRON = 0x4a4e52, plain = { bevel: 0, solid: false } as const;
/** Goes over what `make` drew on some surfaces and takes away the triangles whose middle is where `gone` says. */
export function prune(k: Kit, make: () => void, on: readonly SurfaceId[], gone: (x: number, y: number, z: number, s: SurfaceId) => boolean) {
  const was = sizes(k); make();
  for (const s of on) {
    const b = k.batches.get(s); if (!b) continue; const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos } = b; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { const [p, q, r] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], m = (a: number) => (pos[p + a]! + pos[q + a]! + pos[r + a]!) / 3; if (gone(m(0), m(1), m(2), s)) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
    idx.length = w; squeeze(b, v0, i0);
  }
}

/** The sides of a box as the kit gives them to feet and bullets. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/** The same sides in the order the kit draws them, and the way each of them faces: which axis, and whether it looks along it or back. */
const DRAWN = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].map(([ax, sg]) => ({ ax: ax!, sg: sg!, at: [0, 1, 2, 3].map((i) => { const p = i === 1 || i === 2 ? 1 : 0, q = i > 1 ? 1 : 0, u = (ax! + 1) % 3, v = (ax! + 2) % 3; return ((sg! > 0 ? 1 : 0) << ax!) | ((sg! > 0 ? p : q) << u) | ((sg! > 0 ? q : p) << v); }) }));
const X = new Float64Array(8), Y = new Float64Array(8), Z = new Float64Array(8);
/** Where the eight corners of a box end up, in X, Y and Z. */
function corners(R: Turned | null, x: number, cy: number, z: number, w: number, h: number, d: number) { for (let i = 0; i < 8; i++) { const lx = i & 1 ? w / 2 : -w / 2, ly = i & 2 ? h / 2 : -h / 2, lz = i & 4 ? d / 2 : -d / 2; X[i] = x + (R ? R.x(lx, ly, lz) : lx); Y[i] = cy + (R ? R.y(lx, ly, lz) : ly); Z[i] = z + (R ? R.z(lx, ly, lz) : lz); } }
/** The box round those corners, for feet, bullets and the bake. The kit looks up the surface for the first triangle, and the other eleven copy it. */
function block(k: Kit, s: SurfaceId, c: Readonly<V3>, stops: boolean) {
  const { pos, surface, albedo, solid } = k.soup, at = (i: number): V3 => [X[i]!, Y[i]!, Z[i]!]; k.tri(s, at(SIDES[0][0]), at(SIDES[0][1]), at(SIDES[0][2]), c, stops); const n = albedo.length, id = surface[surface.length - 1]!, r = albedo[n - 3]!, g = albedo[n - 2]!, b = albedo[n - 1]!, f = stops ? 1 : 0;
  for (let j = 0; j < 6; j++) { const [p, q, t, u] = SIDES[j]!; if (j) { pos.push(X[p]!, Y[p]!, Z[p]!, X[q]!, Y[q]!, Z[q]!, X[t]!, Y[t]!, Z[t]!); surface.push(id); albedo.push(r, g, b); solid.push(f); } pos.push(X[p]!, Y[p]!, Z[p]!, X[t]!, Y[t]!, Z[t]!, X[u]!, Y[u]!, Z[u]!); surface.push(id); albedo.push(r, g, b); solid.push(f); }
}
/** A box with sharp edges, exactly as the kit draws it, without an array for each corner. Half of a big map's build is boxes. */
function sharp(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: NonNullable<Parameters<Kit["box"]>[7]>) {
  const c = linear(o.tint ?? 0xffffff), b = batch(k, s), tile = surfaceOf(s).tile, cy = y + h / 2, turned = !!(o.yaw || o.pitch || o.roll), R = turned ? new Turned(o.yaw, o.pitch, o.roll) : null, { pos, nor, uv, col, idx } = b;
  corners(R, x, cy, z, w, h, d);
  const c0 = c[0], c1 = c[1], c2 = c[2], x0 = (x - w / 2) / tile, x1 = (x + w / 2) / tile, y0 = y / tile, y1 = (y + h) / tile, z0 = (z - d / 2) / tile, z1 = (z + d / 2) / tile;
  for (const { ax, sg, at } of DRAWN) {
    const ex = ax === 0 ? sg : 0, ey = ax === 1 ? sg : 0, ez = ax === 2 ? sg : 0, nx = R ? R.x(ex, ey, ez) : ex, ny = R ? R.y(ex, ey, ez) : ey, nz = R ? R.z(ex, ey, ez) : ez, i0 = pos.length / 3, p = at[0]!, q = at[1]!, r = at[2]!, t = at[3]!;
    pos.push(X[p]!, Y[p]!, Z[p]!, X[q]!, Y[q]!, Z[q]!, X[r]!, Y[r]!, Z[r]!, X[t]!, Y[t]!, Z[t]!); nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); col.push(c0, c1, c2, c0, c1, c2, c0, c1, c2, c0, c1, c2); idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    if (ax === 0) uv.push(p & 4 ? z1 : z0, p & 2 ? y1 : y0, q & 4 ? z1 : z0, q & 2 ? y1 : y0, r & 4 ? z1 : z0, r & 2 ? y1 : y0, t & 4 ? z1 : z0, t & 2 ? y1 : y0); else if (ax === 1) uv.push(p & 1 ? x1 : x0, p & 4 ? z1 : z0, q & 1 ? x1 : x0, q & 4 ? z1 : z0, r & 1 ? x1 : x0, r & 4 ? z1 : z0, t & 1 ? x1 : x0, t & 4 ? z1 : z0); else uv.push(p & 1 ? x1 : x0, p & 2 ? y1 : y0, q & 1 ? x1 : x0, q & 2 ? y1 : y0, r & 1 ? x1 : x0, r & 2 ? y1 : y0, t & 1 ? x1 : x0, t & 2 ? y1 : y0);
  }
  if (!k.drawnOnly) block(k, s, c, o.solid ?? true);
}
/** A plank along each of the three axes: for every corner its side along, across and up, whether each of the last two is drawn in by the bevel, which way it faces, and the axis its picture lies along. */
const PLANKS = [0, 1, 2].map((L) => {
  // round the section: a flat side, the corner after it, and so on. Two corners in a row that lie on one flat side share the way it faces, so the corner between two sides shades from one to the other
  const U = (L + 1) % 3, V = (L + 2) % 3, ring = [[1, 0, -1, 1, 0], [1, 0, 1, 1, 0], [1, 1, 1, 0, 1], [-1, 1, 1, 0, 1], [-1, 0, 1, 1, 2], [-1, 0, -1, 1, 2], [-1, 1, -1, 0, 3], [1, 1, -1, 0, 3]] as const, way = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const, out: number[] = [];
  for (let i = 0; i < 8; i++) { const p = ring[i]!, q = ring[(i + 1) % 8]!, ax = p[4] === q[4] ? (p[4] % 2 ? V : U) : U; for (const [e, sg] of [[p, -1], [q, -1], [q, 1], [p, 1]] as const) out.push(sg, e[0], e[1], e[2], e[3], 0, way[e[4]]![0], way[e[4]]![1], ax); }
  for (const sg of [1, -1]) for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1; out.push(sg, sg > 0 ? p : q, 0, sg > 0 ? q : p, 0, sg, 0, 0, L); }
  return Float64Array.from(out);
});
/** A box with all its edges and corners cut, in the kit's own order: for each corner its side along x, y and z, whether each is drawn in by the bevel, which way it faces, and the axis its picture lies along. Then the triangles. */
const WHOLE = ((): { at: Float64Array; idx: number[] } => {
  const out: number[] = [], idx: number[] = [], l = [0, 0, 0], f = [0, 0, 0], corner = (ax: number, sg: number, laid: number) => { out.push(l[0]!, f[0]!, l[1]!, f[1]!, l[2]!, f[2]!, ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0, laid); }, fan = (n: number) => { const at = out.length / 10 - n; for (let i = 1; i < n - 1; i++) idx.push(at, at + i, at + i + 1); };
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3; l[ax] = sg; f[ax] = 0; f[u] = f[v] = 1; for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1; l[u] = sg > 0 ? p : q; l[v] = sg > 0 ? q : p; corner(ax, sg, ax); } fan(4); }
  for (let ax = 0; ax < 3; ax++) for (const su of [1, -1]) for (const sv of [1, -1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (let i = 0; i < 4; i++) { const j = su * sv > 0 ? 3 - i : i, on = j < 2; l[ax] = j === 1 || j === 2 ? 1 : -1; f[ax] = 1; l[u] = su; f[u] = on ? 0 : 1; l[v] = sv; f[v] = on ? 1 : 0; if (on) corner(u, su, u); else corner(v, sv, u); } fan(4); }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { l[0] = x; l[1] = y; l[2] = z; for (let i = 0; i < 3; i++) { const j = x * y * z < 0 ? 2 - i : i; for (let a = 0; a < 3; a++) f[a] = a === j ? 0 : 1; corner(j, l[j]!, 0); } fan(3); }
  return { at: Float64Array.from(out), idx };
})();
/** Draws every thin box in `make` as a plank with its long edges rounded and its ends sawn off straight: 20 triangles for 44, and nobody can tell. There are two thousand of them in stairs, rails, wagons and corner stones. The bake and the feet get the plain box they always had, and a thick box looks as the kit draws it, only sooner. The kit has its own way back afterwards. */
export function planed(make: () => void) {
  const kit = Kit.prototype, whole = kit.box, l = new Float64Array(3), n = new Float64Array(3); kit.box = function (this: Kit, s, x, y, z, w, h, d, o = {}) {
    if (o.draw) { whole.call(this, s, x, y, z, w, h, d, o); return; }
    const thin = Math.min(w, h, d), bv = Math.min(o.bevel ?? 0.025, thin / 4); if (bv <= 0) { sharp(this, s, x, y, z, w, h, d, o); return; } if (bv <= 0.004) { whole.call(this, s, x, y, z, w, h, d, o); return; }
    const R = o.yaw || o.pitch || o.roll ? new Turned(o.yaw, o.pitch, o.roll) : null, c = linear(o.tint ?? 0xffffff), { pos, nor, uv, col, idx } = batch(this, s), tile = surfaceOf(s).tile, hw = w / 2, hh = h / 2, hd = d / 2, cy = y + hh, c0 = c[0], c1 = c[1], c2 = c[2], i0 = pos.length / 3;
    const put = (a: number, b: number, e: number, p: number, q: number, r: number, ax: number) => { if (R) { pos.push(x + R.x(a, b, e), cy + R.y(a, b, e), z + R.z(a, b, e)); nor.push(R.x(p, q, r), R.y(p, q, r), R.z(p, q, r)); } else { pos.push(x + a, cy + b, z + e); nor.push(p, q, r); } uv.push((ax === 0 ? e + z : a + x) / tile, (ax === 1 ? e + z : b + cy) / tile); col.push(c0, c1, c2); };
    if (thin >= 0.21) { const T = WHOLE.at; for (let i = 0; i < T.length; i += 10) put(T[i]! * (hw - T[i + 1]! * bv), T[i + 2]! * (hh - T[i + 3]! * bv), T[i + 4]! * (hd - T[i + 5]! * bv), T[i + 6]!, T[i + 7]!, T[i + 8]!, T[i + 9]!); for (const i of WHOLE.idx) idx.push(i0 + i); }
    else {
      const L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, U = (L + 1) % 3, V = (L + 2) % 3, hl = L === 0 ? hw : L === 1 ? hh : hd, hu = U === 0 ? hw : U === 1 ? hh : hd, hv = V === 0 ? hw : V === 1 ? hh : hd, T = PLANKS[L]!;
      for (let i = 0; i < T.length; i += 9) { l[L] = T[i]! * hl; l[U] = T[i + 1]! * (hu - T[i + 2]! * bv); l[V] = T[i + 3]! * (hv - T[i + 4]! * bv); n[L] = T[i + 5]!; n[U] = T[i + 6]!; n[V] = T[i + 7]!; put(l[0]!, l[1]!, l[2]!, n[0]!, n[1]!, n[2]!, T[i + 8]!); }
      for (let at = i0; at < i0 + 40; at += 4) idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    if (this.drawnOnly) return; corners(R, x, cy, z, w, h, d); block(this, s, c, o.solid ?? true);
  };
  try { make(); } finally { kit.box = whole; }
}
/** Takes the sides off the grooves in every plank door: they're 4 mm deep, two thousand triangles nobody has ever seen. */
export function shallow(k: Kit, s: SurfaceId, under = 0.0045) {
  const b = k.batches.get(s); if (!b) return; const { pos, idx } = b; let w = 0;
  for (let i = 0; i < idx.length; i += 3) { const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, ux = pos[q]! - pos[p]!, uy = pos[q + 1]! - pos[p + 1]!, uz = pos[q + 2]! - pos[p + 2]!, vx = pos[r]! - pos[p]!, vy = pos[r + 1]! - pos[p + 1]!, vz = pos[r + 2]! - pos[p + 2]!, area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), long = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)); if (area < under * long) continue; idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; }
  idx.length = w; squeeze(b, 0, 0);
}

// ---------------------------------------------------------------- things to put in place of other things

/** A cask with iron hoops, standing up, 0.92 high. 170 triangles. */
export function cask(g: Kit, p: V3, r = 0.31, h = 0.9, lie?: number) {
  const l = luck(p, 11), hex = near(l, 0xa87c54, 0.12), dark = blend(hex, 0x3a2a1e, 0.55), at: V3 = lie === undefined ? p : [p[0], p[1] + r, p[2]], turn = lie === undefined ? { yaw: l(0, 6) } : { yaw: lie, pitch: Math.PI / 2 };
  lathe(g, "wood", at, [[r * 0.84, 0], [r, h * 0.33], [r, h * 0.67], [r * 0.84, h], [r * 0.77, h - 0.002], [r * 0.76, h - 0.03], [0, h - 0.03]], { seg: 9, tint: (_u, j) => rgb(j > 4 ? dark : hex), ...turn });
  for (const [t, q] of [[0.06, 0.875], [0.3, 0.985], [0.64, 1.003], [0.88, 0.905]] as const) lathe(g, "plating", at, [[r * q + 0.006, h * t], [r * (t < 0.4 ? q + 0.03 : q - 0.03) + 0.006, h * (t + 0.05)]], { seg: 9, tint: 0x5a5450, ...turn });
}
/** A kitchen chair of sticks, facing +z. */
export function chair(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 12), hex = near(l, OAK, 0.12), m = paint("wood", hex); placed(g, p, yaw, () => {
    g.box("wood", 0, 0.43, 0, 0.42, 0.04, 0.4, { ...plain, bevel: 0.012, tint: hex });
    for (const x of [-0.17, 0.17]) { limbs(g, [x * 1.1, 0, 0.18], [x, 0.43, 0.15], 0.018, hex); limbs(g, [x * 1.1, 0, -0.2], [x, 0.43, -0.15], 0.018, hex); limbs(g, [x, 0.46, -0.17], [x * 0.95, 0.93, -0.25], 0.016, hex); }
    beam(g, m, [-0.18, 0.2, 0], [0.18, 0.2, 0], 0.02, 0.025); g.box("wood", 0, 0.82, -0.235, 0.4, 0.12, 0.025, { ...plain, pitch: -0.16, tint: hex }); g.box("wood", 0, 0.62, -0.2, 0.36, 0.06, 0.02, { ...plain, pitch: -0.16, tint: hex });
  });
}
const limbs = (g: Kit, a: V3, b: V3, r: number, tint: number, s: SurfaceId = "wood", seg = 5) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], L = Math.hypot(x, y, z); g.cyl(s, a[0], a[1], a[2], r, r, L, seg, { yaw: Math.atan2(x, z), pitch: Math.acos(y / L), tint, solid: false, caps: false }); };
export function stool(g: Kit, p: V3, h = 0.46) { const l = luck(p, 13), hex = near(l, OAK, 0.14); lathe(g, "wood", [p[0], p[1] + h - 0.045, p[2]], [[0.15, 0], [0.17, 0.02], [0.16, 0.045], [0, 0.04]], { seg: 10, tint: hex }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + l(0, 1); limbs(g, [p[0] + Math.cos(a) * 0.18, p[1], p[2] + Math.sin(a) * 0.18], [p[0] + Math.cos(a) * 0.1, p[1] + h - 0.03, p[2] + Math.sin(a) * 0.1], 0.02, blend(hex, 0x000000, 0.15)); } }
/** An earthenware jug. */
function jug(g: Kit, p: V3, yaw: number, s = 1) {
  const hex = near(luck(p, 14), 0xb07850, 0.15), two = (_u: number, j: number) => rgb(j > 2 ? 0xe8dcc4 : hex);
  lathe(g, "enamel", p, [[0.055 * s, 0], [0.095 * s, 0.07 * s], [0.09 * s, 0.13 * s], [0.045 * s, 0.2 * s], [0.055 * s, 0.25 * s], [0.02 * s, 0.23 * s]], { seg: 9, tint: two });
  limb(g, "enamel", [[0.05, 0.23], [0.12, 0.2], [0.13, 0.13], [0.085, 0.09]].map(([r, y]): V3 => [p[0] + Math.cos(yaw) * r! * s, p[1] + y! * s, p[2] + Math.sin(yaw) * r! * s]), () => 0.011 * s, 4, { tint: 0xe8dcc4, solid: false });
}
/** An open account book, its pencil, and an ink bottle. The laptops came a century later. */
function ledger(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => {
    g.box("wood", 0, 0, 0, 0.44, 0.012, 0.3, { ...plain, tint: 0x5a2a2c }); for (const e of [-1, 1]) skin(g, "limewash", [0, 0.35, 0.7, 1].map((t): V3[] => [[e * t * 0.205, 0.016 + 0.024 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.12)) * (1 - t * 0.4), 0.14], [e * t * 0.205, 0.016 + 0.024 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.12)) * (1 - t * 0.4), -0.14]]), { solid: false, tint: 0xf4ead0, flip: e < 0 });
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) g.poly("rubber", [[e * 0.11 - 0.07, 0.044, 0.09 - i * 0.045], [e * 0.11 + 0.05, 0.036, 0.09 - i * 0.045], [e * 0.11 + 0.05, 0.036, 0.084 - i * 0.045], [e * 0.11 - 0.07, 0.044, 0.084 - i * 0.045]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x5a5868, false);
    lathe(g, "enamel", [0.32, 0, -0.08], [[0.03, 0], [0.032, 0.035], [0.012, 0.045], [0.014, 0.06], [0, 0.058]], { seg: 7, tint: 0x24304a }); limbs(g, [0.31, 0.03, -0.08], [0.38, 0.17, -0.13], 0.004, 0xe8e0d0, "limewash", 3); g.box("limewash", -0.36, 0, 0.02, 0.2, 0.018, 0.27, { ...plain, yaw: 0.2, tint: 0xf0e4cc });
  });
}
/** An iron cooking range with two plates and a rail to hang a cloth on. Its flue goes into the wall. */
function range(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => {
    g.box("plating", 0, 0.08, 0, 0.6, 0.78, 0.56, { ...plain, bevel: 0.015, tint: 0x3a3c3e }); g.box("plating", 0, 0.86, 0.01, 0.66, 0.04, 0.62, { ...plain, bevel: 0.01, tint: 0x2c2e30 }); for (const x of [-0.24, 0.24]) for (const z of [-0.2, 0.2]) g.box("plating", x, 0, z, 0.05, 0.08, 0.05, { ...plain, tint: 0x2c2e30 });
    for (const [x, y, w, h] of [[-0.1, 0.42, 0.34, 0.32], [0.18, 0.46, 0.14, 0.24], [-0.1, 0.14, 0.34, 0.2], [0.18, 0.14, 0.14, 0.24]] as const) { g.box("plating", x, y, 0.285, w, h, 0.02, { ...plain, tint: 0x4c4e50 }); g.box("paint", x + w / 2 - 0.03, y + h / 2, 0.305, 0.015, 0.06, 0.02, { ...plain, tint: 0xb88a3a }); }
    for (const x of [-0.16, 0.14]) lathe(g, "plating", [x, 0.9, 0.04], [[0.11, 0], [0.11, 0.008], [0.03, 0.01], [0, 0.004]], { seg: 10, tint: 0x4a4c4e }); limbs(g, [-0.28, 0.8, 0.34], [0.28, 0.8, 0.34], 0.01, 0xb88a3a, "paint"); lathe(g, "plating", [0.14, 0.9, -0.2], [[0.07, 0], [0.07, 1.2]], { seg: 8, tint: 0x34363a });
  });
}
/** A carpenter's chest with a rope handle, where a red steel one on wheels stood. */
function chest(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => { g.box("wood", 0, 0, 0, 0.7, 0.4, 0.42, { ...plain, bevel: 0.01, tint: 0x8a6a4a }); g.box("wood", 0, 0.41, 0, 0.74, 0.07, 0.46, { ...plain, bevel: 0.015, tint: 0x9a7a58 }); for (const x of [-0.24, 0.24]) g.box("plating", x, 0, 0, 0.05, 0.485, 0.475, { ...plain, tint: IRON }); g.box("plating", 0, 0.34, 0.225, 0.09, 0.11, 0.02, { ...plain, tint: 0xb88a3a }); for (const e of [-1, 1]) limb(g, "wood", [-0.1, -0.05, 0.05, 0.1].map((z, i): V3 => [e * (0.36 + (i % 3 ? 0.04 : 0)), 0.3 - (i % 3 ? 0.06 : 0), z]), () => 0.012, 4, { tint: 0xc8b48c, solid: false }); });
}
const SWAP: Record<string, (g: Kit, p: V3, yaw: number, s: number) => void> = {
  classic_laptop: ledger, plastic_monobloc_chair_01: chair, electric_stove: range, metal_tool_chest: chest, jug_01: jug, barrel_03: (g, p) => cask(g, p),
};
/** Builds, then draws something that belongs here in place of each scan that doesn't. What stops bullets and feet stays as it was. Everything in `make` has to be drawn where it will stay. */
export function swapped(k: Kit, make: () => void, only?: readonly string[]) {
  const from = k.props.length; make(); const mine = k.props.splice(from);
  for (const q of mine) { const f = only && !only.includes(q.id) ? undefined : SWAP[q.id]; if (f) seen(k, (g) => f(g, q.pos, q.yaw, q.scale)); else k.props.push(q); }
}

// ---------------------------------------------------------------- the ground, heaped up

/** A heap of something loose: steep in the middle, running out thin at the edges, never quite round. `tris` 2 × seg × 3. */
export function heap(g: Kit, s: SurfaceId, at: V3, [rx, h, rz]: V3, tint: number, o: { seg?: number; rows?: readonly number[]; rough?: number } = {}) {
  const l = luck(at, 21), seg = o.seg ?? 14, rows = o.rows ?? [1.08, 0.72, 0.38, 0.1], rough = o.rough ?? 0.16, off = l(0, 50), [mx, mz] = [l(-0.14, 0.14), l(-0.14, 0.14)];
  const P = Array.from({ length: seg }, (_, i) => [...rows, 0].map((r): V3 => { const a = (-i / seg) * Math.PI * 2, n = 1 + (noise(Math.cos(a) * 1.7 + off, Math.sin(a) * 1.7 + r * 2) - 0.5) * 2 * rough, q = r * n, up = (Math.max(0, 1.03 - Math.sqrt(r * r + 0.03)) / 0.86) * (r > 0.2 ? 1 + (noise(off + i * 1.3, r * 5) - 0.5) * rough : 1); return [at[0] + (Math.cos(a) * q + mx * (1 - r)) * rx, at[1] + up * h, at[2] + (Math.sin(a) * q + mz * (1 - r)) * rz]; }));
  const c = rgb(tint); skin(g, s, P, { closed: true, solid: false, crease: 0.2, tint: (i, j) => { const f = (j ? 1 : 0.72) * (0.9 + 0.2 * noise(i * 0.9 + off, j)); return [c[0] * f, c[1] * f, c[2] * f]; }, uv: (i, j) => [P[i % seg]![j]![0], P[i % seg]![j]![2]] });
}
/** Loose lumps round a heap. 20 triangles each. */
export function crumbs(g: Kit, s: SurfaceId, at: V3, r: number, n: number, size: number, tint: number, up = 0) { const l = luck(at, 22); for (let i = 0; i < n; i++) { const a = l(0, 6.28), d = r * l(0.75, 1.2), q = size * l(0.6, 1.4); lathe(g, s, [at[0] + Math.cos(a) * d, at[1] + up, at[2] + Math.sin(a) * d], [[q, 0], [q * 0.8, q * 0.7], [0, q]], { seg: 5, yaw: l(0, 6), pitch: l(-0.3, 0.3), tint: near(l, tint, 0.2), dent: uneven(l, 0.2) }); } }

// ---------------------------------------------------------------- wood and iron

/** A felled trunk from `a` to `b`: bark round the outside, and pale ends that darken toward the edge. */
export function log(g: Kit, a: V3, b: V3, r: number) {
  const l = luck([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], 31), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, L = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pitch = Math.acos(d[1] / L), bark = near(l, 0xc8a888, 0.16), q = r * l(0.94, 1.03), sun = near(l, 0xd8b080, 0.1), rim = rgb(blend(sun, 0x6a4a30, 0.65)), mid = rgb(blend(sun, 0xffffff, 0.1)), end = (_u: number, j: number) => (j ? mid : rim);
  lathe(g, "bark", a, [[q, 0], [q * 0.96, L]], { seg: 10, yaw, pitch, tint: bark });
  lathe(g, "limewash", b, [[q * 0.96, 0], [0, 0.012]], { seg: 10, yaw, pitch, tint: end }); lathe(g, "limewash", a, [[q, 0], [0, 0.012]], { seg: 10, yaw: yaw + Math.PI, pitch: Math.PI - pitch, tint: end });
}
/** A milk churn with its lid on and two handles. */
export function churn(g: Kit, p: V3) {
  const l = luck(p, 32), hex = near(l, 0xaab2b4, 0.06), low = rgb(blend(hex, 0x6a5a48, 0.35)), c = rgb(hex); lathe(g, "enamel", p, [[0.19, 0], [0.195, 0.04], [0.195, 0.44], [0.11, 0.58], [0.11, 0.64], [0.145, 0.66], [0.14, 0.7], [0, 0.72]], { seg: 11, yaw: l(0, 6), tint: (_u, j) => (j < 2 ? low : c) });
  for (const y of [0.05, 0.42]) lathe(g, "enamel", [p[0], p[1] + y, p[2]], [[0.203, 0], [0.203, 0.022]], { seg: 11, tint: blend(hex, 0x303436, 0.4) }); const a = l(0, 6); for (const e of [0, Math.PI]) { const w = (r: number, y: number): V3 => [p[0] + Math.cos(a + e) * r, p[1] + y, p[2] + Math.sin(a + e) * r]; limb(g, "plating", [w(0.13, 0.55), w(0.2, 0.6), w(0.19, 0.48)], () => 0.009, 4, { tint: 0x5a5e60, solid: false }); }
}
/** An anvil on a stump, horn toward -x of its own. Its face is at 0.86. */
export function anvil(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 33); lathe(g, "bark", p, [[0.3, 0], [0.27, 0.12], [0.26, 0.56]], { seg: 9, tint: 0xb89878, dent: uneven(l, 0.04) }); lathe(g, "woodLight", p, [[0.26, 0.56], [0.23, 0.57], [0, 0.57]], { seg: 9, tint: (_u, j) => rgb([0x5a4030, 0xc0a078, 0x9a7450][j]!), dent: (u, j) => (j ? 1 : uneven(l, 0)(u, j)) }); lathe(g, "plating", p, [[0.268, 0.42], [0.266, 0.47]], { seg: 9, tint: 0x4a4440 });
  placed(g, [p[0], p[1] + 0.57, p[2]], yaw, () => {
    prism(g, paint("plating", 0x4a4e54), "z", -0.1, 0.1, [[-0.17, 0], [0.17, 0], [0.1, 0.07], [-0.1, 0.07]], false); g.box("plating", 0, 0.07, 0, 0.17, 0.1, 0.11, { ...plain, tint: 0x44484e }); g.box("plating", 0.06, 0.17, 0, 0.38, 0.12, 0.15, { ...plain, bevel: 0.012, tint: 0x6a7078 }); limb(g, "plating", [[-0.12, 0.23, 0], [-0.24, 0.245, 0], [-0.33, 0.265, 0]], (t) => 0.058 - 0.05 * t, 7, { tint: 0x5c6268, cap: true, solid: false });
    limbs(g, [0.02, 0.305, -0.13], [0.12, 0.305, 0.16], 0.014, 0xa8805a); g.box("plating", 0.13, 0.29, 0.18, 0.05, 0.05, 0.12, { ...plain, yaw: 1.9, bevel: 0.006, tint: 0x3a3e42 });
  });
}
/** A horseshoe lying in a plane: `at` its middle, `n` "up" lies it flat, a yaw hangs it on a wall that faces that way. */
export function shoe(g: Kit, at: V3, turn: { yaw?: number; pitch?: number; roll?: number }, tint = 0x5a5e64) {
  placed(g, at, turn.yaw ?? 0, () => skin(g, "plating", Array.from({ length: 9 }, (_, i): V3[] => { const a = -0.95 + (i / 8) * (Math.PI + 1.9), c = Math.cos(a), s = Math.sin(a); return [[c * 0.075, s * 0.085, 0.004], [c * 0.074, s * 0.084, 0.014], [c * 0.047, s * 0.056, 0.014], [c * 0.046, s * 0.055, 0.004]].map(([x, y, z]): V3 => [x!, y!, z!]); }), { tint, solid: false, crease: 0.4, flip: true }), { pitch: turn.pitch, roll: turn.roll });
}
/** A tapering post with a cap, for signals. */
export function signalKit(g: Kit, x: number, y: number, z: number, e: number) {
  const m = paint("plating", 0x3c4246); g.box("blocks", x, y, z, 0.42, 0.16, 0.42, { ...plain, bevel: 0.03, tint: 0xc4c8d0 }); lathe(g, "plating", [x, y + 0.16, z], [[0.17, 0], [0.17, 0.03], [0.13, 0.05], [0.125, 0.22]], { seg: 10, tint: 0x3c4246 });
  for (const u of [-0.13, 0.13]) beam(g, m, [x + u, y + 0.25, z + 0.34], [x + u, y + 5.5, z + 0.17], 0.03, 0.04); for (let i = 0; i < 13; i++) { const t = (i + 0.7) / 13.5; beam(g, m, [x - 0.13, y + mix(0.25, 5.5, t), z + mix(0.34, 0.17, t)], [x + 0.13, y + mix(0.25, 5.5, t), z + mix(0.34, 0.17, t)], 0.022, 0.022); }
  g.box("plating", x - e * 0.05, y + 5.02, z, 0.34, 0.46, 0.1, { ...plain, tint: 0x2e3236 }); for (const [u, tint] of [[0.12, 0xd8402e], [0.33, 0x2f8a6a]] as const) lathe(g, "enamel", [x + e * 0.24, y + 4.95 + u, z - 0.06], [[0.08, 0], [0.085, 0.02], [0.05, 0.03], [0, 0.036]], { seg: 9, pitch: -Math.PI / 2, tint }); g.box("plating", x + e * 0.24, y + 4.96, z, 0.24, 0.48, 0.05, { ...plain, tint: 0x2e3236 });
  limbs(g, [x + e * 0.16, y + 0.6, z], [x + e * 0.16, y + 5.0, z], 0.012, 0x5a6064, "plating", 4); g.box("plating", x + e * 0.2, y + 0.62, z, 0.36, 0.05, 0.05, { ...plain, roll: e * 0.18, tint: 0xc83a2e }); g.box("plating", x + e * 0.4, y + 0.56, z, 0.1, 0.18, 0.1, { ...plain, bevel: 0.012, tint: 0x2e3236 });
}

// ---------------------------------------------------------------- stone

/** Three corners or more, seen from the side they turn left round. */
export function face(g: Kit, s: SurfaceId, pts: V3[], n: V3, uv: (p: V3) => V2, tints: readonly V3[]) { const b = batch(g, s), i0 = b.col.length; g.poly(s, pts, n, pts.map(uv), 0xffffff, false, false); tints.forEach((c, i) => { b.col[i0 + i * 3] = c[0]; b.col[i0 + i * 3 + 1] = c[1]; b.col[i0 + i * 3 + 2] = c[2]; }); }
const shaded = (c: Readonly<V3>, f: number, green = 0): V3 => [c[0] * f * (1 - green * 0.45), c[1] * f * (1 - green * 0.12), c[2] * f * (1 - green * 0.6)];
export interface Span { c: number; r: number; spring: number; crown: number; top: number; half: number; /** the way through the pier below, half as wide as this and this high */ gate: number; clear: number; whole: boolean; stone: Paint; pale: Paint }
/** One arch: a smooth vault and wedge-shaped dressed stones round it, with nothing drawn between two pieces of it. */
export function vault(g: Kit, o: Span) {
  const N = o.whole ? 22 : 11, from = o.whole ? 0 : N, all = o.whole ? N : N * 2, H = o.crown - o.spring, c = linear(o.stone.tint), at = (t: number): V2 => { const a = Math.PI * (1 - t); return [o.c + Math.cos(a) * o.r, o.spring + Math.sin(a) * H]; }, inward = (t: number): V3 => { const a = Math.PI * (1 - t), y = -Math.sin(a) / H, z = -Math.cos(a) / o.r, L = Math.hypot(y, z); return [0, y / L, z / L]; };
  const damp = (z: number, y: number) => shaded(c, 0.9 + 0.16 * noise(z * 0.7, y * 0.5), 0.8 * Math.max(0, noise(z * 0.45 + 9, y * 0.2) - 0.45) * (y > o.top - 2.2 ? 1.4 : 0.5));
  let run = 0; const strip = (x0: number, x1: number, p: V2, q: V2, n0: V3, n1: V3, a0: number, a1: number) => { const b = batch(g, o.stone.surf), i0 = b.col.length; g.poly(o.stone.surf, [[x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]]], [n0, n0, n1, n1], [[x0, a0], [x1, a0], [x1, a1], [x0, a1]], o.stone.tint, false, false); for (let i = 0; i < 4; i++) { const w = shaded(c, 0.86 + 0.14 * noise((i < 2 ? a0 : a1) * 0.6, i % 3 ? x1 : x0), 0.35 * noise((i < 2 ? a0 : a1) * 0.4 + 5, 2)); for (let j = 0; j < 3; j++) b.col[i0 + i * 3 + j] = w[j]!; } };
  for (let i = from; i < all; i++) {
    const [t, u] = [i / all, (i + 1) / all], [p, q] = [at(t), at(u)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), low = Math.min(p[1], q[1]) < o.clear;
    for (const e of [-1, 1]) { const x = e * o.half, side: V3[] = [[x, p[1], p[0]], [x, q[1], q[0]], [x, o.top, q[0]], [x, o.top, p[0]]]; face(g, o.stone.surf, e > 0 ? side.reverse() : side, [e, 0, 0], (v) => [v[2], v[1]], (e > 0 ? side : side).map((v) => damp(v[2], v[1]))); }
    if (!low) strip(-o.half, o.half, p, q, inward(t), inward(u), run, run + L);
    else for (const e of [-1, 1]) { const [x0, x1] = e > 0 ? [o.gate, o.half] : [-o.half, -o.gate]; strip(x0, x1, p, q, inward(t), inward(u), run, run + L); const [yp, yq] = [Math.min(p[1], o.clear), Math.min(q[1], o.clear)], x = e * o.gate, cheek: V3[] = [[x, yp, p[0]], [x, yq, q[0]], [x, o.clear, q[0]], [x, o.clear, p[0]]]; g.poly(o.stone.surf, e < 0 ? cheek.reverse() : cheek, [-e, 0, 0], cheek.map((v) => [v[2], v[1]]), o.stone.tint, false, false); }
    if (low) { const lid = [[-o.gate, Math.max(p[1], o.clear), p[0]], [o.gate, Math.max(p[1], o.clear), p[0]], [o.gate, Math.max(q[1], o.clear), q[0]], [-o.gate, Math.max(q[1], o.clear), q[0]]] as V3[]; g.poly(o.stone.surf, lid, [0, -1, 0], lid.map((v) => [v[0], v[2]]), o.stone.tint, false, false); } run += L;
  }
  // an odd number of them, so there's one at the top to hold the rest
  const M = 17, l = luck([0, o.spring, o.c], 41), pale = linear(o.pale.tint); for (let i = o.whole ? 0 : (M - 1) / 2; i < M; i++) {
    const key = i === (M - 1) / 2, [t0, t1] = [(i + 0.05) / M, (i + 0.95) / M], pt = (t: number, out: number): V2 => { const n = inward(Math.min(1, Math.max(0, t))), p = at(t); return [Math.max(p[0] - n[2] * out, o.whole ? -1e9 : 0), p[1] - n[1] * out]; }, deep = key ? 0.95 : i % 2 ? 0.7 : 0.58, stand = key ? 0.17 : 0.09, tone = l(0.9, 1.06) * (key ? 1.05 : 1), wet = i < 2 || i > M - 3 ? 0.35 : 0.1 * l();
    const a = pt(t0, key ? 0.02 : 0), b = pt(t1, key ? 0.02 : 0), d = pt(t1, deep), f = pt(t0, deep), x0 = o.half, x1 = o.half + stand; for (const e of [-1, 1]) { const V = (p: V2, x: number): V3 => [e * x, p[1], p[0]], put = (q: V3[], n: V3, tint: V3) => face(g, o.pale.surf, e > 0 ? [...q].reverse() : q, n, (v) => (Math.abs(n[0]) > 0.5 ? [v[2], v[1]] : [v[0], v[2]]), q.map(() => tint)); put([V(a, x1), V(b, x1), V(d, x1), V(f, x1)], [e, 0, 0], shaded(pale, tone, wet)); for (const [p, q, n] of [[a, b, inward((t0 + t1) / 2)], [b, d, [0, d[0] - b[0], b[1] - d[1]]], [d, f, inward((t0 + t1) / 2).map((v) => -v)], [f, a, [0, a[0] - f[0], f[1] - a[1]]]] as [V2, V2, V3][]) { const L = Math.hypot(...n) || 1, nn = n.map((v) => v / L) as V3, w: V3[] = [V(p, x0), V(q, x0), V(q, x1), V(p, x1)]; const m: V2 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], c0: V2 = [(p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1]]; const good = nn[2] * c0[0] + nn[1] * c0[1] < 0 ? (nn.map((v) => -v) as V3) : nn; wind(g, o.pale.surf, w, good, shaded(pale, tone * 0.82, wet)); } }
  }
}
/** A flat face turned whichever way round makes it look along `n`. */
function wind(g: Kit, s: SurfaceId, q: V3[], n: V3, tint: V3) { const [a, b, c] = [q[0]!, q[1]!, q[2]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = (u[1]! * v[2]! - u[2]! * v[1]!) * n[0] + (u[2]! * v[0]! - u[0]! * v[2]!) * n[1] + (u[0]! * v[1]! - u[1]! * v[0]!) * n[2]; const p = d < 0 ? [...q].reverse() : q; face(g, s, p, n, (w) => (Math.abs(n[1]) > 0.7 ? [w[0], w[2]] : [w[0] + w[2], w[1]]), p.map(() => tint)); }
/** One stretch of a dry-stone wall in its own frame, `l` long and rising by `up`, `run` metres along: faces that lean in, and copes on edge that follow the slope. */
export function drystone(g: Kit, l: number, up: number, high: number, tint: number, run: number, ends: readonly [boolean, boolean], turn: readonly [number, number] = [0, 0]) {
  const q = luck([0, 0, 0], 42), c = linear(tint), foot = shaded(c, 0.66, 0.5), mid = shaded(c, 1), top = high - 0.12, o = 0.035, at = (z: number) => (up * z) / l;
  for (const e of [-1, 1]) {
    const start = (w: number) => ends[0] ? -o : e * w * turn[0], finish = (w: number) => ends[1] ? l + o : l - e * w * turn[1];
    wind2(g, "rubbleWall", [[e * 0.27, -0.5, start(0.27)], [e * 0.27, up - 0.5, finish(0.27)], [e * 0.2, up + top, finish(0.2)], [e * 0.2, top, start(0.2)]], [e, 0.04, 0], [foot, foot, mid, mid], run);
  }
  if (ends[0]) wind2(g, "rubbleWall", [[-0.27, -0.5, -o], [0.27, -0.5, -o], [0.2, top, -o], [-0.2, top, -o]], [0, 0, -1], [foot, foot, mid, mid]); if (ends[1]) wind2(g, "rubbleWall", [[-0.27, up - 0.5, l + o], [0.27, up - 0.5, l + o], [0.2, up + top, l + o], [-0.2, up + top, l + o]], [0, 0, 1], [foot, foot, mid, mid]);
  // the bigger stone of two hides the end of the smaller, so only its own is drawn
  const cut = [-Math.max(0.02, Math.min(1.2, Math.abs(turn[0])) * 0.24), l * q(0.24, 0.4), l * q(0.6, 0.76), l + Math.max(0.02, Math.min(1.2, Math.abs(turn[1])) * 0.24)], big = [q(), q(), q()], rock = linear(0xf0ece4); for (let i = 0; i < 3; i++) {
    const v = big[i]!, w = 0.215 + 0.075 * v, h = 0.12 + 0.17 * v, [z0, z1] = [cut[i]!, cut[i + 1]!], t = shaded(rock, q(0.78, 1.08), q.one(3) ? 0.5 : 0.08), dark = shaded(t, 0.72), lean = q(-0.035, 0.035), s = 0.62 + 0.1 * v;
    const ring = (z: number): V3[] => [[-w, at(z) + top - 0.03, z], [-w * s, at(z) + top + h - 0.03 + lean, z], [w * s, at(z) + top + h - 0.03 - lean, z], [w, at(z) + top - 0.03, z]], A = ring(z0), B = ring(z1);
    wind2(g, "greyRock", [A[1]!, A[2]!, B[2]!, B[1]!], [0, 1, 0], [t, t, t, t], run); wind2(g, "greyRock", [A[3]!, B[3]!, B[2]!, A[2]!], [0.9, 0.4, 0], [dark, dark, t, t], run); wind2(g, "greyRock", [A[0]!, B[0]!, B[1]!, A[1]!], [-0.9, 0.4, 0], [dark, dark, t, t], run);
    if (i ? v > big[i - 1]! : true) wind2(g, "greyRock", A, [0, 0, -1], [dark, t, t, dark]); if (i < 2 ? v > big[i + 1]! : true) wind2(g, "greyRock", B, [0, 0, 1], [dark, t, t, dark]);
  }
}
function wind2(g: Kit, s: SurfaceId, q: V3[], n: V3, tints: V3[], run = 0) {
  const a = q[0]!, c = q[1]!, e = q[2]!, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, L = Math.hypot(x, y, z) || 1, back = x * n[0] + y * n[1] + z * n[2] < 0, sg = back ? -1 / L : 1 / L, nx = x * sg, ny = y * sg, nz = z * sg, b = batch(g, s), tile = surfaceOf(s).tile, at = b.pos.length / 3, flat = Math.abs(ny) > 0.7, side = Math.abs(nx) > 0.5;
  for (let i = 0; i < 4; i++) { const p = q[i]!; vertex(b, p[0], p[1], p[2], nx, ny, nz, (side && !flat ? p[2] + run : p[0]) / tile, (flat ? p[2] + run : p[1]) / tile, tints[i]!); } if (back) b.idx.push(at, at + 2, at + 1, at, at + 3, at + 2); else b.idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
}
/** What feet, bullets and the bake know of that stretch: the plain wall, and the plain slab along the top that only the bake sees. */
export function plainWall(k: Kit, l: number, up: number, high: number, tint: number, cope: number, yaw: number, cap: number) {
  const c = linear(tint), top = high - 0.12, s = "rubbleWall", w = 0.22, at = (x: number, i: number): V3 => (i === 0 ? [x, -0.5, 0] : i === 1 ? [x, top, 0] : i === 2 ? [x, up + top, l] : [x, up - 0.5, l]), P = [0, 1, 2, 3].map((i) => at(-w, i)), Q = [0, 1, 2, 3].map((i) => at(w, i)), quad = (a: V3, b: V3, d: V3, e: V3) => { k.tri(s, a, b, d, c, true); k.tri(s, a, d, e, c, true); };
  quad(P[3]!, P[2]!, P[1]!, P[0]!); quad(Q[0]!, Q[1]!, Q[2]!, Q[3]!); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(P[i]!, P[j]!, Q[j]!, Q[i]!); }
  const R = new Turned(yaw, 0, 0), y = up * 0.5 + high - 0.14, d = linear(cap), B: V3[] = []; for (let i = 0; i < 8; i++) { const q = R.all(i & 1 ? 0.26 : -0.26, 0, (i & 4 ? 0.5 : -0.5) * (l - 0.02)); B.push([q[0], y + (i & 2 ? cope : 0), l * 0.5 + q[2]]); } for (const q of SIDES) { k.tri("greyRock", B[q[0]]!, B[q[1]]!, B[q[2]]!, d, false); k.tri("greyRock", B[q[0]]!, B[q[2]]!, B[q[3]]!, d, false); }
}
/** One leg of a pier: `x0` to `x1` at the foot, `x2` to `x3` at the top. Green and dark from the ground up. */
export function leg(g: Kit, m: Paint, [x0, x1, x2, x3]: readonly [number, number, number, number], z0: number, z1: number, y0: number, y1: number, ground: number) {
  const c = linear(m.tint), ys = [y0, ...[ground + 2.4, ground + 5.2].filter((y) => y < y1 - 0.1), y1], ring = (y: number): V3[] => { const t = (y - y0) / (y1 - y0), a = mix(x0, x2, t), b = mix(x1, x3, t); return [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]]; }, tone = (p: V3) => { const u = Math.max(0, 1 - (p[1] - ground - 1.5) / 4); return shaded(c, 1 - 0.3 * u, 0.75 * u * (0.5 + noise(p[0] * 0.8, p[2] * 0.6 + 3) * 0.8)); };
  for (let i = 0; i < ys.length - 1; i++) { const A = ring(ys[i]!), B = ring(ys[i + 1]!); for (let j = 0; j < 4; j++) { const q: V3[] = [A[j]!, A[(j + 1) % 4]!, B[(j + 1) % 4]!, B[j]!]; wind2(g, m.surf, q, [[0, 0, -1], [Math.sign(x1 - x0), 0, 0], [0, 0, 1], [Math.sign(x0 - x1), 0, 0]][j] as V3, q.map(tone)); } }
}
export { limbs, OAK, IRON, plain };

// ---------------------------------------------------------------- the railway

/** Round faces on a wagon's buffers, a little domed and rubbed bright in the middle, over the flat ones. `z` is where they end. */
export function bufferFaces(g: Kit, z: number, way: 1 | -1, y = 0.98) { for (const x of [-0.85, 0.85]) lathe(g, "enamel", [x, y, z], [[0.205, -0.05], [0.2, 0.012], [0, 0.045]], { seg: 14, pitch: (Math.PI / 2) * way, tint: (_u, j) => rgb(j > 1 ? 0x8e8a84 : j ? 0x46423e : 0x36322f) }); }
/** What a flat smokebox was missing: the round door in its ring, two strap hinges, the wheel that shuts it, and steps up to it. The engine stands at 0,0,0 facing +z. */
export function smokebox(g: Kit) {
  const y = 2.35, iron = 0x55585a; lathe(g, "enamel", [0, y, 4.74], [[0.74, 0], [0.74, 0.05], [0.66, 0.06], [0.64, 0.09], [0.4, 0.17], [0, 0.2]], { seg: 20, pitch: Math.PI / 2, tint: (_u, j) => rgb(j < 2 ? 0x26282a : j > 3 ? 0x4a4e52 : 0x34383c) });
  for (const e of [0.24, -0.24]) { beam(g, paint("enamel", 0x8a8e92), [-0.1, y + e + 0.035, 4.96], [0.42, y + e + 0.035, 4.93], 0.03, 0.07); beam(g, paint("enamel", 0x8a8e92), [0.41, y + e + 0.035, 4.93], [0.64, y + e + 0.035, 4.85], 0.03, 0.07); limbs(g, [0.62, y + e - 0.08, 4.83], [0.62, y + e + 0.08, 4.83], 0.03, 0x8a8e92, "enamel", 6); } lathe(g, "enamel", [0, y, 4.9], [[0.05, 0], [0.045, 0.12], [0, 0.13]], { seg: 8, pitch: Math.PI / 2, tint: 0x9a9ea0 }); for (const a of [0.5, 2.3]) limbs(g, [Math.cos(a) * -0.02, y, 5.0], [Math.cos(a) * 0.24, y - Math.sin(a) * 0.24, 5.0], 0.016, 0xc0c4c8, "enamel", 5);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; lathe(g, "plating", [Math.cos(a) * 0.79, y + Math.sin(a) * 0.79, 4.68], [[0.022, 0], [0, 0.02]], { seg: 5, pitch: Math.PI / 2, tint: 0x5a5c5e }); }
  for (const e of [-1, 1]) { g.box("plating", e * 0.62, 1.32, 4.98, 0.3, 0.03, 0.22, { ...plain, tint: iron }); limbs(g, [e * 0.7, 1.66, 4.55], [e * 0.98, 1.3, 5.2], 0.022, 0x3a3634, "plating", 5); lathe(g, "paint", [e * 0.95, 1.2, 5.16], [[0.07, 0], [0.07, 0.13], [0.03, 0.16], [0.03, 0.2]], { seg: 8, tint: 0x2a2a2c }); lathe(g, "lens", [e * 0.95, 1.27, 5.23], [[0.05, 0], [0, 0.02]], { seg: 10, pitch: Math.PI / 2, tint: 0xf8f0d8 }); }
  limb(g, "plating", [[0, 0.98, 5.31], [0, 0.98, 5.5], [0, 0.86, 5.54], [0, 0.82, 5.46]], () => 0.03, 6, { tint: 0x4a4644, cap: true, solid: false }); for (let i = 0; i < 3; i++) g.box("plating", 0, 0.62 - i * 0.13, 5.45, i % 2 ? 0.03 : 0.09, 0.16, i % 2 ? 0.09 : 0.03, { ...plain, tint: 0x3a3634 }); bufferFaces(g, 5.7, 1);
}
/** Racks with everyone's cases still on them, lamps along the ceiling, and a strip of carpet: they only went to see why it stopped. The coach stands at 0,0,0 along z. */
export function luggage(g: Kit) {
  const l = luck([0, 0, 0], 71), F = 1.2, brass = 0xc89a4a; for (const e of [-1, 1]) for (const [z0, z1] of [[-7.2, -2.7], [-2.3, 2.3], [2.7, 7.2]] as const) {
    for (const o of [0.99, 1.12]) limbs(g, [e * o, F + 1.86, z0], [e * o, F + 1.86, z1], 0.012, brass, "paint", 5); limbs(g, [e * 0.96, F + 1.94, z0], [e * 0.96, F + 1.94, z1], 0.012, brass, "paint", 5); for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) limb(g, "paint", [[e * 1.35, F + 1.72, z], [e * 1.12, F + 1.84, z], [e * 0.96, F + 1.86, z], [e * 0.96, F + 1.95, z]], () => 0.013, 4, { tint: brass, solid: false });
    for (let z = z0 + 0.35; z < z1 - 0.5; ) { const w = l(0.42, 0.72), kind = l(); if (kind > 0.3) suitcase(g, [e * 1.15, F + 1.875, z + w / 2], w, l(0.15, 0.24), Math.PI / 2 + l(-0.08, 0.08), l); z += w + l(0.15, 1.1); }
  }
  // the curved tops of the end walls only faced out, so from a seat there was sky over the door
  for (const e of [-1, 1] as const) { const top = Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * Math.PI; return [Math.cos(a) * 1.47, 3.55 + Math.sin(a) ** 0.8 * 0.38, e * 8.96]; }); if (e > 0) top.reverse(); g.poly("panel", top, [0, 0, -e], top.map(([x, y]): V2 => [x, y]), 0xeadfc4, false); }
  for (const [x, z, w, h] of [[-0.95, 7.5, 0.7, 0.46], [0.98, -7.4, 0.62, 0.4], [0.9, -6.9, 0.5, 0.5]] as const) suitcase(g, [x, F + 0.004, z], w, h, l(-0.4, 0.4), l, true); for (const z of [-5, 0, 5]) { lathe(g, "paint", [0, 3.72, z], [[0.1, 0.16], [0.1, 0.13], [0.03, 0.1], [0.03, 0]], { seg: 10, tint: brass }); lathe(g, "limewash", [0, 3.52, z], [[0, 0], [0.09, 0.05], [0.12, 0.13], [0.07, 0.21]], { seg: 10, tint: 0xfff4dc }); }
  for (const [w, y, tint] of [[0.42, 0.006, 0x3a2a24], [0.38, 0.009, 0x7a3434]] as const) g.poly("cloth", [[-w, F + y, 8.7], [w, F + y, 8.7], [w, F + y, -8.7], [-w, F + y, -8.7]], [0, 1, 0], [[0, 0], [w * 2, 0], [w * 2, 17.4], [0, 17.4]], tint, false);
}
/** A leather case with straps, corners and a handle. `up` stands it on its edge. */
export function suitcase(g: Kit, p: V3, w: number, h: number, yaw: number, l: ReturnType<typeof luck>, up = false) { const hex = l.pick([0x8a5a3a, 0x6a4030, 0x4a5a4a, 0xa88058, 0x5a3a48]), d = up ? 0.17 : 0.4; placed(g, p, yaw, () => { g.box("cloth", 0, 0, 0, w, h, d, { solid: false, bevel: 0.02, tint: hex }); for (const x of [-0.28, 0.28]) g.box("cloth", x * w, -0.002, 0, 0.035, h + 0.008, d + 0.01, { ...plain, tint: blend(hex, 0x1a1210, 0.6) }); if (up) limb(g, "cloth", [[-0.07, h, 0], [-0.05, h + 0.045, 0], [0.05, h + 0.045, 0], [0.07, h, 0]], () => 0.011, 4, { tint: 0x2a1c16, solid: false }); else limb(g, "cloth", [[-0.07, h / 2, d / 2], [-0.05, h / 2, d / 2 + 0.04], [0.05, h / 2, d / 2 + 0.04], [0.07, h / 2, d / 2]], () => 0.011, 4, { tint: 0x2a1c16, solid: false }); g.box("limewash", 0.06 * w, h * 0.5, d / 2 + 0.002, 0.09, 0.06, 0.004, { ...plain, roll: l(-0.3, 0.3), tint: l.pick([0xe8c890, 0x9ac0d0, 0xe0a090]) }); }); }
/** The brick lining of the tunnel, going from daylight to nothing. The black wall at the end of it is solid. */
export function lining(g: Kit, y: number, z0: number, z1: number) { const N = 14, c = linear(0xb8b4b0), at = (i: number, z: number): V3 => { const t = i / N; if (t < 0.18) return [-4.12, y + 3.5 * (t / 0.18), z]; if (t > 0.82) return [4.12, y + 3.5 * ((1 - t) / 0.18), z]; const a = Math.PI * (1 - (t - 0.18) / 0.64); return [Math.cos(a) * 4.12, y + 3.5 + Math.sin(a) * 3.05, z]; }, S = [z0, mix(z0, z1, 0.45), z1], f = [0.7, 0.3, 0.04]; skin(g, "blocks", Array.from({ length: N + 1 }, (_, i) => S.map((z) => at(i, z))), { solid: false, crease: 0.3, tint: (_i, j) => [c[0] * f[j]!, c[1] * f[j]!, c[2] * f[j]!] }); }

// ---------------------------------------------------------------- the village

/** A turned rim on the fountain, four spouts with the water still running, a carved cap, and green where it drips. */
export function fountain(g: Kit, x: number, y: number, z: number) {
  const pale = linear(0xe0dcd0), wet = shaded(pale, 0.72, 0.8), O: V2[] = [[1.71, 0.02], [1.69, 0.12], [1.64, 0.4], [1.73, 0.47], [1.76, 0.54], [1.72, 0.6], [1.4, 0.6], [1.37, 0.46], [1.36, 0.2], [0, 0.2]], N = 28;
  skin(g, "blocks", Array.from({ length: N }, (_, i) => O.map(([r, h]): V3 => { const a = (-i / N) * Math.PI * 2; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; })), { closed: true, solid: false, crease: 0.4, tint: (i, j) => (j < 1 || j > 6 ? wet : shaded(pale, j === 1 ? 0.8 : 1, 0.5 * noise(i * 0.8, j))) });
  g.box("limewash", x, y + 0.5, z, 0.74, 0.16, 0.74, { solid: false, bevel: 0.03, tint: 0xb8c0a0 }); for (const [w, h, u] of [[0.7, 0.08, 1.62], [0.82, 0.1, 1.7], [0.72, 0.08, 1.8]] as const) g.box("limewash", x, y + u, z, w, h, w, { solid: false, bevel: 0.02, tint: 0xe8dcc8 }); lathe(g, "limewash", [x, y + 2.22, z], [[0.06, 0], [0.13, 0.08], [0.13, 0.18], [0, 0.28]], { seg: 9, tint: 0xe8dcc8 });
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), at = (r: number, h: number): V3 => [x + c * r, y + h, z + s * r]; lathe(g, "paint", at(0.295, 1.22), [[0.13, 0], [0.13, 0.03], [0.06, 0.06], [0, 0.06]], { seg: 10, pitch: Math.PI / 2, yaw: Math.PI / 2 - a, tint: 0x8a7a4a }); limb(g, "paint", [at(0.32, 1.22), at(0.46, 1.24), at(0.53, 1.17)], () => 0.026, 6, { tint: 0x8a7a4a, solid: false }); limb(g, "limewash", [at(0.53, 1.17), at(0.6, 1.02), at(0.66, 0.8), at(0.7, 0.55)], (t) => 0.007 + 0.007 * t, 5, { tint: 0xf4fcff, solid: false }); lathe(g, "limewash", at(0.7, 0.562), [[0.13, 0], [0.05, 0.02], [0, 0.03]], { seg: 9, tint: 0xd8ecf0 }); }
}
/** Somebody's lunch on a checked rug, left to go and look at the train. */
export function picnic(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => { const nx = 8, nz = 6, at = (i: number, j: number): V3 => [(i / nx - 0.5) * 1.8, 0.02 + 0.012 * noise(i * 0.9, j * 1.1), (0.5 - j / nz) * 1.35]; skin(g, "cloth", Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => at(i, j))), { solid: false, sharp: true, crease: 0, tint: (i, j) => rgb((i + j) % 2 ? 0xd8584a : i % 2 ? 0xf4ece0 : 0xe8a89c) });
    g.box("thatch", -0.45, 0.03, -0.3, 0.52, 0.27, 0.34, { solid: false, bevel: 0.02, tint: 0xc89a68 }); g.box("thatch", -0.45, 0.32, -0.5, 0.54, 0.3, 0.035, { ...plain, pitch: -0.35, tint: 0xb88a58 }); g.box("cloth", -0.45, 0.285, -0.3, 0.46, 0.02, 0.28, { ...plain, tint: 0xf4ece0 }); for (const x of [-0.6, -0.3]) g.box("cloth", x, 0.05, -0.125, 0.035, 0.2, 0.012, { ...plain, tint: 0x5a3426 });
    lathe(g, "enamel", [0.1, 0.035, -0.35], [[0.04, 0], [0.042, 0.17], [0.016, 0.23], [0.018, 0.3], [0, 0.3]], { seg: 9, tint: 0x2f5a3a }); jug(g, [0.32, 0.032, -0.3], 1, 0.75); for (const [x, z] of [[0.05, 0.2], [0.5, 0.05]] as const) { lathe(g, "enamel", [x, 0.034, z], [[0.07, 0], [0.12, 0.014], [0.115, 0.016], [0, 0.006]], { seg: 12, tint: 0xf0ece0 }); lathe(g, "thatch", [x, 0.042, z], [[0.06, 0], [0.065, 0.03], [0, 0.05]], { seg: 7, tint: 0xd8a868 }); } lathe(g, "thatch", [-0.45, 0.03, 0.32], [[0.21, 0], [0.2, 0.012], [0.105, 0.02], [0.1, 0.1], [0.06, 0.125], [0, 0.12]], { seg: 14, tint: (_u, j) => rgb(j === 3 ? 0x7a2f34 : 0xf0d8a0) }); ledger(g, [0.62, 0.03, 0.42], 0.6); });
}
