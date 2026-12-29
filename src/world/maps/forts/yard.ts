/** What stands about in the yards, drawn properly. All of it is only looked at: the plain shapes these take the place of still stop feet and bullets. Each is drawn round 0,0,0 with its back at z 0, looking along +z, unless it says otherwise. */
import type { Kit } from "../../kit";
import { on, spot, type Face } from "../../parts/forms";
import { billows, blend, lathe, luck, near, pare, under, uneven, type Luck } from "../../parts/hand";
import { mix, noise, placed, rgb, skin, stick, type V2, type V3 } from "../../parts/mesh";
import { bottle, mug, scrap, star } from "../../parts/odds";

const bit = (g: Kit, s: Parameters<Kit["box"]>[0], x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: object = {}) => g.box(s, x, y, z, w, h, d, { solid: false, bevel: 0, tint, ...o });
const TWINE = 0xc07a3a;

/** Three bales of hay, tied, and shedding. */
export function hay(g: Kit, l: Luck) {
  for (const [x, y, t] of [[-0.42, 0, 0.04], [0.42, 0, -0.05], [0.02, 0.46, 0.1]] as const) placed(g, [x, y, 0.46], t, () => {
    const c = near(l, 0xe8cc90, 0.1); pare(g, () => bit(g, "thatch", 0, 0, 0, 0.82, 0.46, 0.86, c, { bevel: 0.035 }), y ? () => false : under);
    // the twine bites in, so it lies flush with the hay and the corners stand proud
    for (const e of [-0.2, 0.2]) { const u = e + l(-0.02, 0.02), w = 0.007, R: V2[] = [[0, -0.433], [0.462, -0.433], [0.462, 0.433], [0, 0.433]]; for (let i = 0; i < 3; i++) { const a = R[i]!, b = R[i + 1]!, n: V3 = i === 1 ? [0, 1, 0] : [0, 0, i ? 1 : -1]; g.poly("cloth", i === 1 ? [[u - w, a[0], b[1]], [u + w, a[0], b[1]], [u + w, a[0], a[1]], [u - w, a[0], a[1]]] : i ? [[u - w, 0, 0.433], [u + w, 0, 0.433], [u + w, 0.462, 0.433], [u - w, 0.462, 0.433]] : [[u + w, 0, -0.433], [u - w, 0, -0.433], [u - w, 0.462, -0.433], [u + w, 0.462, -0.433]], n, [[0, 0], [0.01, 0], [0.01, 0.4], [0, 0.4]], TWINE, false); } }
    for (let i = 0; i < 9; i++) { const u = l(-0.4, 0.4), v = l(0.05, 0.44), a = l(-0.09, 0.09), q = l(-0.06, 0.06); scrap(g, [[u, v, 0.425], [u + 0.012, v, 0.425], [u + a, v + q, 0.48]], l.pick([0xe8cc88, 0xc8a860, 0xf0dca0])); }
  });
  for (let i = 0; i < 26; i++) { const x = l(-1.05, 1.05), z = l(0.2, 1.35), a = l(0, 3.14), s = l(0.05, 0.14), c = Math.cos(a) * s, d = Math.sin(a) * s; scrap(g, [[x, 0.018, z], [x + 0.01, 0.018, z + 0.01], [x + c, 0.024, z + d]], l.pick([0xd8bc78, 0xb89850, 0xe8d090])); }
}
/** A joiner's bench that's been used: a vice, a job half done, tins, shavings. `board` hangs the tools up behind it. */
export function bench(g: Kit, l: Luck, board: boolean) {
  const top = 0xb08860, leg = 0x8a6448;
  for (let i = 0; i < 4; i++) bit(g, "woodLight", l(-0.012, 0.012), 0.84, 0.1 + i * 0.2, 2, 0.06, 0.192, near(l, 0xb89870, 0.12));
  bit(g, "wood", 0, 0.7, 0.71, 1.86, 0.14, 0.05, top); for (const x of [-0.88, 0.88]) { for (const z of [0.1, 0.7]) pare(g, () => bit(g, "wood", x, 0, z, 0.1, 0.84, 0.1, near(l, leg, 0.1)), (_x, y) => Math.abs(y) > 0.9); bit(g, "wood", x, 0.7, 0.4, 0.06, 0.1, 0.52, leg); bit(g, "wood", x, 0.22, 0.4, 0.06, 0.08, 0.52, leg); }
  for (let i = 0; i < 3; i++) bit(g, "wood", l(-0.02, 0.02), 0.3, 0.2 + i * 0.2, 1.84, 0.028, 0.18, near(l, 0x9a7450, 0.12));
  // the vice on the front, open by the thickness of what's in it
  placed(g, [-0.62, 0.9, 0.76], 0, () => { bit(g, "enamel", 0, -0.09, -0.02, 0.2, 0.1, 0.1, 0x3f5d70); bit(g, "enamel", 0, 0, 0.0, 0.18, 0.09, 0.035, 0x4a6a7c); bit(g, "enamel", 0, 0, 0.085, 0.18, 0.09, 0.035, 0x4a6a7c); bit(g, "enamel", 0, -0.09, 0.075, 0.1, 0.1, 0.06, 0x3f5d70); g.cyl("zinc", 0, -0.045, 0.1, 0.014, 0.014, 0.16, 7, { solid: false, pitch: Math.PI / 2, tint: 0xb8c0c4 }); stick(g, "zinc", [-0.09, -0.1, 0.245], [0.09, 0.0, 0.245], 0.014, 0.014, 0xb8c0c4); });
  bit(g, "woodLight", -0.62, 0.87, 0.803, 0.09, 0.36, 0.045, 0xd8b888);
  // a saw left lying in a job half cut
  const s = l(-0.1, 0.1); bit(g, "woodLight", -0.12 + s, 0.9, 0.42, 0.72, 0.035, 0.14, 0xe0c498, { yaw: 0.12 }); g.poly("zinc", [[0.03, 0.95, 0.68], [0.08, 0.95, 0.66], [0.02, 0.945, 0.22], [-0.12, 0.945, 0.2]], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 0.4], [0, 0.4]], 0xc8d0d4, false); bit(g, "wood", 0.06, 0.935, 0.72, 0.11, 0.03, 0.1, 0x8a4a30, { yaw: 0.2 });
  for (const [x, z, r, h, c] of [[-0.86, 0.22, 0.045, 0.12, 0xa84a38], [-0.75, 0.16, 0.05, 0.1, 0xc8a050], [0.9, 0.3, 0.05, 0.14, 0x4a6a5a]] as const) lathe(g, "paint", [x, 0.9, z], [[r, 0], [r, h], [r * 0.86, h], [r * 0.86, h * 0.75], [0, h * 0.75]], { seg: 9, tint: (_, j) => rgb(j > 2 ? blend(c, 0xffffff, 0.35) : c) });
  if (l.one(2)) mug(g, [-0.42, 0.9, 0.18], l); else bottle(g, [-0.42, 0.9, 0.16], l);
  // curls from the plane, on the bench and under it
  for (let i = 0; i < 22; i++) { const low = i > 7, x = low ? l(-0.8, 0.8) : l(-0.5, 0.35), z = low ? l(0.5, 1.2) : l(0.25, 0.7), y = low ? 0.018 : 0.904, a = l(0, 6.28), w = 0.014, n = l(0.02, 0.045), c = Math.cos(a), d = Math.sin(a); scrap(g, [[x - d * w, y, z + c * w], [x + d * w, y, z - c * w], [x + d * w + c * n, y + n * 0.8, z - c * w + d * n], [x - d * w + c * n, y + n * 0.8, z + c * w + d * n]], l.pick([0xe8cc98, 0xd8b480, 0xf0dcb0])); }
  // boards kept on the shelf for something
  for (let i = 0; i < 3; i++) bit(g, "woodLight", 0.3 + l(-0.1, 0.1), 0.33 + i * 0.03, 0.4 + l(-0.05, 0.05), 1.0 + l(0, 0.3), 0.026, 0.16, near(l, 0xc8a478, 0.16), { yaw: l(-0.06, 0.06) }); lathe(g, "zinc", [-0.55, 0.33, 0.42], [[0.1, 0], [0.13, 0.22], [0.135, 0.22], [0.12, 0.2], [0, 0.05]], { seg: 10, tint: (_, j) => (j > 2 ? [0.2, 0.2, 0.2] : [0.62, 0.66, 0.68]) });
  if (!board) return;
  for (let i = 0; i < 4; i++) bit(g, "wood", 0, 1.2 + i * 0.19, 0.02, 2, 0.184, 0.03, near(l, 0x9a7a58, 0.1));
  for (let i = 0; i < 7; i++) { const x = -0.84 + i * 0.27 + l(-0.03, 0.03), kind = (i * 3 + 1) % 4, y = 1.82; bit(g, "zinc", x, y, 0.05, 0.012, 0.012, 0.05, 0x9aa0a4);
    if (kind === 0) { bit(g, "wood", x, y - 0.34, 0.055, 0.032, 0.34, 0.026, 0xc89060); bit(g, "enamel", x, y - 0.02, 0.058, 0.13, 0.045, 0.04, 0x40464c); } // a hammer
    else if (kind === 1) { g.poly("zinc", [[x - 0.05, y - 0.12, 0.045], [x + 0.05, y - 0.12, 0.045], [x + 0.022, y - 0.52, 0.045], [x - 0.022, y - 0.52, 0.045]].reverse() as V3[], [0, 0, 1], [[0, 0], [0.1, 0], [0.1, 0.4], [0, 0.4]], 0xc8d0d4, false); bit(g, "wood", x, y - 0.13, 0.05, 0.11, 0.13, 0.024, 0x9a4a30); } // a saw
    else if (kind === 2) { bit(g, "wood", x, y - 0.12, 0.055, 0.036, 0.12, 0.034, 0xd8a040); bit(g, "zinc", x, y - 0.3, 0.055, 0.02, 0.18, 0.01, 0xc8d0d4); } // a chisel
    else { const c = 0xa8b0b4; bit(g, "zinc", x, y - 0.26, 0.05, 0.024, 0.24, 0.012, c); for (const e of [-1, 1]) bit(g, "zinc", x + e * 0.022, y - 0.04, 0.05, 0.02, 0.06, 0.014, c); } } // a spanner
}
/** Round the drum of the well: a rim you can look down past, the rope, the bucket, and timbers that hold the roof up. The middle of it is 0,0. `roof` is the slope to follow. */
export function well(g: Kit, l: Luck) {
  const S = rgb(0xe8dccb), stone = (u: number, f: number): V3 => { const t = (0.8 + 0.3 * noise(u * 9, 4)) * f; return [S[0] * t, S[1] * t, S[2] * t * 0.96]; };
  lathe(g, "limewash", [0, 0, 0], [[0.96, 0.7], [1.04, 0.74], [1.04, 0.83], [1.02, 0.85], [0.72, 0.85], [0.7, 0.82]], { seg: 24, tint: (u, j) => stone(u, j < 1 ? 0.6 : j === 5 ? 0.6 : 1) }); lathe(g, "blocks", [0, 0, 0], [[0.7, 0.82], [0.7, 0.3], [0.7, -0.09]], { seg: 24, tint: (_, j) => [[0.5, 0.48, 0.44], [0.1, 0.12, 0.09], [0.015, 0.02, 0.018]][j] as V3 }); g.cyl("paint", 0, -0.09, 0, 0.7, 0.7, 0.004, 24, { solid: false, tint: 0x0c1416 });
  for (const e of [-1, 1]) { pare(g, () => bit(g, "wood", e * 0.86, 0.85, 0, 0.13, 1.45, 0.13, 0xa88868, { bevel: 0.012 }), under); stick(g, "wood", [e * 0.86, 2.24, -0.86], [e * 0.86, 2.24, 0.86], 0.1, 0.1, 0x9a7858); stick(g, "wood", [e * 0.86, 2.2, 0], [e * 0.86, 2.84, 0], 0.1, 0.1, 0x9a7858); for (const s of [-1, 1]) { stick(g, "wood", [e * 0.86, 1.85, s * 0.04], [e * 0.86, 2.18, s * 0.42], 0.06, 0.07, 0x8f6c4c); stick(g, "wood", [e * 1.16, 2.84, 0], [e * 1.16, 2.22, s * 1.03], 0.06, 0.1, 0x9a7858); } }
  stick(g, "wood", [-1.18, 2.84, 0], [1.18, 2.84, 0], 0.08, 0.1, 0x8f6c4c); for (const s of [-1, 1]) stick(g, "wood", [-1.18, 2.42, s * 0.72], [1.18, 2.42, s * 0.72], 0.06, 0.07, 0x8f6c4c);
  g.cyl("wood", -0.8, 1.85, 0, 0.085, 0.085, 1.6, 10, { solid: false, roll: -Math.PI / 2, tint: 0xb89470 }); g.cyl("cloth", -0.26, 1.85, 0, 0.115, 0.115, 0.42, 12, { solid: false, roll: -Math.PI / 2, tint: 0xc8a878 }); for (let i = 0; i < 6; i++) g.cyl("cloth", -0.25 + i * 0.068, 1.85, 0, 0.128, 0.128, 0.03, 10, { solid: false, caps: false, roll: -Math.PI / 2, tint: i % 2 ? 0xb89464 : 0xd8bc8c });
  // the crank, and the rope over to the bucket on the rim
  stick(g, "enamel", [0.8, 1.85, 0], [1.06, 1.85, 0], 0.035, 0.035, 0x2b3036); stick(g, "enamel", [1.05, 1.85, 0], [1.05, 1.55, 0.14], 0.03, 0.035, 0x2b3036); stick(g, "wood", [1.05, 1.55, 0.14], [1.27, 1.55, 0.14], 0.045, 0.045, 0x8a5c40);
  const B: V3 = [0.12, 0.85, 0.82], top: V3 = [B[0], B[1] + 0.47, B[2]]; stick(g, "cloth", [0.1, 1.85, 0.12], top, 0.02, 0.02, 0xc8a878);
  lathe(g, "wood", B, [[0.125, 0], [0.16, 0.26], [0.145, 0.26], [0.12, 0.06], [0, 0.06]], { seg: 12, tint: (u, j) => { const t = (j > 2 ? 0.16 : 0.75) * (Math.round(u * 12) % 2 ? 1.1 : 0.85); return [t, t * 0.78, t * 0.56]; } }); for (const [y, r] of [[0.05, 0.136], [0.19, 0.157]] as const) g.cyl("zinc", B[0], B[1] + y, B[2], r, r + 0.004, 0.024, 12, { solid: false, caps: false, tint: 0x8a9096 });
  for (const e of [-1, 1]) stick(g, "zinc", [B[0] + e * 0.155, B[1] + 0.24, B[2]], top, 0.012, 0.012, 0x8a9096); if (l.one(2)) mug(g, [-0.3, 0.85, -0.84], l);
}
/** One log: bark round it, rings at the ends. */
function log(g: Kit, l: Luck, p: V3, long: number, r: number, bark: number) {
  const c = rgb(near(l, bark, 0.15)), e = rgb(near(l, 0xf0d0a0, 0.1)), d = uneven(l, 0.09), o = { seg: 10, pitch: Math.PI / 2, yaw: l(-0.03, 0.03), roll: 0 }, spin = l(0, 6);
  lathe(g, "wood", p, [[r, 0], [r * l(0.93, 1.03), long]], { ...o, dent: (u) => d(u, 0), tint: (u) => { const t = 0.75 + 0.4 * noise(u * 14 + spin, spin); return [c[0] * t, c[1] * t, c[2] * t]; } });
  lathe(g, "woodLight", p, [[r, long], [r * 0.9, long + 0.002], [r * 0.45, long + 0.004], [0, long + 0.004]], { ...o, dent: (u, j) => (j < 2 ? d(u, 0) : 1), tint: (_, j) => { const t = [0.35, 0.95, 0.8, 0.5][j]!; return [e[0] * t, e[1] * t, e[2] * t]; } }); lathe(g, "woodLight", p, [[0, -0.003], [r * 0.9, -0.002], [r, 0]], { ...o, dent: (u, j) => (j ? d(u, 0) : 1), tint: (_, j) => { const t = [0.55, 0.95, 0.35][j]!; return [e[0] * t, e[1] * t, e[2] * t]; } });
}
/** The stack, with its middle at 0 and its near end at z 0: three logs to a row, held between stakes. */
export function logs(g: Kit, l: Luck) {
  for (const [n, y] of [[4, 0], [3, 1], [2, 2]] as const) for (let i = 0; i < n; i++) log(g, l, [(i - (n - 1) / 2) * 0.32, 0.155 + y * 0.268, l(-0.05, 0.05)], 1.4 + l(-0.05, 0.05), l(0.135, 0.158), 0x9a7050);
  for (const e of [-1, 1]) for (const z of [0.3, 1.1]) bit(g, "wood", e * 0.69, 0, z, 0.06, 0.5, 0.06, 0x8a6448, { roll: -e * 0.06 });
}
/** The block, the axe in it, and what came off it. Middle at 0,0. */
export function block(g: Kit, l: Luck) {
  const c = rgb(0x8f6a4c), e = rgb(0xe8c898), d = uneven(l, 0.06); lathe(g, "wood", [0, 0, 0], [[0.36, 0], [0.315, 0.16], [0.3, 0.485]], { seg: 14, dent: (u) => d(u, 0), tint: (u, j) => { const t = (0.7 + 0.45 * noise(u * 20, 2)) * (j ? 1 : 0.55); return [c[0] * t, c[1] * t, c[2] * t]; } });
  lathe(g, "woodLight", [0, 0, 0], [[0.3, 0.485], [0.28, 0.5], [0.15, 0.5], [0, 0.496]], { seg: 14, dent: (u, j) => (j < 2 ? d(u, 0) : 1), tint: (u, j) => { const t = [0.4, 0.85, 0.72, 0.6][j]! * (0.8 + 0.35 * noise(u * 9, j)); return [e[0] * t, e[1] * t, e[2] * t]; } });
  placed(g, [0.04, 0.49, 0.02], 0.7, () => { stick(g, "wood", [0, 0.09, 0.02], [0, 0.42, 0.62], 0.032, 0.045, 0xd0a068); g.box("enamel", 0, -0.035, 0, 0.03, 0.2, 0.085, { solid: false, bevel: 0, pitch: -0.5, tint: 0x4a5258 }); g.box("zinc", 0, -0.045, -0.012, 0.012, 0.1, 0.12, { solid: false, bevel: 0, pitch: -0.5, tint: 0xd8e0e4 }); });
  // split billets, each a wedge
  for (let i = 0; i < 9; i++) { const a = l(0, 6.28), q = l(0.5, 0.95), x = Math.cos(a) * q, z = Math.sin(a) * q * 0.8 - 0.1, r = l(0.09, 0.14), n = l(0.28, 0.4); placed(g, [x, 0.012, z], l(0, 6.28), () => { const P: V3[] = [[-r, 0, -n / 2], [r, 0, -n / 2], [l(-0.02, 0.02), r * 1.25, -n / 2]], Q = P.map((p): V3 => [p[0], p[1], n / 2]); skin(g, "woodLight", [[P[0]!, Q[0]!], [P[2]!, Q[2]!]], { solid: false, crease: 0.99, flip: true, tint: near(l, 0xf0cc98, 0.1) }); skin(g, "wood", [[P[2]!, Q[2]!], [P[1]!, Q[1]!]], { solid: false, crease: 0.99, flip: true, tint: near(l, 0x9a7050, 0.12) }); g.poly("woodLight", [Q[0]!, Q[1]!, Q[2]!], [0, 0, 1], [[0, 0], [0.1, 0], [0.05, 0.1]], 0xe8c490, false); g.poly("woodLight", [P[1]!, P[0]!, P[2]!], [0, 0, -1], [[0, 0], [0.1, 0], [0.05, 0.1]], 0xe8c490, false); }); }
  for (let i = 0; i < 26; i++) { const a = l(0, 6.28), q = l(0.35, 1.1), x = Math.cos(a) * q, z = Math.sin(a) * q, s = l(0.02, 0.05), b = l(0, 3); scrap(g, [[x, 0.018, z], [x + Math.cos(b) * s, 0.02, z + Math.sin(b) * s], [x + Math.sin(b) * s * 0.6, 0.024, z - Math.cos(b) * s]], l.pick([0xf0d0a0, 0xd8b078, 0xb88a58])); }
}
/** A raised bed somebody looks after: dark soil heaped between boards, and rows of whatever's in season. */
export function bed(g: Kit, l: Luck, x0: number, x1: number, z0: number, z1: number) {
  const soil = rgb(0x4a3826), nx = 11, P = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: 5 }, (_, j): V3 => { const x = mix(x1 - 0.05, x0 + 0.05, i / nx), z = mix(z0 + 0.05, z1 - 0.05, j / 4); return [x, 0.3 + (j % 4 ? 0.02 + 0.05 * noise(x * 3, z * 5) + (j === 2 ? -0.015 : 0.03) : -0.03), z]; }));
  skin(g, "mud", P, { solid: false, crease: -0.2, flip: false, tint: (i, j) => { const t = 0.7 + 0.6 * noise(i * 0.9 + x0, j * 1.3 + z0); return [soil[0] * t, soil[1] * t, soil[2] * t]; } });
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.05], [x0, x1, z1 - 0.05, z1], [x0, x0 + 0.05, z0, z1], [x1 - 0.05, x1, z0, z1]] as const) for (let q = 0; q < 2; q++) pare(g, () => g.slab("wood", a, b, 0.0 + q * 0.18, 0.176 + q * 0.18, c, d, { solid: false, bevel: 0, tint: near(l, 0xb89070, 0.12) }), under); for (const x of [x0 + 0.09, (x0 + x1) / 2, x1 - 0.09]) for (const z of [z0 - 0.02, z1 + 0.02]) bit(g, "wood", x, 0, z, 0.07, 0.4, 0.04, 0x8a6448);
  const crop = Math.floor(l(0, 2.99)), zs = [mix(z0, z1, 0.28), mix(z0, z1, 0.72)];
  for (const z of zs) for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.36) { const q = luck([x, 0.3, z], 9), p: V3 = [x + q(-0.05, 0.05), 0.35, z + q(-0.04, 0.04)], turn = q(0, 6); if (q.one(9)) continue;
    if ((crop + (z > zs[0]! ? 1 : 0)) % 3 === 0) { star(g, p, 7, 0.17, 0.05, 0.055, 0x5f8a3c, turn); star(g, p, 6, 0.11, 0.1, 0.05, 0x86ac50, turn + 0.4); star(g, [p[0], p[1] + 0.02, p[2]], 4, 0.05, 0.1, 0.04, 0xa8c468, turn); } // lettuce
    else if ((crop + (z > zs[0]! ? 1 : 0)) % 3 === 1) { stick(g, "wood", [p[0], 0.3, p[2]], [p[0] + q(-0.04, 0.04), 1.05, p[2]], 0.018, 0.018, 0xc8a878); for (let i = 0; i < 9; i++) { const y = p[1] + 0.07 * i, a = turn + i * 2.2; star(g, [p[0], y, p[2]], 2, 0.13 - i * 0.006, 0.04, 0.045, q.pick([0x4f7a34, 0x6a9040, 0x3f6a30]), a); if (i > 1 && i < 8 && i % 2) scrap(g, [[p[0] + Math.cos(a) * 0.07 - 0.022, y, p[2] + Math.sin(a) * 0.07], [p[0] + Math.cos(a) * 0.07 + 0.022, y, p[2] + Math.sin(a) * 0.07], [p[0] + Math.cos(a) * 0.07 + 0.012, y - 0.045, p[2] + Math.sin(a) * 0.07 + 0.01], [p[0] + Math.cos(a) * 0.07 - 0.012, y - 0.045, p[2] + Math.sin(a) * 0.07 + 0.01]], 0xc83c28); } } // tomatoes up canes
    else for (let i = 0; i < 3; i++) star(g, p, 5, 0.05 + i * 0.05, 0.2 - i * 0.04, 0.014, q.pick([0x6f9a48, 0x5a8238]), turn + i); } // onions
}
/** Washing pegged to a line. `line` is the wire, from 0 to 1. It hangs from peg to peg and moves a little in the wind. */
export function sheet(g: Kit, l: Luck, line: (t: number) => V3, t0: number, t1: number, drop: number, tints: number[], stripes = 1) {
  const U = Math.max(8, stripes * 2), V = 4, a = line(t0), b = line(t1), wide = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / wide, nz = (b[0] - a[0]) / wide, s = l(0, 9), P = Array.from({ length: U + 1 }, (_, i) => Array.from({ length: V + 1 }, (_, j): V3 => { const u = i / U, v = 1 - j / V, q = line(mix(t0, t1, u)), dip = Math.sin(u * Math.PI * 4) ** 2 * 0.035, fold = (Math.sin(u * wide * 7 + s) * 0.035 + Math.sin(u * wide * 3 + s * 2) * 0.03) * (0.25 + v) + v * v * 0.07; return [q[0] + nx * fold, q[1] - dip * (1 - v * 0.6) - v * drop - v * 0.02 * Math.sin(u * 9 + s), q[2] + nz * fold]; }));
  billows(g, () => skin(g, "cloth", P, { solid: false, crease: -0.5, sharp: true, tint: (i, j) => { const c = rgb(tints[Math.floor((i / U) * stripes) % tints.length]!), f = 0.8 + 0.07 * j; return [c[0] * f, c[1] * f, c[2] * f]; } }));
  for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) { const q = line(mix(t0, t1, u)); g.box("woodLight", q[0], q[1] - 0.055, q[2], 0.016, 0.085, 0.03, { solid: false, bevel: 0, tint: 0xf0d8a8, roll: l(-0.12, 0.12) }); }
}
/** A flag with some wind in it, from the pole at `at` out along +x. */
export function flag(g: Kit, at: V3, long: number, high: number, tints: number[]) {
  const U = 12, P = Array.from({ length: U + 1 }, (_, i) => Array.from({ length: 4 }, (_, j): V3 => { const u = i / U, v = j / 3; return [at[0] + u * long * 0.95, at[1] + (v - 1) * high - u * u * 0.35 + Math.sin(u * 8 + v) * 0.05 * u, at[2] + Math.sin(u * 7.5 - v * 0.9) * 0.24 * (0.15 + u) + u * 0.35]; }));
  billows(g, () => skin(g, "cloth", P, { solid: false, crease: -0.5, sharp: true, tint: (i, j) => { const c = rgb(tints[2 - j]!), f = 0.86 + 0.16 * Math.sin((i / U) * 7.5 + 1); return [c[0] * f, c[1] * f, c[2] * f]; } }), (p) => p[0] - at[0]);
  for (const y of [-0.06, -high + 0.06]) stick(g, "rubber", [at[0] - 0.06, at[1] + y, at[2]], [at[0] + 0.02, at[1] + y, at[2]], 0.02, 0.02, 0x888888);
}
/** A length of lead over a joint, dressed down on both sides. */
export function lead(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number) { pare(g, () => g.slab("zinc", x0, x1, y, y + 0.012, z0, z1, { solid: false, bevel: 0, tint: 0x9aa0a4 }), under); }
/** The timber the brackets were put up to carry, along the wall under the parapet. */
export function plate(f: Face, a: number, b: number, top: number, tint: number) { const n = Math.max(1, Math.ceil((b - a) / 5)), l = luck(spot(f, a, top, 0), 21); for (let i = 0; i < n; i++) pare(f.k, () => on(f, "wood", mix(a, b, (i + 0.5) / n), top - 0.1, 0.4, (b - a) / n - 0.006, 0.15, 0.15, { tint: near(l, tint, 0.08) }), (x, _y, z) => Math.abs(f.side[0] === "x" ? z : x) > 0.9 && i > 0 && i < n - 1); }
