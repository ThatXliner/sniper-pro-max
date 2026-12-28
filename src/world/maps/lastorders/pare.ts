import { linear, type Batch, type Kit } from "../../kit";
import { seen, sizes, squeeze, there } from "../../parts/hand";
import { SURFACE_IDS, surfaceAlbedo, surfaceOf, type SurfaceId } from "../../surfaces";
import { batch } from "../../parts/mesh";

/** Builds, then takes away every face that shows its back to the whole of a box, `lo` to `hi`: the far sides of houses nobody can get behind. Whatever a ray from in there would have hit first is still there, so shadows are the same. The bake keeps all of it. */
export function facing(k: Kit, lo: readonly [number, number, number], hi: readonly [number, number, number], make: () => void) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, nor, pos } = b; if (b.fade || idx.length === i0) continue; let w = i0;
    for (let i = i0; i < idx.length; i += 3) {
      const q = idx[i]! * 3; let shows = false;
      // corners of a face can lean apart, so all three have to look away
      for (let c = 0; c < 3 && !shows; c++) { const p = idx[i + c]! * 3, x = nor[p]!, y = nor[p + 1]!, z = nor[p + 2]!; shows = x * ((x > 0 ? hi[0] : lo[0]) - pos[q]!) + y * ((y > 0 ? hi[1] : lo[1]) - pos[q + 1]!) + z * ((z > 0 ? hi[2] : lo[2]) - pos[q + 2]!) > 0; }
      if (shows) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; w += 3; }
    }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
}

// ---------------------------------------------------------------- plain boxes, quicker

type Extent = readonly [number, number, number];
/** The 26 pieces of a box with its edges cut, in the order the kit draws them: six sides, twelve edges and eight corners. For each corner of a piece: which end of the box it's at along x, y and z, on which of those it stands back by the cut, which side it faces and which way its scan is laid. */
const PIECES: readonly (readonly number[])[] = (() => {
  const out: number[][] = [], put = (to: number[], at: number[], back: number[], face: number, ax: number) => to.push(...at, ...back, face, ax), side = (ax: number, sg: number) => ax * 2 + (sg > 0 ? 0 : 1);
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, to: number[] = []; for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1, at = [0, 0, 0], back = [1, 1, 1]; at[ax] = sg; back[ax] = 0; at[u] = sg > 0 ? p : q; at[v] = sg > 0 ? q : p; put(to, at, back, side(ax, sg), ax); } out.push(to); }
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const su of [1, -1]) for (const sv of [1, -1]) { const to: number[] = []; for (let i = 0; i < 4; i++) { const j = su * sv > 0 ? 3 - i : i, onU = j < 2, at = [0, 0, 0], back = [1, 1, 1]; at[ax] = j === 1 || j === 2 ? 1 : -1; at[u] = su; at[v] = sv; back[onU ? u : v] = 0; put(to, at, back, onU ? side(u, su) : side(v, sv), u); } out.push(to); } }
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const to: number[] = []; for (let i = 0; i < 3; i++) { const j = sx * sy * sz < 0 ? 2 - i : i, back = [1, 1, 1]; back[j] = 0; put(to, [sx, sy, sz], back, side(j, [sx, sy, sz][j]!), 0); } out.push(to); }
  return out;
})();
/** The two sides an edge lies between, or the three a corner does. */
const BESIDE = PIECES.map((p) => [...new Set(p.filter((_, i) => i % 8 === 6))]);
const WAYS: readonly Extent[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** The sides as feet and bullets know them. A corner's number has 1 in it for +x, 2 for +y and 4 for +z. */
const SIDES = [5, 1, 3, 5, 3, 7, 0, 4, 6, 0, 6, 2, 6, 7, 3, 6, 3, 2, 0, 1, 5, 0, 5, 4, 4, 5, 7, 4, 7, 6, 1, 0, 2, 1, 2, 3];
const kinds = new Map<SurfaceId, { index: number; albedo: Extent; tile: number }>(), kind = (s: SurfaceId) => { let q = kinds.get(s); if (!q) kinds.set(s, (q = { index: SURFACE_IDS.indexOf(s), albedo: surfaceAlbedo(s), tile: surfaceOf(s).tile })); return q; };
/** While `make` runs, every box that stands straight is drawn in here and not in the kit: the same corners in the same order, worked out without lists, and `look` marks the sides nobody can see before they're drawn. 1 is a side that's out of sight, and 2 one with its cut edges gone as well. The rest go to the kit. */
function boxes(k: Kit, make: () => void, look: (s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, cut: number, hid: Uint8Array) => boolean) {
  const drawn = k.batches, box = k.box, hid = new Uint8Array(6), P = new Array<number>(24);
  k.box = function (this: Kit, s, x, y, z, w, h, d, o = {}) {
    if (o.yaw || o.pitch || o.roll) { box.call(this, s, x, y, z, w, h, d, o); return; }
    const { index, albedo, tile } = kind(s), a = w / 2, b = h / 2, c = d / 2, m = y + b, tint = linear(o.tint ?? 0xffffff), shown = !(this.batches instanceof Nowhere);
    if (shown) {
      const bv = Math.min(o.bevel ?? 0.025, w / 4, h / 4, d / 4), cut = bv > 0.004, any = this.batches === drawn && look(s, x, y, z, w, h, d, cut ? bv : 0, hid), { pos, nor, uv, col, idx } = batch(this, s); let base = pos.length / 3; const [r, g, l] = tint, draw = o.draw;
      for (let q = 0, n = cut ? 26 : 6; q < n; q++) {
        if (any) { const e = BESIDE[q]!; if (q < 6 ? hid[q] : hid[e[0]!]! + hid[e[1]!]! + (q > 17 ? hid[e[2]!]! : 0) > 1) continue; }
        const p = PIECES[q]!, corners = q > 17 ? 3 : 4; for (let i = 0, e = corners * 8; i < e; i += 8) { const lx = p[i]! * (a - p[i + 3]! * bv), ly = p[i + 1]! * (b - p[i + 4]! * bv), lz = p[i + 2]! * (c - p[i + 5]! * bv), f = WAYS[p[i + 6]!]!, ax = p[i + 7]!; if (draw) pos.push(x + lx + ((lx < 0 ? draw.min : draw.max)?.[0] ?? 0), m + ly + ((ly < 0 ? draw.min : draw.max)?.[1] ?? 0), z + lz + ((lz < 0 ? draw.min : draw.max)?.[2] ?? 0)); else pos.push(x + lx, m + ly, z + lz); nor.push(f[0], f[1], f[2]); uv.push((ax === 0 ? lz + z : lx + x) / tile, (ax === 1 ? lz + z : ly + m) / tile); col.push(r, g, l); }
        if (corners > 3) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 1, base + 2); base += corners;
      }
    }
    if (this.drawnOnly) return;
    for (let i = 0; i < 8; i++) { P[i * 3] = x + (i & 1 ? a : -a); P[i * 3 + 1] = m + (i & 2 ? b : -b); P[i * 3 + 2] = z + (i & 4 ? c : -c); }
    const { pos, surface, albedo: light, solid } = this.soup, stops = o.solid ?? true ? 1 : 0, r = albedo[0] * tint[0], g = albedo[1] * tint[1], l = albedo[2] * tint[2]; for (let i = 0; i < 36; i++) { const q = SIDES[i]! * 3; pos.push(P[q]!, P[q + 1]!, P[q + 2]!); } for (let i = 0; i < 12; i++) { surface.push(index); light.push(r, g, l); solid.push(stops); }
  };
  try { make(); } finally { delete (k as { box?: unknown }).box; }
}

type Block = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, /** how much its edges are cut off */ cut: number];
const CELL = 2, KEY = 4096, T = 0.005;
/** Builds, and leaves out whatever side of a box lies flat against a bigger one that was there first, or inside it: the back of a window frame, the end of a joist, the foot of a post. The bake keeps all of it. */
export function snug(k: Kit, make: () => void) {
  const cells = new Map<number, Block[]>();
  boxes(k, make, (s, x, y, z, w, h, d, cut, hid) => {
    // where it will stand once whatever it's part of has been put in place, and which way its own x looks from there
    const [tx, ty, tz] = there([0, 0, 0]), e = there([1, 0, 0]), c = Math.round(e[0] - tx), n = Math.round(e[2] - tz); if (Math.abs(e[0] - tx - c) + Math.abs(e[2] - tz - n) > 1e-5) return false;
    const X = c * x - n * z + tx, Z = n * x + c * z + tz, hx = c ? w / 2 : d / 2, hz = c ? d / 2 : w / 2, x0 = X - hx, x1 = X + hx, y0 = y + ty, y1 = y0 + h, z0 = Z - hz, z1 = Z + hz, i1 = Math.floor(x0 / CELL), i2 = Math.floor(x1 / CELL), j1 = Math.floor(z0 / CELL), j2 = Math.floor(z1 / CELL); let any = false;
    for (let i = i1; i <= i2; i++) for (let j = j1; j <= j2; j++) {
      const at = cells.get(i * KEY + j); if (at) for (let q = 0; q < at.length; q++) {
        const t = at[q]!, a0 = t[0], a1 = t[1], b0 = t[2], b1 = t[3], c0 = t[4], c1 = t[5]; if (a0 >= x1 + T || a1 <= x0 - T || b0 >= y1 + T || b1 <= y0 - T || c0 >= z1 + T || c1 <= z0 - T) continue;
        const p = t[6] - 0.001, inX = a0 + p < x0 + cut && a1 - p > x1 - cut, inY = b0 + p < y0 + cut && b1 - p > y1 - cut, inZ = c0 + p < z0 + cut && c1 - p > z1 - cut, east = c ? (c > 0 ? 0 : 1) : n > 0 ? 5 : 4, south = c ? (c > 0 ? 4 : 5) : n > 0 ? 0 : 1; if (!any) { any = true; hid.fill(0); }
        if (inY && inZ) { behind(hid, east, x1, 1, a0, a1, cut); behind(hid, east ^ 1, x0, -1, a0, a1, cut); } if (inX && inZ) { behind(hid, 2, y1, 1, b0, b1, cut); behind(hid, 3, y0, -1, b0, b1, cut); } if (inX && inY) { behind(hid, south, z1, 1, c0, c1, cut); behind(hid, south ^ 1, z0, -1, c0, c1, cut); }
      }
    }
    if (Math.max(w * h, d * h, w * d) >= 0.12 && s !== "glass") { const t: Block = [x0, x1, y0, y1, z0, z1, cut]; for (let i = i1; i <= i2; i++) for (let j = j1; j <= j2; j++) { const key = i * KEY + j, at = cells.get(key); if (at) at.push(t); else cells.set(key, [t]); } }
    return any;
  });
}
/** Marks side `i` of a box if just outside it lies between `lo` and `hi`, and the edges round it too if they do. */
function behind(hid: Uint8Array, i: number, side: number, out: number, lo: number, hi: number, cut: number) { const g = side + out * T; if (g <= lo || g >= hi) return; const deep = side - out * cut; hid[i] = Math.max(hid[i]!, deep > lo && deep < hi ? 2 : 1); }
/** Builds what's only ever seen from far off: a side goes if it shows its back to the whole of a box, `lo` to `hi`, or if it's narrower than your hand. The bake keeps all of it. */
export function distant(k: Kit, lo: Extent, hi: Extent, make: () => void) {
  boxes(k, make, (_s, x, y, z, w, h, d, _cut, hid) => { const thin = (a: number, b: number) => a * b < 0.2, X = thin(h, d), Y = thin(w, d), Z = thin(w, h); hid[0] = X || x + w / 2 >= hi[0] ? 1 : 0; hid[1] = X || x - w / 2 <= lo[0] ? 1 : 0; hid[2] = Y || y + h >= hi[1] ? 1 : 0; hid[3] = Y || y <= lo[1] ? 1 : 0; hid[4] = Z || z + d / 2 >= hi[2] ? 1 : 0; hid[5] = Z || z - d / 2 <= lo[2] ? 1 : 0; return true; });
}

/** Takes corners in and keeps none. */
class Sink extends Array<number> { override push() { return 0; } }
const nothing: Batch = { pos: new Sink(), nor: new Sink(), uv: new Sink(), col: new Sink(), idx: new Sink() };
class Nowhere extends Map<SurfaceId, Batch> { override get() { return nothing; } }
/** The same as in `hand`, and quicker: what the plain shape would have looked like isn't worked out at all. For shapes that never look back at what they've drawn. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) { const drawn = k.batches; k.batches = new Nowhere(); try { was(); } finally { k.batches = drawn; } seen(k, now); }
