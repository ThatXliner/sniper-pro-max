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
  /** what each corner of the water is: its kind, whether it comes and goes on a beach, and how much wind gets at it */ still: Partial<Record<SurfaceId, Float32Array>>;
  /** height of the water that has beaches, if there is any */ tide: number | null;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Every triangle that faces up and lies level: where its corners start in `pos`, and its height. */
function* level(b: Batch) {
  for (let i = 0; i < b.idx.length; i += 3) { const p = b.idx[i]! * 3, q = b.idx[i + 1]! * 3, r = b.idx[i + 2]! * 3, y = b.pos[p + 1]!; if (b.nor[p + 1]! > 0.9 && Math.abs(b.pos[q + 1]! - y) < 0.01 && Math.abs(b.pos[r + 1]! - y) < 0.01) yield [p, q, r, y] as const; }
}

export function shoreOf(kit: Kit, bounds: MapPlan["bounds"]): Shore | null {
  const wet = WET.flatMap((id) => { const b = kit.batches.get(id); return b ? [{ id, b }] : []; }), lie = [bounds.min[0] - PAST, bounds.max[0] + PAST, bounds.min[2] - PAST, bounds.max[2] + PAST] as const;
  let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9]; const heights = new Set<number>(), key = (y: number) => Math.round(y * 200);
  for (const { b } of wet) for (const [p, q, r, y] of level(b)) { heights.add(key(y)); for (const o of [p, q, r]) { x0 = Math.min(x0, b.pos[o]!); x1 = Math.max(x1, b.pos[o]!); z0 = Math.min(z0, b.pos[o + 2]!); z1 = Math.max(z1, b.pos[o + 2]!); } }
  if (!heights.size) return null;
  x0 = Math.max(x0 - 1, lie[0]); x1 = Math.min(x1 + 1, lie[1]); z0 = Math.max(z0 - 1, lie[2]); z1 = Math.min(z1 + 1, lie[3]); if (x1 <= x0 || z1 <= z0) return null;
  const step = Math.max(FINEST, Math.sqrt(((x1 - x0) * (z1 - z0)) / TEXELS)), W = Math.ceil((x1 - x0) / step), H = Math.ceil((z1 - z0) / step), N = W * H, levels = [...heights].sort((a, b) => a - b), Y = levels.map((k) => k / 200);

  /** Calls back for every texel whose middle is in a triangle, with its height there. */
  const fill = (pos: number[], p: number, q: number, r: number, f: (t: number, y: number) => void) => {
    const ax = (pos[p]! - x0) / step - 0.5, az = (pos[p + 2]! - z0) / step - 0.5, bx = (pos[q]! - x0) / step - 0.5, bz = (pos[q + 2]! - z0) / step - 0.5, cx = (pos[r]! - x0) / step - 0.5, cz = (pos[r + 2]! - z0) / step - 0.5, area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(area) < 1e-9) return;
    const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-6)), i1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) + 1e-6)), j0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 1e-6)), j1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz) + 1e-6)), ya = pos[p + 1]!, yb = pos[q + 1]!, yc = pos[r + 1]!;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = ((i - ax) * (cz - az) - (j - az) * (cx - ax)) / area, w = ((bx - ax) * (j - az) - (bz - az) * (i - ax)) / area; if (v > -1e-6 && w > -1e-6 && v + w < 1 + 1e-6) f(j * W + i, ya + v * (yb - ya) + w * (yc - ya)); }
  };

  // whose water is where. The highest wins, since what's under it can't be seen
  const who = new Int16Array(N).fill(-1); for (const { b } of wet) for (const [p, q, r, y] of level(b)) { const l = levels.indexOf(key(y)); fill(b.pos, p, q, r, (t) => { if (who[t]! < l) who[t] = l; }); }
  // each water spreads a little way past its own edge, so its numbers don't stop short there
  const own = Int16Array.from(who), spread = Math.ceil(0.9 / step); let front: number[] = []; for (let t = 0; t < N; t++) if (who[t]! >= 0) front.push(t);
  const beside = (t: number, f: (u: number) => void) => { const i = t % W; if (i > 0) f(t - 1); if (i < W - 1) f(t + 1); if (t >= W) f(t - W); if (t < N - W) f(t + W); };
  const away = new Uint8Array(N); for (let n = 1; n <= spread; n++) { const next: number[] = []; for (const t of front) beside(t, (u) => { if (own[u]! < 0) { own[u] = own[t]!; away[u] = n; next.push(u); } }); front = next; }

  // most of a map is nowhere near water. Counting the wet texels up from one corner tells at once whether there are any in a box
  const sum = new Uint32Array((W + 1) * (H + 1)); for (let j = 0; j < H; j++) for (let i = 0, row = 0; i < W; i++) { if (own[j * W + i]! >= 0) row++; sum[(j + 1) * (W + 1) + i + 1] = sum[j * (W + 1) + i + 1]! + row; }
  const dry = (xa: number, xb: number, za: number, zb: number) => { const at = (v: number, o: number, n: number) => Math.min(n, Math.max(0, Math.floor((v - o) / step))), i0 = at(xa, x0, W), i1 = at(xb + step, x0, W), j0 = at(za, z0, H) * (W + 1), j1 = at(zb + step, z0, H) * (W + 1); return sum[j1 + i1]! - sum[j1 + i0]! - sum[j0 + i1]! + sum[j0 + i0]! === 0; };

  const bed = new Float32Array(N).fill(-1e9), dist = new Float32Array(N).fill(REACH * REACH);
  for (const [id, b] of kit.batches) {
    const s = surfaceOf(id); if (isWet(id) || id === "falls" || id === "sea" || s.leaf || ("decal" in s && s.decal)) continue; const { pos } = b;
    for (let i = 0; i < b.idx.length; i += 3) {
      const p = b.idx[i]! * 3, q = b.idx[i + 1]! * 3, r = b.idx[i + 2]! * 3, xa = pos[p]!, xb = pos[q]!, xc = pos[r]!, za = pos[p + 2]!, zb = pos[q + 2]!, zc = pos[r + 2]!;
      const ya = pos[p + 1]!, yb = pos[q + 1]!, yc = pos[r + 1]!, lo = Math.min(ya, yb, yc), hi = Math.max(ya, yb, yc); if (lo > Y[Y.length - 1]! || dry(Math.min(xa, xb, xc) - REACH, Math.max(xa, xb, xc) + REACH, Math.min(za, zb, zc) - REACH, Math.max(za, zb, zc) + REACH)) continue;
      if (b.nor[p + 1]! > 0.05) fill(pos, p, q, r, (t, y) => { const l = own[t]!; if (l < 0) return; const top = Y[l]!; if (y <= top + 0.005 || lo < top) bed[t] = Math.max(bed[t]!, Math.min(y, top + 0.5)); });
      if (hi - lo > 0.002) for (let l = 0; l < Y.length; l++) {
        const y = Y[l]!; if (y <= lo || y >= hi) continue; const cut: number[] = []; for (const [u, v] of [[p, q], [q, r], [r, p]] as const) { const m = pos[u + 1]! - y, n = pos[v + 1]! - y; if (m * n < 0) { const k = m / (m - n); cut.push(pos[u]! + k * (pos[v]! - pos[u]!), pos[u + 2]! + k * (pos[v + 2]! - pos[u + 2]!)); } } if (cut.length < 4) continue;
        const [ux, uz, vx, vz] = cut as [number, number, number, number], dx = vx - ux, dz = vz - uz, L = dx * dx + dz * dz || 1e-9, i0 = Math.max(0, Math.floor((Math.min(ux, vx) - REACH - x0) / step)), i1 = Math.min(W - 1, Math.ceil((Math.max(ux, vx) + REACH - x0) / step)), j0 = Math.max(0, Math.floor((Math.min(uz, vz) - REACH - z0) / step)), j1 = Math.min(H - 1, Math.ceil((Math.max(uz, vz) + REACH - z0) / step));
        for (let j = j0; j <= j1; j++) { const z = z0 + (j + 0.5) * step; for (let i2 = i0; i2 <= i1; i2++) { const t = j * W + i2; if (own[t] !== l) continue; const x = x0 + (i2 + 0.5) * step, k = Math.min(1, Math.max(0, ((x - ux) * dx + (z - uz) * dz) / L)), ex = x - ux - k * dx, ez = z - uz - k * dz, d = ex * ex + ez * ez; if (d < dist[t]!) dist[t] = d; } }
      }
    }
  }

  for (let t = 0; t < N; t++) dist[t] = Math.sqrt(dist[t]!);

  // one body of water at a time: how big it is, and whether it has a bottom of its own
  const body = new Int32Array(N).fill(-1), bodies: { kind: number; sway: number; wind: number; y: number }[] = []; let widest = 0, tide: number | null = null;
  for (let s = 0; s < N; s++) {
    if (who[s]! < 0 || body[s]! >= 0) continue; const me = bodies.length, l = who[s]!, y = Y[l]!, all = [s]; body[s] = me; for (let n = 0; n < all.length; n++) beside(all[n]!, (u) => { if (who[u] === l && body[u]! < 0) { body[u] = me; all.push(u); } });
    let thin = 0, seen = 0, slope = 0; for (const t of all) { const d = y - bed[t]!; if (d > 0) { seen++; if (d < 0.12) thin++; } if (d > 0.02 && d < 0.4 && dist[t]! < REACH) slope++; }
    const area = all.length * step * step, sway = area > 3000 && slope * step * step > 40 ? 1 : 0; let kind: number = KIND.open;
    if (seen && thin > seen * 0.9) {
      // a floor that carries on past the edge at the same height has only got wet. Anything else is a basin nobody could see the bottom of
      let floor = 0, ring = 0; const past = new Set<number>(); let edge = all; for (let n = 0; n < spread; n++) { const next: number[] = []; for (const t of edge) beside(t, (u) => { if (who[u]! < 0 && !past.has(u)) { past.add(u); next.push(u); } }); edge = next; }
      for (const t of past) if (away[t]! * step > 0.5) { ring++; if (Math.abs(y - bed[t]!) < 0.08) floor++; }
      // and so is one with stones or a kerb most of the way round
      const rimmed = all.filter((t) => { let out = false; beside(t, (u) => { if (body[u] !== me) out = true; }); return out; }), kerbed = rimmed.filter((t) => dist[t]! < step * 1.5 + 0.12).length; kind = ring && floor > ring * 0.2 && kerbed < rimmed.length * 0.6 ? KIND.film : KIND.open; const edges = new Float32Array(all.length).fill(REACH), at = new Map(all.map((t, n) => [t, n])); let rim = rimmed; for (let d = step / 2; rim.length && d < REACH; d += step) { const next: number[] = []; for (const t of rim) { const n = at.get(t)!; if (edges[n]! > d) { edges[n] = d; beside(t, (u) => { const m = at.get(u); if (m !== undefined && edges[m]! > d + step) next.push(u); }); } } rim = next; }
      all.forEach((t, n) => { if (kind === KIND.film) dist[t] = Math.min(dist[t]!, edges[n]!); else bed[t] = y - 0.55; });
    }
    if (sway && area > widest) { widest = area; tide = y; }
    bodies.push({ kind, sway, wind: Math.min(1, 0.22 + 0.16 * Math.log10(Math.max(1, area))), y });
  }

  const out = new Uint16Array(N * 2), half = THREE.DataUtils.toHalfFloat, clipped = [x0 <= lie[0] + 0.01, x1 >= lie[1] - 0.01, z0 <= lie[2] + 0.01, z1 >= lie[3] - 0.01];
  for (let t = 0; t < N; t++) {
    let d = BOTTOMLESS, e = REACH; if (own[t]! >= 0) { d = Math.min(BOTTOMLESS, Y[own[t]!]! - bed[t]!); e = d < 0 ? -dist[t]! : dist[t]!; }
    // where the water runs on past the picture, it's deep by the time it gets there
    const i = (t % W) * step, j = Math.floor(t / W) * step, rim = Math.min(clipped[0] ? i : 99, clipped[1] ? (W - 1) * step - i : 99, clipped[2] ? j : 99, clipped[3] ? (H - 1) * step - j : 99), k = 1 - smooth(0, PAST, rim); d += (BOTTOMLESS - d) * k; e += (REACH - e) * k;
    out[t * 2] = half(d); out[t * 2 + 1] = half(e);
  }
  const map = new THREE.DataTexture(out, W, H, THREE.RGFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;

  const still: Shore["still"] = {}, big = bodies.reduce((a, b) => (b.wind > a.wind ? b : a));
  for (const { id, b } of wet) {
    const a = new Float32Array(b.pos.length); for (const [p, q, r, y] of level(b)) {
      // a body is found by any texel of it this triangle covers. One too small or too far out to cover any is part of the biggest at its height
      const l = levels.indexOf(key(y)); let me: (typeof bodies)[number] | undefined, hidden = false; fill(b.pos, p, q, r, (t) => { if (who[t] === l) me ??= bodies[body[t]!]; else hidden = true; }); me ??= hidden ? undefined : bodies.filter((o) => o.y === Y[l]).sort((m, n) => n.wind - m.wind)[0] ?? { ...big, sway: 0 };
      if (me) for (const o of [p, q, r]) a.set([me.kind, me.sway, me.wind], o);
    }
    still[id] = a;
  }
  return { map, min: new THREE.Vector2(x0, z0), size: new THREE.Vector2(W * step, H * step), still, tide };
}
