/** Grades a sunset photograph into the sky over Blue Hour: rose at the horizon, violet above it, deep blue overhead. */
import { readFileSync, writeFileSync } from "node:fs";
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/** The last light comes in at this height. The bake reads the sun's direction from the brightest pixel, so one pixel is lifted there. */
const LIGHT_ELEVATION = 9;
/** Nothing outshines this, so the horizon glows instead of clipping to white. */
const CEILING = 7;
/** degrees above the horizon -> tint, chosen by eye in the game */
const TINTS: [number, [number, number, number]][] = [[-90, [0.3, 0.22, 0.4]], [-4, [0.75, 0.42, 0.6]], [0, [1.45, 0.5, 0.86]], [7, [1.36, 0.48, 0.8]], [17, [0.98, 0.46, 0.92]], [34, [0.5, 0.42, 0.98]], [62, [0.24, 0.34, 0.84]], [90, [0.17, 0.28, 0.72]]];

function tintAt(deg: number) {
  const i = Math.max(1, TINTS.findIndex(([d]) => d >= deg)), [d0, a] = TINTS[i - 1]!, [d1, b] = TINTS[i]!, t = (deg - d0) / (d1 - d0), s = t * t * (3 - 2 * t);
  return a.map((v, c) => v + (b[c]! - v) * s) as [number, number, number];
}

/** Radiance picture file with the run-length rows every loader reads. */
function encode(rgb: Float32Array, w: number, h: number) {
  const out: number[] = [...Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`)], row = [0, 1, 2, 3].map(() => new Uint8Array(w));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 3, m = Math.max(rgb[o]!, rgb[o + 1]!, rgb[o + 2]!), e = m > 1e-9 ? Math.ceil(Math.log2(m)) : -128, k = m > 1e-9 ? 256 / 2 ** e : 0;
      for (let c = 0; c < 3; c++) row[c]![x] = Math.min(255, Math.floor(rgb[o + c]! * k));
      row[3]![x] = e + 128;
    }
    out.push(2, 2, w >> 8, w & 255);
    for (const line of row) for (let x = 0; x < w;) {
      let run = 1; while (run < 127 && x + run < w && line[x + run] === line[x]) run++;
      if (run > 2) { out.push(128 + run, line[x]!); x += run; continue; }
      const from = x; while (x < w && x - from < 128 && !(x + 2 < w && line[x] === line[x + 1] && line[x] === line[x + 2])) x++;
      out.push(x - from, ...line.subarray(from, x));
    }
  }
  return Uint8Array.from(out);
}

export function duskSky(raw: string, dest: string) {
  const b = readFileSync(raw), loader = new HDRLoader(); loader.setDataType(THREE.FloatType);
  const { data, width: w, height: h } = loader.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer) as unknown as { data: Float32Array; width: number; height: number };
  const out = new Float32Array(w * h * 3); let best = 0, col = 0;
  for (let y = 0; y < h; y++) {
    const tint = tintAt(90 - ((y + 0.5) / h) * 180);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, l = 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
      if (l > best) { best = l; col = x; }
      const lum = (l ** 1.25) / (1 + (l ** 1.25) / CEILING);
      for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = Math.max(0, l + (data[i + c]! - l) * 1.25) / Math.max(l, 1e-6) * lum * tint[c]!;
    }
  }
  const mark = (Math.floor(((90 - LIGHT_ELEVATION) / 180) * h) * w + col) * 3; out.fill(CEILING * 4, mark, mark + 3);
  writeFileSync(dest, encode(out, w, h));
}
if (import.meta.main) duskSky(process.argv[2]!, process.argv[3]!);
