import * as THREE from "three";
import type { Batch, Kit, MapPlan } from "../world/kit";
import { surfaceOf, type SurfaceId } from "../world/surfaces";

/*
 * What lies under still water, worked out from the walls and the ground when a map is loaded, so nothing has to be stored or drawn by hand.
 * It ends up in one picture of the map from above: how deep the water is, and how far it is to whatever breaks the surface. The second one is cut out of the real triangles at the height of the water, so it runs true along a beach, a hull or the leg of a pier.
 */
export const WET = ["water", "river"] as const;
export const isWet = (id: SurfaceId) => id === "water" || id === "river";
/** Most texels a picture may have, and the finest it gets. */
const TEXELS = 1_000_000, FINEST = 0.125;
/** Metres past which it doesn't matter how far the edge is, how deep water counts as bottomless, and how far past the map's own edge the picture goes. */
const REACH = 1.6, BOTTOMLESS = 8, PAST = 14;
/** What a corner of the water belongs to. A film is a wet floor, and a pool is anything too thin to have been given a bottom. */
const KIND = { unknown: 0, open: 1, film: 2 } as const;

export interface Shore {
  /** red is metres deep, less than 0 on land, and green is metres to the edge */ map: THREE.DataTexture; min: THREE.Vector2; size: THREE.Vector2;
  /** what each corner of the water is: its kind, whether it comes and goes on a beach, and how much wind gets at it */ still: Partial<Record<SurfaceId, Float32Array<ArrayBuffer>>>;
  /** height of the water that has beaches, if there is any */ tide: number | null;
}
/** A shore before it's a picture, in plain numbers that another thread can hand over. */
export interface Survey extends Pick<Shore, "still" | "tide"> { picture: Uint16Array<ArrayBuffer>; W: number; H: number; min: [number, number]; size: [number, number] }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The picture's texels: how many, how big, and where the first one is. */
interface Grid { x0: number; z0: number; step: number; W: number; H: number }
/** A triangle in texels, with the heights of its corners. One is reused for all of them. */
const tri = { ax: 0, az: 0, bx: 0, bz: 0, cx: 0, cz: 0, ya: 0, yb: 0, yc: 0, area: 0 };
const inside = (i: number, j: number) => { const { ax, az, bx, bz, cx, cz, area } = tri, v = ((i - ax) * (cz - az) - (j - az) * (cx - ax)) / area, w = ((bx - ax) * (j - az) - (bz - az) * (i - ax)) / area; return v > -1e-6 && w > -1e-6 && v + w < 1 + 1e-6; };
/** Calls back for every row of texels whose middles are in a triangle, until something returns true. */
function rows(g: Grid, pos: number[], p: number, q: number, r: number, f: (j: number, from: number, to: number) => boolean | void) {
  const { x0, z0, step, W, H } = g, ax = (pos[p]! - x0) / step - 0.5, az = (pos[p + 2]! - z0) / step - 0.5, bx = (pos[q]! - x0) / step - 0.5, bz = (pos[q + 2]! - z0) / step - 0.5, cx = (pos[r]! - x0) / step - 0.5, cz = (pos[r + 2]! - z0) / step - 0.5, area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(area) < 1e-9) return;
  const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-6)), i1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) + 1e-6)), j0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 1e-6)), j1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz) + 1e-6)); if (i0 > i1 || j0 > j1) return;
  tri.ax = ax; tri.az = az; tri.bx = bx; tri.bz = bz; tri.cx = cx; tri.cz = cz; tri.ya = pos[p + 1]!; tri.yb = pos[q + 1]!; tri.yc = pos[r + 1]!; tri.area = area;
  // how fast each corner's share grows along a row. Where it reaches nothing is where the row ends, give or take a texel that is then looked at properly
  const vi = (cz - az) / area, wi = (az - bz) / area, ui = -vi - wi;
  for (let j = j0; j <= j1; j++) {
    const v = (-ax * (cz - az) - (j - az) * (cx - ax)) / area, w = ((bx - ax) * (j - az) + (bz - az) * ax) / area, u = 1 - v - w; let from = i0, to = i1;
    if (vi > 1e-12) from = Math.max(from, Math.floor(-v / vi - 0.01)); else if (vi < -1e-12) to = Math.min(to, Math.ceil(-v / vi + 0.01));
    if (wi > 1e-12) from = Math.max(from, Math.floor(-w / wi - 0.01)); else if (wi < -1e-12) to = Math.min(to, Math.ceil(-w / wi + 0.01));
    if (ui > 1e-12) from = Math.max(from, Math.floor(-u / ui - 0.01)); else if (ui < -1e-12) to = Math.min(to, Math.ceil(-u / ui + 0.01));
    while (from <= to && !inside(from, j)) from++; while (to > from && !inside(to, j)) to--;
    if (from <= to && f(j, from, to)) return;
  }
}

/** Tiles of 8 by 8 texels, to pass over whatever a triangle or an edge can't change. */
const BITS = 3, SIDE = 1 << BITS;
/** `levels` has a bit for each water in a tile (they share after 32), and `worst` is the farthest any wet texel of it still is from an edge, squared. */
interface Tiles { w: number; h: number; levels: Int32Array; worst: Float32Array }

/** Brings every texel of water `l` closer to the edge from u to v, if that is the nearest one yet. */
function near(g: Grid, tiles: Tiles, own: Int16Array, dist: Float32Array, l: number, ux: number, uz: number, vx: number, vz: number) {
  const { x0, z0, step, W, H } = g, { w, h, levels, worst } = tiles, dx = vx - ux, dz = vz - uz, L = dx * dx + dz * dz || 1e-9, size = SIDE * step, bit = 1 << (l & 31), slack = size * Math.SQRT1_2;
  const a0 = Math.max(0, Math.floor((Math.min(ux, vx) - REACH - x0) / size)), a1 = Math.min(w - 1, Math.floor((Math.max(ux, vx) + REACH - x0) / size)), b0 = Math.max(0, Math.floor((Math.min(uz, vz) - REACH - z0) / size)), b1 = Math.min(h - 1, Math.floor((Math.max(uz, vz) + REACH - z0) / size));
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
    const n = b * w + a; if (!(levels[n]! & bit)) continue;
    const mx = x0 + (a + 0.5) * size - ux, mz = z0 + (b + 0.5) * size - uz, m = Math.min(1, Math.max(0, (mx * dx + mz * dz) / L)), qx = mx - m * dx, qz = mz - m * dz, least = Math.sqrt(qx * qx + qz * qz) - slack; if (least > 0 && least * least * 0.9999 > worst[n]!) continue;
    const i0 = a << BITS, i1 = Math.min(W, i0 + SIDE), j0 = b << BITS, j1 = Math.min(H, j0 + SIDE); let far = 0;
    for (let j = j0; j < j1; j++) { const z = z0 + (j + 0.5) * step; for (let i = i0, t = j * W + i0; i < i1; i++, t++) {
      const o = own[t]!; if (o < 0) continue; let e = dist[t]!; if (o === l) { const x = x0 + (i + 0.5) * step, k = Math.min(1, Math.max(0, ((x - ux) * dx + (z - uz) * dz) / L)), ex = x - ux - k * dx, ez = z - uz - k * dz, d = ex * ex + ez * ez; if (d < e) { dist[t] = d; e = dist[t]!; } } if (e > far) far = e;
    } }
    worst[n] = far;
  }
}

const float = new Float32Array(1), bits = new Uint32Array(float.buffer);
/** The same as three's, but quick enough to call a million times. */
const half = (v: number) => { float[0] = v; const b = bits[0]!, m = b & 0x7fffffff; return m < 0x38800000 || m >= 0x47800000 ? THREE.DataUtils.toHalfFloat(v) : ((b >>> 16) & 0x8000) | ((m >>> 13) - 0x1c000); };

/** The water that lies level: four numbers to a triangle, where its corners start in `pos` and which height it is. */
function levelled(b: Batch, key: (y: number) => number) {
  const { idx, pos, nor } = b, out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) { const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, y = pos[p + 1]!; if (nor[p + 1]! > 0.9 && Math.abs(pos[q + 1]! - y) < 0.01 && Math.abs(pos[r + 1]! - y) < 0.01) out.push(p, q, r, key(y)); }
  return out;
}

/** It holds up loading, so everything here is looked at once, in order, and only where there's water. */
export function survey(kit: Pick<Kit, "batches">, bounds: MapPlan["bounds"]): Survey | null {
  const key = (y: number) => Math.round(y * 200), wet = WET.flatMap((id) => { const b = kit.batches.get(id); return b ? [{ id, b, flat: levelled(b, key) }] : []; }), lie = [bounds.min[0] - PAST, bounds.max[0] + PAST, bounds.min[2] - PAST, bounds.max[2] + PAST] as const;
  let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9]; const heights = new Set<number>();
  for (const { b, flat } of wet) for (let i = 0; i < flat.length; i++) { if (i % 4 === 3) { heights.add(flat[i]!); continue; } const x = b.pos[flat[i]!]!, z = b.pos[flat[i]! + 2]!; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  if (!heights.size) return null;
  x0 = Math.max(x0 - 1, lie[0]); x1 = Math.min(x1 + 1, lie[1]); z0 = Math.max(z0 - 1, lie[2]); z1 = Math.min(z1 + 1, lie[3]); if (x1 <= x0 || z1 <= z0) return null;
  const step = Math.max(FINEST, Math.sqrt(((x1 - x0) * (z1 - z0)) / TEXELS)), W = Math.ceil((x1 - x0) / step), H = Math.ceil((z1 - z0) / step), N = W * H, levels = [...heights].sort((a, b) => a - b), Y = levels.map((k) => k / 200), top = Y[Y.length - 1]!, g: Grid = { x0, z0, step, W, H };

  // whose water is where. The highest wins, since what's under it can't be seen
  const who = new Int16Array(N).fill(-1); for (const { b, flat } of wet) for (let n = 0; n < flat.length; n += 4) { const l = levels.indexOf(flat[n + 3]!); rows(g, b.pos, flat[n]!, flat[n + 1]!, flat[n + 2]!, (j, from, to) => { for (let t = j * W + from, e = j * W + to; t <= e; t++) if (who[t]! < l) who[t] = l; }); }
  // each water spreads a little way past its own edge, so its numbers don't stop short there
  const own = Int16Array.from(who), away = new Uint8Array(N), spread = Math.ceil(0.9 / step), side = new Int32Array(4);
  /** Puts a texel's neighbours in `side`, and says how many it has. */
  const beside = (t: number) => { const i = t % W; let n = 0; if (i > 0) side[n++] = t - 1; if (i < W - 1) side[n++] = t + 1; if (t >= W) side[n++] = t - W; if (t < N - W) side[n++] = t + W; return n; };
  let front: number[] = []; for (let j = 0, t = 0; j < H; j++) for (let i = 0; i < W; i++, t++) if (who[t]! >= 0 && ((i > 0 && who[t - 1]! < 0) || (i < W - 1 && who[t + 1]! < 0) || (j > 0 && who[t - W]! < 0) || (j < H - 1 && who[t + W]! < 0))) front.push(t);
  for (let n = 1; n <= spread; n++) { const next: number[] = []; for (const t of front) for (let c = beside(t), l = own[t]!; c-- > 0; ) { const u = side[c]!; if (own[u]! < 0) { own[u] = l; away[u] = n; next.push(u); } } front = next; }

  const w = Math.ceil(W / SIDE), h = Math.ceil(H / SIDE), tiles: Tiles = { w, h, levels: new Int32Array(w * h), worst: new Float32Array(w * h).fill(REACH * REACH) };
  for (let j = 0, t = 0; j < H; j++) for (let i = 0, row = (j >> BITS) * w; i < W; i++, t++) { const l = own[t]!; if (l >= 0) tiles.levels[row + (i >> BITS)]! |= 1 << (l & 31); }
  // most of a map is nowhere near water. Counting the wet tiles up from one corner tells at once whether there are any in a box
  const sum = new Uint32Array((w + 1) * (h + 1)); for (let j = 0; j < h; j++) for (let i = 0, row = 0; i < w; i++) { if (tiles.levels[j * w + i]) row++; sum[(j + 1) * (w + 1) + i + 1] = sum[j * (w + 1) + i + 1]! + row; }
  const size = SIDE * step, at = (v: number, o: number, n: number) => Math.min(n, Math.max(0, Math.floor((v - o) / size))), dry = (xa: number, xb: number, za: number, zb: number) => { const i0 = at(xa, x0, w), i1 = at(xb + size, x0, w), j0 = at(za, z0, h) * (w + 1), j1 = at(zb + size, z0, h) * (w + 1); return sum[j1 + i1]! - sum[j1 + i0]! - sum[j0 + i1]! + sum[j0 + i0]! === 0; };

  const bed = new Float32Array(N).fill(-1e9), dist = new Float32Array(N).fill(REACH * REACH), cut = new Float64Array(6);
  /** The ground and the walls in one batch: what they put under the water, and where they break through it. */
  const lay = ({ idx, pos, nor }: Batch) => {
    for (let i = 0; i < idx.length; i += 3) {
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, ya = pos[p + 1]!, yb = pos[q + 1]!, yc = pos[r + 1]!; if (ya > top && yb > top && yc > top) continue;
      const xa = pos[p]!, xb = pos[q]!, xc = pos[r]!, za = pos[p + 2]!, zb = pos[q + 2]!, zc = pos[r + 2]!; if (dry(Math.min(xa, xb, xc) - REACH, Math.max(xa, xb, xc) + REACH, Math.min(za, zb, zc) - REACH, Math.max(za, zb, zc) + REACH)) continue;
      const lo = Math.min(ya, yb, yc), hi = Math.max(ya, yb, yc);
      if (nor[p + 1]! > 0.05) rows(g, pos, p, q, r, (j, from, to) => { const { ax, az, bx, bz, cx, cz, area } = tri; for (let i = from, t = j * W + from; i <= to; i++, t++) { const l = own[t]!; if (l < 0) continue; const v = ((i - ax) * (cz - az) - (j - az) * (cx - ax)) / area, w = ((bx - ax) * (j - az) - (bz - az) * (i - ax)) / area, y = ya + v * (yb - ya) + w * (yc - ya), over = Y[l]!; if (y <= over + 0.005 || lo < over) bed[t] = Math.max(bed[t]!, Math.min(y, over + 0.5)); } });
      if (hi - lo > 0.002) for (let l = 0; l < Y.length; l++) {
        const y = Y[l]!; if (y <= lo || y >= hi) continue; let n = 0;
        for (let c = 0; c < 3; c++) { const u = c === 0 ? p : c === 1 ? q : r, v = c === 0 ? q : c === 1 ? r : p, a = pos[u + 1]! - y, b = pos[v + 1]! - y; if (a * b < 0) { const k = a / (a - b); cut[n++] = pos[u]! + k * (pos[v]! - pos[u]!); cut[n++] = pos[u + 2]! + k * (pos[v + 2]! - pos[u + 2]!); } }
        if (n >= 4) near(g, tiles, own, dist, l, cut[0]!, cut[1]!, cut[2]!, cut[3]!);
      }
    }
  };
  for (const [id, b] of kit.batches) { const s = surfaceOf(id); if (!isWet(id) && id !== "falls" && id !== "sea" && !s.leaf && !("decal" in s && s.decal)) lay(b); }
  for (let t = 0; t < N; t++) dist[t] = Math.sqrt(dist[t]!);

  // one body of water at a time. Each row is cut into runs of one water, and runs that touch belong together. The first run of a body stands for it
  const runs: number[] = [], first: number[] = [], root = (n: number) => { while (first[n] !== n) n = first[n] = first[first[n]!]!; return n; };
  for (let j = 0, above = 0; j < H; j++) {
    const row = first.length, end = (j + 1) * W;
    for (let t = j * W; t < end; ) {
      const l = who[t]!; let e = t + 1; while (e < end && who[e] === l) e++;
      if (l >= 0) { let me = first.length; runs.push(t, e); first.push(me); while (above < row && runs[above * 2 + 1]! + W <= t) above++; for (let a = above; a < row && runs[a * 2]! + W < e; a++) if (who[runs[a * 2]!] === l) { const o = root(a); me = root(me); if (o < me) first[me] = o; else first[o] = me; } }
      t = e;
    }
    above = row;
  }
  const body = new Int32Array(N).fill(-1), parts: number[][] = []; for (let n = 0; n < first.length; n++) { const o = root(n), me = o === n ? parts.push([]) - 1 : body[runs[o * 2]!]!; parts[me]!.push(n); body.fill(me, runs[n * 2]!, runs[n * 2 + 1]!); }

  // how big each is, and whether it has a bottom of its own
  const bodies: { kind: number; sway: number; wind: number; y: number }[] = []; let widest = 0, tide: number | null = null, met: Int32Array | undefined, edges: Float32Array | undefined;
  parts.forEach((mine, me) => {
    const y = Y[who[runs[mine[0]! * 2]!]!]!; let count = 0, thin = 0, seen = 0, slope = 0; for (const n of mine) { const e = runs[n * 2 + 1]!; count += e - runs[n * 2]!; for (let t = runs[n * 2]!; t < e; t++) { const d = y - bed[t]!; if (d > 0) { seen++; if (d < 0.12) thin++; } if (d > 0.02 && d < 0.4 && dist[t]! < REACH) slope++; } }
    const area = count * step * step, sway = area > 3000 && slope * step * step > 40 ? 1 : 0; let kind: number = KIND.open;
    if (seen && thin > seen * 0.9) {
      met ??= new Int32Array(N).fill(-1); edges ??= new Float32Array(N).fill(REACH);
      const rimmed: number[] = []; let kerbed = 0; for (const n of mine) for (let t = runs[n * 2]!, e = runs[n * 2 + 1]!; t < e; t++) for (let c = beside(t); c-- > 0; ) if (body[side[c]!] !== me) { rimmed.push(t); if (dist[t]! < step * 1.5 + 0.12) kerbed++; break; }
      // a floor that carries on past the edge at the same height has only got wet. Anything else is a basin nobody could see the bottom of
      let floor = 0, ring = 0, edge = rimmed; for (let n = 0; n < spread; n++) { const next: number[] = []; for (const t of edge) for (let c = beside(t); c-- > 0; ) { const u = side[c]!; if (who[u]! < 0 && met[u] !== me) { met[u] = me; next.push(u); if (away[u]! * step > 0.5) { ring++; if (Math.abs(y - bed[u]!) < 0.08) floor++; } } } edge = next; }
      // and so is one with stones or a kerb most of the way round
      kind = ring && floor > ring * 0.2 && kerbed < rimmed.length * 0.6 ? KIND.film : KIND.open;
      if (kind === KIND.film) for (let rim = rimmed, d = step / 2; rim.length && d < REACH; d += step) { const next: number[] = []; for (const t of rim) if (edges[t]! > d) { edges[t] = d; for (let c = beside(t); c-- > 0; ) { const u = side[c]!; if (body[u] === me && edges[u]! > d + step) next.push(u); } } rim = next; }
      for (const n of mine) for (let t = runs[n * 2]!, e = runs[n * 2 + 1]!; t < e; t++) if (kind === KIND.film) dist[t] = Math.min(dist[t]!, edges[t]!); else bed[t] = y - 0.55;
    }
    if (sway && area > widest) { widest = area; tide = y; }
    bodies.push({ kind, sway, wind: Math.min(1, 0.22 + 0.16 * Math.log10(Math.max(1, area))), y });
  });

  const out = new Uint16Array(N * 2), clipped = [x0 <= lie[0] + 0.01, x1 >= lie[1] - 0.01, z0 <= lie[2] + 0.01, z1 >= lie[3] - 0.01], deep = half(BOTTOMLESS), open = half(REACH);
  for (let j = 0, t = 0; j < H; j++) {
    const ends = Math.min(clipped[2] ? j * step : 99, clipped[3] ? (H - 1) * step - j * step : 99);
    for (let i = 0; i < W; i++, t++) {
      const l = own[t]!; if (l < 0) { out[t * 2] = deep; out[t * 2 + 1] = open; continue; } let d = Math.min(BOTTOMLESS, Y[l]! - bed[t]!), e = d < 0 ? -dist[t]! : dist[t]!;
      // where the water runs on past the picture, it's deep by the time it gets there
      const rim = Math.min(ends, clipped[0] ? i * step : 99, clipped[1] ? (W - 1) * step - i * step : 99); if (rim < PAST) { const k = 1 - smooth(0, PAST, rim); d += (BOTTOMLESS - d) * k; e += (REACH - e) * k; }
      out[t * 2] = half(d); out[t * 2 + 1] = half(e);
    }
  }
  const still: Shore["still"] = {}, big = bodies.reduce((a, b) => (b.wind > a.wind ? b : a));
  for (const { id, b, flat } of wet) {
    const a = new Float32Array(b.pos.length); for (let n = 0; n < flat.length; n += 4) {
      // a body is found by any texel of it this triangle covers. One too small or too far out to cover any is part of the biggest at its height
      const l = levels.indexOf(flat[n + 3]!); let me: (typeof bodies)[number] | undefined, hidden = false; rows(g, b.pos, flat[n]!, flat[n + 1]!, flat[n + 2]!, (j, from, to) => { for (let t = j * W + from, e = j * W + to; t <= e; t++) if (who[t] === l) { me = bodies[body[t]!]; return true; } hidden = true; }); me ??= hidden ? undefined : bodies.filter((o) => o.y === Y[l]).sort((m, n) => n.wind - m.wind)[0] ?? { ...big, sway: 0 };
      if (me) for (let c = 0; c < 3; c++) { const o = flat[n + c]!; a[o] = me.kind; a[o + 1] = me.sway; a[o + 2] = me.wind; }
    }
    still[id] = a;
  }
  return { picture: out, W, H, min: [x0, z0], size: [W * step, H * step], still, tide };
}
/** Puts what `survey` found into a picture the water can read. */
export function shoreOf({ picture, W, H, min, size, still, tide }: Survey): Shore {
  const map = new THREE.DataTexture(picture, W, H, THREE.RGFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { map, min: new THREE.Vector2(...min), size: new THREE.Vector2(...size), still, tide };
}
