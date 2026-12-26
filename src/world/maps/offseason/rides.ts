import type { Kit } from "../../kit";
import { bell } from "../../parts/bells";
import { beam, paint, pole, prism, type V3 } from "../../parts/forms";
import { place } from "../../parts/plan";
import { roundTower } from "../../parts/masonry";

const RED = 0xc8503c, CREAM = 0xf2e6cc, TEAL = 0x3f8f94, GOLD = 0xd8a43a;
const plain = { solid: false } as const;

/** A bumper car with its pole up to the ceiling. The body stops at a crouched man's shoulder. */
export function dodgem(k: Kit, x: number, y: number, z: number, yaw: number, tint: number, ceiling: number) {
  place(k, { x, y, z, yaw }, () => {
    k.box("rubber", 0, 0.08, 0, 1.36, 0.26, 2, { bevel: 0.1 }); k.box("paint", 0, 0.3, 0.42, 1.12, 0.42, 1.02, { tint, bevel: 0.14 }); k.box("paint", 0, 0.3, -0.72, 1.12, 0.66, 0.34, { tint, bevel: 0.1 });
    for (const e of [-1, 1]) k.box("paint", e * 0.5, 0.3, -0.2, 0.12, 0.34, 0.8, { tint, bevel: 0.03, ...plain }); k.box("cloth", 0, 0.42, -0.42, 0.86, 0.12, 0.34, { tint: 0x2a2c30, ...plain });
    k.cyl("lampWarm", 0, 0.5, 0.9, 0.11, 0.11, 0.05, 10, plain); k.cyl("enamel", 0, 0.9, -0.76, 0.025, 0.025, ceiling - 1, 6, { tint: 0x9aa0a4, ...plain });
    k.box("paint", 0, 0.52, 0.42, 0.24, 0.215, 1.03, { tint: CREAM, ...plain, bevel: 0.02 });
  });
}

/** Teacups on a round deck. You can duck in any of them. */
export function teacups(k: Kit, x: number, y: number, z: number, tints: readonly number[]) {
  k.cyl("siding", x, y - 0.2, z, 5.6, 5.5, 0.38, 24, { tint: 0xc8bca4 }); k.cyl("paint", x, y - 0.1, z, 5.68, 5.6, 0.2, 24, { ...plain, tint: tints[0]! });
  const cup = (cx: number, cz: number, tint: number, turn: number) => {
    const q = y + 0.18; k.cyl("paint", cx, q, cz, 1.4, 1.5, 0.07, 18, { tint: CREAM });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + turn; if (i === 0) continue; k.box("paint", cx + Math.cos(a) * 1.04, q + 0.07, cz + Math.sin(a) * 1.04, 0.09, 0.95, 0.6, { yaw: -a, tint, bevel: 0.02 }); k.box("paint", cx + Math.cos(a) * 1.045, q + 0.98, cz + Math.sin(a) * 1.045, 0.13, 0.07, 0.62, { yaw: -a, tint: GOLD, bevel: 0.02, ...plain }); }
    k.cyl("paint", cx, q + 0.07, cz, 0.06, 0.06, 0.62, 8, { tint: 0x9aa0a4, ...plain }); k.cyl("paint", cx, q + 0.66, cz, 0.34, 0.34, 0.05, 14, { tint: GOLD, ...plain });
    const h = turn + Math.PI, hx = cx + Math.cos(h) * 1.3, hz = cz + Math.sin(h) * 1.3; k.box("paint", hx, q + 0.78, hz, 0.4, 0.1, 0.12, { yaw: -h, tint, ...plain }); k.box("paint", hx, q + 0.34, hz, 0.4, 0.1, 0.12, { yaw: -h, tint, ...plain }); k.box("paint", cx + Math.cos(h) * 1.48, q + 0.34, cz + Math.sin(h) * 1.48, 0.1, 0.54, 0.12, { yaw: -h, tint, ...plain });
  };
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.5; cup(x + Math.cos(a) * 3.6, z + Math.sin(a) * 3.6, tints[i % tints.length]!, a + 2.4 + i); }
  // the pot in the middle
  k.cyl("paint", x, y + 0.18, z, 0.9, 1.15, 0.8, 16, { tint: CREAM }); k.cyl("paint", x, y + 0.98, z, 1.15, 0.6, 0.8, 16, { tint: CREAM }); k.cyl("paint", x, y + 1.78, z, 0.66, 0.5, 0.14, 16, { tint: tints[0]! }); k.dome("paint", x, y + 1.92, z, 0.16, 1.2, GOLD, false); beam(k, paint("paint", CREAM), [x + 0.95, y + 0.7, z], [x + 1.7, y + 1.55, z], 0.2);
}

/** Helter-skelter: a tower with stairs inside, and a chute round it that's just as good going up. Returns the gaps at the top. */
export function helter(k: Kit, x: number, y: number, z: number, high: number, tints: readonly [number, number]) {
  const r = 3.1, gaps = roundTower(k, x, y, z, r, high, { m: paint("siding", tints[0]), trim: paint("paint", tints[1]) });
  // stripes winding up it, then the chute itself, out from the top and down to a mat at the foot
  const R = r + 0.95, turns = 1.12, n = 30, start = 0.35, at = (t: number, q: number, up = 0): V3 => { const a = start + t * turns * Math.PI * 2; return [x + Math.cos(a) * q, y + 0.12 + (high - 0.15) * t + up, z + Math.sin(a) * q]; };
  for (let i = 0; i < n; i++) {
    const a = at(i / n, R), b = at((i + 1.06) / n, R); beam(k, paint("siding", 0xd0b488), a, b, 1.35, 0.12, true); beam(k, paint("paint", tints[1]), at(i / n, R + 0.68, 0.32), at((i + 1.06) / n, R + 0.68, 0.32), 0.07, 0.4);
    if (i % 3 === 0) { const c = at(i / n, R + 0.3, -0.12), d = at(i / n, r, Math.max(-1.2, -(a[1] - y) + 0.1)); beam(k, paint("wood", 0xb09878), c, d, 0.1, 0.1); if (a[1] - y > 1.2 && i % 6 === 0) pole(k, paint("wood", 0xb09878), [c[0], y - 0.1, c[2]], c, 0.09, true); }
  }
  k.box("cloth", at(0, R)[0], y + 0.01, at(0, R)[2] - 1.3, 1.8, 0.06, 1.6, { tint: tints[1], ...plain });
  // the roof over the top deck: poles and a striped cone, open all round
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; pole(k, paint("paint", tints[1]), [x + Math.cos(a) * (r - 0.35), y + high, z + Math.sin(a) * (r - 0.35)], [x + Math.cos(a) * (r - 0.35), y + high + 3, z + Math.sin(a) * (r - 0.35)], 0.06, true); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2, P = (t: number, q: number, h: number): V3 => [x + Math.cos(t) * q, y + high + h, z + Math.sin(t) * q], tint = i % 2 ? tints[1] : CREAM; k.drape(P(a, r + 0.3, 2.9), P(b, r + 0.3, 2.9), P(b, 0.05, 4.9), P(a, 0.05, 4.9), 0, [tint]); }
  pole(k, paint("wood", 0xb09878), [x, y + high + 4.6, z], [x, y + high + 6.4, z], 0.04); k.drape([x, y + high + 6.3, z], [x, y + high + 5.7, z], [x + 1.3, y + high + 5.7, z + 0.2], [x + 1.3, y + high + 6.2, z + 0.2], 0.06, [tints[1]]);
  return gaps;
}

/** Swing chairs, all hung up for the winter. A drum to run round, the size of a carousel. */
export function swings(k: Kit, x: number, y: number, z: number) {
  const R = 4.4, n = 12, P = (a: number, q: number, h: number): V3 => [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q];
  k.cyl("siding", x, y - 0.1, z, R + 0.1, R, 0.42, 24, { tint: 0xc8bca4 }); k.cyl("paint", x, y, z, R + 0.16, R + 0.1, 0.26, 24, { ...plain, tint: TEAL });
  k.cyl("paint", x, y + 0.3, z, 1.5, 1.35, 3.6, 16, { tint: CREAM }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; beam(k, paint("paint", i % 2 ? TEAL : GOLD), P(a, 1.52, 0.4), P(a + 0.35, 1.4, 3.8), 0.3, 0.05); }
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, b = ((i + 1) / (n * 2)) * Math.PI * 2; k.drape(P(a, R + 0.4, 3.9), P(b, R + 0.4, 3.9), P(b, 0.4, 5), P(a, 0.4, 5), 0, [i % 2 ? TEAL : CREAM]); k.poly("paint", [P(b, R + 0.4, 3.45), P(a, R + 0.4, 3.45), P(a, R + 0.4, 3.92), P(b, R + 0.4, 3.92)], [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], [[0, 0], [1, 0], [1, 0.5], [0, 0.5]], i % 2 ? CREAM : GOLD, false); }
  k.cyl("siding", x, y + 3.8, z, R + 0.36, R + 0.36, 0.08, 24, { tint: 0xe0d4b8 }); k.dome("paint", x, y + 5, z, 0.4, 1.3, GOLD, false);
  for (let i = 0; i < n; i++) { if (i === 4 || i === 9) continue; const a = (i / n) * Math.PI * 2, q = i % 2 ? 3.7 : 2.7, s = 0.95 + (i % 3) * 0.04, c = P(a, q, s); for (const e of [-0.07, 0.07]) k.cable(P(a + e, q, 3.8), P(a + e, q, s + 0.42), 0, 0.012); k.box("paint", c[0], c[1], c[2], 0.46, 0.05, 0.42, { yaw: -a, ...plain, tint: [RED, TEAL, GOLD][i % 3]! }); k.box("paint", c[0] + Math.cos(a) * 0.22, c[1], c[2] + Math.sin(a) * 0.22, 0.04, 0.46, 0.42, { yaw: -a, ...plain, tint: [RED, TEAL, GOLD][i % 3]! }); }
}

/** Half a tree with seats in it. */
export function logBoat(k: Kit, p: V3, yaw: number, pitch = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, v: number, w: number): V3 => { const h = v * Math.cos(pitch) - w * Math.sin(pitch), f = w * Math.cos(pitch) + v * Math.sin(pitch); return [p[0] + u * c + f * s, p[1] + h, p[2] - u * s + f * c]; };
  pole(k, paint("bark", 0xc89a6a), at(0, 0.5, -1.5), at(0, 0.5, 1.5), 0.55, true, 12); pole(k, paint("wood", 0xe0b888), at(0, 0.5, -1.52), at(0, 0.5, 1.52), 0.47, false, 12);
  for (const w of [-0.75, 0.35]) { const a = at(0, 1.03, w); k.box("rubber", a[0], a[1], a[2], 0.66, 0.05, 0.7, { yaw, pitch: -pitch, ...plain, tint: 0x4a3a30 }); const b = at(0, 1.05, w - 0.38); k.box("wood", b[0], b[1], b[2], 0.72, 0.34, 0.08, { yaw, pitch: -pitch, ...plain, tint: 0xb8865a }); }
}

/** A trough of planks with water in it from `x0` high to `x1` low, along x. The bed is flat enough to run up. */
export function chute(k: Kit, z: number, x0: number, y0: number, x1: number, y1: number, w: number) {
  const bed = paint("siding", 0xb8a488), h = w / 2, n = Math.round(Math.abs(x0 - x1) / 3);
  prism(k, bed, "z", z - h - 0.12, z + h + 0.12, [[x0, y0 - 0.18], [x0, y0], [x1, y1], [x1, y1 - 0.18]]);
  for (const e of [-1, 1]) { const q = z + e * (h + 0.06); prism(k, paint("siding", 0x9a8a70), "z", q - 0.07, q + 0.07, [[x0, y0 - 0.2], [x0, y0 + 0.62], [x1, y1 + 0.62], [x1, y1 - 0.2]]); prism(k, paint("paint", TEAL), "z", q - 0.11, q + 0.11, [[x0, y0 + 0.62], [x0, y0 + 0.72], [x1, y1 + 0.72], [x1, y1 + 0.62]], false); }
  prism(k, paint("water", 0xffffff), "z", z - h + 0.02, z + h - 0.02, [[x0, y0 + 0.02], [x0, y0 + 0.07], [x1, y1 + 0.07], [x1, y1 + 0.02]], false);
  for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - 0.2; if (y < 0.7) continue; for (const e of [-1, 1]) beam(k, paint("wood", 0xa8967c), [x, -0.1, z + e * (h + 0.5)], [x, y, z + e * h], 0.18, 0.18, true); k.box("wood", x, y - 0.16, z, 0.16, 0.18, w + 0.5, { ...plain, tint: 0xa8967c }); if (y > 1.6) for (const e of [-1, 1]) beam(k, paint("wood", 0xa8967c), [x, y - 0.3, z - e * h], [x, Math.max(0.2, y - 2.4), z + e * h], 0.08, 0.12); }
}

/** Hit it with a hammer and ring the bell. */
export function striker(k: Kit, x: number, y: number, z: number, yaw: number, tint: number) {
  place(k, { x, y, z, yaw }, () => {
    k.box("siding", 0, 0, 0, 1.7, 0.95, 0.7, { tint, bevel: 0.03 }); k.box("paint", 0, 0.9, 0, 0.62, 5.2, 0.16, { tint: CREAM, bevel: 0.02 }); k.box("rubber", 0, 1, 0.09, 0.07, 4.7, 0.02, plain);
    for (let i = 0; i < 6; i++) k.box("paint", 0, 1.3 + i * 0.75, 0.095, 0.5, 0.09, 0.02, { ...plain, tint: [TEAL, TEAL, GOLD, GOLD, RED, RED][i]! });
    bell(k, { at: [0, 6.1, 0.06], outline: [[0.28, 0], [0.12, 0.26]], m: paint("paint", GOLD), seg: 14, solid: false, pivot: 6.4, toll: "chapel", pitch: 1.3, weight: 0.5, most: 0.3 }).hang(() => k.dome("paint", 0, 6.36, 0.06, 0.12, 1, GOLD, false)); k.box("tread", 0, 0, 1, 0.8, 0.22, 0.9, { bevel: 0.02 }); k.cyl("rubber", 0, 0.22, 1, 0.24, 0.22, 0.08, 14, plain);
    beam(k, paint("wood", 0xc8a070), [1.05, 0.02, 0.2], [0.9, 1.15, 0.05], 0.05); k.box("wood", 1.07, 0, 0.22, 0.36, 0.2, 0.2, { ...plain, tint: 0x8a5a3a });
  });
}
/** A round bed of what used to be flowers, walled at the height of a crouch. */
export function planter(k: Kit, x: number, y: number, z: number, r: number, tint: number) { k.cyl("blocks", x, y - 0.2, z, r, r, 1.08, 20, { tint: 0xe0d4c4 }); k.cyl("paint", x, y + 0.86, z, r + 0.08, r + 0.08, 0.1, 20, { tint }); k.cyl("soil", x, y + 0.95, z, r - 0.25, r - 0.3, 0.05, 18, { ...plain, tint: 0xd8c0a0 }); }
