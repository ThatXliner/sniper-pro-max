/** Draws the tileable ripple normals that every `water` surface uses: bun tools/water-normal.ts */
import sharp from "sharp";
const N = 512, W: { u: number; v: number; a: number; p: number }[] = [];
let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// whole numbers of waves per side, so the edges meet
for (let i = 0; i < 90; i++) { const k = 2 + 30 * rand() ** 1.7, a = rand() * Math.PI * 2, u = Math.round(Math.cos(a) * k), v = Math.round(Math.sin(a) * k), l = Math.hypot(u, v); if (l) W.push({ u, v, a: l ** -1.35, p: rand() * Math.PI * 2 }); }
const sx = new Float64Array(N * N), sy = new Float64Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const w of W) { const t = ((w.u * x + w.v * y) / N) * Math.PI * 2 + w.p, c = Math.cos(t) * Math.exp(Math.sin(t) - 0.5) * w.a; sx[y * N + x]! += c * w.u; sy[y * N + x]! += c * w.v; }
const rms = Math.sqrt(sx.reduce((s, v, i) => s + v * v + sy[i]! ** 2, 0) / (N * N)), out = new Uint8Array(N * N * 3);
for (let i = 0; i < N * N; i++) { const x = (-sx[i]! / rms) * 0.3, y = (-sy[i]! / rms) * 0.3, l = Math.hypot(x, y, 1); out.set([x, y, 1].map((c) => Math.round((c / l) * 127.5 + 127.5)), i * 3); }
await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 90 }).toFile("public/tex/water_nor.webp");
