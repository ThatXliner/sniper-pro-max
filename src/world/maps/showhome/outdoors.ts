import type { Kit } from "../../kit";
import { on, spot, type Face, type Front, type V2, type V3 } from "../../parts/forms";
import { billows, lathe, luck, lump, near, pare, seen, under } from "../../parts/hand";
import { limb, placed, rgb, stick } from "../../parts/mesh";
import { bird, crock, duck, scrap, write } from "../../parts/odds";
import { rod, shade } from "../../steelwork";
import { tools } from "../stacked/dressing";
import { cut, repaint } from "../stacked/repaint";

/*
 * What stands about outside the houses: all the things you go past on the way to somewhere else. Drawn only, apart from the porch posts.
 */

const UP: V3 = [0, 1, 0], WHITE = 0xfbf8f0, STEEL = 0xa8acb0;
type By = <T>(own: T, theirs: T) => T;
const bit = (g: Kit, s: Parameters<Kit["box"]>[0], x: number, y: number, z: number, w: number, h: number, d: number, tint: number, bevel = 0, yaw = 0) => pare(g, () => g.box(s, x, y, z, w, h, d, { solid: false, bevel, tint, yaw }), under);
const lin = (hex: number, f = 1): V3 => rgb(hex, f);

/** Shutters for the houses over the hedge. Nobody gets nearer than ten metres, so: a board, its two edges, and a panel in the top and bottom of it. */
export function shutters(k: Kit, fronts: readonly Front[], hex: number) {
  seen(k, (g) => { for (const { face, gaps } of fronts) for (const q of gaps) { if (q.door) continue; const f: Face = { ...face, k: g }, w = q.w / 2 + 0.02, y = q.lo + 0.01, h = q.hi - q.lo - 0.02; for (const e of [-1, 1]) { const u = q.at + e * (q.w * 0.75 + 0.16), l = luck(spot(f, u, y, 0), 1), tint = near(l, hex, 0.09), sheet = (a: number, b: number, lo: number, hi: number, o: number, t: number) => { const P = [spot(f, a, lo, o), spot(f, b, lo, o), spot(f, b, hi, o), spot(f, a, hi, o)], flip = f.side === "z+" || f.side === "x-", n: V3 = f.side[0] === "x" ? [f.side === "x+" ? 1 : -1, 0, 0] : [0, 0, f.side === "z+" ? 1 : -1]; g.poly("enamel", flip ? P : P.reverse(), n, [[a, lo], [b, lo], [b, hi], [a, hi]], t, false, false); };
    sheet(u - w / 2, u + w / 2, y, y + h, 0.05, tint); for (const [lo, hi] of [[0.09, 0.44], [0.54, 0.91]] as V2[]) sheet(u - w / 2 + 0.08, u + w / 2 - 0.08, y + h * lo, y + h * hi, 0.054, shade(tint, 0.72)); } } });
}

/** Five on strings, tied to whatever's there. */
export function balloons(k: Kit, x: number, y: number, z: number, tints: readonly number[]) {
  seen(k, (g) => { const l = luck([x, y, z], 80); for (let i = 0; i < 5; i++) { const a = i * 1.3, q: V3 = [x + Math.cos(a) * (0.24 + l(0, 0.08)), y + 0.86 + i * 0.17, z + Math.sin(a) * (0.24 + l(0, 0.08))], c = lin(tints[i]!), r = l(0.145, 0.175), tip: V3 = [q[0], q[1] - r * 1.22, q[2]];
    lathe(g, "paint", q, [[0.012, -r * 1.22], [r * 0.62, -r * 0.72], [r * 0.97, -r * 0.1], [r * 0.88, r * 0.5], [r * 0.5, r * 0.92], [0, r * 1.06]], { seg: 10, tint: (u, j) => { const f = 0.72 + 0.12 * j + (j === 3 && Math.abs(u - 0.6) < 0.09 ? 0.7 : 0); return [c[0] * f, c[1] * f, c[2] * f]; } }); lathe(g, "paint", tip, [[0.022, -0.02], [0.008, 0.005]], { seg: 5, tint: shade(tints[i]!, 0.7) }); rod(g, [x, y, z], tip, 0.0022, 0xf4f0e8, "cloth", 3); }
  });
}
/** Plastic, pink, and one leg up. Looks along +z of `yaw`. */
export function flamingo(k: Kit, x: number, z: number, yaw: number) {
  seen(k, (g) => placed(g, [x, 0, z], yaw, () => { const l = luck([x, 0, z], 81), pink = lin(0xf07a94), dark = 0xd85a78, sun = l(0.85, 1.1); rod(g, [0.02, 0, 0.02], [0.02, 0.5, 0], 0.008, 0x6a6c70, "enamel", 5); rod(g, [-0.04, 0.5, 0], [-0.05, 0.3, 0.08], 0.008, 0x6a6c70, "enamel", 4); rod(g, [-0.05, 0.3, 0.08], [-0.02, 0.24, -0.02], 0.008, 0x6a6c70, "enamel", 4);
    lathe(g, "paint", [0, 0.6, 0], [[0, -0.27], [0.05, -0.2], [0.115, -0.07], [0.12, 0.05], [0.075, 0.15], [0.03, 0.2]], { seg: 9, pitch: Math.PI / 2 - 0.12, tint: (u, j) => { const f = (j < 2 ? 1.12 : 0.95) * sun * (u > 0.1 && u < 0.4 ? 1.12 : 0.86); return [pink[0] * f, pink[1] * f, pink[2] * f]; } });
    for (const e of [-1, 1]) for (const [i, w] of [0.17, 0.13].entries()) scrap(g, [[e * 0.118, 0.66 - i * 0.03, 0.09], [e * 0.128, 0.56 - i * 0.02, 0.02], [e * 0.1, 0.57, -w], [e * 0.075, 0.63, -w - 0.06], [e * 0.1, 0.68, -0.04]], i ? dark : 0xf49ab0);
    limb(g, "paint", [[0, 0.6, 0.15], [0, 0.68, 0.24], [0, 0.8, 0.23], [0, 0.9, 0.16], [0, 1.0, 0.18], [0, 1.03, 0.25]], (t) => 0.036 - t * 0.012, 6, { solid: false, soup: false, tint: 0xf07a94 }); lump(g, "paint", [0, 1.02, 0.27], [0.032, 0.034, 0.05], () => pink, { seg: 7, rows: 3, whole: true }); lathe(g, "paint", [0, 1.015, 0.305], [[0.02, 0], [0.017, 0.045], [0.006, 0.08]], { seg: 5, pitch: Math.PI / 2 + 0.75, tint: (_, j) => (j < 1 ? [0.85, 0.8, 0.7] : [0.03, 0.03, 0.03]) }); for (const e of [-1, 1]) bit(g, "paint", e * 0.031, 1.025, 0.285, 0.006, 0.012, 0.012, 0x1a1a1a);
  }));
}
/** The post and the box are there already: this is the door, the flag, the number and what came this morning. */
export function letters(k: Kit, x: number, z: number, tint: number, by: By) {
  seen(k, (g) => { const F: Face = { k: g, side: "z-", at: z - 0.22 }, S: Face = { k: g, side: "x+", at: x + 0.1 }; g.box("paint", x, 1.05, z - 0.222, 0.21, 0.23, 0.02, { solid: false, bevel: 0.008, tint: shade(tint, 0.8) }); on(F, "enamel", x, 1.22, 0.025, 0.05, 0.02, 0.02, { tint: 0xc8ccd0 }); bit(g, "wood", x, 1.02, z, 0.24, 0.035, 0.5, WHITE); scrap(g, [[x - 0.07, 1.2, z - 0.235], [x + 0.06, 1.24, z - 0.235], [x + 0.05, 1.29, z - 0.36], [x - 0.08, 1.25, z - 0.36]], 0xf4f0e0); lathe(g, "enamel", spot(S, z + 0.08, 1.22, 0.01), [[0.02, 0], [0.02, 0.02], [0, 0.022]], { seg: 6, roll: -Math.PI / 2, tint: 0xc8ccd0 }); for (const y of [0.0, 0.78]) bit(g, "wood", x, y, z, 0.13, 0.06, 0.13, shade(WHITE, 0.92)); write(g, by("17", "34"), spot(S, z - 0.1, 1.17, 0.008), [0, 0, -1], UP, 0.11, WHITE, { middle: true }); bird(g, [x, 1.27, z + 0.12], 0.6, 1, 0x6a5848, 0xd88848); });
}
/** Posts clear of the front door, a mat, and something in the pots. */
export function porch(k: Kit, by: By) {
  for (const [x, z] of [[-5.5, 9.3], [-3.85, 9.3], [-1.55, 9.3], [0.1, 9.3], [-5.5, 11.88], [0.1, 11.88]] as V2[]) { k.box("wood", x, 0, z, 0.14, 2.88, 0.14, { bevel: 0.012, tint: 0xfbf7ee }); if (z < 10) seen(k, (g) => { for (const [y, h, w] of [[0.03, 0.16, 0.2], [2.5, 0.07, 0.19]] as const) g.box("wood", x, y, z, w, h, w, { solid: false, bevel: 0.012, tint: 0xf0ebe0 }); for (const e of x < -5 ? [1] : x > 0 ? [-1] : [-1, 1]) stick(g, "wood", [x + e * 0.05, 2.36, z], [x + e * 0.42, 2.74, z], 0.07, 0.07, 0xfbf7ee); }); }
  seen(k, (g) => { const l = luck([-2.7, 0, 11.4], 82), tint = by(0x9a5a44, 0x5a6a5c); g.poly("carpet", [[-3.35, 0.056, 11.78], [-2.05, 0.056, 11.78], [-2.05, 0.056, 11.02], [-3.35, 0.056, 11.02]], UP, [[0, 0], [1.3, 0], [1.3, 0.76], [0, 0.76]], 0xe8c8a0, false, false); for (const [a, b, c, d] of [[-3.35, -2.05, 11.02, 11.08], [-3.35, -2.05, 11.72, 11.78], [-3.35, -3.29, 11.02, 11.78], [-2.11, -2.05, 11.02, 11.78]] as const) g.poly("cloth", [[a, 0.059, d], [b, 0.059, d], [b, 0.059, c], [a, 0.059, c]], UP, [[0, 0], [1, 0], [1, 1], [0, 1]], tint, false, false); write(g, by("WIPE THEM", "AND YOU"), [-2.7, 0.063, 11.4], [-1, 0, 0], [0, 0, 1], 0.155, 0xf4e8d0, { middle: true, thick: 0.03 });
    for (const [x, t] of [[-1.4, 0xd8506a], [-4, 0xf0c040]] as V2[]) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + l(0, 1), r = 0.05 + (i / 9) * 0.13, h = l(0.16, 0.3), p: V3 = [x + Math.cos(a) * r, 0.3, 11.6 + Math.sin(a) * r], q: V3 = [x + Math.cos(a) * (r + 0.07), 0.3 + h, 11.6 + Math.sin(a) * (r + 0.07)]; scrap(g, [[p[0] - 0.035, p[1], p[2]], [p[0] + 0.035, p[1], p[2]], [q[0] + 0.006, q[1], q[2]], [q[0] - 0.006, q[1], q[2]]], i % 2 ? 0x5a8a44 : 0x467038); { const f = l(0.85, 1.15); lathe(g, "paint", q, [[0.012, -0.03], [0.04, -0.012], [0.046, 0.02], [0.034, 0.062], [0.01, 0.07]], { seg: 7, yaw: a, pitch: 0.2, tint: (u, j) => lin(t, f * (0.7 + j * 0.13) * (Math.round(u * 7) % 2 ? 0.86 : 1.06)) }); } } lathe(g, "paint", [x, 0.052, 11.6], [[0.24, 0], [0.26, 0.03], [0, 0.03]], { seg: 10, tint: 0xa8603c }); }
    const D: Face = { k: g, side: "z-", at: 11.93 }; on(D, "paint", -2.7, 2.375, 0.012, 0.27, 0.16, 0.024, { tint: 0x2a3a5a, bevel: 0.006 }); write(g, by("17", "34"), spot(D, -2.7, 2.455, 0.028), [-1, 0, 0], UP, 0.1, 0xe8c878, { middle: true, thick: 0.018 });
    // brooms and boots by the door, because somebody has to keep it like this
    for (const e of [0, 0.15]) { lathe(g, "rubber", [-0.62 + e, 0.05, 11.62], [[0.045, 0], [0.05, 0.05], [0.045, 0.26], [0.052, 0.27], [0.038, 0.27], [0, 0.2]], { seg: 7, tint: by(0x4a8a5a, 0xe0b040) }); lump(g, "rubber", [-0.62 + e, 0.05, 11.52], [0.045, 0.05, 0.09], () => lin(by(0x4a8a5a, 0xe0b040)), { seg: 6, rows: 2 }); }
  });
}
/** The lettering the box came with goes from under the board that covers half of it. */
export const lorry = (k: Kit, x: number, z: number, make: () => void) => repaint(k, make, ({ surf, lo, hi }) => (surf !== "profile" && surf !== "plating" && lo[1] > 1.7 && hi[1] < 3 && hi[2] - lo[2] < 0.02 && Math.abs(Math.abs((lo[2] + hi[2]) / 2 - z) - 1.13) < 0.05 && hi[0] < x + 1.7 ? [] : null));
/** A face for the lorry, and what the removal men leave in the back. */
export function lorryMarks(k: Kit, x: number, z: number, tint: number) {
  seen(k, (g) => placed(g, [x, 0, z], Math.PI / 2, () => { const F: Face = { k: g, side: "z+", at: 3.515 };
    for (const e of [-1, 1]) { on(F, "rubber", e * 0.72, 0.69, 0.01, 0.4, 0.32, 0.03, { tint: 0x3a3a3c, bevel: 0.01 }); lathe(g, "lens", [e * 0.72, 0.85, 3.54], [[0.13, 0], [0.12, 0.02], [0.06, 0.035], [0, 0.04]], { seg: 12, pitch: Math.PI / 2, tint: (_, j) => (j ? [0.95, 0.93, 0.85] : [0.45, 0.45, 0.45]) }); on(F, "paint", e * 0.98, 0.78, 0.0, 0.07, 0.14, 0.05, { tint: 0xf09028 }); rod(g, [e * 0.12, 1.6, 3.34], [e * 0.55, 2.0, 3.08], 0.008, 0x2a2a2c, "rubber", 4); }
    for (let i = 0; i < 5; i++) on(F, "enamel", 0, 0.73 + i * 0.062, 0.012, 0.94, 0.022, 0.02, { tint: 0xb8bcc0 }); on(F, "enamel", 0, 1.12, 0.004, 0.34, 0.09, 0.012, { tint: 0xc8ccd0, bevel: 0.004 }); on(F, "rubber", 0, 1.5, -0.13, 1.8, 0.035, 0.04, { tint: 0x2a2a2c }); g.box("paint", 0, 2.44, 2.55, 1.9, 0.03, 0.5, { solid: false, bevel: 0.01, tint: shade(tint, 0.8) });
    // rails to tie things to, quilts, and a mattress nobody has claimed
    for (const e of [-1, 1]) { for (const y of [1.5, 2.3]) rod(g, [e * 1.035, y, -3.8], [e * 1.035, y, 1.5], 0.018, 0xb8a888, "wood", 4); } for (const [zz, t] of [[-0.6, 0x5a7a9a], [0.5, 0x8a5a6a]] as V2[]) for (let i = 0; i < 4; i++) scrap(g, [[-1.02 + (i % 2) * 0.03, 1.5, zz + i * 0.18], [-1.02 + ((i + 1) % 2) * 0.03, 1.5, zz + (i + 1) * 0.18], [-1.0 + ((i + 1) % 2) * 0.05, 0.98 + (i % 2) * 0.03, zz + (i + 1) * 0.18], [-1.0 + (i % 2) * 0.05, 0.98 + ((i + 1) % 2) * 0.03, zz + i * 0.18]], shade(t, i % 2 ? 0.85 : 1.05));
    g.box("cloth", 0.93, 0.96, 0.2, 0.16, 1.35, 1.9, { solid: false, bevel: 0.05, roll: -0.03, tint: 0xf0e4d0 }); for (let i = 0; i < 6; i++) g.box("cloth", 0.925, 0.98, -0.6 + i * 0.32, 0.172, 1.3, 0.05, { solid: false, bevel: 0, roll: -0.03, tint: 0x8ab0c0 }); on({ k: g, side: "z-", at: 1.54 }, "wood", 0, 1.9, 0.01, 1.2, 0.3, 0.02, { tint: 0xf4ead4 }); write(g, "MIND THE PIANO", [0, 2.05, 1.505], [-1, 0, 0], UP, 0.13, 0x3a3028, { middle: true });
  }));
}
/** A bus with its stripe let stop at the doors, no floor showing through its nose, and a wheel that's joined to something. Lies along x with its doors to z-. */
export function busSides(k: Kit, make: () => void) {
  repaint(k, make, ({ surf, n, lo, hi }) => {
    if (surf === "tyre" && Math.abs(n[0]) > 0.9 && Math.abs(Math.abs(lo[0]) - 5.2) < 0.01 && lo[1] > 0.6 && hi[1] < 0.8) return []; if (surf === "paint" && n[2] < -0.9 && hi[0] - lo[0] > 5 && hi[1] - lo[1] < 0.12) return [cut((p) => p[0] - 0.62), cut((p) => -0.62 - p[0])]; return null;
  });
  seen(k, (g) => { const s = 0.7; rod(g, [4.95, 0.78, s], [4.58, 1.46, s], 0.025, 0x2a2c30, "rubber", 6); for (const a of [0, 2.09, 4.19]) rod(g, [4.555, 1.485, s], [4.555 + Math.cos(a) * 0.09, 1.485 + Math.cos(a) * 0.17, s + Math.sin(a) * 0.2], 0.01, 0x2a2c30, "rubber", 4); for (const x of [-0.62, 0.62]) rod(g, [x, 0.8, -1.2], [x, 2.4, -1.2], 0.016, 0xf0c040, "enamel", 5); for (const e of [-1, 1]) { lathe(g, "lens", [5.215, 0.95, e * 0.95], [[0.09, 0], [0.08, 0.015], [0, 0.03]], { seg: 10, roll: -Math.PI / 2, tint: 0xf4f0e0 }); } for (let i = 0; i < 4; i++) bit(g, "enamel", 5.22, 0.79 + i * 0.065, 0, 0.012, 0.02, 0.96, 0x9a9ea2); });
}

/** What makes a pillar a sundial. It's right twice a year. */
export function sundial(k: Kit, x: number, z: number) {
  seen(k, (g) => { const y = 0.97; lathe(g, "plaster", [x, 0, z], [[0.36, 0], [0.36, 0.1], [0.27, 0.14], [0.25, 0.2]], { seg: 14, tint: WHITE }); lathe(g, "plaster", [x, 0.78, z], [[0.17, 0], [0.24, 0.07], [0.33, 0.13], [0.345, 0.15], [0.345, 0.19]], { seg: 14, tint: WHITE }); lathe(g, "paint", [x, y, z], [[0.27, 0], [0.265, 0.012], [0, 0.012]], { seg: 18, tint: 0xb8904c }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r0 = i % 3 ? 0.21 : 0.17, w = i % 3 ? 0.005 : 0.01; g.poly("paint", [[x + c * r0 - s * w, y + 0.015, z + s * r0 + c * w], [x + c * 0.25 - s * w, y + 0.015, z + s * 0.25 + c * w], [x + c * 0.25 + s * w, y + 0.015, z + s * 0.25 - c * w], [x + c * r0 + s * w, y + 0.015, z + s * r0 - c * w]], UP, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x3a2c1c, false, false); }
    const T = 0.008; for (const e of [-1, 1]) scrap(g, [[x + e * T, y + 0.01, z - 0.14], [x + e * T, y + 0.01, z + 0.13], [x + e * T, y + 0.19, z + 0.13]], 0xc89c50); stick(g, "paint", [x, y + 0.016, z - 0.14], [x, y + 0.2, z + 0.13], 0.02, 0.012, 0xd8ac60); bird(g, [x + 0.26, y + 0.02, z - 0.1], 2.4, 1, 0x5a4a40, 0xc8663a); });
}
/** Chains with links in them, hooks, and seats people have sat on. */
export function swing(g: Kit, x: number, z: number, top: number, seat: number, tint: number) {
  for (const e of [-0.22, 0.22]) { const n = 18, h = (top - seat - 0.06) / n; for (let i = 0; i < n; i++) { const y = seat + 0.05 + i * h, w = 0.012, t = i % 2; scrapSteel(g, [[x + e - (t ? w : 0), y, z - (t ? 0 : w)], [x + e + (t ? w : 0), y, z + (t ? 0 : w)], [x + e + (t ? w : 0), y + h * 1.12, z + (t ? 0 : w)], [x + e - (t ? w : 0), y + h * 1.12, z - (t ? 0 : w)]]); } lathe(g, "enamel", [x + e, top - 0.05, z], [[0.02, -0.05], [0.028, 0], [0.012, 0.05]], { seg: 6, tint: STEEL }); lathe(g, "enamel", [x + e, seat + 0.035, z], [[0.03, 0], [0.02, 0.02], [0, 0.025]], { seg: 6, tint: STEEL }); }
  g.box("wood", x, seat - 0.005, z, 0.52, 0.04, 0.24, { solid: false, bevel: 0.012, tint }); for (const e of [-0.15, 0.15]) g.box("wood", x + e, seat - 0.03, z, 0.05, 0.028, 0.22, { solid: false, bevel: 0, tint: shade(tint, 0.7) });
}
const scrapSteel = (g: Kit, p: V3[]) => scrap(g, p, 0xb0b4b8);
/** The rest of the wash: a shirt, socks that don't pair up, and pegs along the line. It hangs along z at `x`. */
export function washing(k: Kit, x: number, by: By) {
  seen(k, (g) => { const y = (z: number) => 1.99 - 0.06 * (1 - ((z - 20.8) / 1.4) ** 2), hang = (z: number, pts: V2[], tint: number) => billows(g, () => scrap(g, pts.map(([a, b]): V3 => [x + 0.02 + 0.03 * Math.sin(b * 5 + z), y(z) + b, z + a]), tint), (p) => y(z) - p[1]), peg = (z: number) => bit(g, "wood", x, y(z) - 0.05, z, 0.016, 0.09, 0.022, 0xd8b078);
    hang(21.36, [[-0.17, 0], [0.17, 0], [0.19, -0.62], [-0.19, -0.6]], by(0x5fb4b0, 0xe88a72)); hang(21.36, [[-0.17, 0], [-0.19, -0.16], [-0.31, -0.3], [-0.36, -0.21]], by(0x54a4a0, 0xd87c66)); hang(21.36, [[0.17, 0], [0.36, -0.21], [0.31, -0.3], [0.19, -0.16]], by(0x54a4a0, 0xd87c66)); for (const [z, t] of [[21.86, 0xf4ece0], [22.02, 0xf0c040]] as V2[]) { hang(z, [[-0.045, 0], [0.045, 0], [0.045, -0.24], [-0.045, -0.26]], t); hang(z, [[0.045, -0.17], [0.13, -0.21], [0.12, -0.28], [-0.045, -0.27]], t); peg(z); } for (const z of [19.72, 20.3, 20.96, 21.22, 21.5]) peg(z);
    for (const z of [19.4, 22.2]) { bit(g, "wood", x, 2.02, z, 0.6, 0.07, 0.07, WHITE); lathe(g, "enamel", [x, 2.09, z], [[0.03, 0], [0.04, 0.03], [0, 0.06]], { seg: 7, tint: STEEL }); } crock(g, "bowl", [x + 0.5, 0, 21.5], 0.27, 0.26, luck([x, 0, 21], 84), { tint: 0xd8b078 }); lump(g, "cloth", [x + 0.5, 0.18, 21.5], [0.22, 0.14, 0.22], (u) => lin(u > 0.6 ? 0xf4ece0 : u > 0.3 ? by(0x9ad0c8, 0xf4b8a4) : 0x8ab0d0), { seg: 9, rows: 3 }); });
}
/** Steps, a rail to hold, and springs under the board. */
export function divingBoard(k: Kit, x: number, z: number) {
  seen(k, (g) => { for (const e of [-1, 1]) { rod(g, [x - 0.65, 0.04, z + e * 0.3], [x - 0.65, 1.2, z + e * 0.3], 0.022, 0xd0d4d8, "enamel", 6); rod(g, [x - 0.65, 1.2, z + e * 0.3], [x + 0.35, 1.2, z + e * 0.3], 0.022, 0xd0d4d8, "enamel", 6); rod(g, [x + 0.35, 1.2, z + e * 0.3], [x + 0.35, 0.56, z + e * 0.3], 0.022, 0xd0d4d8, "enamel", 6); } bit(g, "wood", x - 0.68, 0.24, z, 0.26, 0.04, 0.56, 0xd8d0c0); bit(g, "plaster", x, 0.42, z, 0.62, 0.09, 0.7, 0xf0f0ea, 0.01); for (const e of [-0.12, 0.12]) lathe(g, "enamel", [x + 0.55, 0.36, z + e], [[0.05, 0], [0.03, 0.03], [0.05, 0.06], [0.03, 0.09], [0.05, 0.12], [0.03, 0.15]], { seg: 7, tint: STEEL }); bit(g, "enamel", x + 0.55, 0.3, z, 0.14, 0.06, 0.4, STEEL); g.poly("carpet", [[x - 0.3, 0.566, z + 0.21], [x + 1.95, 0.566, z + 0.21], [x + 1.95, 0.566, z - 0.21], [x - 0.3, 0.566, z - 0.21]], UP, [[0, 0], [2.2, 0], [2.2, 0.42], [0, 0.42]], 0xf4fbff, false, false); bit(g, "paint", x + 2.0, 0.5, z, 0.03, 0.064, 0.51, 0xe05a48);
    const N: Face = { k: g, side: "x-", at: x - 0.25 }; write(g, "NO SHOES", spot(N, z, 0.24, 0.006), [0, 0, 1], UP, 0.09, 0x3a6a78, { middle: true }); });
}
/** Hinges, handles and boards for the shelter's hatch, and a sign you can read. */
export function hatch(k: Kit, x: number, z: number, front: number, by: By) {
  seen(k, (g) => { const tint = by(0x3f9a98, 0xe07a62); for (const e of [-1, 1]) placed(g, [x + e * 1.3, 0.93, z], 0, () => { for (let i = 0; i < 5; i++) { const s = -0.42 + i * 0.21; g.box("wood", s, 0, 0, 0.2, 0.05, 2.36, { solid: false, bevel: 0.006, tint: near(luck([x + e, s, z], i), tint, 0.1) }); } for (const q of [-0.85, 0.85]) { g.box("wood", 0, 0.05, q, 1.03, 0.035, 0.13, { solid: false, bevel: 0.004, tint: shade(tint, 0.82) }); g.box("enamel", -e * 0.28, 0.085, q, 0.44, 0.012, 0.05, { solid: false, bevel: 0, tint: 0x3a3e44 }); } const h = e * 0.36; for (const q of [-0.12, 0.12]) rod(g, [h, 0.05, q], [h, 0.12, q], 0.012, 0x3a3e44, "enamel", 5); rod(g, [h, 0.12, -0.12], [h, 0.12, 0.12], 0.012, 0x3a3e44, "enamel", 5); }, { roll: e * -1.1 });
    const F: Face = { k: g, side: "z-", at: front }; on(F, "wood", x, 0.36, 0.03, 1.72, 0.42, 0.04, { tint: 0xf8f0dc, bevel: 0.01 }); for (const e of [-0.78, 0.78]) lathe(g, "enamel", spot(F, x + e, 0.57, 0.05), [[0.02, 0], [0, 0.012]], { seg: 6, pitch: -Math.PI / 2, tint: 0x6a6e72 }); write(g, by("PRIVATE", "KEEP OUT"), spot(F, x, 0.57, 0.062), [-1, 0, 0], UP, 0.24, 0xb83a28, { middle: true, thick: 0.04 }); });
}
/** The bench by the shed, with its tools on a board and its board on the shed. Its back is to x-. */
export function pottingBench(k: Kit, x: number, z: number, by: By) {
  seen(k, (g) => { tools({ k: g, side: "x+", at: x + 0.03 }, z - 0.2, 1.2, by(0x4f8a94, 0x9a5a54)); const l = luck([x, 0, z], 85); for (const [dz, r] of [[0.62, 0.09], [0.4, 0.075], [0.6, 0.06]] as V2[]) crock(g, "planter", [x + 0.3 + (r - 0.06) * 6, 0.9, z + dz], r, r * 1.7, l, { tint: 0xc87848, seg: 14 }); duck(g, [x + 0.62, 0.9, z + 0.02], 1.2, 1); });
}
