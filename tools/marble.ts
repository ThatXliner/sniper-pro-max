/** Draws the sawn-marble surface, because no scan shows clean quarry-cut stone: grey veins, clouding and the faint ridges a wire saw leaves. Returns its mean colour for albedo.json. */
import sharp from "sharp";

const N = 1024;
const hash = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Gradient noise that repeats every `p` cells, so the tile has no seam. */
function noise(u: number, v: number, p: number, s: number, q = p) {
  const x = u * p, y = v * q, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const g = (i: number, j: number) => { const a = hash((((xi + i) % p) + p) % p, (((yi + j) % q) + q) % q, s) * Math.PI * 2; return Math.cos(a) * (fx - i) + Math.sin(a) * (fy - j); };
  const a = g(0, 0) + (g(1, 0) - g(0, 0)) * f(fx), b = g(0, 1) + (g(1, 1) - g(0, 1)) * f(fx);
  return (a + (b - a) * f(fy)) * 1.4;
}
const fbm = (u: number, v: number, p: number, s: number, oct = 5, q = p) => { let a = 0.5, t = 0; for (let o = 0; o < oct; o++) { t += a * noise(u, v, p << o, s + o, q << o); a *= 0.5; } return t; };

export async function marble(): Promise<[number, number, number]> {
  const diff = Buffer.alloc(N * N * 3), nor = Buffer.alloc(N * N * 3), arm = Buffer.alloc(N * N * 3), h = new Float32Array(N * N), mean = [0, 0, 0];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x;
    const wx = fbm(u, v, 3, 11) * 0.26, wy = fbm(u, v, 3, 23) * 0.26;
    // two families of veins: a few broad smoky ones, many hairlines. The whole-number shear lays them diagonally and still tiles
    const d = u + v, broad = Math.max(0, 1 - Math.abs(fbm(d + wx * 0.7, v + wy * 0.5, 1, 41, 5, 4)) * 13) ** 1.5 * Math.max(0, 0.5 + fbm(u, v, 4, 77) * 1.8);
    const hair = Math.max(0, 1 - Math.abs(fbm(d + wy * 0.8, v + wx * 0.8, 2, 59, 4, 7)) * 40) * Math.max(0, 0.35 + fbm(u, v, 5, 91) * 2);
    const cloud = fbm(u + wx * 0.5, v, 2, 5), fine = noise(u, v, 256, 7) * 0.5 + noise(u, v, 90, 8) * 0.5, rust = Math.max(0, fbm(u, v, 3, 131) - 0.2) * 1.4;
    const bow = v + Math.sin(u * Math.PI * 2) * 0.012, saw = noise(0.37, bow, 1, 201, 110) * 0.6 + noise(0.71, bow, 1, 203, 230) * 0.4;
    const l = 0.865 + cloud * 0.1 + fine * 0.022 + saw * 0.018 - broad * 0.26 - hair * 0.2;
    const c = [l + rust * 0.02, l - rust * 0.035 + broad * 0.012, l + 0.006 - rust * 0.12 + broad * 0.034];
    c.forEach((q, k) => { const b = Math.max(0, Math.min(1, q)); diff[i * 3 + k] = Math.round(b * 255); mean[k]! += b / (N * N); });
    h[i] = saw * 0.9 + fine * 0.35 - broad * 0.3 - hair * 0.8;
    arm[i * 3] = 255; arm[i * 3 + 1] = Math.round(255 * Math.max(0.3, Math.min(0.95, 0.62 + fine * 0.12 + saw * 0.1 + cloud * 0.2))); arm[i * 3 + 2] = 0;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const at = (a: number, b: number) => h[((b + N) % N) * N + ((a + N) % N)]!, dx = (at(x - 1, y) - at(x + 1, y)) * 0.32, dy = (at(x, y + 1) - at(x, y - 1)) * 0.32, L = Math.hypot(dx, dy, 1), i = (y * N + x) * 3;
    nor[i] = Math.round((dx / L * 0.5 + 0.5) * 255); nor[i + 1] = Math.round((dy / L * 0.5 + 0.5) * 255); nor[i + 2] = Math.round((1 / L * 0.5 + 0.5) * 255);
  }
  const save = (b: Buffer, kind: string, quality: number) => sharp(b, { raw: { width: N, height: N, channels: 3 } }).webp({ quality }).toFile(`public/tex/marble_${kind}.webp`);
  await Promise.all([save(diff, "diff", 84), save(nor, "nor", 86), save(arm, "arm", 78)]);
  return mean.map((m) => +(m ** 2.2).toFixed(4)) as [number, number, number];
}
