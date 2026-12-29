import { WALLED, type Kit } from "../../kit";
import { on, spot, unseen, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { billows, lathe, luck, lump, near, own, pare, seen, under } from "../../parts/hand";
import { placed, stick } from "../../parts/mesh";
import { crock, duck, football, fruit, mug, posy, potPlant, priceCard, scrap, write } from "../../parts/odds";
import { rod, shade } from "../../steelwork";
import { cupboard, framed, goods, pegs, plank, plug, pot, print, spill, tools } from "../stacked/dressing";

/*
 * What's in the houses. They're there to be looked round, so everything matches, half of it is made of wax, and there's a price on the rest.
 * The small things are only drawn. The big ones are a plain block to feet and bullets, whatever they look like.
 */

type By = <T>(own: T, theirs: T) => T;
const UP: V3 = [0, 1, 0], WOOD = 0xc89868, WHITE = 0xfbf7ee;
/** Something with a flat top and sides, sat on the floor or the wall, without its underside. */
const bit = (g: Kit, s: Parameters<Kit["box"]>[0], x: number, y: number, z: number, w: number, h: number, d: number, tint: number, bevel = 0) => pare(g, () => g.box(s, x, y, z, w, h, d, { solid: false, bevel, tint }), under);
/** Lies on the floor: one flat sheet, corners in any order that goes round. */
const flat = (g: Kit, s: Parameters<Kit["box"]>[0], x0: number, x1: number, z0: number, z1: number, y: number, tint: number) => g.poly(s, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], UP, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], tint, false, false);

/** A pair of curtains on a pole. Drawn across a window that's shut, and tied back beside one that's open. */
export function curtains(f: Face, u: number, y: number, w: number, h: number, tint: number, open = false) {
  const { k } = f, l = luck(spot(f, u, y, 0), 90), top = y + h + 0.1, low = y - 0.16, hex = near(l, tint, 0.05), W = open ? 0.34 : w / 2 + 0.12, n = open ? 4 : 6, off = open ? 0.065 : 0;
  rod(k, spot(f, u - w / 2 - 0.3, top + 0.02, 0.07 + off), spot(f, u + w / 2 + 0.3, top + 0.02, 0.07 + off), 0.016, 0xc8a060, "enamel", 5);
  for (const e of [-1, 1]) {
    const from = open ? u + e * (w / 2 + 0.2) : u + e * 0.005, way = open ? -e : e, tie = low + (top - low) * 0.42, P = (i: number, y: number, pinch: number): V3 => { const t = (i / n) * W; return spot(f, from + way * (open && pinch ? t * 0.45 : t), y, off + (i % 2 ? 0.105 : 0.045)); };
    /* one that's tied back is held there too */ billows(k, () => { for (let i = 0; i < n; i++) for (const [a, b, pa, pb] of open ? ([[low, tie, 0, 1], [tie, top, 1, 0]] as const) : ([[low, top, 0, 0]] as const)) scrap(k, [P(i, a, pa), P(i + 1, a, pa), P(i + 1, b, pb), P(i, b, pb)], shade(hex, i % 2 ? 0.86 : 1.04)); }, ([, y]) => WALLED * (open ? tie - y : top - y));
    if (open) on(f, "cloth", from + way * W * 0.22, tie - 0.03, 0.08 + off, W * 0.5, 0.06, 0.09, { tint: shade(hex, 0.7) });
  }
}
/** Stripes across, a border and a fringe at either end. The long way is x. */
export function rug(g: Kit, x0: number, x1: number, z0: number, z1: number, y: number, tints: readonly number[]) {
  const n = 9, w = (x1 - x0) / n, t = (i: number) => tints[(i < 5 ? i : 8 - i) % tints.length]!; for (let i = 0; i < n; i++) { flat(g, "carpet", x0 + i * w, x0 + (i + 1) * w, z0 + 0.12, z1 - 0.12, y, t(i)); } for (const [a, b] of [[z0, z0 + 0.12], [z1 - 0.12, z1]] as V2[]) flat(g, "carpet", x0, x1, a, b, y, tints[0]!);
  for (const [x, e] of [[x0, -1], [x1, 1]] as V2[]) for (let i = 0; i < 30; i++) { const z = z0 + ((i + 0.5) * (z1 - z0)) / 30, r = 0.05 + ((i * 7) % 5) * 0.006; g.poly("cloth", [[x, y - 0.002, z - e * 0.02], [x, y - 0.002, z + e * 0.02], [x + e * r, y - 0.008, z + e * 0.014], [x + e * r, y - 0.008, z - e * 0.014]], UP, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], 0xf4ecd8, false, false); }
}
/** Patches sewn together, hanging over the sides. Head at z 0. */
function quilt(g: Kit, w: number, z0: number, z1: number, y: number, tints: readonly number[], salt: number) {
  const nx = 6, nz = 7, l = luck([0, y, salt], 91), H = Array.from({ length: (nx + 1) * (nz + 1) }, () => l(-0.012, 0.03)), P = (i: number, j: number): V3 => { const u = [-1, -0.99, -0.5, 0, 0.5, 0.99, 1][i]!, edge = Math.abs(u) === 1 || j === nz, z = z0 + ((z1 - z0) * Math.min(j, nz - 1)) / (nz - 1); return [u * (w / 2 + 0.015), edge ? y - 0.24 : y + H[j * (nx + 1) + i]! + (1 - u * u) * 0.05, z + (j === nz ? 0.03 : 0)]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) scrap(g, [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], tints[(i + j * 2 + (l.one(5) ? 1 : 0)) % tints.length]!);
}
/** Head at the wall behind it. Solid as a plain block. */
export function bed(k: Kit, p: V3, yaw: number, w: number, long: number, frame: number, tints: readonly number[], pillows: number) {
  placed(k, p, yaw, () => { unseen(k, () => k.box("cloth", 0, 0, long / 2, w, 0.56, long, { bevel: 0 })); seen(k, (g) => {
    bit(g, "wood", 0, 0, 0.04, w + 0.08, 1.02, 0.07, frame); for (const e of [-1, 1]) { bit(g, "wood", e * (w / 2 + 0.02), 0, 0.04, 0.09, 1.12, 0.09, shade(frame, 0.85)); lathe(g, "wood", [e * (w / 2 + 0.02), 1.12, 0.04], [[0.03, 0], [0.055, 0.04], [0, 0.1]], { seg: 7, tint: shade(frame, 0.85) }); bit(g, "wood", e * (w / 2 - 0.02), 0.16, long / 2, 0.04, 0.18, long - 0.1, frame); bit(g, "wood", e * (w / 2 - 0.03), 0, long - 0.04, 0.08, 0.5, 0.08, shade(frame, 0.85)); }
    bit(g, "wood", 0, 0.14, long - 0.03, w - 0.1, 0.28, 0.04, frame); bit(g, "cloth", 0, 0.3, long / 2 + 0.02, w - 0.08, 0.2, long - 0.12, 0xf4eee2, 0.04);
    for (let i = 0; i < pillows; i++) lump(g, "cloth", [(i - (pillows - 1) / 2) * (w / pillows), 0.57, 0.36], [w / pillows / 2 - 0.05, 0.1, 0.2], () => [0.9, 0.86, 0.8], { seg: 10, rows: 3 });
    quilt(g, w, 0.62, long - 0.02, 0.53, tints, w); bit(g, "cloth", 0, 0.5, 0.66, w + 0.05, 0.07, 0.2, 0xf8f4ea, 0.02);
  }); });
}
/** Two doors, a drawer and a cornice. Its back is at z 0. */
export function wardrobe(k: Kit, p: V3, yaw: number, w: number, h: number, tint: number, load?: (g: Kit) => void) {
  placed(k, p, yaw, () => { unseen(k, () => k.box("wood", 0, 0, 0.29, w, h, 0.58, { bevel: 0 })); seen(k, (g) => {
    bit(g, "paint", 0, 0.07, 0.28, w - 0.04, h - 0.12, 0.54, tint); bit(g, "paint", 0, h - 0.07, 0.29, w + 0.05, 0.07, 0.6, shade(tint, 0.86)); bit(g, "paint", 0, 0, 0.26, w - 0.1, 0.07, 0.5, shade(tint, 0.6)); const low = 0.44;
    for (const e of [-1, 1]) { const c = e * (w / 4 - 0.005), D = w / 2 - 0.05; for (const [y, H] of [[low + 0.03, h - low - 0.14]] as V2[]) { g.box("paint", c, y, 0.557, D, H, 0.02, { solid: false, bevel: 0.004, tint: shade(tint, 1.03) }); g.box("paint", c, y + 0.1, 0.57, D - 0.16, H - 0.2, 0.012, { solid: false, bevel: 0.005, tint: shade(tint, 0.9) }); } lathe(g, "enamel", [e * 0.05, 1.05, 0.566], [[0.012, 0], [0.022, 0.025], [0, 0.036]], { seg: 6, pitch: Math.PI / 2, tint: 0xc8a050 }); lathe(g, "enamel", [c, 0.27, 0.566], [[0.012, 0], [0.022, 0.025], [0, 0.036]], { seg: 6, pitch: Math.PI / 2, tint: 0xc8a050 }); }
    g.box("paint", 0, 0.12, 0.557, w - 0.1, 0.3, 0.02, { solid: false, bevel: 0.004, tint: shade(tint, 1.03) }); load?.(g);
  }); });
}

/** Test card on a set in a wooden case. It stands where the plain one did: `x` is its middle, and the picture looks along +x. */
export function television(g: Kit, x: number, z: number, tint: number) {
  placed(g, [x, 0, z], Math.PI / 2, () => {
    for (const [a, b] of [[-0.62, -0.16], [0.62, -0.16], [-0.62, 0.17], [0.62, 0.17]] as V2[]) stick(g, "wood", [a, 0, b * 1.1], [a * 0.94, 0.16, b], 0.045, 0.045, 0x8a5c3c); g.box("wood", 0, 0.16, 0, 1.4, 0.34, 0.44, { solid: false, bevel: 0.015, tint: WOOD }); for (const e of [-0.45, 0, 0.45]) { g.box("wood", e, 0.2, 0.222, 0.42, 0.25, 0.012, { solid: false, bevel: 0.003, tint: 0xd8aa78 }); rod(g, [e - 0.06, 0.33, 0.245], [e + 0.06, 0.33, 0.245], 0.008, 0xc8a050, "enamel", 5); }
    g.box("wood", 0, 0.52, -0.02, 0.9, 0.6, 0.38, { solid: false, bevel: 0.035, tint: 0xb87848 }); g.box("paint", -0.09, 0.58, 0.165, 0.64, 0.49, 0.03, { solid: false, bevel: 0.012, tint }); const S: V2 = [0.27, 0.205], c: V3 = [-0.09, 0.825, 0.2];
    // the card: bars, a line of greys, and a frame round it all
    const F: Face = { k: g, side: "z+", at: 0.182 }; [0xe8e8e8, 0xe0d840, 0x40d0d8, 0x40c848, 0xd848c8, 0xd83830, 0x3040c8].forEach((tint, i) => print(F, "plain", c[0] - S[0] + ((i + 0.5) * 2 * S[0]) / 7, c[1] + 0.077, (2 * S[0]) / 7, { h: 0.256, glow: 1.5, tint })); [0x181818, 0x484848, 0x808080, 0xb8b8b8, 0xf0f0f0].forEach((tint, i) => print(F, "plain", c[0] - S[0] + (i + 0.5) * 0.4 * S[0], c[1] - 0.128, 0.4 * S[0], { h: 0.154, glow: 1.5, tint }));
    for (const y of [0.98, 0.86]) { lathe(g, "enamel", [0.35, y, 0.168], [[0.04, 0], [0.036, 0.02], [0, 0.022]], { seg: 9, pitch: Math.PI / 2, tint: 0xd8c8a0 }); } for (let i = 0; i < 5; i++) g.box("rubber", 0.35, 0.63 + i * 0.03, 0.172, 0.11, 0.012, 0.006, { solid: false, bevel: 0, tint: 0x5a4a40 });
    lathe(g, "enamel", [0, 1.12, -0.05], [[0.07, 0], [0.05, 0.03], [0, 0.04]], { seg: 8, tint: 0x3a3a40 }); for (const e of [-1, 1]) rod(g, [e * 0.02, 1.15, -0.05], [e * 0.26, 1.58, -0.05], 0.005, 0xc8ccd0, "enamel", 4);
  });
}

/** Both floors of a house, off the dice and off the light. */
export function furnish(k: Kit, by: By) {
  const cloth = by(0xe88a72, 0x5fb4b0), cloth2 = by(0x8accd4, 0xf4c46c);
  // upstairs there was only carpet: a double at the front and a single at the back, with something to keep clothes in
  bed(k, [3.72, 3, 16.9], Math.PI, 1.44, 2.05, 0xd8a878, by([0xf4ece0, 0xe88a72, 0xf0c878, 0xf4b8a4], [0xf4ece0, 0x5fb0ac, 0xb8dcd4, 0xf0c878]), 2); wardrobe(k, [-1.7, 3, 16.9], Math.PI, 1.3, 2.05, by(0xd4e8e4, 0xf0d4c4), (g) => { bit(g, "paint", -0.2, 2.05, 0.3, 0.66, 0.24, 0.42, 0xa86848, 0.02); for (const e of [-0.42, 0.02]) bit(g, "wood", e, 2.048, 0.3, 0.05, 0.248, 0.43, 0x6a4030); bit(g, "paint", 0.36, 2.05, 0.3, 0.36, 0.2, 0.36, 0xf0c860, 0.01); });
  bed(k, [-7.98, 3, 21.6], Math.PI, 1.02, 1.95, WHITE, by([0x8accd4, 0xf4ece0, 0xf0c860, 0xe88a72], [0xf0c860, 0xf4ece0, 0xe88a72, 0x8accd4]), 1);
  unseen(k, () => k.box("wood", -2.2, 3, 17.28, 1.7, 0.8, 0.4, { bevel: 0 }));
  // the front room: an old set and what's growing out of the wall behind it
  seen(k, (g) => {
    const l = luck([1, 0, 14], 92), at = (side: Face["side"], a: number): Face => ({ k: g, side, at: a }), W = at("x+", -8.7), E = at("x-", 4.7), S = at("z+", 12.3), N = at("z-", 21.7), M = at("z-", 16.93), B = at("z+", 17.07);
    // curtains
    curtains(S, 2.667, 0.85, 1.7, 1.4, cloth); curtains(N, -2, 0.85, 1.52, 1.4, cloth); curtains(S, -6.4, 0.85, 2.2, 1.4, cloth, true); curtains(E, 14.5, 3.85, 1.7, 1.4, cloth); for (const u of [-6.6, 2]) curtains(S, u, 3.85, 1.7, 1.4, cloth, true); curtains(W, 19.5, 3.85, 1.7, 1.4, cloth2); curtains(N, -2, 3.85, 1.7, 1.4, cloth2); curtains(N, 2.667, 3.85, 1.7, 1.4, cloth2); curtains(N, -6.6, 3.85, 1.7, 1.4, cloth2, true);
    rug(g, -8.1, -5.1, 15.1, 17.7, 0.03, by([0xb8e8e4, 0xfff0d8, 0xffc8a0, 0xfff0d8, 0x9cd0d8], [0xffb8a0, 0xfff0d8, 0xa8dcd8, 0xfff0d8, 0xffd890])); rug(g, 2, 4.2, 13.9, 16.5, 0.03, [0xfff0c0, 0xe8a060, 0xfff0c0]);
    // the chimney piece: a fire that never needs a log, because it's a show house, and a cat over it that can't come down
    for (const [a, b, q] of [[13.98, 14.46, 0.09], [14.02, 14.5, 0.1], [13.96, 14.4, 0.17]] as const) rod(g, [-8.4 + (q > 0.15 ? 0.05 : (a - 13.98) * 3), q, a], [-8.34 + (q > 0.15 ? -0.02 : (a - 13.98) * 3), q + 0.02, b], 0.045, 0xe0b890, "wood", 7);
    for (let i = 0; i < 6; i++) { const e = i - 2.5, h = 0.34 - Math.abs(e) * 0.055 + l(-0.04, 0.04), r = 0.05 - Math.abs(e) * 0.004, lean = l(-0.16, 0.16); lathe(g, "paint", [-8.35 + (i % 2) * 0.06, 0.12, 14.23 + e * 0.075], [[r * 0.6, 0], [r, h * 0.2], [r * 0.8, h * 0.42], [r * 0.36, h * 0.72], [0, h]], { seg: 6, yaw: i, pitch: lean, tint: (_, j) => ([[5, 4.2, 1.6], [4.6, 3, 0.6], [4, 1.7, 0.2], [3, 0.7, 0.06], [2, 0.25, 0.02]] as const)[j]!.slice() as V3 }); } framed(W, "nap", 14.23, 1.86, 1.16, by(0xd8a868, 0xf4ece0)); mug(g, [-8.35, 1.23, 13.72], l); for (const z of [13.98, 14.06]) lathe(g, "paint", [-8.38, 1.23, z], [[0.03, 0], [0.012, 0.03], [0.012, 0.16], [0, 0.17]], { seg: 6, tint: 0xf4ead0 });
    // the kitchen: wax fruit, pans nobody has cooked in
    const K = at("x+", -8.34), y = 0.91; crock(g, "bowl", [-8.3, y, 20.6], 0.17, 0.09, l, { tint: 0xf4ece0 }); for (const [a, b, h, f] of [[-0.07, 0, 0.1, "apple"], [0.06, 0.05, 0.1, "orange"], [0.02, -0.08, 0.1, "lemon"], [0.01, 0.01, 0.18, "pear"]] as const) fruit(g, f, [-8.3 + a, y + h, 20.6 + b], l); priceCard(g, [-8.18, y, 20.36], Math.PI / 2, l, 0.05); potPlant(g, [-8.42, y, 21.42], l, 0.08, 0.26); pot(g, [-8.42, y, 20.05], 0.1, by(0xd8584a, 0x3a8a8c));
    rod(g, spot(W, 19.95, 1.4, 0.08), spot(W, 21.5, 1.4, 0.08), 0.008, 0xc8ccd0, "enamel", 5); for (let i = 0; i < 5; i++) { const u = 20.2 + i * 0.26, h = l(0.16, 0.24); rod(g, spot(W, u, 1.4, 0.08), spot(W, u, 1.4 - h, 0.08), 0.006, 0xb8bec4, "enamel", 4); on(W, "enamel", u, 1.4 - h - 0.07, 0.08, 0.06, 0.08, 0.012, { tint: i % 2 ? 0xb8bec4 : 0xc89868 }); } for (let i = 0; i < 3; i++) { on(K, "paint", 20.165 + i * 0.565, 1.53, 0.005, 0.54, 0.6, 0.02, { bevel: 0.004, tint: by(0xa8d4cc, 0xf4c0ac) }); on(K, "enamel", 20.36 + i * 0.565, 1.58, 0.03, 0.025, 0.12, 0.02, { tint: 0xc8a050 }); }
    // set for tea
    for (const [x, z] of [[-6.95, 16.28], [-6.25, 16.52], [-6.62, 16.62]] as V2[]) { crock(g, "plates", [x, 0.82, z], 0.1, 0.03, l, { tint: WHITE }); mug(g, [x + 0.16, 0.82, z + 0.02], l); } priceCard(g, [-6.3, 0.82, 16.24], 1.2, l, 0.06);
    // the hall: a plan of the estate with every house on it the same, and coats
    estate(E, 17.55, 1.02, by); pegs(N, 1.1, 1.72, [0, 0, 0]); plug(E, 16.75, 1.25, 2.76); plug(N, -3.6, 0.4, 0.62, true); plug(S, 0.9, 0.4, 0.62, true); potPlant(g, [4.35, 0, 19.7], l, 0.2, 0.75); potPlant(g, [-1.45, 0, 12.66], l, 0.18, 0.6); framed(S, by("street", "octopus"), 0.4, 1.62, 0.62, 0xf4ece0); framed(N, by("chicken", "face"), -3.55, 1.62, 0.62, 0xc89058);
    cupboard({ k: g, side: "z-", at: 20.35 }, 0.62, 0.02, by(0xb8dcd4, 0xf0c8b8));
    television(g, 1.35, 15.2, by(0xf4ead4, 0xf4ead4)); potPlant(g, [1.35, 0.5, 14.64], l, 0.09, 0.3); duck(g, [1.32, 0.5, 15.8], 1.7, 1.2);
    // the big bedroom
    rug(g, -0.2, 2.6, 13.4, 15.2, 3.012, by([0xffd0b8, 0xfff4e0, 0xffe0a0, 0xfff4e0, 0xffd0b8], [0xb8e4e0, 0xfff4e0, 0xffe0a0, 0xfff4e0, 0xb8e4e0])); framed(M, by("fish", "cup"), 3.72, 4.85, 0.6, 0xf4ece0); framed(M, "cat", -3.6, 4.55, 0.9, 0xc89058); plug(M, 0.5, 4.25, 5.76); plank(M, -4.1, 4.1, 1, 0.2); posy(g, [-4.3, 4.1, 16.83], l, 6); bookends(g, [-3.95, 4.1, 16.8]);
    // bedside: a lamp, a clock that wants winding and one slipper
    bit(g, "paint", 2.72, 3, 16.72, 0.36, 0.5, 0.34, by(0xd4e8e4, 0xf0d4c4), 0.015); lathe(g, "paint", [2.72, 3.5, 16.76], [[0.07, 0], [0.03, 0.03], [0.05, 0.1], [0.015, 0.17], [0.015, 0.22]], { seg: 8, tint: 0xe8b050 }); lathe(g, "cloth", [2.72, 3.68, 16.76], [[0.14, 0], [0.09, 0.17]], { seg: 10, tint: 0xf8ecd0 }); lump(g, "cloth", [2.6, 3.0, 15.3], [0.06, 0.06, 0.13], () => [0.75, 0.2, 0.16], { seg: 7, rows: 2 });
    // the small one: a doll's house that is this house, a shelf of what won't fit in it, and a train
    rug(g, -5.6, -3.2, 18.6, 20.6, 3.012, by([0xb8e4ec, 0xfff4e0, 0xffe0a0], [0xffe0a0, 0xfff4e0, 0xffb8a0])); bit(g, "paint", -2.2, 3.72, 17.28, 1.72, 0.08, 0.42, 0xf4ece0, 0.01); for (const x of [-3.02, -2.2, -1.38]) bit(g, "paint", x, 3, 17.28, 0.06, 0.72, 0.38, 0xf4ece0); bit(g, "paint", -2.2, 3.02, 17.1, 1.62, 0.7, 0.03, shade(cloth2, 0.8)); bit(g, "paint", -2.2, 3.34, 17.28, 1.62, 0.04, 0.38, 0xf4ece0); bit(g, "paint", -2.2, 3, 17.28, 1.62, 0.05, 0.38, 0xf4ece0);
    for (const [x, y, w, h, t] of [[-2.8, 3.05, 0.3, 0.22, 0xe88a72], [-2.5, 3.05, 0.2, 0.17, 0xf0c860], [-1.9, 3.05, 0.34, 0.24, 0x5fb0ac], [-1.62, 3.38, 0.16, 0.26, 0x8a6ab0], [-2.72, 3.38, 0.24, 0.2, 0x8accd4]] as const) bit(g, "paint", x, y, 17.3, w, h, 0.26, t, 0.01); football(g, [-2.4, 3.38, 17.32], l); duck(g, [-1.86, 3.38, 17.36], 0.4, 1.6); dolls(g, [-2.45, 3.8, 17.28], by); for (let i = 0; i < 3; i++) bit(g, "paint", -1.62 + (i === 2 ? 0.02 : (i - 0.5) * 0.13), 3.8 + (i === 2 ? 0.1 : 0), 17.34, 0.1, 0.1, 0.1, [0xe05a48, 0x4a9ac0, 0xf0c040][i]!, 0.008);
    train(g, [-4.4, 3.014, 19.6]); framed(B, by("sock", "fish"), -4.55, 4.6, 0.42, 0xf0c860); framed(B, by("octopus", "cat"), -0.4, 4.5, 0.8, 0xf4ece0); for (let i = 0; i < 5; i++) scrap(g, star5(-8.68, 4.75 + (i % 2) * 0.34, 17.6 + i * 0.32), 0xf8d860); football(g, [-6.9, 3, 20.9], l);
  });
}
/** Stuck on the wall by somebody small. */
const star5 = (x: number, y: number, z: number): V3[] => Array.from({ length: 5 }, (_, i): V3 => { const a = (i * 2 * Math.PI * 2) / 5 + 1.57; return [x, y + Math.sin(a) * 0.07, z + Math.cos(a) * 0.07]; }).sort((p, q) => Math.atan2(p[1] - y, p[2] - z) - Math.atan2(q[1] - y, q[2] - z));
function bookends(g: Kit, p: V3) { const l = luck(p, 93); let x = p[0]; for (let i = 0; i < 6; i++) { const w = l(0.03, 0.05), h = l(0.18, 0.25); own(g, l, () => bit(g, "cloth", x, p[1], p[2], w, h, 0.15, l.pick([0xa04a3a, 0x3f6a78, 0xd8a868, 0x5a7a4a, 0xe8d8c0]))); x += w + 0.004; } }
/** The estate as they'd like you to see it. Two of the plots have dots on them already. */
function estate(f: Face, u: number, y: number, by: By) {
  const { k } = f, W = 1.5, H = 1.02, r = f.side === "z+" || f.side === "x-" ? 1 : -1, P = (a: number, b: number, o = 0.034): V3 => spot(f, u + a * r, y + b, o), [nx, nz] = f.side[0] === "x" ? [f.side === "x+" ? 1 : -1, 0] : [0, f.side === "z+" ? 1 : -1], n: V3 = [nx, 0, nz], sheet = (pts: V2[], tint: number, o: number) => { const q = r > 0 ? pts : [...pts].reverse(); k.poly("paint", q.map(([a, b]) => P(a, b, o)), n, q, tint, false, false); }, rect = (a: number, b: number, w: number, h: number, tint: number, o = 0.04) => sheet([[a - w / 2, b - h / 2], [a + w / 2, b - h / 2], [a + w / 2, b + h / 2], [a - w / 2, b + h / 2]], tint, o);
  on(f, "wood", u, y - 0.05, 0.015, W + 0.1, H + 0.1, 0.03, { tint: 0xf4ece0 }); rect(0, H / 2, W, H, 0x9cc878, 0.033); rect(0.2, 0.44, 1.1, 0.12, 0xd8d0c8, 0.036); sheet(Array.from({ length: 12 }, (_, i): V2 => [-0.35 + Math.cos((i / 12) * 6.283) * 0.17, 0.44 + Math.sin((i / 12) * 6.283) * 0.17]), 0xd8d0c8, 0.037);
  const roofs = [0x9ab8c0, 0xe0a890, 0xf0d080]; let i = 0; for (const [a, b] of [[-0.35, 0.76], [-0.35, 0.12], [-0.02, 0.72], [0.24, 0.72], [0.5, 0.72], [-0.02, 0.16], [0.24, 0.16], [0.5, 0.16], [-0.64, 0.6], [-0.64, 0.28]] as V2[]) { rect(a, b, 0.17, 0.11, roofs[i % 3]!); rect(a, b, 0.17, 0.012, 0x6a5a50, 0.043); i++; } for (const [a, b] of [[-0.35, by(0.12, 0.76)], [0.24, 0.72]] as V2[]) sheet(Array.from({ length: 8 }, (_, j): V2 => [a + Math.cos(j * 0.785) * 0.035, b + Math.sin(j * 0.785) * 0.035]), 0xd83a28, 0.047);
  const yaw = yawOf(f.side), right: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]; write(k, "HAPPY ACRES", P(0, 0.93, 0.04), right, UP, 0.085, 0x3a5a40, { middle: true }); write(k, "YOU ARE HERE", P(-0.35, by(0.03, 0.66), 0.05), right, UP, 0.035, 0xb82a20, { middle: true });
}
/** This house, a tenth of the size. */
function dolls(g: Kit, p: V3, by: By) { const [x, y, z] = p, t = by(0xa8dcd0, 0xf4b4a4); bit(g, "paint", x, y, z, 0.66, 0.36, 0.28, t, 0.005); for (const e of [-1, 1]) scrap(g, [[x - 0.37, y + 0.34, z + e * 0.18], [x + 0.37, y + 0.34, z + e * 0.18], [x + 0.37, y + 0.55, z], [x - 0.37, y + 0.55, z]], by(0x7a98a4, 0xb07864)); for (const e of [-1, 1]) scrap(g, [[x + e * 0.33, y + 0.36, z - 0.14], [x + e * 0.33, y + 0.36, z + 0.14], [x + e * 0.33, y + 0.53, z]], WHITE); for (const [a, b] of [[-0.2, 0.22], [0, 0.22], [0.2, 0.22], [-0.2, 0.06], [0.2, 0.06]] as V2[]) { g.box("paint", x + a, y + b, z + 0.142, 0.1, 0.09, 0.008, { solid: false, bevel: 0, tint: 0x4a6470 }); } bit(g, "paint", x, y, z + 0.142, 0.09, 0.16, 0.012, by(0xe07a62, 0x3f9a98)); bit(g, "paint", x - 0.2, y + 0.42, z, 0.06, 0.2, 0.06, 0xd8b8a0); }
/** Wooden train going round nothing in particular. */
function train(g: Kit, p: V3) { for (const [i, t] of [0xd84a38, 0x3a8ac0, 0xf0b830].entries()) placed(g, [p[0] + i * 0.31, p[1], p[2] + i * i * 0.05], i * 0.32, () => { bit(g, "paint", 0, 0.03, 0, 0.26, 0.09, 0.13, t, 0.01); for (const [a, b] of [[-0.08, -0.07], [0.08, -0.07], [-0.08, 0.07], [0.08, 0.07]] as V2[]) lathe(g, "paint", [a, 0.035, b - Math.sign(b) * 0.005], [[0.035, 0], [0.035, 0.015], [0, 0.015]], { seg: 8, pitch: (Math.sign(b) * Math.PI) / 2, tint: 0x3a3a3a }); if (!i) { bit(g, "paint", 0.06, 0.12, 0, 0.12, 0.1, 0.12, t, 0.008); lathe(g, "paint", [-0.07, 0.12, 0], [[0.02, 0], [0.03, 0.08], [0, 0.08]], { seg: 7, tint: 0x3a3a3a }); } else lump(g, "paint", [0, 0.12, 0], [0.1, 0.06, 0.05], () => [0.1, 0.05, 0.03], { seg: 7, rows: 2 }); }); }

/** Everything there's no room for indoors. `at` is the garage's own wall faces. */
export function garageThings(k: Kit, by: By) {
  seen(k, (g) => {
    const l = luck([8, 0, 17], 94), W: Face = { k: g, side: "x+", at: 5.3 }, E: Face = { k: g, side: "x-", at: 11.3 }, N: Face = { k: g, side: "z-", at: 20.7 };
    tools(W, 19.58, 1.2, by(0x4f8a94, 0x9a5a54)); for (const [i, y] of [0.165, 0.645, 1.125, 1.605].entries()) goods({ ...E }, 19.48, y, 1.36, 0.34, 0.4, i);
    // a chest freezer where they'd have a workbench, and a paddling pool that has never been out of its box
    const Z = 16.47, X = 10.72; g.box("paint", X, 0.06, Z, 0.96, 0.84, 1.96, { solid: false, bevel: 0.03, tint: 0xf0f0ec }); g.box("rubber", X, 0.9, Z, 0.95, 0.025, 1.95, { solid: false, bevel: 0, tint: 0x8a8c90 }); g.box("paint", X, 0.925, Z, 0.99, 0.12, 2, { solid: false, bevel: 0.035, tint: 0xf8f8f4 }); bit(g, "rubber", X, 0, Z, 0.86, 0.07, 1.86, 0x4a4a4e);
    const F: Face = { k: g, side: "x-", at: X - 0.48 }; on(F, "enamel", Z, 0.93, 0.03, 0.3, 0.05, 0.04, { tint: 0xc0c4c8, bevel: 0.01 }); for (let i = 0; i < 6; i++) on(F, "rubber", Z + 0.7, 0.14 + i * 0.03, 0.002, 0.34, 0.012, 0.006, { tint: 0x7a7c80 }); on(F, "paint", Z - 0.78, 0.76, 0.003, 0.18, 0.06, 0.008, { tint: by(0xd84a38, 0x3a7ac0) }); print(F, "cone", Z - 0.2, 0.5, 0.2, { out: 0.006, tilt: 0.12 }); print(F, "fish", Z + 0.26, 0.6, 0.26, { out: 0.006, tilt: -0.09 }); priceCard(g, [X - 0.3, 1.045, Z + 0.5], -Math.PI / 2, l, 0.04);
    const C = 15.87; g.box("cloth", X, 1.045, C, 0.78, 0.54, 0.68, { solid: false, bevel: 0.01, tint: 0xd8a870 }); g.box("paint", X, 1.05, C, 0.79, 0.545, 0.07, { solid: false, bevel: 0, tint: 0xe8d8b0 }); const B: Face = { k: g, side: "x-", at: X - 0.395 }; print(B, "nap", C, 1.36, 0.56, { out: 0.008 }); write(g, "THIS WAY UP", spot(B, C, 1.14, 0.01), [0, 0, 1], UP, 0.06, 0x5a3a28, { middle: true });
    // the door, up on its tracks
    for (const x of [6.62, 10.18]) { rod(g, [x, 0.02, 13.42], [x, 2.3, 13.42], 0.022, 0xa8acb0, "enamel", 5); rod(g, [x, 2.3, 13.42], [x, 2.5, 13.62], 0.022, 0xa8acb0, "enamel", 5); rod(g, [x, 2.5, 13.62], [x, 2.5, 16.5], 0.022, 0xa8acb0, "enamel", 5); for (const z of [14.6, 16.4]) rod(g, [x, 2.5, z], [x, 2.76, z], 0.01, 0xa8acb0, "enamel", 4); }
    const skin = by(0xf4dc94, 0xbfe4dc); for (let i = 0; i < 5; i++) { const z = 13.72 + i * 0.5; pare(g, () => g.box("paint", 8.4, 2.53, z, 3.44, 0.045, 0.485, { solid: false, bevel: 0.008, tint: skin }), (_x, y) => y > 0.96); for (let j = 0; j < 4; j++) pare(g, () => g.box("paint", 7.18 + j * 0.813, 2.522, z, 0.68, 0.012, 0.33, { solid: false, bevel: 0.005, tint: shade(skin, 0.9) }), (_x, y) => y > 0.96); for (const x of [6.7, 10.1]) lathe(g, "rubber", [x, 2.52, z + 0.2], [[0.03, 0], [0.03, 0.03], [0, 0.03]], { seg: 7, roll: Math.PI / 2, tint: 0x6a6a6e }); } bit(g, "enamel", 8.4, 2.46, 13.55, 0.3, 0.05, 0.05, 0x3a3e44);
    spill(g, "blotch", [8.3, 0.012, 15.6], 1.5, 0x2a2622, 0.75, 0.4); spill(g, "blotch", [9, 0.012, 17.6], 0.8, 0x2a2622, 0.6, 2); spill(g, "flakeLow", [6.6, 0.012, 14.4], 0.9, by(0xe07a62, 0x3f9a98), 0.7, 1);
    // paint for doing it all again, a ladder on the wall, skis
    for (const [x, z, h, t] of [[5.62, 17.2, 0, by(0xa8dcd0, 0xf4b4a4)], [5.62, 17.52, 0, 0xf4dc94], [5.66, 17.34, 0.24, by(0xe07a62, 0x3f9a98)], [5.6, 17.86, 0, 0xfbf8f0]] as const) { lathe(g, "enamel", [x, h + 0.012, z], [[0.13, 0], [0.13, 0.22], [0.12, 0.225], [0, 0.215]], { seg: 10, tint: 0xc8ccd0 }); lathe(g, "paint", [x, h + 0.06, z], [[0.132, 0], [0.132, 0.12]], { seg: 10, tint: t }); }
    for (const h of [1.5, 1.86]) rod(g, spot(N, 5.7, h, 0.06), spot(N, 8.2, h, 0.06), 0.022, 0xd8b080, "wood", 5); for (let i = 0; i < 8; i++) rod(g, spot(N, 5.9 + i * 0.3, 1.5, 0.06), spot(N, 5.9 + i * 0.3, 1.86, 0.06), 0.014, 0xc8a070, "wood", 5); for (const u of [6.2, 7.8]) rod(g, spot(N, u, 1.44, 0), spot(N, u, 1.44, 0.1), 0.012, 0x3a3e44, "enamel", 4);
    for (const [i, u] of [13.62, 13.76].entries()) { on(E, "paint", u, 0.02, 0.05, 0.08, 1.75, 0.02, { tint: [0xd84a38, 0xd84a38][i]! }); on(E, "paint", u, 0.8, 0.065, 0.07, 0.2, 0.02, { tint: 0x2a2a2e }); } for (const u of [14.05, 14.2]) rod(g, spot(E, u, 0.02, 0.12), spot(E, u - 0.04, 1.2, 0.02), 0.009, 0x5a6066, "enamel", 4);
  });
}
