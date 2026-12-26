import type { Kit } from "./kit";
import type { SurfaceId } from "./surfaces";

type V3 = [number, number, number];
type V2 = [number, number];

/** Runs `draw` so that physics and the bake see the result but the eye does not. */
export function unseen(k: Kit, draw: () => void) { const keep = k.batches; k.batches = new Map(); draw(); k.batches = keep; }
/** Like `unseen`, but bullets and sight pass through too. */
export function barrier(k: Kit, draw: () => void) { const n = k.soup.solid.length; unseen(k, draw); k.soup.solid.fill(2, n); }

export const shade = (hex: number, f: number) => [16, 8, 0].reduce((c, s) => c | (Math.min(255, Math.round(((hex >> s) & 255) * f)) << s), 0);

/** Round bar between two points. Dressing only. */
export function rod(k: Kit, a: V3, b: V3, r: number, tint = 0x8a9094, s: SurfaceId = "shipPaint", seg = 6) {
  const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(x, y, z);
  k.cyl(s, a[0], a[1], a[2], r, r, L, seg, { yaw: Math.atan2(x, z), pitch: Math.acos(y / L), solid: false, tint });
}

/** A flat face to draw on: `o` is its lower left corner, `u` runs right and `v` up as seen from outside. */
export interface Face { o: V3; u: V3; v: V3; n: V3 }
const on = (f: Face, u: number, v: number, d: number): V3 => [0, 1, 2].map((i) => f.o[i]! + f.u[i]! * u + f.v[i]! * v + f.n[i]! * d) as V3;

// strokes on a grid 4 wide and 6 high
const GLYPHS: Record<string, string> = {
  A: "00 04 26 44 40|02 42", B: "00 06 36 45 44 33 42 41 30 00|03 33", C: "45 36 16 05 01 10 30 41", D: "00 06 26 44 42 20 00", E: "40 00 06 46|03 33", F: "00 06 46|03 33", G: "45 36 16 05 01 10 30 41 43 23", H: "00 06|40 46|03 43", I: "20 26", J: "46 41 30 10 01", K: "00 06|46 02|13 40",
  L: "06 00 40", M: "00 06 23 46 40", N: "00 06 40 46", O: "10 01 05 16 36 45 41 30 10", P: "00 06 36 45 44 33 03", Q: "10 01 05 16 36 45 41 30 10|22 40", R: "00 06 36 45 44 33 03|23 40", S: "45 36 16 05 04 13 33 42 41 30 10 01", T: "20 26|06 46", U: "06 01 10 30 41 46", V: "06 20 46", W: "06 10 24 30 46", X: "00 46|06 40", Z: "06 46 00 40", Y: "06 23 46|23 20",
  "0": "10 01 05 16 36 45 41 30 10", "1": "15 26 20", "2": "05 16 36 45 44 00 40", "3": "05 16 36 45 44 33 42 41 30 10 01|33 13", "4": "30 36 02 42", "5": "46 06 03 33 42 41 30 10 01", "6": "45 36 16 05 01 10 30 41 42 33 03", "7": "06 46 10", "8": "13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33", "9": "43 13 04 05 16 36 45 41 30 10 01", "-": "13 33", "!": "26 22|21 20", ".": "20 21",
};
/** Convex pieces of stencil-like lettering, `size` metres tall. */
export function letters(text: string, u: number, v: number, size: number, weight = 0.1): V2[][] {
  const g = size / 6, w = (size * weight) / 2, out: V2[][] = [];
  [...text].forEach((ch, i) => {
    for (const run of (GLYPHS[ch] ?? "").split("|")) {
      const p = run.split(" ").filter(Boolean).map((q): V2 => [u + i * g * 5.6 + +q[0]! * g, v + +q[1]! * g]);
      for (let j = 0; j + 1 < p.length; j++) {
        const [a, b] = [p[j]!, p[j + 1]!], e0 = j ? 0 : 1, e1 = j + 2 < p.length ? 0 : 1, L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[0] - a[0]) / L) * w, y = ((b[1] - a[1]) / L) * w;
        out.push([[a[0] - x * e0 + y, a[1] - y * e0 - x], [b[0] + x * e1 + y, b[1] + y * e1 - x], [b[0] + x * e1 - y, b[1] + y * e1 + x], [a[0] - x * e0 - y, a[1] - y * e0 + x]]);
        if (!e1 && size > 0.3) out.push(Array.from({ length: 8 }, (_, q): V2 => [b[0] + Math.cos((q * Math.PI) / 4) * w, b[1] + Math.sin((q * Math.PI) / 4) * w]));
      }
    }
  });
  return out;
}
export const textWidth = (text: string, size: number) => (text.length * 5.6 - 1.6) * (size / 6);

const cut = (p: V2[], at: number, keep: 1 | -1): V2[] => p.flatMap((a, i) => {
  const b = p[(i + 1) % p.length]!, A = (a[0] - at) * keep, B = (b[0] - at) * keep, out: V2[] = A >= 0 ? [a] : [];
  if (A * B < 0) { const t = A / (A - B); out.push([at, a[1] + (b[1] - a[1]) * t]); }
  return out;
});
interface Paint { shapes: V2[][]; tint: number }

/** Puts writing on a wall. `at` says where a point of it goes. On a half that will be swapped left for right it's swapped first, about `mid`, so it comes out readable. Its uv always runs the way it reads. */
export function write(k: Kit, s: SurfaceId, shapes: V2[][], mid: number, at: (u: number, v: number) => V3, n: V3, tint: number, soup = false) {
  for (const q of shapes) { const uv = k.mirrored ? [...q].reverse() : q; k.poly(s, uv.map(([u, v]) => at(k.mirrored ? 2 * mid - u : u, v)), n, uv, tint, false, soup); }
}
/** Lettering on a flat face. */
export function paint(k: Kit, f: Face, p: Paint, lift = 0.006, s: SurfaceId = "shipPaint") { const us = p.shapes.flat().map((q) => q[0]); write(k, s, p.shapes, (Math.min(...us) + Math.max(...us)) / 2, (u, v) => on(f, u, v, lift), f.n, p.tint); }

/** Pressed steel sheet with folded ribs. Lettering follows the folds, the way sprayed paint does. */
function ribs(k: Kit, f: Face, w: number, h: number, depth: number, tint: number, marks: Paint[] = []) {
  const n = Math.max(1, Math.round(w / 0.278)), p = w / n, line: V2[] = [[0, 0]];
  for (let i = 0; i < n; i++) line.push([(i + 0.14) * p, 0], [(i + 0.36) * p, -depth], [(i + 0.64) * p, -depth], [(i + 0.86) * p, 0]);
  line.push([w, 0]); /** the whole side is swapped on a mirrored half, so its words read and stay in their places */ const swap = (q: V2[]) => (k.mirrored ? q.map(([u, v]): V2 => [w - u, v]).reverse() : q);
  for (let i = 0; i + 1 < line.length; i++) {
    const [u0, d0] = line[i]!, [u1, d1] = line[i + 1]!, L = Math.hypot(u1 - u0, d1 - d0), nu = -(d1 - d0) / L, nn = (u1 - u0) / L;
    const nor = [0, 1, 2].map((j) => f.u[j]! * nu + f.n[j]! * nn) as V3;
    k.poly("shipPaint", [on(f, u0, 0, d0), on(f, u1, 0, d1), on(f, u1, h, d1), on(f, u0, h, d0)], nor, [[u0, 0], [u1, 0], [u1, h], [u0, h]], tint, false, false);
    for (const m of marks) for (const q of m.shapes) {
      const c = cut(cut(swap(q), u0, 1), u1, -1); if (c.length < 3) continue;
      k.poly("shipPaint", c.map(([u, v]) => on(f, u, v, d0 + ((d1 - d0) * (u - u0)) / (u1 - u0) + 0.005)), nor, c.map(([u, v]) => [k.mirrored ? w - u : u, v]), m.tint, false, false);
    }
  }
}

export interface Can { tint: number; brand?: string; ink?: number; /** which end the doors are on */ doors?: 1 | -1; /** no ends: run straight through */ open?: boolean }
export const CAN_W = 2.44, CAN_H = 2.6, FT20 = 6.06, FT40 = 12.19;

/** A shipping container with its base centred on x, y, z. */
export function container(k: Kit, x: number, y: number, z: number, L: number, axis: "x" | "z", c: Can) {
  const hw = CAN_W / 2, hl = L / 2, H = CAN_H, tint = shade(c.tint, k.rand(0.88, 1.08)), frame = shade(tint, 0.82), ink = c.ink ?? 0xe8e6dc, turn = axis === "x";
  const at = (a: number, b: number, l: number): V3 => (turn ? [x + l, y + b, z - a] : [x + a, y + b, z + l]);
  const dir = (a: number, l: number): V3 => (turn ? [l, 0, -a] : [a, 0, l]);
  const bit = (s: SurfaceId, a: number, b: number, l: number, w: number, h: number, d: number, t: number, bevel = 0.012) => { const p = at(a, b, l); k.box(s, p[0], p[1], p[2], turn ? d : w, h, turn ? w : d, { tint: t, solid: false, bevel }); };
  const block = (a: number, b: number, l: number, w: number, h: number, d: number) => unseen(k, () => { const p = at(a, b, l); k.box("shipPaint", p[0], p[1], p[2], turn ? d : w, h, turn ? w : d, { tint, bevel: 0 }); });
  if (c.open) { for (const s of [1, -1]) block(s * (hw - 0.05), 0, 0, 0.1, H, L); block(0, H - 0.1, 0, CAN_W, 0.1, L); block(0, 0, 0, CAN_W, 0.12, L); } else block(0, 0, 0, CAN_W, H, L);

  for (const a of [1, -1]) for (const l of [1, -1]) {
    bit("shipPaint", a * (hw - 0.075), 0.1, l * (hl - 0.075), 0.15, H - 0.2, 0.15, frame);
    for (const b of [0, H - 0.118]) bit("shipPaint", a * (hw - 0.083), b, l * (hl - 0.09), 0.178, 0.122, 0.19, shade(frame, 0.6), 0.02);
  }
  for (const a of [1, -1]) { bit("shipPaint", a * (hw - 0.045), 0.012, 0, 0.09, 0.15, L - 0.36, frame); bit("shipPaint", a * (hw - 0.035), H - 0.09, 0, 0.07, 0.085, L - 0.36, frame); }
  for (const l of [1, -1]) { bit("shipPaint", 0, 0.012, l * (hl - 0.05), CAN_W - 0.34, c.open ? 0.1 : 0.15, 0.1, frame); bit("shipPaint", 0, H - 0.115, l * (hl - 0.05), CAN_W - 0.34, 0.11, 0.1, frame); }

  const w = L - 0.3, big = L > 8 ? 1.5 : 1.15, code = `${(c.brand ?? "KELP").slice(0, 3)}U ${Math.floor(k.rand(100000, 999999))}`.replace(/[689]/g, "4");
  for (const s of [1, -1] as const) {
    const f: Face = { o: at(s * (hw - 0.012), 0.16, s * (w / 2)), u: dir(0, -s), v: [0, 1, 0], n: dir(s, 0) };
    const marks: Paint[] = c.brand ? [{ tint: ink, shapes: letters(c.brand, (w - textWidth(c.brand, big)) / 2, (H - 0.28 - big) / 2, big, 0.15) }] : [];
    marks.push({ tint: ink, shapes: letters(code, w - textWidth(code, 0.13) - 0.25, 2.02, 0.13, 0.17) });
    ribs(k, f, w, H - 0.25, 0.036, tint, marks);
    if (c.open) ribs(k, { o: at(s * (hw - 0.055), 0.12, -s * (w / 2)), u: dir(0, s), v: [0, 1, 0], n: dir(-s, 0) }, w, H - 0.22, -0.036, shade(tint, 0.9));
  }
  const lid = (up: 1 | -1, b: number, d: number, t: number) => ribs(k, { o: at(up * (hw - 0.05), b, w / 2), u: dir(0, -1), v: dir(-up, 0), n: [0, up, 0] }, w, CAN_W - 0.1, d, t);
  lid(1, H - 0.004, 0.016, shade(tint, 0.9));
  if (c.open) {
    lid(-1, H - 0.05, 0.016, shade(tint, 0.85)); bit("wood", 0, 0.03, 0, CAN_W - 0.12, 0.09, L - 0.04, 0xb8a48c);
    for (const l of [1, -1]) for (const a of [1, -1]) { bit("shipPaint", a * (hw + 0.045), 0.14, l * (hl - 0.62), 0.05, H - 0.3, 1.1, shade(tint, 0.95)); for (const t of [0.35, 0.8]) { const p = at(a * (hw + 0.095), 0.12, l * (hl - t)); k.cyl("plating", p[0], p[1], p[2], 0.018, 0.018, H - 0.26, 6, { solid: false, tint: 0xb9c0c2 }); } }
    return;
  }
  bit("rubber", 0, 0.02, 0, CAN_W - 0.2, 0.05, L - 0.2, 0x333333, 0);
  const e = c.doors ?? 1;
  ribs(k, { o: at(e * (hw - 0.15), 0.16, -e * (hl - 0.012)), u: dir(-e, 0), v: [0, 1, 0], n: dir(0, -e) }, CAN_W - 0.3, H - 0.27, 0.036, tint);
  bit("rubber", 0, 0.15, e * (hl - 0.075), CAN_W - 0.28, H - 0.26, 0.04, 0x222222, 0);
  for (const a of [1, -1]) {
    bit("shipPaint", a * 0.532, 0.18, e * (hl - 0.045), 1.04, H - 0.32, 0.05, tint, 0.016);
    for (const b of [0.36, 0.95, 1.54]) bit("shipPaint", a * 0.532, b, e * (hl - 0.018), 0.86, 0.44, 0.012, shade(tint, 0.96), 0.005);
    for (const t of [0.24, 0.8]) {
      const p = at(a * t, 0.09, e * (hl + 0.022)); k.cyl("plating", p[0], p[1], p[2], 0.017, 0.017, H - 0.17, 7, { solid: false, tint: 0xc3c9ca });
      for (const b of [0.1, 0.55, 1.75, H - 0.2]) bit("shipPaint", a * t, b, e * (hl + 0.012), 0.1, 0.07, 0.05, frame, 0.008);
      bit("plating", a * (t + 0.13), 1.02 + (t > 0.5 ? 0.12 : 0), e * (hl + 0.034), 0.32, 0.035, 0.022, 0xc3c9ca, 0.006);
    }
    for (const b of [0.3, 0.9, 1.5, 2.1]) bit("shipPaint", a * (hw - 0.13), b, e * (hl + 0.004), 0.12, 0.08, 0.04, shade(frame, 0.8), 0.008);
  }
  const f: Face = { o: at(-e * (hw - 0.15), 0, e * (hl - 0.02)), u: dir(e, 0), v: [0, 1, 0], n: dir(0, e) };
  paint(k, f, { tint: ink, shapes: [...letters(code, 1.42, 2.2, 0.095, 0.17), ...letters("MAX 30400", 1.42, 2.04, 0.06, 0.17), ...letters("TARE 2250", 1.42, 1.94, 0.06, 0.17)] }, 0.016);
}

/** Crossed bars with turnbuckles that hold a stack down. `z` is the face they lie against. */
export function lashing(k: Kit, x: number, y: number, z: number, h: number) {
  for (const s of [1, -1]) {
    const a: V3 = [x - s * 1.12, y + 0.04, z], b: V3 = [x + s * 1.08, y + h, z];
    rod(k, a, b, 0.014, 0x9a8f86, "plating"); const m = (t: number) => a.map((v, i) => v + (b[i]! - v) * t) as V3; rod(k, m(0.05), m(0.2), 0.034, 0xb8643a, "shipPaint", 8);
  }
}

/** Handrail with three bars and a toe board, standing on y. It stops feet, not bullets. */
export function railing(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, o: { tint?: number; open?: boolean } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), t = o.tint ?? 0xd9dcd6;
  for (let i = 0; i <= n; i++) k.cyl("shipPaint", x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.024, 0.024, 1.06, 6, { solid: false, tint: t });
  for (const [h, r] of [[0.36, 0.013], [0.7, 0.013], [1.06, 0.024]] as const) rod(k, [x0, y + h, z0], [x1, y + h, z1], r, t);
  k.box("shipPaint", (x0 + x1) / 2, y, (z0 + z1) / 2, 0.012, 0.1, L, { yaw, solid: false, bevel: 0, tint: shade(t, 0.7) });
  if (!o.open) barrier(k, () => k.box("shipPaint", (x0 + x1) / 2, y, (z0 + z1) / 2, 0.05, 1.05, L, { yaw, bevel: 0 }));
}

/** Open steel stair along z, from (za, ya) up to (zb, yb). */
export function flight(k: Kit, x: number, w: number, za: number, ya: number, zb: number, yb: number, rails: (1 | -1)[] = [1, -1], tint = 0xc9b13a) {
  const run = Math.abs(zb - za), rise = yb - ya, s = Math.sign(zb - za), L = Math.hypot(run, rise), pitch = -s * Math.atan(rise / run), n = Math.round(rise / 0.21), my = (ya + yb) / 2, mz = (za + zb) / 2;
  for (let i = 1; i < n; i++) k.box("chequer", x, ya + (rise * i) / n - 0.045, za + s * ((run * (i - 0.4)) / n), w - 0.06, 0.045, run / n + 0.03, { solid: false, bevel: 0.008 });
  for (let i = 1; i < n; i++) k.box("shipPaint", x, ya + (rise * i) / n - 0.042, za + s * ((run * (i - 0.92)) / n), w - 0.08, 0.034, 0.02, { solid: false, bevel: 0, tint });
  for (const e of [1, -1]) k.box("shipPaint", x + e * (w / 2 - 0.02), my - 0.2, mz, 0.045, 0.24, L, { pitch, solid: false, bevel: 0.01, tint: 0x6f7a80 });
  unseen(k, () => { k.box("chequer", x, my - 0.05 / Math.cos(pitch) - 0.05, mz, w, 0.1, L, { pitch, bevel: 0 }); k.box("chequer", x, yb - 0.1, zb + s * 0.05, w, 0.1, 0.2, { bevel: 0 }); });
  // nobody can be squeezed into the wedge at the foot and pushed through the floor
  unseen(k, () => { for (let i = 1; i < 6; i++) { const t = (i * 1.45) / 6 / rise, d = (run * 1.45) / 6 / rise; if (t < 0.9) k.box("chequer", x, ya, za + s * (run * t + d / 2), w, rise * t - 0.13 > 0.02 ? rise * t - 0.13 : 0.02, d, { bevel: 0 }); } });
  for (const e of rails) {
    const rx = x + e * (w / 2 + 0.02);
    for (const h of [0.5, 0.98]) rod(k, [rx, ya + h, za], [rx, yb + h, zb], h > 0.6 ? 0.022 : 0.012, 0xd9dcd6);
    for (let i = 0; i <= 3; i++) { const t = 0.02 + i * 0.32; k.cyl("shipPaint", rx, ya + rise * t - 0.1, za + (zb - za) * t, 0.02, 0.02, 1.08, 6, { solid: false, tint: 0xd9dcd6 }); }
    barrier(k, () => k.box("shipPaint", rx, my, mz, 0.04, 0.95, L, { pitch, bevel: 0 }));
  }
}
