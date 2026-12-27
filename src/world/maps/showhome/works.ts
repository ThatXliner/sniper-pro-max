import type { Kit } from "../../kit";
import { on, spot, type Face, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, lump, near, pare, seen, under } from "../../parts/hand";
import { placed, rgb, stick } from "../../parts/mesh";
import { cone, crock, mug, posy, scrap, write } from "../../parts/odds";
import { rod, shade } from "../../steelwork";
import { bill, clock, framed, goods, hazard, print } from "../stacked/dressing";
import { curtains } from "./indoors";

/*
 * Under the street and over it: what each family laid in for the end of the world, the crane, the house it's holding, and the van that came because of the crowd.
 */

type By = <T>(own: T, theirs: T) => T;
const UP: V3 = [0, 1, 0], LOW = -3.3, WHITE = 0xfbf7ee;
const bit = (g: Kit, s: Parameters<Kit["box"]>[0], x: number, y: number, z: number, w: number, h: number, d: number, tint: number, bevel = 0) => pare(g, () => g.box(s, x, y, z, w, h, d, { solid: false, bevel, tint }), under);

/** One family's end of the shelter, and the passage to it. */
export function dugout(k: Kit, by: By) {
  seen(k, (g) => {
    const l = luck([9, LOW, 0], 95), S: Face = { k: g, side: "z-", at: 3.4 }, N: Face = { k: g, side: "z+", at: -3.4 }, W: Face = { k: g, side: "x+", at: 14.85 }, E: Face = { k: g, side: "x-", at: 17.55 }, C: Face = { k: g, side: "x+", at: 0.08 };
    // enough tins to see it out, in the same places the plain ones stood
    for (const [i, x] of [13, 11.2].entries()) for (const [j, y] of [0.165, 0.645, 1.125, 1.605].entries()) goods({ ...S, at: 3.35 }, x, LOW + y, 1.36, 0.34, 0.4, i * 4 + j); write(g, "ONE A DAY", spot({ ...S, at: 2.94 }, 13, LOW + 1.97, 0.012), [-1, 0, 0], UP, 0.045, WHITE, { middle: true });
    // over the bed: a view, since there isn't one
    curtains(S, 7.4, LOW + 1.25, 1.1, 0.72, by(0x8accd4, 0xf4b89c), true); on(S, "paint", 7.4, LOW + 1.19, 0.015, 1.16, 0.84, 0.03, { tint: WHITE }); print(S, "nap", 7.4, LOW + 1.61, 1.04, { h: 0.68, out: 0.034 }); on(S, "paint", 7.4, LOW + 1.27, 0.03, 0.03, 0.7, 0.03, { tint: WHITE });
    framed(N, by("street", "octopus"), 6.7, LOW + 1.6, 0.7, 0xc89058); clock(N, 11, LOW + 1.95, 0.17, by(0x3f9a98, 0xe07a62)); bill(N, "soup", 7.9, LOW + 1.65, 0.8); bill(C, "menu", 2.4, LOW + 1.75, 0.62); framed(E, by("chicken", "cat"), 1.7, LOW + 1.6, 0.66, 0xf4ece0);
    // days crossed off by the light switch, five at a time, until it got dull
    for (let j = 0; j < 9; j++) { const x = 5.2 - (j % 5) * 0.3, y = LOW + 1.7 - Math.floor(j / 5) * 0.24, n = j === 8 ? 2 : 4; for (let i = 0; i < n; i++) stick(g, "paint", spot(N, x + i * 0.045, y, 0.004), spot(N, x + i * 0.045 + l(-0.008, 0.008), y + 0.15, 0.004), 0.01, 0.004, 0x4a4440); if (n === 4) stick(g, "paint", spot(N, x - 0.03, y + 0.03, 0.007), spot(N, x + 0.165, y + 0.12, 0.007), 0.01, 0.004, 0x4a4440); }
    // a birthday, for one: cake, candle, hat and flags
    const y = LOW + 1.16; lathe(g, "paint", [9.3, y, -3.05], [[0.17, 0], [0.19, 0.012], [0, 0.012]], { seg: 14, tint: 0xe8f0f0 }); lathe(g, "plaster", [9.3, y + 0.012, -3.05], [[0.13, 0], [0.135, 0.07], [0.12, 0.085], [0, 0.09]], { seg: 14, tint: (u, j) => rgb(j ? 0xfff0f4 : Math.round(u * 14) % 2 ? 0xf090a8 : 0xc87898) }); for (let i = 0; i < 7; i++) lump(g, "paint", [9.3 + Math.cos(i * 0.9) * 0.1, y + 0.1, -3.05 + Math.sin(i * 0.9) * 0.1], [0.016, 0.016, 0.016], () => rgb(0xd02838), { seg: 5, rows: 2 }); rod(g, [9.3, y + 0.1, -3.05], [9.3, y + 0.18, -3.05], 0.006, 0x8ac8e8, "paint", 5); lump(g, "lampWarm", [9.3, y + 0.2, -3.05], [0.008, 0.02, 0.008], () => [1, 1, 1], { seg: 5, rows: 2, whole: true }); lathe(g, "paint", [9.72, y, -3.12], [[0.075, 0], [0, 0.21]], { seg: 9, tint: (u) => rgb(Math.round(u * 9) % 2 ? 0xf0c040 : 0x3f9a98) }); mug(g, [9.0, y, -3.0], l); posy(g, [9.02, y, -3.2], l, 5);
    let p: V3 = [7.7, LOW + 2.18, -3.38]; for (let i = 1; i <= 12; i++) { const t = i / 12, q: V3 = [7.7 + 3.2 * t, LOW + 2.18 - Math.sin(t * Math.PI) * 0.2, -3.38]; rod(g, p, q, 0.004, 0xf4ece0, "cloth", 3); scrap(g, [p, q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.2, p[2]]], [0xe07a62, 0xf4dc94, 0x3f9a98, 0xf07a90][i % 4]!); p = q; }
    // whatever stands at the far end has something on it
    if (by(true, false)) { for (const e of [-0.12, 0.12]) { const x = 4.4 + e; g.poly("paint", [[x + 0.11, LOW + 1.0, 2.94], [x - 0.11, LOW + 1.0, 2.94], [x - 0.11, LOW + 1.27, 2.955], [x + 0.11, LOW + 1.27, 2.955]], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xf8f4e4, false, false); for (let i = 0; i < 5; i++) stick(g, "paint", [x - 0.085, LOW + 1.04 + i * 0.045, 2.934], [x + 0.085, LOW + 1.04 + i * 0.045, 2.934], 0.004, 0.008, 0x3a3a3a); } for (const e of [-0.6, 0.6]) { lathe(g, "enamel", [4.4 + e, LOW + 1.2, 3.12], [[0.05, 0], [0.012, 0.02], [0.012, 0.1], [0.035, 0.12]], { seg: 7, tint: 0xd8b060 }); lathe(g, "paint", [4.4 + e, LOW + 1.32, 3.12], [[0.018, 0], [0.018, 0.12], [0, 0.125]], { seg: 6, tint: 0xf4ecd4 }); } framed(S, "fish", 4.4, LOW + 1.75, 0.6, 0xc89058); for (let i = 0; i < 24; i++) bit(g, "paint", 5.02 - i * 0.053, LOW + 0.727, 2.83, 0.048, 0.012, 0.14, WHITE); }
    // pipes along the top of the passage, with a wheel on one, and the way back up
    for (const [x, r, t] of [[15.0, 0.06, 0xd8d0c0], [15.13, 0.035, by(0x3f9a98, 0xe07a62)]] as const) rod(g, [x, -1.12, 3.6], [x, -1.12, 26.6], r, t, "enamel", 7); for (let z = 4.6; z < 26; z += 3) { on(W, "enamel", z, -1.22, 0.16, 0.05, 0.03, 0.32, { tint: 0x8a9094 }); on(W, "enamel", z, -1.22, 0.02, 0.08, 0.2, 0.02, { tint: 0x8a9094 }); }
    for (const z of [8, 16]) { lathe(g, "enamel", [15.13, -1.12, z], [[0.055, -0.05], [0.055, 0.05]], { seg: 7, pitch: Math.PI / 2, tint: 0x8a9094 }); lathe(g, "enamel", [15.27, -1.12, z], [[0.09, 0], [0.105, 0.015], [0.09, 0.03], [0.07, 0.015], [0.09, 0]], { seg: 10, roll: -Math.PI / 2, tint: 0xd84a38 }); }
    for (const [z, a, e] of [[20.6, "WAY OUT", 1], [7.6, by("TEAL SIDE", "PINK SIDE"), -1]] as const) { on(E, "paint", z, LOW + 1.5, 0.012, 1.6, 0.34, 0.024, { tint: by(0x3f8a8c, 0xc86a58) }); write(g, a, spot(E, z, LOW + 1.67, 0.032), [0, 0, 1], UP, 0.17, WHITE, { middle: true, thick: 0.026 }); const o = e * 0.98; g.poly("paint", ([[o, 0.12 * e], [o, -0.12 * e], [o + e * 0.24, 0]] as V2[]).map(([u, v]) => spot(E, z + u, LOW + 1.67 + v, 0.01)), [-1, 0, 0], [[0, 0], [0, 1], [1, 0]], by(0x3f8a8c, 0xc86a58), false, false); }
    // somebody has been bored down here: hopscotch, in chalk
    for (let i = 0; i < 6; i++) { const z = 11.4 + i * 0.46, two = i === 2 || i === 4; for (const x of two ? [15.96, 16.44] : [16.2]) { for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) stick(g, "paint", [x + a[0] * 0.22, LOW + 0.008, z + a[1] * 0.21], [x + b[0] * 0.22, LOW + 0.008, z + b[1] * 0.21], 0.02, 0.004, 0xf4f0f4); write(g, String([1, 2, 3, 4, 5, 7][i]), [x, LOW + 0.009, z], [1, 0, 0], [0, 0, -1], 0.2, 0xf4f0f4, { middle: true, thick: 0.022 }); } }
  });
}

/** Chalk or no chalk: tracks with plates and rollers, a cab with a frame round its glass, and a lamp. */
export function craneMarks(k: Kit, wheels: () => void, Y: number) {
  instead(k, wheels, (g) => { for (const s of [-1, 1]) {
    const z = s * 1.55, out = z + s * 0.35, F: Face = { k: g, side: s > 0 ? "z+" : "z-", at: out }; for (let i = 0; i < 20; i++) bit(g, "plating", -21.72 + i * 0.245, 0.945, z, 0.19, 0.03, 0.74, 0x6a6e74); for (const x of [-21.89, -16.91]) for (const y of [0.25, 0.51]) g.box("plating", x, y, z, 0.05, 0.19, 0.46, { solid: false, bevel: 0, tint: 0x6a6e74 }); for (let i = 0; i < 20; i++) for (const y of [0.02, 0.86]) on(F, "plating", -21.72 + i * 0.245, y, 0.012, 0.19, 0.07, 0.03, { tint: 0x7a7e84 });
    on(F, "paint", -19.4, 0.16, 0.006, 4.3, 0.62, 0.012, { tint: 0x26282c }); for (let i = 0; i < 6; i++) { const end = i === 0 || i === 5, x = -21.2 + i * 0.72, r = end ? 0.33 : 0.21, y = end ? 0.47 : 0.33; lathe(g, "paint", [x, y, out], [[r, 0], [r, 0.07], [r * 0.78, 0.08], [r * 0.72, 0.045], [r * 0.32, 0.05], [r * 0.26, 0.1], [0, 0.11]], { seg: end ? 16 : 13, pitch: (s * Math.PI) / 2, tint: (_, j) => rgb(j < 3 ? Y : j < 5 ? shade(Y, 0.6) : 0x8a8e90) }); } for (const x of [-20, -18.8]) lathe(g, "paint", [x, 0.72, out], [[0.08, 0], [0.08, 0.06], [0, 0.07]], { seg: 12, pitch: (s * Math.PI) / 2, tint: Y }); on(F, "paint", -19.4, 0.56, 0.04, 2.6, 0.08, 0.05, { tint: Y });
  } });
  seen(k, (g) => {
    const S: Face = { k: g, side: "z+", at: 1.62 }, X: Face = { k: g, side: "x+", at: -17.58 }, frame = (f: Face, u: number, y: number, w: number, h: number) => { for (const e of [0, h]) on(f, "rubber", u, y + e - 0.025, 0.012, w + 0.05, 0.05, 0.024, { tint: 0x4a4a4e }); for (const e of [-w / 2, w / 2]) on(f, "rubber", u + e, y, 0.012, 0.05, h, 0.024, { tint: 0x4a4a4e }); }; frame(S, -18.3, 2.6, 1.1, 0.95); frame(X, 1.17, 2.6, 0.65, 0.95); on(S, "rubber", -18.42, 2.6, 0.01, 0.03, 0.95, 0.02, { tint: 0x4a4a4e }); rod(g, spot(X, 1.0, 2.62, 0.03), spot(X, 1.3, 3.2, 0.03), 0.008, 0x1a1a1c, "rubber", 4); on(S, "enamel", -18.72, 2.52, 0.04, 0.05, 0.02, 0.05, { tint: 0xc8ccd0 }); rod(g, spot(S, -18.98, 2.35, 0.05), spot(S, -18.98, 3.1, 0.05), 0.012, 0x2a2c30, "enamel", 5);
    lathe(g, "paint", [-18.7, 3.8, 1.2], [[0.08, 0], [0.08, 0.05], [0.065, 0.06], [0.055, 0.17], [0, 0.2]], { seg: 9, tint: (_, j) => (j < 2 ? [0.02, 0.02, 0.02] : [0.9, 0.35, 0.02]) }); for (const s of [-1, 1]) { const F: Face = { k: g, side: s > 0 ? "z+" : "z-", at: s * 1.5 }; hazard(F, -21.7, -17.7, 1.04, 0.14, 0.01, Y); for (let i = 0; i < 4; i++) on(F, "rubber", -21.1 + i * 0.16, 1.5, 0.004, 0.09, 0.46, 0.008, { tint: 0x2e3034 }); write(g, "12T", spot(F, -20.05, 1.97, 0.012), [s, 0, 0], UP, 0.24, 0x2b3036, { middle: true, thick: 0.05 }); }
    const B: Face = { k: g, side: "x-", at: -22.6 }; hazard(B, -1.5, 1.5, 1.15, 0.2, 0.012, Y); for (const z of [-1.1, 1.1]) lathe(g, "lens", [-22.62, 2.6, z], [[0.09, 0], [0.08, 0.03], [0, 0.04]], { seg: 9, roll: Math.PI / 2, tint: 0xd84030 });
    // something for the feet to grip on the boxes people climb by, and a cone on the deck
    for (const s of [-1, 1]) for (const [y, z, d] of [[0.5, s * 2.7, 1], [1.5, s * 1.75, 0.5]] as const) for (const x of [-21.15, -20.05]) bit(g, "enamel", x, y - 0.05, z, 0.05, 0.056, d + 0.012, 0x5a6066); cone(g, [-20.9, 2.225, -1.1], 0.4);
  });
}
/** Two pallets of bricks, banded, with the top of one broken into. `at` is its middle. */
export function bricks(k: Kit, x: number, z: number, was: () => void) {
  instead(k, was, (g) => { const l = luck([x, 0, z], 96); for (const [i, h] of [1.02, 0.86].entries()) { const X = x + (i - 0.5) * 0.93, W = 0.88; for (const e of [-0.36, 0, 0.36]) bit(g, "wood", X, 0, z + e, W, 0.1, 0.09, 0xc8a880); for (let j = 0; j < 5; j++) bit(g, "wood", X - 0.36 + j * 0.18, 0.1, z, 0.13, 0.025, W, near(l, 0xd0b088, 0.1)); g.box("tanBrick", X, 0.125, z, W - 0.04, h - 0.125, W - 0.04, { solid: false, bevel: 0, tint: near(l, 0xf4dccc, 0.06) }); for (const e of [-0.22, 0.22]) { bit(g, "enamel", X + e, 0.12, z, 0.03, h - 0.115, W - 0.03, 0x5a8aa8); }
    if (i) for (let j = 0; j < 7; j++) bit(g, "tanBrick", X - 0.28 + (j % 3) * 0.24, h + Math.floor(j / 4) * 0.066, z - 0.25 + ((j * 5) % 7) * 0.08, 0.215, 0.065, 0.1, near(l, 0xf0c8b4, 0.14)); } bit(g, "tanBrick", x + 0.2, 0.03, z + (z > 0 ? -0.66 : 0.66), 0.215, 0.065, 0.1, 0xe8b8a0); crock(g, "bowl", [x - 0.45, 1.02, z], 0.12, 0.1, l, { tint: 0x5a5e64 }); });
}
/** A van you could buy something from: a counter with an awning, what they've got, and a cone on the roof the size of a child. */
export function ices(k: Kit, x: number, z: number) {
  seen(k, (g) => { for (const s of [-1, 1]) {
    const f: Face = { k: g, side: s > 0 ? "x+" : "x-", at: x + s * 0.97 }, w = 1.3, u = z; on(f, "paint", u, 1.02, 0.02, w + 0.14, 0.94, 0.05, { tint: WHITE, bevel: 0.008 }); on(f, "paint", u, 1.09, 0.028, w, 0.8, 0.05, { tint: 0x2c2a32 }); on(f, "paint", u, 1.0, 0.16, w + 0.2, 0.045, 0.32, { tint: 0xf4ece0, bevel: 0.01 });
    // tubs and a stack of cornets behind the glass
    for (const [i, t] of [0xf4a0b0, 0xf8ecc8, 0x7a4a34, 0xa8d8b0].entries()) { const p = spot(f, u - 0.42 + i * 0.2, 1.08, 0.09); lathe(g, "paint", p, [[0.07, 0], [0.085, 0.09]], { seg: 9, tint: 0xd0d4d8 }); lump(g, "plaster", [p[0], p[1] + 0.08, p[2]], [0.078, 0.06, 0.078], () => rgb(t), { seg: 8, rows: 2 }); } for (let i = 0; i < 4; i++) { const p = spot(f, u + 0.46, 1.06 + i * 0.05, 0.1); lathe(g, "paint", p, [[0, 0], [0.04, 0.13]], { seg: 7, tint: near(luck(p, i), 0xd8a050, 0.1) }); }
    const n = 8; for (let i = 0; i < n; i++) { const a = u - (w + 0.3) / 2 + ((w + 0.3) * i) / n, b = a + (w + 0.3) / n, t = i % 2 ? 0xfbf7ee : 0xf07a90, m = (a + b) / 2; scrap(g, [spot(f, a, 2.06, 0.03), spot(f, b, 2.06, 0.03), spot(f, b, 1.88, 0.5), spot(f, a, 1.88, 0.5)], t); scrap(g, [spot(f, a, 1.88, 0.5), spot(f, b, 1.88, 0.5), spot(f, b, 1.8, 0.505), spot(f, m, 1.75, 0.507), spot(f, a, 1.8, 0.505)], shade(t, 0.92)); } for (const e of [-1, 1]) rod(g, spot(f, u + e * 0.78, 1.7, 0.02), spot(f, u + e * 0.78, 1.88, 0.48), 0.009, 0xc8ccd0, "enamel", 4);
    const yaw: V3 = [0, 0, -s]; on(f, "paint", u, 0.62, 0.012, 1.5, 0.3, 0.024, { tint: 0xe05a70, bevel: 0.006 }); write(g, "ICES", spot(f, u, 0.77, 0.032), yaw, UP, 0.22, WHITE, { middle: true, thick: 0.04 }); print(f, "cone", u + 0.95, 1.5, 0.3, { out: 0.012, tilt: 0.06 }); print(f, "cone", u - 0.95, 1.5, 0.3, { out: 0.012, tilt: -0.05 });
  }
    const c = rgb(0xe0a050), y = 2.24; lathe(g, "paint", [x, y, -1.2], [[0.05, 0], [0.12, 0.2], [0.2, 0.42], [0.29, 0.66], [0.33, 0.66], [0.33, 0.76], [0.26, 0.76]], { seg: 14, tint: (u, j) => { const f = (Math.round(u * 14) + j) % 2 ? 1 : 0.68; return [c[0] * f, c[1] * f, c[2] * f]; } }); lathe(g, "plaster", [x, y + 0.72, -1.2], [[0.3, 0], [0.37, 0.05], [0.36, 0.13], [0.26, 0.2], [0.29, 0.25], [0.27, 0.33], [0.16, 0.4], [0.17, 0.44], [0.12, 0.52], [0, 0.64]], { seg: 14, yaw: 0.3, tint: 0xfff6f0 }); g.box("paint", x + 0.17, y + 1.0, -1.2, 0.1, 0.62, 0.1, { solid: false, bevel: 0, roll: -0.42, tint: 0x6a3c28 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.36 - (i % 4) * 0.06; bit(g, "paint", x + Math.cos(a) * r, y + 0.8 + (i % 4) * 0.09, -1.2 + Math.sin(a) * r, 0.05, 0.016, 0.02, [0xe05a70, 0x5fb0ac, 0xf0c040][i % 3]!); }
  });
}
/** The underneath of the house nobody was meant to see, and curtains, because it is a home. */
export function hanging(k: Kit, y: number) {
  seen(k, (g) => {
    for (let i = 0; i < 9; i++) stick(g, "wood", [-3.0 + i * 0.75, y - 0.34, -2.4], [-3.0 + i * 0.75, y - 0.34, 2.4], 0.05, 0.09, 0xd8b888); write(g, "OTHER WAY UP", [0, y - 0.402, 0.55], [1, 0, 0], [0, 0, 1], 0.42, 0x3a2c24, { middle: true, thick: 0.05 });
    // pipes and wires that used to go somewhere
    for (const [x, z, r, h, t] of [[-1.8, 1.2, 0.055, 0.5, 0x9aa0a4], [-1.6, 1.2, 0.02, 0.62, 0xc87a4c], [-1.5, 1.2, 0.02, 0.42, 0xc87a4c]] as const) { rod(g, [x, y - 0.3, z], [x, y - 0.3 - h, z], r, t, "enamel", 7); lathe(g, "enamel", [x, y - 0.3 - h, z], [[r, 0.05], [r * 1.35, 0.05], [r * 1.35, 0], [r * 0.7, 0], [r * 0.7, 0.03]], { seg: 7, tint: shade(t, 0.8) }); } for (const [x, z, a, t] of [[1.9, -1, 0.3, 0xd84a38], [2, -1, -0.5, 0x3a7ac0], [1.94, -0.9, 0.9, 0xf0c040]] as const) { let p: V3 = [x, y - 0.3, z]; for (let i = 1; i < 5; i++) { const q: V3 = [x + Math.sin(i * 0.9 + a) * 0.09, y - 0.3 - i * 0.17, z + a * i * 0.05]; rod(g, p, q, 0.009, t, "rubber", 4); p = q; } }
    for (const s of [-1, 1]) curtains({ k: g, side: s > 0 ? "x-" : "x+", at: s * 3.18 }, 0, y + 0.85, 1.4, 1.2, 0xe88a72, true); framed({ k: g, side: "z-", at: 2.28 }, "street", 2.3, y + 1.6, 0.5, 0xc89058); lathe(g, "paint", [-2.35, y + 1.16, 2.02], [[0.1, 0], [0.1, 0.02], [0.03, 0.04], [0.03, 0.12], [0, 0.12]], { seg: 9, tint: 0x3f9a98 }); placed(g, [2.1, y + 0.7, -1.9], 0.3, () => bit(g, "cloth", 0, 0, 0, 0.36, 0.3, 0.12, 0xf0c860, 0.05));
  });
}
