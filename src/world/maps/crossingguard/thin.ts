/** Takes away the faces in Crossing Guard that nobody can get to see, which pays for the small things people do. The bake and everybody's feet keep them. */
import type { Kit } from "../../kit";
import { IRON } from "../../parts/forms";
import { sizes, squeeze } from "../../parts/hand";
import type { SurfaceId } from "../../surfaces";
import { repeatPost, trimDraw } from "./joints";

export interface Thin { min: readonly number[]; max: readonly number[]; /** which way the sun is, which still needs the faces it lands on */ sun: readonly number[]; /** houses: x from and to, z from and to, and how thick their walls are. What's flat against a wall has its back to it */ houses: readonly (readonly [number, number, number, number, number])[]; /** the highest floor at or under this spot. Null where nothing goes */ floor: (x: number, y: number, z: number) => number | null }
/** Lower than anybody's eyes get, sliding included. */
const EYES = 0.4;
/** What enough of faces the wrong way to be worth going over. Everything else on the map is twice the triangles for a quarter of the gain. */
const WORTH: readonly SurfaceId[] = ["enamel", "wood", "limewash", "woodLight", "pane", "parquet", "tyre", "roof"];

/** Boxes get square edges where a rounded one would never show: across the wall round the map, and on bars so thin the rounding is a centimetre and a half. Feet and the bake always had square ones. Of the square ones, only the sides that show are drawn. */
export function square(k: Kit, x0: number, x1: number, z1: number) {
  const box = k.box.bind(k), batches = k.batches, posts = new Set<string>(); k.box = (s, x, y, z, w, h, d, o = {}) => {
    const far = Math.abs(z) > z1 || x < x0 || x > x1, plain = o.bevel === 0 || far || Math.min(o.bevel ?? 0.025, w / 4, h / 4, d / 4) < (s === "enamel" || Math.min(w, h, d) * 6 < Math.max(w, h, d) ? 0.0165 : 0.0105);
    const draw = trimDraw(s, w, h, d, o);
    box(s, x, y, z, w, h, d, draw || (plain && o.bevel !== 0) ? { ...o, bevel: plain ? 0 : o.bevel, draw: draw ?? o.draw } : o);
    if (k.batches === batches && repeatPost(posts, s, x, y, z, w, h, d, o)) { without(k, s, 0b111111); return; }
    if (!plain || o.yaw || o.pitch || o.roll) return;
    const thinX = w < d, bar = !o.solid && Math.min(w, d) < 0.1; let drop = 0;
    // the dark behind a shut window is packed in between the glass and the room
    if (o.tint === 0x333333 && Math.min(w, d) < 0.4 && o.bevel === 0) drop |= thinX ? 0b111100 : 0b001111;
    // a sheet of glass has no edges in a frame
    else if (s === "pane" && Math.min(w, d) <= 0.051) drop |= thinX ? 0b111100 : 0b001111;
    // window bars end in the frame, and the frame in the wall
    else if (s === "enamel" && bar && o.tint !== IRON && o.solid === false) { if (h < 0.09 && Math.max(w, d) > 0.3) drop |= thinX ? 0b110000 : 0b000011; else if (h > 0.5 && Math.max(w, d) < 0.09) drop |= 0b001100; }
    // the stone round a window has more stone above it and a sill below
    else if (s === "limewash" && bar && o.solid === false && h > 0.6 && Math.max(w, d) < 0.15) drop |= 0b001100;
    // across the wall round the map you only see one side of anything
    if (z > z1) drop |= 0b010000; else if (z < -z1) drop |= 0b100000; if (x > x1) drop |= 0b000001;
    if (drop) without(k, s, drop);
  };
}
/** Takes sides off the square box that was drawn last. One bit for each, lowest first: x+, x-, y+, y-, z+, z-. */
function without(k: Kit, s: SurfaceId, drop: number) {
  const b = k.batches.get(s)!, v = b.pos.length / 3 - 24, i = b.idx.length - 36; let n = 0;
  for (let f = 0; f < 6; f++) { if (drop & (1 << f)) continue; if (n < f) for (let c = 0; c < 4; c++) { for (let j = 0; j < 3; j++) for (const a of [b.pos, b.nor, b.col]) a[(v + n * 4 + c) * 3 + j] = a[(v + f * 4 + c) * 3 + j]!; for (let j = 0; j < 2; j++) b.uv[(v + n * 4 + c) * 2 + j] = b.uv[(v + f * 4 + c) * 2 + j]!; } n++; }
  b.idx.length = i + n * 6; b.pos.length = b.nor.length = b.col.length = (v + n * 4) * 3; b.uv.length = (v + n * 4) * 2;
}
/** Builds, then leaves out whatever it drew above `y`: the top of something that has another thing standing on all of it. */
export const capped = (k: Kit, y: number, make: () => void) => cut(k, make, (_x, h) => h > y - 0.002);
/** Builds, then leaves out whatever went under the ground, which is at `y` for each spot. What's only partly under stays whole. */
export const buried = (k: Kit, y: (x: number, z: number) => number, make: () => void) => cut(k, make, (x, h, z) => h < y(x, z) - 0.002);
/** Builds, then drops the triangles that have all three corners where `gone` says. */
function cut(k: Kit, make: () => void, gone: (x: number, y: number, z: number) => boolean) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos } = b;
    if (idx.length === i0) continue;
    const checked = new Uint8Array(pos.length / 3 - v0);
    const hidden = (v: number) => {
      const j = v - v0, p = v * 3;
      let state = checked[j];
      if (!state) checked[j] = state = gone(pos[p]!, pos[p + 1]!, pos[p + 2]!) ? 2 : 1;
      return state === 2;
    };
    let w = i0;
    for (let i = i0; i < idx.length; i += 3) {
      const a = idx[i]!, c = idx[i + 1]!, d = idx[i + 2]!;
      if (hidden(a) && hidden(c) && hidden(d)) continue;
      if (w !== i) { idx[w] = a; idx[w + 1] = c; idx[w + 2] = d; }
      w += 3;
    }
    if (w !== idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
}
export function thin(k: Kit, o: Thin) {
  const [ax, ay, az] = o.min as [number, number, number], [bx, by, bz] = o.max as [number, number, number], [sx, sy, sz] = o.sun as [number, number, number];
  for (const id of WORTH) {
    const b = k.batches.get(id); if (!b) continue;
    const P = b.pos, I = b.idx; let w = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i]! * 3, c = I[i + 1]! * 3, d = I[i + 2]! * 3, x = P[a]!, y = P[a + 1]!, z = P[a + 2]!, ux = P[c]! - x, uy = P[c + 1]! - y, uz = P[c + 2]! - z, wx = P[d]! - x, wy = P[d + 1]! - y, wz = P[d + 2]! - z;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, L = Math.sqrt(nx * nx + ny * ny + nz * nz); if (L < 1e-9) continue;
      // its back is to the whole map, and the sun has something else to land on
      if (nx * ((nx > 0 ? bx : ax) - x) + ny * ((ny > 0 ? by : ay) - y) + nz * ((nz > 0 ? bz : az) - z) <= 0 && nx * sx + ny * sy + nz * sz <= 0.02 * L) continue;
      // the edges of window bars and frames across the wall round the map
      if ((id === "enamel" ? Math.abs(nz) < 0.5 * L : id === "limewash" && Math.abs(nx) > 0.95 * L && L < 0.2) && Math.abs(z) > bz - 0.6) continue;
      // it lies on the ground, or on a floor, looking down
      if (ny < -0.8 * L) { const top = Math.max(y, P[c + 1]!, P[d + 1]!), f = o.floor((x + P[c]! + P[d]!) / 3, top, (z + P[c + 2]! + P[d + 2]!) / 3); if (f !== null && top < f + EYES) continue; }
      if ((Math.abs(nx) >= 0.95 * L || Math.abs(nz) >= 0.95 * L) && against(o.houses, x, Math.abs(z), nx / L, (nz / L) * Math.sign(z))) continue;
      if (w !== i) { I[w] = I[i]!; I[w + 1] = I[i + 1]!; I[w + 2] = I[i + 2]!; }
      w += 3;
    }
    I.length = w;
  }
}

const into = (deep: number, look: number, T: number) => (look < -0.95 && deep > -0.012 && deep < 0.05) || (look > 0.95 && deep > T - 0.02 && deep < T + 0.045);
/** Whether a face at x,z looks straight into the wall it's fixed to, from the street or from the room. */
function against(houses: Thin["houses"], x: number, z: number, nx: number, nz: number) {
  for (const h of houses) { const x0 = h[0], x1 = h[1], z0 = h[2], z1 = h[3], T = h[4]; if (x < x0 - 0.1 || x > x1 + 0.1 || z < z0 - 0.1 || z > z1 + 0.1) continue; if (into(x - x0, -nx, T) || into(x1 - x, nx, T) || into(z - z0, -nz, T) || into(z1 - z, nz, T)) return true; }
  return false;
}

/** Garden walls that run down the hill, their top bricks without the sides that lie on the wall or face the next brick's foot. */
export function coping(k: Kit, make: () => void) {
  const from = k.batches.get("oldBrick")?.idx.length ?? 0; make(); const c = k.batches.get("oldBrick"); if (!c) return; const { idx: I, pos: P } = c; let w = from;
  for (let i = from; i < I.length; i += 3) {
    const p = I[i]! * 3, q = I[i + 1]! * 3, r = I[i + 2]! * 3, ux = P[q]! - P[p]!, uy = P[q + 1]! - P[p + 1]!, uz = P[q + 2]! - P[p + 2]!, vx = P[r]! - P[p]!, vy = P[r + 1]! - P[p + 1]!, vz = P[r + 2]! - P[p + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
    if (ny < -0.85 * L || (ny < -0.3 * L && Math.abs(nz) > 0.5 * L)) continue;
    I[w] = I[i]!; I[w + 1] = I[i + 1]!; I[w + 2] = I[i + 2]!; w += 3;
  }
  I.length = w;
}

/** Sandbags without what the next bag covers: their undersides, and the ends that are pushed into each other. */
export function packed(k: Kit, line: readonly (readonly [number, number])[], make: () => void) {
  const from = k.batches.get("cloth")?.idx.length ?? 0; make(); const c = k.batches.get("cloth"); if (!c) return;
  const { idx: I, pos: P, nor: N } = c, [ax, az] = line[0]!, [bx, bz] = line[line.length - 1]!, runs = line.slice(1).map((q, i) => { const p = line[i]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x: p[0], z: p[1], dx: (q[0] - p[0]) / L, dz: (q[1] - p[1]) / L, L }; }); let w = from;
  for (let i = from; i < I.length; i += 3) {
    const a = I[i]! * 3, b = I[i + 1]! * 3, d = I[i + 2]! * 3; if ((N[a + 1]! + N[b + 1]! + N[d + 1]!) / 3 < -0.62) continue;
    const x = P[a]!, z = P[a + 2]!, nx = (N[a]! + N[b]! + N[d]!) / 3, nz = (N[a + 2]! + N[b + 2]! + N[d + 2]!) / 3;
    if (nx * nx + nz * nz > 0.88 && (x - ax) ** 2 + (z - az) ** 2 > 0.25 && (x - bx) ** 2 + (z - bz) ** 2 > 0.25) {
      let far = Infinity, along = 0; for (const r of runs) { const s = Math.min(r.L, Math.max(0, (x - r.x) * r.dx + (z - r.z) * r.dz)), u = x - r.x - r.dx * s, v = z - r.z - r.dz * s, q = u * u + v * v; if (q < far) { far = q; along = Math.abs(nx * r.dx + nz * r.dz); } }
      if (along > 0.94) continue;
    }
    I[w] = I[i]!; I[w + 1] = I[i + 1]!; I[w + 2] = I[i + 2]!; w += 3;
  }
  I.length = w;
}
