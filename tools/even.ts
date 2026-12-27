/**
 * Evens out the light and dark patches in the scans that big walls and floors are made of: `bun tools/even.ts`. Laid side by side, a scan's patches line up into stripes across a whole wall.
 * Only what's broader than an eighth of the scan goes. Every joint, board and stone stays where it was, and so does the scan's average, which the baked light was worked out with.
 * It starts from the raw scan each time, so running it again changes nothing. `fetch-assets.ts` does the same to a scan it packs.
 */
import { join } from "node:path";
import sharp from "sharp";

/** Not here: anything whose patches are the point of it, as in moss, rust, veins and flaking plaster, and rock that one scan covers a whole mountain with. */
export const EVEN = new Set(["gravel", "cobble", "blocks", "oldBrick", "tanBrick", "woodLight", "wood", "asphalt", "sandstone", "rubbleWall", "castle", "shipPaint", "parquet", "floorTile", "tread", "slate", "roof", "siding", "rosePlaster", "ochre", "terracotta", "plating"]);
const N = 1024, CELLS = 8, SIZE = N / CELLS, light = Float32Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2);

/** @param grey for a scan that's stored without its colour */
export async function even(raw: string, grey = false) {
  const px = await sharp(raw).resize(N, N).modulate({ saturation: grey ? 0 : 1 }).removeAlpha().raw().toBuffer(), low = new Float32Array(CELLS * CELLS * 3), mean = [0, 0, 0], out = Buffer.alloc(px.length);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 3; c++, i++) { const v = light[px[i]!]!; low[(Math.floor(y / SIZE) * CELLS + Math.floor(x / SIZE)) * 3 + c]! += v / (SIZE * SIZE); mean[c]! += v / (N * N); }
  const ease = (t: number) => t * t * (3 - 2 * t), at = (a: number, b: number, c: number) => low[(((b + CELLS) % CELLS) * CELLS + ((a + CELLS) % CELLS)) * 3 + c]!;
  // it joins up with itself on every side, so the patches are read round the edges too
  const flat = new Float32Array(px.length), sum = [0, 0, 0];
  for (let y = 0, i = 0; y < N; y++) { const v = (y + 0.5) / SIZE - 0.5, b = Math.floor(v), t = ease(v - b); for (let x = 0; x < N; x++) { const u = (x + 0.5) / SIZE - 0.5, a = Math.floor(u), s = ease(u - a); for (let c = 0; c < 3; c++, i++) { const patch = (at(a, b, c) * (1 - s) + at(a + 1, b, c) * s) * (1 - t) + (at(a, b + 1, c) * (1 - s) + at(a + 1, b + 1, c) * s) * t; flat[i] = light[px[i]!]! * Math.min(1.8, Math.max(0.55, mean[c]! / Math.max(patch, 1e-4))); sum[c]! += flat[i]! / (N * N); } } }
  for (let i = 0; i < flat.length; i++) out[i] = Math.min(255, Math.round((flat[i]! * mean[i % 3]! / Math.max(sum[i % 3]!, 1e-6)) ** (1 / 2.2) * 255));
  return sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 78 });
}
if (import.meta.main) { const { SURFACES, GREY } = await import("./scans"), raw = process.env.RAW ?? "assets-src/polyhaven"; for (const n of EVEN) await (await even(join(raw, SURFACES[n]!, "diff.jpg"), GREY.has(n))).toFile(`public/tex/${n}_diff.webp`); }
