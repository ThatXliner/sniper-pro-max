import { SURFACE_IDS, type SurfaceId } from "../world/surfaces";
import type { V3 } from "../world/parts/forms";

/**
 * How far it is to the nearest wall or piece of furniture, for everywhere under a roof. The baked light is a grid of probes a metre apart, far too coarse to know a sofa stands on the floor. This does: it's worked out from the map's own solids as it loads, so nothing has to be baked again.
 * It's kept in bricks of 8 x 8 x 8 numbers, and only where there's a roof and something close by. The second number says how far indoors it is, from 0 to 1.
 */
export const CELL = 0.25, STEP = 7, SIDE = 8, ACROSS = 32, /** distances run from -LOW to REACH metres */ LOW = 0.1, REACH = 0.75;
/** Light comes through these, so they're no roof */
const AIRY = new Set<SurfaceId>(["cloth", "leaves", "pane", "glass", "water", "river", "falls", "wear", "murals"]);

/** The map's triangles, as plain lists or packed ones */
export interface Solids { pos: ArrayLike<number>; surface: ArrayLike<number>; solid: ArrayLike<number> }
export interface Room { /** where the first brick starts */ min: V3; /** bricks along each side */ size: V3; index: Uint8Array; bricks: Uint8Array; count: number }

/** Eight corners to a middle, three half sides and the way each of them points, or null when twelve triangles aren't a box. */
function boxAt(pos: ArrayLike<number>, i: number, n: number): number[] | null {
  const ox = pos[i]!, oy = pos[i + 1]!, oz = pos[i + 2]!, off: V3[] = [];
  for (let j = 3; j < n; j += 3) {
    const x = pos[i + j]! - ox, y = pos[i + j + 1]! - oy, z = pos[i + j + 2]! - oz; if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 1e-5) continue;
    if (!off.some((o) => Math.abs(o[0] - x) + Math.abs(o[1] - y) + Math.abs(o[2] - z) < 1e-4)) { off.push([x, y, z]); if (off.length > 7) return null; }
  }
  if (off.length !== 7) return null;
  const len = (o: V3) => Math.hypot(...o), far = off.reduce((a, b) => (len(b) > len(a) ? b : a)), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 6; b++) {
    const p = off[a]!, q = off[b]!; if (Math.abs(dot(p, q)) > 1e-3 * (1 + len(p) * len(q))) continue;
    for (let c = b + 1; c < 7; c++) {
      const r = off[c]!; if (Math.abs(p[0] + q[0] + r[0] - far[0]) + Math.abs(p[1] + q[1] + r[1] - far[1]) + Math.abs(p[2] + q[2] + r[2] - far[2]) > 1e-3 || Math.abs(dot(p, r)) + Math.abs(dot(q, r)) > 2e-3 * (1 + len(r) * (len(p) + len(q)))) continue;
      const [l, m, k] = [len(p), len(q), len(r)]; return [ox + far[0] / 2, oy + far[1] / 2, oz + far[2] / 2, l / 2, m / 2, k / 2, ...p.map((v) => v / l), ...q.map((v) => v / m), ...r.map((v) => v / k)];
    }
  }
  return null;
}

/** 1 under a roof and 0 under the sky, on a grid of half metres. Anything less than two metres deep is an awning or the eaves, and doesn't count. */
function roofs(soup: Solids, min: V3, w: number, d: number, e: number) {
  const top = new Float32Array(w * d).fill(-1e3), { pos, surface } = soup;
  for (let t = 0, i = 0; t < surface.length; t++, i += 9) {
    if (soup.solid[t] === 2 || AIRY.has(SURFACE_IDS[surface[t]!]!)) continue;
    const ax = pos[i]!, ay = pos[i + 1]!, az = pos[i + 2]!, bx = pos[i + 3]! - ax, by = pos[i + 4]! - ay, bz = pos[i + 5]! - az, cx = pos[i + 6]! - ax, cy = pos[i + 7]! - ay, cz = pos[i + 8]! - az, det = bx * cz - cx * bz; /* only an underside keeps the sky off: the ground is over whatever is in it, and that is no room */ if (det < 0.02) continue;
    const x0 = Math.max(0, Math.ceil((ax + Math.min(0, bx, cx) - min[0]) / e - 0.5)), x1 = Math.min(w - 1, Math.floor((ax + Math.max(0, bx, cx) - min[0]) / e - 0.5)), z0 = Math.max(0, Math.ceil((az + Math.min(0, bz, cz) - min[2]) / e - 0.5)), z1 = Math.min(d - 1, Math.floor((az + Math.max(0, bz, cz) - min[2]) / e - 0.5));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const px = min[0] + (x + 0.5) * e - ax, pz = min[2] + (z + 0.5) * e - az, u = (px * cz - cx * pz) / det, v = (bx * pz - px * bz) / det; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue;
      const y = ay + u * by + v * cy, q = z * w + x; if (y > top[q]!) top[q] = y;
    }
  }
  return top;
}
/** The least, the most or the mean of everything within `r` squares, one direction at a time. */
function sweep(a: Float32Array, w: number, d: number, r: number, how: "min" | "max" | "mean") {
  for (const [n, m, along, over] of [[w, d, 1, w], [d, w, w, 1]] as const) {
    // the ends of a line go on past the edge, so no spot has to ask whether it's near one
    const line = new Float32Array(n + 2 * r), size = 2 * r + 1;
    for (let j = 0; j < m; j++) {
      const at = j * over; let level = true; for (let i = 0, p = at; i < n; i++, p += along) { line[i + r] = a[p]!; if (a[p] !== a[at]) level = false; } if (level && how !== "mean") continue; line.fill(line[r]!, 0, r); line.fill(line[r + n - 1]!, r + n);
      if (how === "min") for (let i = 0, p = at; i < n; i++, p += along) { let v = 9; for (let k = i; k < i + size; k++) if (line[k]! < v) v = line[k]!; a[p] = v; }
      else if (how === "max") for (let i = 0, p = at; i < n; i++, p += along) { let v = -9; for (let k = i; k < i + size; k++) if (line[k]! > v) v = line[k]!; a[p] = v; }
      else for (let i = 0, p = at; i < n; i++, p += along) { let v = 0; for (let k = i; k < i + size; k++) v += line[k]! / size; a[p] = v; }
    }
  }
}

/** Some of the layers of bricks: every `of`th, starting from `nth`. Which bricks there are, three numbers each, what's in them, and which places are under a roof with nothing near. */
export interface Layers { min: V3; size: V3; where: Int32Array<ArrayBuffer>; bricks: Uint8Array<ArrayBuffer>; empty: Int32Array<ArrayBuffer> }
/** The whole of it, on this thread. */
export const measure = (soup: Solids, bounds: { min: V3; max: V3 }): Room => stack([survey(soup, bounds)]);

/** Works out some layers. Each only needs the map, so several threads can share them out. */
export function survey(soup: Solids, bounds: { min: V3; max: V3 }, nth = 0, of = 1): Layers {
  const span = STEP * CELL, min = bounds.min.map((v) => v - 1) as V3, size = bounds.max.map((v, a) => Math.ceil((v + 1 - min[a]!) / span)) as V3, [nx, ny, nz] = size, e = 0.5;
  const w = Math.ceil((nx * span) / e) + 1, d = Math.ceil((nz * span) / e) + 1, top = roofs(soup, min, w, d, e), floors = ny + 1;
  // how sheltered every spot is, a brick at a time going up
  const inside: Float32Array[] = []; let under = -1;
  for (let y = 0; y < floors; y++) {
    const a = new Float32Array(w * d); let n = 0; for (let i = 0; i < a.length; i++) if (top[i]! > min[1] + y * span + 1) { a[i] = 1; n++; }
    // going up, roofs only ever drop out, so as many as last time means the same ones
    if (n === under) { inside.push(inside[y - 1]!); continue; } under = n; sweep(a, w, d, 2, "min"); sweep(a, w, d, 2, "max"); sweep(a, w, d, 1, "mean"); inside.push(a);
  }
  const sheltered = (x: number, y: number, z: number) => { const f = Math.min(d - 1, Math.max(0, Math.floor((z - min[2]) / e))) * w + Math.min(w - 1, Math.max(0, Math.floor((x - min[0]) / e))), v = Math.min(floors - 1, Math.max(0, (y - min[1]) / span)), i = Math.floor(v), t = v - i; return inside[i]![f]! * (1 - t) + inside[Math.min(floors - 1, i + 1)]![f]! * t; };

  const total = nx * ny * nz, slot = new Int32Array(total).fill(-1), roofed = new Uint8Array(total);
  for (let k = nth; k < nz; k += of) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let most = 0; for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) for (const c of [0, 0.5, 1]) most = Math.max(most, sheltered(min[0] + (i + a) * span, min[1] + (j + b) * span, min[2] + (k + c) * span)); roofed[(k * ny + j) * nx + i] = most > 0 ? 1 : 0; }

  let count = 0, room = 2048, dist = new Float32Array(room * 512).fill(REACH); const where: number[] = [], half = (span * Math.sqrt(3)) / 2;
  const first = (lo: number, at: number) => Math.max(0, Math.ceil((lo - REACH - at) / CELL)), last = (hi: number, at: number) => Math.min(SIDE - 1, Math.floor((hi + REACH - at) / CELL));
  /** Tells every brick under a roof how near this shape comes. */
  const near = (lo: V3, hi: V3, from: (x: number, y: number, z: number, /** no matter if it's farther than this */ best: number) => number) => {
    const a = [0, 1, 2].map((q) => Math.max(0, Math.floor((lo[q]! - REACH - min[q]!) / span))), b = [0, 1, 2].map((q) => Math.min(size[q]! - 1, Math.floor((hi[q]! + REACH - min[q]!) / span)));
    for (let k = a[2]! + ((nth - a[2]!) % of + of) % of; k <= b[2]!; k += of) for (let j = a[1]!; j <= b[1]!; j++) for (let i = a[0]!; i <= b[0]!; i++) {
      const q = (k * ny + j) * nx + i; if (roofed[q] !== 1) continue; const x = min[0] + i * span, y = min[1] + j * span, z = min[2] + k * span; const mid = from(x + span / 2, y + span / 2, z + span / 2, REACH + half + 0.01); if (mid >= REACH + half) continue; if (mid < -half) { roofed[q] = 2; continue; }
      if (slot[q]! < 0) { slot[q] = count++; where.push(i, j, k); if (count > room) { const was = dist; room *= 2; dist = new Float32Array(room * 512).fill(REACH); dist.set(was); } }
      const o = slot[q]! * 512, m0 = first(lo[0], x), m1 = last(hi[0], x), n0 = first(lo[1], y), n1 = last(hi[1], y), o0 = first(lo[2], z), o1 = last(hi[2], z);
      for (let c = o0; c <= o1; c++) for (let b = n0; b <= n1; b++) for (let a = m0, at = o + (c * SIDE + b) * SIDE + m0; a <= m1; a++, at++) { const v = from(x + a * CELL, y + b * CELL, z + c * CELL, dist[at]!); if (v < dist[at]!) dist[at] = v; }
    }
  };
  const { pos, surface } = soup;
  for (let t = 0; t < surface.length; ) {
    const i = t * 9; if (soup.solid[t] === 2) { t++; continue; } const s = surface[t]!, /* a sofa is made of cloth too, but nobody walks through that */ airy = !soup.solid[t] && AIRY.has(SURFACE_IDS[s]!);
    let run = 1; while (run < 12 && surface[t + run] === s) run++;
    const b = run === 12 ? boxAt(pos, i, 108) : null, box = b ?? (run >= 10 ? boxAt(pos, i, 90) : null); 
    if (box) {
      t += b ? 12 : 10; if (airy) continue; const [cx, cy, cz, ha, hb, hc, a0, a1, a2, b0, b1, b2, c0, c1, c2] = box as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];
      // a pole, a book or a bottle is too small to matter here
      const [, mid, long] = [ha, hb, hc].sort((m, n) => m - n) as V3; if (mid < 0.07 || long < 0.2) continue;
      const from = (x: number, y: number, z: number) => {
        const dx = x - cx, dy = y - cy, dz = z - cz, u = Math.abs(dx * a0 + dy * a1 + dz * a2) - ha, v = Math.abs(dx * b0 + dy * b1 + dz * b2) - hb, k = Math.abs(dx * c0 + dy * c1 + dz * c2) - hc, U = u > 0 ? u : 0, V = v > 0 ? v : 0, K = k > 0 ? k : 0, o = U * U + V * V + K * K;
        return o > 0 ? Math.sqrt(o) : Math.max(u, v, k);
      };
      const ex = Math.abs(a0) * ha + Math.abs(b0) * hb + Math.abs(c0) * hc, ey = Math.abs(a1) * ha + Math.abs(b1) * hb + Math.abs(c1) * hc, ez = Math.abs(a2) * ha + Math.abs(b2) * hb + Math.abs(c2) * hc;
      near([cx - ex, cy - ey, cz - ez], [cx + ex, cy + ey, cz + ez], from);
      continue;
    }
    t++; if (airy) continue; const ax = pos[i]!, ay = pos[i + 1]!, az = pos[i + 2]!, ux = pos[i + 3]! - ax, uy = pos[i + 4]! - ay, uz = pos[i + 5]! - az, vx = pos[i + 6]! - ax, vy = pos[i + 7]! - ay, vz = pos[i + 8]! - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const area = Math.hypot(nx, ny, nz); if (area < 0.02) continue; nx /= area; ny /= area; nz /= area;
    const lo: V3 = [ax + Math.min(0, ux, vx), ay + Math.min(0, uy, vy), az + Math.min(0, uz, vz)], hi: V3 = [ax + Math.max(0, ux, vx), ay + Math.max(0, uy, vy), az + Math.max(0, uz, vz)], mx = (lo[0] + hi[0]) / 2, my = (lo[1] + hi[1]) / 2, mz = (lo[2] + hi[2]) / 2, wide = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2; if (wide < 0.25) continue;
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, det = uu * vv - uv * uv, ww = uu + vv - 2 * uv;
    near(lo, hi, (x, y, z, best) => {
      const px = x - ax, py = y - ay, pz = z - az, flat = Math.abs(px * nx + py * ny + pz * nz); if (flat >= best) return flat; const dx = x - mx, dy = y - my, dz = z - mz, r = best + wide; if (dx * dx + dy * dy + dz * dz >= r * r) return best;
      // over the face it's the drop to it, and otherwise the nearest of its three edges
      const pu = px * ux + py * uy + pz * uz, pv = px * vx + py * vy + pz * vz, s = (vv * pu - uv * pv) / det, q = (uu * pv - uv * pu) / det; if (s >= 0 && q >= 0 && s + q <= 1) return flat;
      const edge = (a: number, b: number) => { const ex = px - ux * a - vx * b, ey = py - uy * a - vy * b, ez = pz - uz * a - vz * b; return ex * ex + ey * ey + ez * ez; }, to = (v: number) => Math.min(1, Math.max(0, v)), k = to((pv - pu + uu - uv) / ww);
      return Math.sqrt(Math.min(edge(to(pu / uu), 0), edge(0, to(pv / vv)), edge(1 - k, k)));
    });
  }

  const bricks = new Uint8Array(count * 1024), empty: number[] = [];
  for (let q = 0; q < total; q++) if (slot[q]! < 0 && roofed[q]) empty.push(q);
  for (let n = 0; n < count; n++) {
    const [i, j, k] = [where[n * 3]!, where[n * 3 + 1]!, where[n * 3 + 2]!], x = min[0] + i * span, y = min[1] + j * span, z = min[2] + k * span;
    for (let c = 0, at = n * 512; c < SIDE; c++) for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++, at++) {
      const to = at * 2; bricks[to] = Math.max(0, Math.round(((dist[at]! + LOW) / (REACH + LOW)) * 255)); bricks[to + 1] = Math.round(sheltered(x + a * CELL, y + b * CELL, z + c * CELL) * 255);
    }
  }
  return { min, size, where: Int32Array.from(where), bricks, empty: Int32Array.from(empty) };
}
/** Puts all the layers together the way the card wants them. */
export function stack(all: Layers[]): Room {
  const { min, size } = all[0]!, [nx, ny, nz] = size, count = all.reduce((n, l) => n + l.where.length / 3, 0), deep = Math.max(1, Math.ceil(count / (ACROSS * ACROSS))), row = ACROSS * SIDE, bricks = new Uint8Array(row * row * deep * SIDE * 2), index = new Uint8Array(nx * ny * nz * 4);
  let n = 0;
  for (const l of all) {
    for (const q of l.empty) index[q * 4 + 3] = 128;
    for (let m = 0; m < l.where.length / 3; m++, n++) {
      const u = n % ACROSS, v = Math.floor(n / ACROSS) % ACROSS, o = Math.floor(n / (ACROSS * ACROSS)); index.set([u, v, o, 255], ((l.where[m * 3 + 2]! * ny + l.where[m * 3 + 1]!) * nx + l.where[m * 3]!) * 4);
      for (let c = 0; c < SIDE; c++) for (let b = 0; b < SIDE; b++) { const from = m * 1024 + (c * SIDE + b) * SIDE * 2; bricks.set(l.bricks.subarray(from, from + SIDE * 2), (((o * SIDE + c) * row + v * SIDE + b) * row + u * SIDE) * 2); }
    }
  }
  return { min, size, index, bricks, count };
}

