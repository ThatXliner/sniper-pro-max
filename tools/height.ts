/** Puts how high each spot of a scan stands into the blue of its `arm` picture, where metal would go, for src/engine/relief.ts to sink cracks and joints by. */
import sharp from "sharp";
import { LEVEL, SURFACES } from "../src/world/surfaces";

const N = 1024, at = (i: number) => ((i % N) + N) % N;
/**
 * Scans of ground that was rolled flat before it was photographed, which years of frost and lorries would have lifted along its cracks. `rise` is the most it lifts, in metres, and `reach` how far from the crack it takes to come down again.
 * A road breaks into plates, so one side of a crack stands over the other; `plates` says where across the scan its long cracks start. Dried mud curls up on both.
 */
const LIFTED: Partial<Record<keyof typeof SURFACES, { rise: number; reach: number; plates?: number[] }>> = { asphalt: { rise: 0.02, reach: 0.45, plates: [0.125, 0.63, 0.765] }, cracked: { rise: 0.012, reach: 0.07 } };

/** Three box blurs, across and down, wrapping round as the scan does. */
function soften(h: Float32Array, r: number) {
  const half = Math.max(1, Math.round(r)), w = half * 2 + 1; let from = h;
  for (let pass = 0; pass < 3; pass++) for (const [step, line] of [[1, N], [N, 1]] as const) {
    const to = new Float32Array(h.length);
    for (let l = 0; l < N; l++) { const o = l * line, get = (i: number) => from[o + at(i) * step]!; let sum = 0; for (let i = -half; i <= half; i++) sum += get(i); for (let i = 0; i < N; i++) { to[o + i * step] = sum / w; sum += get(i + half + 1) - get(i - half); } }
    from = to;
  }
  return from;
}
/** Where the long cracks are, from 0 to 1, leaving out the pits between stones. */
export function cracks(h: Float32Array) {
  const broad = soften(h, 9), pit = h.map((v, i) => Math.min(1, Math.max(0, (broad[i]! - v - 0.1) / 0.12))), thick = soften(pit, 5);
  return pit.map((v, i) => v * Math.min(1, Math.max(0, (thick[i]! - 0.16) / 0.14)));
}
/** Follows a crack from the top of the scan to the bottom, where it has to come out as it went in: the lowest way through that never steps aside by more than two. */
function follow(h: Float32Array, start: number) {
  const low = soften(h, 1), from = Math.round(start * N), W = 90, wide = W * 2 + 1, cost = Array.from({ length: N }, () => new Float32Array(wide)), back = Array.from({ length: N }, () => new Int16Array(wide));
  let top = 0; for (let i = -40; i <= 40; i++) if (low[at(from + i)]! < low[at(from + top)]!) top = i;
  cost[0]!.fill(1e9); cost[0]![W + top] = 0;
  for (let y = 1; y < N; y++) for (let i = 0; i < wide; i++) { let best = 1e9, k = i; for (let d = -2; d <= 2; d++) { const c = (cost[y - 1]![i + d] ?? 1e9) + Math.abs(d) * 0.02; if (c < best) { best = c; k = i + d; } } cost[y]![i] = best + low[y * N + at(from + i - W)]!; back[y]![i] = k; }
  const path = new Int32Array(N); for (let y = N - 1, i = W + top; y >= 0; y--) { path[y] = at(from + i - W); i = back[y]![i]!; } return path;
}
/** How far a scan lifts along its cracks, as a share of `rise`. */
function lifted(h: Float32Array, reach: number, plates?: number[]) {
  const out = new Float32Array(h.length), broad = soften(h, 9), wave = (y: number, seed: number) => Math.sin((y / N) * 6.2832 + seed) * 0.7 + Math.sin((y / N) * 18.85 + seed * 2.7) * 0.5;
  if (plates) for (const start of plates) {
    const path = follow(h, start), gone = Array.from(path, (x, y) => broad[y * N + x]! - h[y * N + x]!), open = (y: number) => { let sum = 0; for (let i = -50; i <= 50; i++) sum += gone[at(y + i)]!; return Math.min(1, Math.max(0, sum / 101 / 0.16)); };
    // it comes and goes along the crack, and which side is up does too
    for (let y = 0; y < N; y++) { const o = open(y); for (const side of [1, -1]) { const much = o * Math.min(1, Math.max(0, 0.35 + wave(y, start * 40) * side)); for (let i = 2; i < reach; i++) { const p = y * N + at(path[y]! + i * side); out[p] = Math.max(out[p]!, (1 - i / reach) ** 2 * much); } } }
    // which leaves the crack itself, with one wall taller than the other
  } else { const near = soften(cracks(h), reach / 2.2); let most = 0; for (const v of near) most = Math.max(most, v); for (let i = 0; i < out.length; i++) out[i] = Math.min(1, (near[i]! / most) * 1.6); }
  return soften(out, 2);
}

/**
 * @returns how high the scan is, from 0 for the deepest to 1, with its commonest height at LEVEL. Slopes wider than a sixth of the scan are taken out: they'd use up the depth that belongs to the cracks.
 * `lift` is what LIFTED added to it, in metres, which the normals don't know about yet.
 */
export async function heights(name: string, displacement: string) {
  const { data } = await sharp(displacement).resize(N, N).toColourspace("grey16").extractChannel(0).raw({ depth: "ushort" }).toBuffer({ resolveWithObject: true });
  const h = Float32Array.from(new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2)), how = LIFTED[name as keyof typeof LIFTED], broad = soften(h, how?.plates ? N / 40 : N / 12), sum = h.reduce((a, b) => a + b, 0) / h.length;
  for (let i = 0; i < h.length; i++) h[i] = h[i]! - broad[i]! + sum;
  const sorted = Float32Array.from(h).sort(), share = (q: number) => sorted[Math.floor(q * (sorted.length - 1))]!, mid = share(0.5), s = SURFACES[name as keyof typeof SURFACES] as { deep?: number; tile: number } | undefined;
  // what lifts needs room above, so the rest has less
  const k = (how ? 1 - how.rise / s!.deep! : 1) / Math.max((mid - share(0.002)) / LEVEL, (share(0.998) - mid) / (1 - LEVEL), 1e-6), flat = h.map((v) => LEVEL + (v - mid) * k); if (!how) return { h: flat.map((v) => Math.min(1, Math.max(0, v))), lift: null };
  const lift = lifted(flat, (how.reach / s!.tile) * N, how.plates).map((v) => v * how.rise); return { h: flat.map((v, i) => Math.min(1, Math.max(0, v + lift[i]! / s!.deep!))), lift };
}

/** @returns a ready `arm` picture and, when the scan was lifted, a `nor` one that slopes the same way. */
export async function withHeight(name: string, arm: string, nor: string, displacement: string) {
  const raw = async (f: string) => (await sharp(f).resize(N, N).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data, a = await raw(arm), { h, lift } = await heights(name, displacement), picture = (d: Buffer) => sharp(d, { raw: { width: N, height: N, channels: 3 } });
  for (let i = 0; i < h.length; i++) a[i * 3 + 2] = Math.round(h[i]! * 255);
  // the picture keeps its colours at half the sharpness, so they need more room than colours would
  const packed = picture(a).webp({ quality: 80, smartSubsample: true }); if (!lift) return { arm: packed, nor: null };
  const n = await raw(nor), each = (SURFACES[name as keyof typeof SURFACES].tile / N) * 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = (y * N + x) * 3, v = [n[p]! / 127.5 - 1, n[p + 1]! / 127.5 - 1, Math.max(0.05, n[p + 2]! / 127.5 - 1)] as const;
    const e = v[0] / v[2] - (lift[y * N + at(x + 1)]! - lift[y * N + at(x - 1)]!) / each, u = v[1] / v[2] + (lift[at(y + 1) * N + x]! - lift[at(y - 1) * N + x]!) / each, l = 127.5 / Math.hypot(e, u, 1);
    n[p] = Math.round(127.5 + e * l); n[p + 1] = Math.round(127.5 + u * l); n[p + 2] = Math.round(127.5 + l);
  }
  return { arm: packed, nor: picture(n).webp({ quality: 86 }) };
}
