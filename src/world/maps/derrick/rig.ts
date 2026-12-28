/** The drilling machinery: what stands on the well, what turns the pipe, what lifts it. Every one is drawn inside the plain solid it had, so bullets and feet find what they always did. */
import type { Kit } from "../../kit";
import { instead, luck, type Luck } from "../../parts/hand";
import { mug, write } from "../../parts/odds";
import { notice } from "../../parts/street";
import { shade } from "../../steelwork";
import { BRASS, DARK, P, S, STEEL, TAU, WHITE, arc, block, hash, pipe, plate, rodOf, spill, spun, stud, studs, unit, type Pipe, type V2, type V3 } from "./tools";

const RED = 0xb8452c, OCHRE = 0xd89a34, GREY = 0x7a807c, UP: V3 = [0, 1, 0], CAPS = [0x2f6aa8, 0xc8402c, 0xe0b030, 0x3a7a4a, 0x2f6aa8, 0xc8402c];

/** The stack of valves on the well. */
export function preventer(k: Kit, was: () => void) {
  instead(k, was, (g) => {
    const N = 16, body = (s: number, line: V2[]) => spun(g, S, [0, 0, 0], UP, line, N, s);
    body(0x8a8e8a, [[0.6, 0.2], [0.6, 0.31], [0.45, 0.34], [0.43, 0.42], [0.6, 0.44], [0.6, 0.53], [0.36, 0.53]]); body(RED, [[0.6, 0.54], [0.6, 0.63], [0.36, 0.66], [0.34, 0.86], [0.6, 0.9], [0.6, 0.99], [0.4, 0.99]]);
    for (const y of [1, 2]) body(RED, [[0.6, y], [0.6, y + 0.1], [0.5, y + 0.13], [0.5, y + 0.57], [0.6, y + 0.6], [0.6, y + 0.7], [0.36, y + 0.7]]); body(GREY, [[0.4, 1.7], [0.34, 1.76], [0.34, 1.94], [0.4, 2]]);
    body(OCHRE, [[0.58, 2.7], [0.58, 2.8], [0.42, 2.86], [0.47, 3], [0.5, 3.25], [0.48, 3.5], [0.38, 3.7], [0.25, 3.8]]); body(GREY, [[0.23, 3.78], [0.23, 4.6]]);
    for (const y of [0.53, 0.99, 1.7, 2.7]) studs(g, [0, y + (y > 2 ? 0.1 : 0), 0], UP, 0.53, 8, 0.036, 0.045, 0x4a4e50, y);
    // a pair of rams in each red block, behind doors that unbolt
    for (const y of [1.1, 2.1]) for (const e of [-1, 1]) {
      const X = (a: number, b: number) => [Math.min(e * a, e * b), Math.max(e * a, e * b)] as const, d: V3 = [e, 0, 0], m = y + 0.25; g.slab(S, ...X(0.42, 0.92), y + 0.02, y + 0.48, -0.23, 0.23, { solid: false, bevel: 0.05, tint: RED }); g.slab(S, ...X(0.92, 1), y, y + 0.5, -0.25, 0.25, { solid: false, bevel: 0.02, tint: shade(RED, 0.8) });
      for (const z of [-0.19, 0, 0.19]) for (const v of [0.07, 0.43]) stud(g, [e * 1, y + v, z], d, 0.032, 0.04, 0x4a4e50);
      spun(g, S, [e, m, 0], d, [[0.17, 0], [0.17, 0.03], [0.13, 0.05], [0.13, 0.25], [0.16, 0.26], [0.16, 0.31], [0.05, 0.32], [0.045, 0.39], [0, 0.39]], 12, (_, j) => (j > 6 ? [0.35, 0.35, 0.36] : j > 3 ? [0.5, 0.33, 0.06] : [0.33, 0.05, 0.022]));
      for (const [z, t] of [[-0.1, DARK], [0.1, 0x7a2a20]] as const) { const p: V3 = [e * 1.12, m - 0.04, z]; rodOf(g, P, p, [e * 1.2, y - 0.5, z * 2.4], 0.016, t, 4); rodOf(g, P, [e * 1.2, y - 0.5, z * 2.4], [e * 1.12, 0.19, z * 3], 0.016, t, 4); }
    }
    write(g, "SHUT", [0, 1.36, 0.512], [1, 0, 0], UP, 0.15, WHITE, { middle: true }); write(g, "SHUTTER", [0, 2.36, 0.512], [1, 0, 0], UP, 0.13, WHITE, { middle: true }); write(g, "SHUT", [0, 1.36, -0.512], [-1, 0, 0], UP, 0.15, WHITE, { middle: true }); write(g, "SHUTTER", [0, 2.36, -0.512], [-1, 0, 0], UP, 0.13, WHITE, { middle: true });
    for (const e of [-1, 1]) { spun(g, S, [0, 0.76, e * 0.3], [0, 0, e], [[0.08, 0], [0.08, 0.14], [0.15, 0.15], [0.15, 0.24], [0, 0.24]], 10, GREY); studs(g, [0, 0.76, e * 0.54], [0, 0, e], 0.11, 6, 0.018, 0.02, 0x4a4e50); }
    // it has never leaked oil, but something has leaked
    spill(g, "blotch", [0.5, 0.215, 0.6], 2, 1.3, 0.5, 0x1a130c, 0.75); spill(g, "blotch", [-0.6, 0.213, -0.5], 1.7, 1.5, 2.4, 0x1a130c, 0.7);
  });
}

/** Steel plates for a floor, each trodden differently, with gaps you can see between them. Mixed ones are painted, and a few with grip have been let in where somebody slipped. */
export function plates(g: Kit, s: "tread" | "mixed", [x0, x1, z0, z1]: readonly [number, number, number, number], y: number, thick: number, w: number, tint: number) {
  const nx = Math.max(1, Math.round((x1 - x0) / w)), nz = Math.max(1, Math.round((z1 - z0) / w)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, e = 0.009;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const f = 0.82 + 0.3 * hash(i + x0 * 3.1, j + z0 * 1.7 + y), grip = s === "tread" || hash(j * 2.3 + x0, i * 1.9 + y + z0) < 0.3; plate(g, grip ? "tread" : "enamel", [[x0 + i * dx + e, y, z0 + (j + 1) * dz - e], [x0 + (i + 1) * dx - e, y, z0 + (j + 1) * dz - e], [x0 + (i + 1) * dx - e, y, z0 + j * dz + e], [x0 + i * dx + e, y, z0 + j * dz + e]], grip ? shade(0xffffff, f) : shade(tint, f)); }
  // the edges, the underside, and what's dark between the plates
  g.slab("enamel", x0, x1, y - thick, y - 0.008, z0, z1, { bevel: 0, solid: false, tint: 0x3a352e });
}

/** The turntable in the middle of the floor, and the square block that grips the pipe. */
export function rotary(g: Kit, y: number) {
  spun(g, S, [0, y, 0], UP, [[0.75, 0], [0.75, 0.13], [0.71, 0.18], [0.44, 0.18], [0.42, 0.14], [0.2, 0.14]], 22, (_, j) => (j < 2 ? [0.6, 0.38, 0.06] : j < 4 ? [0.2, 0.21, 0.21] : [0.05, 0.05, 0.05]));
  g.box(S, 0, y + 0.14, 0, 0.46, 0.1, 0.46, { yaw: 0.35, solid: false, bevel: 0.02, tint: 0x5a5e60 }); for (let i = 0; i < 4; i++) { const a = 0.35 + (i * TAU) / 4 + TAU / 8; stud(g, [Math.cos(a) * 0.24, y + 0.24, Math.sin(a) * 0.24], UP, 0.045, 0.07, STEEL); } studs(g, [0, y + 0.18, 0], UP, 0.63, 10, 0.03, 0.02, 0x4a4e50);
  // paint worn to a ring by people keeping their feet off it, and mud all round
  for (let i = 0; i < 16; i++) { if (hash(i, 7) < 0.2) continue; const a = (i / 16) * TAU, b = a + TAU / 19, q = (t: number, r: number): V3 => [Math.cos(t) * r, y + 0.007, Math.sin(t) * r]; plate(g, "limewash", [q(b, 1.12), q(b, 1.2), q(a, 1.2), q(a, 1.12)].reverse() as V3[], hash(i, 3) < 0.4 ? 0xa8843c : 0xd8a83c); }
  spill(g, "blotch", [0.9, y + 0.011, 0.5], 3.2, 2.2, 0.6, 0x2a1d12, 0.8); spill(g, "blotch", [-1.1, y + 0.01, -0.4], 3, 2.4, 2.6, 0x2a1d12, 0.75);
}

/** The winch that lifts everything: a drum of rope between two cheeks, a guard over the back of it, a motor and a brake. */
export function winch(g: Kit, x: number, y: number, z: number, own: number) {
  const L = 0.95, D = 0.45, l = luck([x, y, z], 3); block(g, S, x - L, x + L, y, y + 0.1, z - D, z + D, DARK);
  for (const u of [-0.93, 0.36]) { g.slab(S, x + u, x + u + 0.09, y + 0.08, y + 0.97, z - D + 0.01, z + D - 0.01, { solid: false, bevel: 0.03, tint: OCHRE }); }
  const wraps: V2[] = []; for (let i = 0; i <= 9; i++) wraps.push([0.345, i * 0.12], ...(i < 9 ? [[0.31, i * 0.12 + 0.06] as V2] : [])); spun(g, S, [x - 0.8, y + 0.5, z], [1, 0, 0], wraps, 11, (_, j) => (j % 2 ? [0.07, 0.065, 0.06] : [0.3, 0.29, 0.27])); for (const u of [-0.84, 0.31]) spun(g, S, [x + u, y + 0.5, z], [1, 0, 0], [[0, 0], [0.42, 0], [0.42, 0.045], [0, 0.045]], 16, own);
  // the guard, bent over the back and top
  const hood = [[-0.44, 0.12], [-0.445, 0.6], [-0.36, 0.86], [-0.18, 0.96], [0.12, 0.96], [0.24, 0.9]] as const; for (const flip of [false, true]) hood.slice(1).forEach(([z1, y1], i) => { const [z0, y0] = hood[i]!, q: V3[] = [[x + 0.37, y + y0, z + z0], [x - 0.85, y + y0, z + z0], [x - 0.85, y + y1, z + z1], [x + 0.37, y + y1, z + z1]]; plate(g, S, flip ? q.reverse() : q, shade(OCHRE, flip ? 0.6 : 0.95)); });
  // motor on the end, slots to breathe through, a box of fuses and a plate that says what it is
  g.slab(S, x + 0.45, x + 0.95, y + 0.08, y + 0.92, z - 0.42, z + 0.42, { solid: false, bevel: 0.05, tint: GREY }); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) block(g, P, x + 0.53, x + 0.87, y + 0.2 + i * 0.065, y + 0.225 + i * 0.065, z + e * 0.42 - 0.008, z + e * 0.42 + 0.008, DARK);
  block(g, P, x + 0.56, x + 0.84, y + 0.64, y + 0.84, z + 0.4, z + 0.47, shade(GREY, 1.25)); stud(g, [x + 0.62, y + 0.74, z + 0.47], [0, 0, 1], 0.025, 0.02, 0x3a8a4a); stud(g, [x + 0.72, y + 0.74, z + 0.47], [0, 0, 1], 0.035, 0.03, 0xc83a2c);
  write(g, l.pick(["LIFT", "HEAVE"]), [x + 0.957, y + 0.55, z], [0, 0, -1], UP, 0.16, WHITE, { middle: true });
  // the brake, its grip black from hands
  rodOf(g, P, [x - 0.96, y + 0.4, z + 0.3], [x - 0.99, y + 1.16, z + 0.42], 0.018, own, 5); spun(g, P, [x - 0.986, y + 1.06, z + 0.405], [-0.03, 0.76, 0.12], [[0.026, 0], [0.032, 0.05], [0.028, 0.15], [0, 0.16]], 6, DARK); studs(g, [x - 0.93, y + 0.5, z], [-1, 0, 0], 0.3, 6, 0.028, 0.025, 0x4a4e50);
  spill(g, "blotch", [x - 0.3, y + 0.012, z - 0.6], 1.9, 0.9, 0.1, 0x1a130c, 0.75);
}

/** Lengths of pipe stood on end in the mast, on planks, with a bar to stop them falling out. `at` and `to` are the feet and tops. */
export function stands(g: Kit, pairs: readonly (readonly [V3, V3])[], tint: number, pad: () => void) {
  pad(); pairs.forEach(([a, b], i) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); pipe(g, a, d, L + (hash(i, 5) - 0.5) * 0.3, 0.07, 9, shade(tint, 0.75 + 0.5 * hash(i, 1)), { joint: true, near: false }); const u = unit(d); spun(g, S, [a[0] + u[0] * 0.02, a[1], a[2]], d, [[0.085, 0], [0.085, 0.4], [0.07, 0.46]], 9, shade(tint, 0.6)); });
}

/** A steel cupboard full of hydraulics, 0.95 high. `x`, `z` its middle. */
export function cabinet(g: Kit, x: number, y: number, z: number, w: number, d: number, own: number) {
  const X = w / 2, Z = d / 2; block(g, S, x - X + 0.05, x + X - 0.05, y, y + 0.08, z - Z + 0.05, z + Z - 0.05, DARK); g.slab(S, x - X, x + X, y + 0.08, y + 0.95, z - Z, z + Z, { solid: false, bevel: 0.03, tint: 0x6f8078 });
  for (const e of [-1, 1]) { const f = z + e * Z; for (const u of [-1, 1]) { const m = x + u * X * 0.48, a = X * 0.44; block(g, S, m - a, m + a, y + 0.17, y + 0.87, f - 0.012, f + 0.012, 0x8a9a90); for (let i = 0; i < 4; i++) block(g, P, m - a * 0.6, m + a * 0.6, y + 0.24 + i * 0.05, y + 0.255 + i * 0.05, f - 0.018, f + 0.018, DARK); block(g, P, m - u * a * 0.8 - 0.015, m - u * a * 0.8 + 0.015, y + 0.48, y + 0.64, f - 0.035, f + 0.035, 0xb8bcc0); for (const v of [0.24, 0.76]) block(g, P, m + u * a - 0.012, m + u * a + 0.012, y + v, y + v + 0.07, f - 0.024, f + 0.024, 0x5a5e60); } write(g, "OIL OUT", [x, y + 0.79, f + e * 0.016], [e, 0, 0], UP, 0.075, WHITE, { middle: true }); }
  // two dials on top, neither of which has moved
  for (const u of [-X * 0.62, -X * 0.2]) { spun(g, P, [x + u, y + 0.95, z + 0.1], UP, [[0.02, 0], [0.02, 0.08]], 6, BRASS); spun(g, P, [x + u, y + 1.09, z + 0.07], [0, 0.35, 1], [[0, 0], [0.07, 0], [0.07, 0.035], [0.055, 0.04], [0, 0.036]], 12, (_, j) => (j > 2 ? [0.8, 0.78, 0.7] : [0.35, 0.24, 0.06])); const p: V3 = [x + u, y + 1.105, z + 0.112]; plate(g, P, [[p[0] - 0.004, p[1], p[2]], [p[0] + 0.004, p[1], p[2]], [p[0] - 0.028, p[1] - 0.035, p[2] + 0.014], [p[0] - 0.034, p[1] - 0.032, p[2] + 0.013]], 0xb02a20); }
  rodOf(g, P, [x + X * 0.6, y + 0.95, z], [x + X * 0.6, y + 1.02, z], 0.03, own, 6); block(g, P, x + X * 0.6 - 0.12, x + X * 0.6 + 0.12, y + 1.02, y + 1.045, z - 0.03, z + 0.03, own);
}

/** The derrickman's box, with his lunch on it. */
export function chest(g: Kit, x: number, y: number, z: number, w: number, d: number) {
  const X = w / 2, Z = d / 2, l = luck([x, y, z], 8), n = 4; block(g, "wood", x - X + 0.03, x + X - 0.03, y, y + 0.86, z - Z + 0.03, z + Z - 0.03, 0x6a5844);
  for (let i = 0; i < n; i++) { const a = y + 0.03 + i * 0.205; for (const e of [-1, 1]) { block(g, "wood", x + e * (X - 0.015) - 0.015, x + e * (X - 0.015) + 0.015, a, a + 0.193, z - Z, z + Z, shade(0xb8a080, l(0.8, 1.15))); block(g, "wood", x - X + 0.03, x + X - 0.03, a, a + 0.193, z + e * (Z - 0.015) - 0.015, z + e * (Z - 0.015) + 0.015, shade(0xb8a080, l(0.8, 1.15))); } }
  for (let i = 0; i < 3; i++) block(g, "wood", x - X - 0.03 + i * ((w + 0.06) / 3) + 0.004, x - X - 0.03 + (i + 1) * ((w + 0.06) / 3) - 0.004, y + 0.87, y + 0.945, z - Z - 0.03, z + Z + 0.03, shade(0xc8b090, l(0.82, 1.1)));
  for (const e of [-1, 1]) { for (const u of [-0.4, 0.4]) block(g, P, x + e * X - 0.012, x + e * X + 0.012, y + 0.72, y + 0.93, z + u * d - 0.03, z + u * d + 0.03, 0x4a4844); arc(g, "cloth", [x, y + 0.62, z + e * (Z + 0.012)], [1, 0, 0], [0, -1, 0], 0.12, 0, Math.PI, 6, 0.014, 0xd8c8a0); write(g, "LUNCH", [x + e * (X + 0.004), y + 0.4, z], [0, 0, -e], UP, 0.17, 0x3a3028, { middle: true, l }); }
  mug(g, [x + 0.2, y + 0.945, z - 0.35], l); block(g, P, x - 0.24, x + 0.04, y + 0.945, y + 1.08, z + 0.1, z + 0.32, 0x3f6f8a, 0.025); arc(g, P, [x - 0.1, y + 1.07, z + 0.21], [1, 0, 0], UP, 0.05, 0, Math.PI, 5, 0.008, 0xb8bcc0);
}

/** Three grooved wheels in a frame for the ropes to run over. */
export function crown(g: Kit, y: number) {
  for (const x of [-0.4, 0, 0.4]) spun(g, S, [x - 0.06, y + 0.92, 0], [1, 0, 0], [[0.06, 0], [0.42, 0], [0.44, 0.025], [0.37, 0.06], [0.44, 0.095], [0.42, 0.12], [0.06, 0.12]], 18, (_, j) => (j === 3 ? [0.45, 0.43, 0.4] : j === 1 || j === 5 ? [0.33, 0.28, 0.2] : [0.12, 0.11, 0.1]));
  g.slab(S, -0.75, 0.75, y, y + 0.16, -0.4, 0.4, { solid: false, bevel: 0.02, tint: OCHRE }); for (const x of [-0.7, -0.2, 0.2, 0.7]) { const t = Math.abs(x) > 0.5 ? 0.05 : 0.03, q = (z: number, h: number, e: number): V3 => [x + e * t, y + h, z]; for (const e of [-1, 1]) { const f = [q(0.38 * e, 0.14, e), q(-0.38 * e, 0.14, e), q(-0.16 * e, 1.04, e), q(0.16 * e, 1.04, e)]; plate(g, S, f, OCHRE); } for (const e of [-1, 1]) { const f = [q(e * 0.38, 0.14, -e), q(e * 0.38, 0.14, e), q(e * 0.16, 1.04, e), q(e * 0.16, 1.04, -e)]; plate(g, S, f, shade(OCHRE, 0.8)); } plate(g, S, [q(0.16, 1.04, -1), q(0.16, 1.04, 1), q(-0.16, 1.04, 1), q(-0.16, 1.04, -1)], shade(OCHRE, 1.1)); }
  rodOf(g, S, [-0.82, y + 0.92, 0], [0.82, y + 0.92, 0], 0.06, STEEL, 8); for (const e of [-1, 1]) stud(g, [e * 0.75, y + 0.92, 0], [e, 0, 0], 0.09, 0.06, 0x4a4e50);
}
/** The block that rides up and down on the ropes, the hook under it, and the swivel the pipe hangs from. */
export function block3(g: Kit) {
  const y = 12.1; for (const x of [-0.19, 0, 0.19]) spun(g, S, [x - 0.05, y + 0.74, 0], [1, 0, 0], [[0.05, 0], [0.33, 0], [0.35, 0.02], [0.29, 0.05], [0.35, 0.08], [0.33, 0.1], [0.05, 0.1]], 16, (_, j) => (j === 3 ? [0.4, 0.38, 0.35] : [0.14, 0.13, 0.12]));
  const side: V2[] = [[-0.15, 0], [0.15, 0], [0.34, 0.45], [0.34, 0.95], [0.2, 1.22], [-0.2, 1.22], [-0.34, 0.95], [-0.34, 0.45]]; for (const x of [-0.3, 0.3]) for (const e of [-1, 1]) { const X = x + e * 0.03, f = side.map(([z, h]): V3 => [X, y + h, z]); g.poly(S, e > 0 ? [...f].reverse() : f, [e, 0, 0], (e > 0 ? [...side].reverse() : side), OCHRE, false, false); }
  for (const x of [-0.3, 0.3]) side.forEach((a, i) => { const b = side[(i + 1) % side.length]!; plate(g, S, [[x - 0.03, y + a[1], a[0]], [x - 0.03, y + b[1], b[0]], [x + 0.03, y + b[1], b[0]], [x + 0.03, y + a[1], a[0]]].reverse() as V3[], shade(OCHRE, 0.8)); });
  for (const e of [-1, 1]) { stud(g, [e * 0.33, y + 0.74, 0], [e, 0, 0], 0.09, 0.05, 0x4a4e50); for (let i = 0; i < 3; i++) { const z = -0.2 + i * 0.16, q: V3[] = [[e * 0.335, y + 0.24, z - 0.04], [e * 0.335, y + 0.24, z + 0.04], [e * 0.335, y + 0.42, z + 0.14], [e * 0.335, y + 0.42, z + 0.06]]; plate(g, P, e > 0 ? q.reverse() : q, DARK); } write(g, "5T", [e * 0.336, y + 1.02, 0], [0, 0, -e], UP, 0.2, DARK, { middle: true }); }
  block(g, S, -0.27, 0.27, y - 0.02, y + 0.1, -0.13, 0.13, shade(OCHRE, 0.75)); spun(g, S, [0, y - 0.25, 0], UP, [[0.07, 0], [0.09, 0.04], [0.09, 0.16], [0.06, 0.2], [0.06, 0.26]], 10, 0x55595a);
  arc(g, S, [0, y - 0.4, 0], [1, 0, 0], UP, 0.13, 0.9, 5.9, 12, 0.042, 0x3c4042, 6); spun(g, S, [0, 11.42, 0], UP, [[0.08, 0], [0.13, 0.03], [0.14, 0.1], [0.1, 0.15], [0.04, 0.16], [0.04, 0.24]], 12, 0x8a4a3a);
}

/** A rack of pipe lying down: one layer on the last, no two the same length, ends you can see into. */
export function lying(g: Kit, list: readonly Pipe[], r: number) {
  const joint = r < 0.15; list.forEach(({ x, y, z0, z1, tint }, i) => { const h = hash(i, r * 100), h2 = hash(i, r * 170 + 3), cap = (v: number) => (v < 0.62 ? CAPS[Math.floor(v * 9.6)]! : null); pipe(g, [x, y, z0], [0, 0, 1], z1 - z0, r * (joint ? 0.93 : 1), joint ? 8 : 10, tint, { joint, caps: joint ? [null, null] : [cap(h), cap(h2)] }); });
}

/** Plates, nuts and a grout pad at the foot of a leg. */
export function foot(g: Kit, x: number, y: number, z: number, w: number, tint: number, pad = true) {
  if (pad) block(g, "concrete", x - 0.5, x + 0.5, y - 0.2, y + 0.14, z - 0.5, z + 0.5, 0xd8ccb8); const t = y + (pad ? 0.14 : 0); block(g, S, x - w - 0.12, x + w + 0.12, t, t + 0.035, z - w - 0.12, z + w + 0.12, shade(tint, 0.7));
  for (const a of [-1, 1]) for (const b of [-1, 1]) stud(g, [x + a * (w + 0.06), t + 0.035, z + b * (w + 0.06)], UP, 0.034, 0.045, 0x4a4e50);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const u = [a * w, b * w] as const, o = [a * (w + 0.1), b * (w + 0.1)] as const; for (const s of [-1, 1]) { const n = [b * s * 0.012, a * s * 0.012] as const, q: V3[] = [[x + u[0] + n[0], t + 0.03, z + u[1] + n[1]], [x + o[0] + n[0], t + 0.03, z + o[1] + n[1]], [x + u[0] + n[0], t + 0.26, z + u[1] + n[1]]]; const way = (q[1]![0] - q[0]![0]) * n[1] - (q[1]![2] - q[0]![2]) * n[0]; g.poly(S, way > 0 ? q : [...q].reverse(), [Math.sign(n[0]), 0, Math.sign(n[1])], q.map((p): V2 => [p[0] + p[2], p[1]]), tint, false, false); } }
}
/** A board with words on it, on the face of a leg. */
export const warn = (g: Kit, l: Luck, p: V3, yaw: number, text: string, wide = 0.42) => notice(g, l, p, yaw, text, wide, 0xe8c43a);
