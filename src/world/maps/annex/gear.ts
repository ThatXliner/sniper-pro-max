/** What people work with in the rooms off the corridor. Each stands round 0, 0 with its front to +z, and is only looked at: the plain shape that stops you is in `annex.ts`. */
import type { Kit, LooseKind } from "../../kit";
import { blend, lathe, luck, near, type Luck } from "../../parts/hand";
import type { V2, V3 } from "../../parts/mesh";
import { bottled, LOOSE, loose } from "../../parts/loose";
import { button, hullOf, machine, runs } from "../../parts/machine";
import { mug as mugOf } from "../../parts/odds";
import { shade, textWidth } from "../../steelwork";
import { arrow, box, CREAM, dotAt, INK, line, picture, placed, plate, print, say, STEEL, SUN, TEAL, type Rect } from "./bits";

const GREY = 0x6e7679, DARK = 0x24292c, IVORY = 0xcfc9b4;
/** A mug goes to bits of its own colour, tools clatter down whole, and a clock comes off the wall and doesn't survive it. */
const MUG: LooseKind = { ...LOOSE.crockery, bits: [{ n: 8, size: 0.035 }, { n: 10, size: 0.016 }] }, TOOL: LooseKind = { ...LOOSE.brass, off: ["hit_metal", 0.45, 1.3], land: ["hit_metal", 0.4, 1.15] };
const CLOCK: LooseKind = { does: "drops", bits: [{ n: 6, size: 0.05, hex: 0xe8f2f4, glass: true }, { n: 5, size: 0.06, hex: 0xeee8d4 }, { n: 6, size: 0.045, hex: 0x2a3032 }], off: ["hit_metal", 0.5, 1.15], land: ["bottle_break", 0.7, 1.1] };
const mug = (g: Kit, p: V3, l: Luck) => loose(g, MUG, (q) => mugOf(q, p, l));
/** A bar pull standing off a door on two feet. */
const pull = (g: Kit, x: number, y: number, z: number, long: number, up = false, tint = STEEL) => { box(g, "paint", x, y, z + 0.022, up ? 0.014 : long, up ? long : 0.014, 0.012, tint); for (const e of [0.12, 0.88]) box(g, "paint", up ? x : x + (e - 0.5) * long, up ? y + e * long : y, z + 0.008, 0.012, 0.012, 0.02, tint); };

// ---------------------------------------------------------------- desks

function drawers(g: Kit, x: number, w: number, y: number, h: number, z: number, tint: number, l: Luck, n: number) {
  const each = h / n; for (let i = 0; i < n; i++) { const open = l.one(9) ? l(0.05, 0.14) : 0, y0 = y + i * each; box(g, "paint", x, y0 + 0.006, z - 0.004 + open / 2, w - 0.02, each - 0.012, 0.022 + open, near(l, tint, 0.04)); pull(g, x, y0 + each * 0.62, z + 0.008 + open, 0.11); if (l.one(2)) plate(g, [x - 0.04, x + 0.04, y0 + each * 0.76, y0 + each * 0.88], z + 0.0085 + open, 0xe8e2cc); }
}
/** Steel office desk with somebody's work on it, sat at from +z. The prop it stands for is 1.96 by 0.9 and 0.78 high. */
export function desk(g: Kit, p: V3, yaw: number, salt = 0) {
  const l = luck(p, salt); placed(g, p, yaw, () => {
    const tint = l.pick([0x7f8b84, 0x8a8f8e, 0x77868c]); box(g, "paint", 0, 0.738, 0, 1.96, 0.042, 0.9, shade(tint, 0.72), 0.008); box(g, "paint", 0, 0.752, 0, 1.9, 0.03, 0.84, 0x6a5038);
    for (const e of [-1, 1]) { box(g, "paint", e * 0.75, 0.07, -0.01, 0.42, 0.668, 0.8, tint, 0.006); box(g, "paint", e * 0.75, 0, -0.01, 0.38, 0.07, 0.72, DARK); drawers(g, e * 0.75, 0.42, 0.09, 0.64, 0.39, tint, l, e > 0 ? 3 : 2); }
    box(g, "paint", 0, 0.22, -0.38, 1.1, 0.52, 0.02, shade(tint, 0.85));
    screen(g, [l(-0.12, 0.12), 0.782, -0.16], l(-0.25, 0.25), l);
    const kx = l(-0.12, 0.08), kz = 0.17, kw = l(-0.12, 0.12); loose(g, "card", (g) => placed(g, [kx, 0.782, kz], kw, () => { box(g, "paint", 0, 0, 0, 0.44, 0.022, 0.15, 0xbdb8a4); for (let r = 0; r < 4; r++) plate3(g, -0.2, 0.2 - (r % 2) * 0.03, 0.0225, -0.058 + r * 0.032, 0.022, 0x5c5a50); }));
    box(g, "paint", kx + 0.34, 0.782, kz + 0.02, 0.06, 0.026, 0.1, 0xbdb8a4, 0.008);
    paper(g, [-0.62, 0.784, l(-0.1, 0.12)], l(-0.4, 0.4), l); if (l.one(2)) paper(g, [-0.55, 0.787, l(0, 0.2)], l(-0.4, 0.4), l);
    loose(g, "card", (g) => { for (let i = 0, y = 0.782; i < 3; i++) { const h = l(0.02, 0.045); placed(g, [0.7, y, -0.2], l(-0.2, 0.2), () => { box(g, "paint", 0, 0, 0, 0.23, h, 0.31, l.pick([0x3f6f8a, 0xa8432f, 0x4a6a4a, 0xc8a24a, 0x4a4a52])); plate(g, [-0.06, 0.06, h * 0.25, h * 0.75], 0.156, 0xe8e2cc); }); y += h; } });
    mug(g, [l(0.42, 0.56), 0.782, l(0.05, 0.25)], l);
  });
}
/** Flat on something, seen from above: x0 to x1 at y, round z, `deep` from front to back. */
const plate3 = (g: Kit, x0: number, x1: number, y: number, z: number, deep: number, tint: number, lit = 1) => print(g, [[x0, y, z + deep / 2], [x1, y, z + deep / 2], [x1, y, z - deep / 2], [x0, y, z - deep / 2]], tint, lit);
/** A sheet somebody has written on. */
function paper(g: Kit, p: V3, yaw: number, l: Luck) { placed(g, p, yaw, () => { plate3(g, -0.105, 0.105, 0, 0, 0.297, l.pick([0xeeeadc, 0xeeeadc, 0xe8dc9a])); for (let i = 0; i < 6; i++) plate3(g, -0.085, l(0.02, 0.085), 0.001, -0.11 + i * 0.036, 0.007, i ? 0x6a6a70 : 0x2a3a5a); }); }
/** Fat old monitor with something on it. */
function screen(g: Kit, p: V3, yaw: number, l: Luck) {
  placed(g, p, yaw, () => {
    box(g, "paint", 0, 0, -0.04, 0.24, 0.03, 0.2, 0xa8a390); box(g, "paint", 0, 0.03, -0.05, 0.1, 0.05, 0.1, 0x8a8674); box(g, "paint", 0, 0.075, 0.03, 0.42, 0.35, 0.06, 0xbdb8a4, 0.01); box(g, "paint", 0, 0.1, -0.12, 0.33, 0.28, 0.24, 0xaaa592);
    const r: Rect = [-0.175, 0.175, 0.125, 0.395], z = 0.0605; plate(g, r, z, 0x0c1a1e, [1.1, 1.1, 1.5, 1.5]); for (let i = 0; i < 6; i++) { const y = 0.37 - i * 0.04; plate(g, [-0.16, -0.16 + l(0.05, 0.3), y - 0.008, y], z + 0.001, i ? 0x4fd0b0 : 0xf0c060, 1.8); } plate(g, [0.13, 0.145, 0.095, 0.103], z, 0x58e070, 2);
  });
}
/** Swivel chair that nobody pushed back in. */
export function chair(g: Kit, p: V3, yaw: number, tint = 0x3a5a60) {
  placed(g, p, yaw, () => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); placed(g, [c * 0.15, 0.06, s * 0.15], -a, () => box(g, "paint", 0, 0, 0, 0.27, 0.035, 0.045, DARK)); box(g, "rubber", c * 0.27, 0, s * 0.27, 0.05, 0.06, 0.05, 0x333333); }
    lathe(g, "paint", [0, 0.08, 0], [[0.03, 0], [0.028, 0.34]], { seg: 6, tint: GREY }); box(g, "cloth", 0, 0.42, 0, 0.46, 0.08, 0.44, tint, 0.03); box(g, "paint", 0, 0.45, -0.25, 0.06, 0.3, 0.02, DARK); placed(g, [0, 0.68, -0.23], 0, () => box(g, "cloth", 0, 0, 0, 0.42, 0.34, 0.06, tint, 0.025), { pitch: -0.12 });
  });
}

// ---------------------------------------------------------------- screens on the wall

const GRID = 0x2a5a66, NIGHT = 0x0c1c24;
/** What one camera sees: down a hall, along the platform or over the yard, in a handful of flat pieces. */
function camera(g: Kit, i: number, z: number) {
  const W = 0.62, H = 0.36, q = (pts: V2[], t: number, lit: number | number[] = 1.2, up = 0) => print(g, pts.map(([a, b]): V3 => [a, b, z + up * 0.003]), t, lit), sq = (x0: number, x1: number, y0: number, y1: number, t: number, lit = 1.2, up = 1) => q([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], t, lit, up);
  if (i % 3 === 0) {
    const w = 0.15, x = 0.05, y = -0.03, h = 0.1, wall = 0x7fa6a0; q([[-W, -H], [W, -H], [x + w, y - h], [x - w, y - h]], 0x5c7a78, [1.7, 1.7, 1, 1]); q([[x - w, y + h], [x + w, y + h], [W, H], [-W, H]], 0x3a5254, [0.9, 0.9, 1.4, 1.4]); q([[-W, -H], [x - w, y - h], [x - w, y + h], [-W, H]], wall, [1.6, 1, 1, 1.6]); q([[x + w, y - h], [W, -H], [W, H], [x + w, y + h]], wall, [1, 1.6, 1.6, 1]); sq(x - w, x + w, y - h, y + h, 0x4a6462, 1, 0);
    for (const [s, a, b] of [[-1, 0.25, 0.42], [-1, 0.7, 0.8], [1, 0.45, 0.6]] as const) { const at = (t: number, v: number): V2 => [s < 0 ? -W + (x - w + W) * t : W + (x + w - W) * t, v * H * (1 - t) + (y + v * h) * t], p = [at(a, -1), at(b, -1), at(b, 0.42), at(a, 0.42)]; q(s < 0 ? p : p.reverse(), 0x15282c, 1, 1); } for (const t of [0.15, 0.5, 0.75]) { const c = (1 - t) * H + t * (y + h), m = x * t, r = 0.13 * (1 - t) + 0.02; q([[m - r, c - 0.028 * (1 - t)], [m + r, c - 0.028 * (1 - t)], [m + r * 0.9, c - 0.005], [m - r * 0.9, c - 0.005]], 0xe8fff8, 2.6, 1); }
    // somebody's duck, going home
    dotAt(g, -0.03, -0.235, z + 0.0065, 0.034, 0xc8d8c0, 1.8, 9); dotAt(g, 0.005, -0.195, z + 0.0095, 0.02, 0xd8e8d0, 1.8, 8); q([[0.022, -0.202], [0.046, -0.198], [0.022, -0.188]], 0x90a890, 1.8, 2);
  } else if (i % 3 === 1) {
    sq(-W, W, -H, H, 0x5a7674, 1.2, 0); q([[-W, -H], [0.12, -H], [0.2, 0.0], [-W, 0.0]], 0x86a49c, [1.7, 1.7, 1.1, 1.1], 1); q([[0.12, -H], [W, -H], [W, -0.12], [0.2, 0]], 0x0e1c20, 1, 1); q([[-W, 0.24], [W, 0.24], [W, H], [-W, H]], 0x2c4244, 1.2, 1); q([[-W, 0.09], [0.2, 0.075], [0.2, 0.105], [-W, 0.16]], 0x24484a, 1.3, 2);
    q([[0.26, -0.13], [0.62, -0.3], [0.62, 0.25], [0.26, 0.12]], 0xa8c4bc, [1.1, 1.5, 1.5, 1.1], 2); q([[0.26, -0.03], [0.62, -0.07], [0.62, 0.02], [0.26, 0.0]], 0x4a5e5e, 1.3, 3); for (const [a, b, c, d] of [[0.31, 0.38, 0.09, 0.01], [0.43, 0.56, 0.14, 0.03]] as const) q([[a, d], [b, d], [b, c + 0.03], [a, c]], 0x14262a, 1, 3);
    for (const [x, w, y0] of [[-0.38, 0.055, -0.2], [-0.12, 0.034, -0.1], [0.02, 0.02, -0.045]] as const) { sq(x - w, x + w, y0, 0.26, 0x9ab8b0, 1.4, 3); sq(x - w * 1.5, x + w * 1.5, y0 - w * 0.7, y0, 0x2c4042, 1.2, 3); } for (const [x, y, w] of [[-0.22, 0.262, 0.11], [0.0, 0.248, 0.06]] as const) sq(x - w, x + w, y - 0.008, y + 0.01, 0xe8fff8, 2.6, 4);
  } else {
    sq(-W, W, -H, H, 0x22363c, 1.3, 0); q([[-W, -H], [W, -H], [W, -0.02], [-W, -0.02]], 0x4e6a6a, [1.7, 1.7, 1, 1], 1); q([[-W, -0.02], [W, -0.02], [W, 0.12], [-W, 0.1]], 0x6c8a84, 1.1, 1); for (let n = 0; n < 6; n++) sq(-0.55 + n * 0.2, -0.53 + n * 0.2, -0.02, 0.13, 0x4a6462, 1.1, 2);
    for (const [x0, x1, y0, y1, t] of [[0.12, 0.5, -0.14, 0.05, 0x8aa8a0], [0.17, 0.52, 0.05, 0.22, 0x5a7a76], [-0.5, -0.24, -0.1, 0.05, 0x7a9890]] as const) { sq(x0, x1, y0, y1, t, 1.3, 3); for (let n = 1; n < 9; n++) sq(x0 + ((x1 - x0) * n) / 9, x0 + ((x1 - x0) * n) / 9 + 0.008, y0 + 0.012, y1 - 0.012, 0x3a5452, 1.2, 4); } line(g, [-0.04, -0.02], [-0.04, 0.27], z + 0.015, 0.012, 0x90aaa4, 1.3); sq(-0.09, 0.01, 0.265, 0.285, 0xf0fff8, 2.6, 4); q([[-0.2, -H], [0.16, -H], [0.0, -0.02], [-0.08, -0.02]], 0x90b0a6, [1.2, 1.2, 1.9, 1.9], 2);
  }
}
/** One big screen, 1.36 by 0.86, its middle at 0, 0.43. `job` is what's on it. */
export function monitor(g: Kit, job: "camera" | "line" | "trains" | "clock" | "power" | "board", i = 0) {
  box(g, "paint", 0, 0, 0, 1.36, 0.86, 0.07, 0x23282b, 0.012); box(g, "paint", 0, 0.2, -0.07, 0.5, 0.46, 0.09, 0x15181a); plate(g, [0.5, 0.52, 0.028, 0.04], 0.046, 0x60ff80, 2.4); plate(g, [-0.07, 0.07, 0.02, 0.045], 0.046, 0x8a9094);
  placed(g, [0, 0.445, 0.047], 0, () => {
    const W = 0.62, H = 0.36; if (job === "camera") { plate(g, [-W, W, -H, H], 0, 0x3a4a48, 1); camera(g, i, 0.006); say(g, `CAM ${i * 2 + 3}`, -0.58, 0.28, 0.026, 0.05, 0xf4fff8, { lit: 2 }); say(g, "03.17", 0.38, 0.28, 0.026, 0.05, 0xf4fff8, { lit: 2 }); if (i % 2 === 0) dotAt(g, 0.31, 0.305, 0.026, 0.018, 0xff4030, 3); return; }
    plate(g, [-W, W, -H, H], 0, NIGHT, [1.3, 1.3, 2, 2]); plate(g, [-W, W, 0.25, H], 0.006, 0x163c48, 1.8); const z = 0.012, title = (t: string) => say(g, t, -0.57, 0.275, z, 0.055, 0xd8fff4, { lit: 2 });
    if (job === "line") { title("NIGHT LINE"); for (const [r, c] of [[0, 0x38d8c0], [1, 0xf0b030]] as const) { const y = 0.08 - r * 0.22; line(g, [-0.55, y], [0.2, y], z, 0.018, c, 2); line(g, [0.2, y], [0.34, y - 0.1 + r * 0.16], z, 0.018, c, 2); line(g, [0.34, y - 0.1 + r * 0.16], [0.56, y - 0.1 + r * 0.16], z, 0.018, c, 2); for (let s = 0; s < 6; s++) { const e = -0.5 + s * 0.14; dotAt(g, e, y, z + 0.005, 0.024, 0xf0fff8, 2); dotAt(g, e, y, z + 0.010, 0.012, NIGHT, 1); plate(g, [e - 0.03, e + 0.035, y + 0.045, y + 0.055], z, 0x7aa8a8, 1.6); } } plate(g, [-0.23, -0.1, -0.165, -0.115], z + 0.015, 0xff5038, 2.4); plate(g, [0.02, 0.15, 0.055, 0.105], z + 0.015, 0xff5038, 2.4); }
    else if (job === "trains") { title("NEXT TRAIN"); for (let r = 0; r < 4; r++) { const y = 0.14 - r * 0.125; say(g, ["LATE ST", "DEPOT", "HARBOUR", "NOWHERE"][r]!, -0.56, y, z, 0.066, 0xffc050, { lit: 2.2 }); say(g, ["NOW", "4 MIN", "19 MIN", "NEVER"][r]!, 0.24, y, z, 0.066, r ? 0xffc050 : 0x70ff90, { lit: 2.2 }); if (r) plate(g, [-0.58, 0.58, y + 0.09, y + 0.094], z, GRID, 1.5); } }
    else if (job === "clock") { title("SHIFT ENDS"); say(g, "03.17", 0, -0.13, z, 0.24, 0xffb040, { lit: 2.4, mid: true, bold: 0.13 }); plate(g, [-0.55, 0.55, -0.3, -0.27], z, 0x204048, 1.6); plate(g, [-0.55, -0.16, -0.3, -0.27], z + 0.005, 0xffb040, 2.2); }
    else if (job === "power") { title("POWER"); for (let c = 0; c < 9; c++) { const x = -0.52 + c * 0.075, h = [0.2, 0.26, 0.23, 0.34, 0.3, 0.4, 0.36, 0.44, 0.24][c]!; plate(g, [x, x + 0.05, -0.28, -0.28 + h], z, c === 7 ? 0xff5038 : 0x38c8b0, [1.3, 1.3, 2.2, 2.2]); } for (let r = 0; r < 4; r++) line(g, [0.2, -0.24 + r * 0.12], [0.56, -0.24 + r * 0.12], z, 0.004, GRID, 1.6); for (let c = 0; c < 6; c++) line(g, [0.2 + c * 0.06, [-0.2, -0.05, -0.1, 0.06, 0.02, 0.12][c]!], [0.26 + c * 0.06, [-0.05, -0.1, 0.06, 0.02, 0.12, 0.16][c]!], z + 0.005, 0.01, 0x80ffd8, 2.2); }
    else { title("DOORS"); for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = -0.56 + c * 0.23, y = 0.09 - r * 0.17, bad = r === 1 && c === 3; plate(g, [x, x + 0.2, y, y + 0.12], z, bad ? 0x6a2018 : 0x18444c, 1.9); say(g, `${c + 1}${"ABC"[r]}`, x + 0.03, y + 0.035, z + 0.005, 0.05, bad ? 0xffa080 : 0x90f0dc, { lit: 2 }); dotAt(g, x + 0.165, y + 0.06, z + 0.005, 0.014, bad ? 0xff5038 : 0x50f080, 2.6, 6); } }
  });
}

// ---------------------------------------------------------------- racks and lockers

/** Server rack, 0.86 wide, 2.35 high and 1 deep, busy on its front and its back. */
export function rack(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 4); placed(g, p, yaw, () => {
    box(g, "paint", 0, 0.05, 0, 0.86, 2.28, 0.95, 0x30363a, 0.008); box(g, "rubber", 0, 0, 0, 0.8, 0.05, 0.86, 0x222222); box(g, "paint", 0, 2.33, 0, 0.5, 0.02, 0.6, DARK); for (const e of [-1, 1]) box(g, "rubber", e * 0.18, 2.34, l(-0.2, 0.2), 0.07, 0.05, 0.5, 0x3a3a40);
    for (const back of [0, 1]) placed(g, [0, 0, 0], back * Math.PI, () => {
      for (const e of [-1, 1]) box(g, "paint", e * 0.405, 0.06, 0.482, 0.05, 2.26, 0.036, 0x4a5256); box(g, "paint", 0, 2.24, 0.482, 0.76, 0.08, 0.036, 0x4a5256); say(g, `${p[0] < -8 ? "A" : p[2] > 0 ? "C" : "B"}${1 + (Math.round(p[2] + 40) % 9)}`, 0, 2.257, 0.501, 0.045, 0xe8e4d0, { mid: true }); const z = 0.48;
      let y = 0.1; while (y < 2.14) {
        const kind = l(), h = kind < 0.2 ? 0.26 : kind < 0.75 ? 0.13 : 0.085, top = Math.min(y + h, 2.22), tint = l.pick([0x1b1f22, 0x262c30, 0x363d42, 0x20282e]), mid = (y + top) / 2; plate(g, [-0.375, 0.375, y + 0.006, top - 0.006], z, tint, 1, "matt");
        if (kind < 0.2) for (let i = 0; i < 6; i++) { const x = -0.34 + i * 0.105; plate(g, [x, x + 0.092, y + 0.03, top - 0.03], z + 0.005, 0x454d52, 1, "matt"); if (!l.one(6)) plate(g, [x + 0.01, x + 0.03, y + 0.045, y + 0.055], z + 0.009, l.one(9) ? 0xffa030 : 0x40e8c8, 2.6); }
        else if (kind < 0.55) { for (let i = 0; i < 3; i++) plate(g, [-0.2, 0.18, mid - 0.03 + i * 0.022, mid - 0.018 + i * 0.022], z + 0.005, 0x0a0c0e); for (let i = 0, n = 2 + Math.floor(l(0, 4)); i < n; i++) plate(g, [0.23 + i * 0.024, 0.242 + i * 0.024, mid - 0.006, mid + 0.006], z + 0.005, l.pick([0x40e8c8, 0x40e8c8, 0x60ff70, 0xffa030]), 2.8); }
        else if (kind < 0.75) { for (let i = 0; i < 10; i++) { const x = -0.33 + i * 0.052; plate(g, [x, x + 0.036, mid - 0.018, mid + 0.014], z + 0.005, 0x0a0c0e); if (l.one(2)) line(g, [x + 0.018, mid], [x + 0.018 + l(-0.05, 0.05), y - 0.05], z + 0.02, 0.009, l.pick([0x3a78c8, 0xc8a030, 0x3a78c8, 0xb04038])); } plate(g, [0.24, 0.33, mid - 0.012, mid + 0.012], z + 0.005, 0x103830, 2); }
        for (const e of [-1, 1]) plate(g, [e * 0.36 - 0.006, e * 0.36 + 0.006, y + 0.018, top - 0.018], z + 0.009, 0x8a9296); y = top;
      }
    });
  });
}
/** A pair of lockers, 0.9 wide and 2 high. */
export function lockers(g: Kit, p: V3, yaw: number, n: number) {
  const l = luck(p, 3); placed(g, p, yaw, () => {
    const tint = near(l, 0x5f8f92, 0.05); box(g, "paint", 0, 0.09, -0.01, 0.92, 1.91, 0.47, shade(tint, 0.8), 0.008); for (const x of [-0.4, 0.4]) box(g, "paint", x, 0, 0, 0.05, 0.09, 0.42, DARK); box(g, "paint", 0, 0.03, -0.1, 0.8, 0.06, 0.3, 0x15181a);
    for (const e of [-1, 1]) { const x = e * 0.224, own = near(l, tint, 0.07), ajar = l.one(6) ? 0.03 : 0; box(g, "paint", x, 0.12, 0.235 + ajar, 0.428, 1.85, 0.024, own, 0.006); const z = 0.248 + ajar; for (const y of [1.66, 0.3]) for (let i = 0; i < 4; i++) plate(g, [x - 0.1, x + 0.1, y + i * 0.035, y + i * 0.035 + 0.013], z, 0x101618); pull(g, x - e * 0.15, 0.98, z, 0.13, true); plate(g, [x - 0.045, x + 0.045, 1.5, 1.555], z, 0xe4dfc8); say(g, `${n * 2 + (e > 0 ? 2 : 1)}`, x, 1.51, z + 0.001, 0.035, INK, { mid: true }); for (const y of [0.35, 1.7]) box(g, "paint", x + e * 0.217, y, z - 0.01, 0.018, 0.08, 0.018, GREY); if (l.one(3)) picture(g, [x - 0.09, x + 0.03, 1.2, 1.28], z + 0.001, l.pick(["stickerA", "stickerB", "stickerC", "stickerD"] as const)); if (l.one(2)) line(g, [x - 0.1, l(0.4, 0.7)], [x + l(0, 0.14), l(0.5, 0.9)], z + 0.001, 0.004, shade(own, 1.25)); }
    if (n % 3 === 1) { box(g, "cloth", 0.1, 2, 0, 0.42, 0.16, 0.3, 0x8a4a34, 0.03); box(g, "cloth", 0.1, 2.16, 0, 0.18, 0.03, 0.03, 0x4a2a20); } else if (n === 0) { box(g, "paint", -0.15, 2, -0.02, 0.34, 0.22, 0.3, 0xa8875c); plate(g, [-0.3, 0, 2.09, 2.13], 0.1315, 0xd8c890); }
  });
}

/** A tap that runs for a few seconds when it's hit: `draw` draws the tap, and the water comes out at `from` and falls `drop`. */
function tap(g: Kit, from: V3, drop: number, draw: () => void) { machine(g, 5, [button([0, -1, 0], draw, 0.006), runs(from, () => lathe(g, "paint", [from[0], from[1] - drop, from[2]], [[0.011, 0], [0.0055, 0.03], [0.007, drop]], { seg: 6, tint: 0xd4eef6 }))]); }

// ---------------------------------------------------------------- the break room

/** Kitchen units 3.2 long, 1.05 high, and shelves over them. The counter runs back to the wall, `back` behind its middle. */
export function kitchen(g: Kit, p: V3, yaw: number, back: number) {
  const l = luck(p); placed(g, p, yaw, () => {
    const W = 3.2, F = 0.35, tint = 0x4f8482; box(g, "paint", 0, 0.1, -0.02, W, 0.9, 0.7, shade(tint, 0.62)); box(g, "paint", 0, 0, -0.06, W - 0.06, 0.1, 0.6, 0x1c1f20);
    for (let i = 0; i < 6; i++) { const x = -W / 2 + (i + 0.5) * (W / 6), w = W / 6 - 0.014; if (i === 2) { drawers(g, x, w, 0.13, 0.85, F - 0.004, tint, l, 4); continue; } box(g, "paint", x, 0.13, F - 0.006, w, 0.85, 0.024, near(l, tint, 0.05), 0.005); pull(g, x + (i % 2 ? -1 : 1) * (w / 2 - 0.05), 0.72, F + 0.006, 0.14, true); }
    const D = F + 0.045 + back, zc = (F + 0.045 - back) / 2; box(g, "paint", 0, 1.0, zc, W + 0.06, 0.045, D, 0xb8b09c, 0.008); box(g, "paint", 0, 1.045, -back + 0.012, W + 0.06, 0.1, 0.022, 0xb8b09c);
    // the sink: a steel tray with a bowl let into it, and a tap that swings
    const sx = 0.55, y = 1.0455; plate3(g, sx - 0.5, sx + 0.36, y, 0.02, 0.46, 0xb4bcbe); plate3(g, sx - 0.06, sx + 0.32, y + 0.001, 0.02, 0.38, 0x4a5256); plate3(g, sx - 0.02, sx + 0.28, y + 0.002, 0.03, 0.3, 0x6e787c); plate3(g, sx + 0.1, sx + 0.16, y + 0.003, 0.03, 0.06, 0x1a1e20); for (let i = 0; i < 5; i++) plate3(g, sx - 0.45, sx - 0.12, y + 0.001, -0.12 + i * 0.07, 0.014, 0x7c868a);
    for (const [a, b, z0, z1] of [[-0.5, 0.36, 0.245, 0.255], [-0.5, 0.36, -0.215, -0.205]] as const) box(g, "paint", sx + (a + b) / 2, 1.045, (z0 + z1) / 2, b - a, 0.008, 0.012, 0xc8d0d2);
    tap(g, [sx + 0.13 + Math.sin(0.35) * 0.18, 1.225, -0.27 + Math.cos(0.35) * 0.18], 0.175, () => { lathe(g, "paint", [sx + 0.13, 1.045, -0.27], [[0.026, 0], [0.018, 0.03], [0.013, 0.24], [0, 0.25]], { seg: 6, tint: 0xc8d0d2 }); placed(g, [sx + 0.13, 1.265, -0.27], 0.35, () => { box(g, "paint", 0, 0, 0.09, 0.02, 0.02, 0.2, 0xc8d0d2); box(g, "paint", 0, -0.04, 0.18, 0.018, 0.045, 0.018, 0xc8d0d2); }); for (const e of [-1, 1]) box(g, "paint", sx + 0.13 + e * 0.08, 1.045, -0.27, 0.03, 0.05, 0.03, e > 0 ? 0x3a6ab0 : 0xb04038); });
    for (const [x, z] of [[sx - 0.38, 0.02], [sx - 0.26, 0.1], [sx - 0.3, -0.08]] as const) mug(g, [x, 1.047, z], l);
    // kettle, microwave
    loose(g, "brass", (g) => { lathe(g, "paint", [-1.2, 1.045, -0.1], [[0.085, 0], [0.09, 0.03], [0.075, 0.17], [0.05, 0.2], [0.012, 0.205], [0.012, 0.225], [0, 0.225]], { seg: 10, tint: (_, j) => (j < 2 ? [0.02, 0.02, 0.025] : [0.5, 0.52, 0.53]) }); placed(g, [-1.2, 1.045, -0.1], 0.7, () => { box(g, "paint", 0.115, 0.05, 0, 0.018, 0.14, 0.025, DARK); box(g, "paint", 0.09, 0.18, 0, 0.06, 0.018, 0.025, DARK); box(g, "paint", -0.09, 0.13, 0, 0.05, 0.03, 0.03, 0x9aa2a5); }); });
    placed(g, [1.2, 1.045, -0.2], -0.06, () => { box(g, "paint", 0, 0.015, 0, 0.5, 0.28, 0.36, 0xc4beaa, 0.008); plate(g, [-0.23, 0.11, 0.035, 0.275], 0.181, 0x1c2224); plate(g, [-0.19, 0.07, 0.07, 0.24], 0.182, 0x39423e, 1.2); pull(g, 0.125, 0.06, 0.181, 0.19, true, 0x5a5a54); say(g, "03.17", 0.147, 0.235, 0.182, 0.022, 0x60ff90, { lit: 2.4 }); for (let i = 0; i < 6; i++) plate(g, [0.15 + (i % 2) * 0.036, 0.178 + (i % 2) * 0.036, 0.17 - Math.floor(i / 2) * 0.035, 0.192 - Math.floor(i / 2) * 0.035], 0.182, 0x7c7868); });
    // two cupboards and an open shelf between them
    placed(g, [0, 1.72, -back + 0.17], 0, () => {
      for (const e of [-1, 1]) { box(g, "paint", e * 1.08, 0, 0, 1.06, 0.66, 0.32, shade(tint, 0.62)); for (const q of [-1, 1]) { box(g, "paint", e * 1.08 + q * 0.264, 0.012, 0.166, 0.512, 0.636, 0.02, near(l, tint, 0.05), 0.005); pull(g, e * 1.08 + q * 0.05, 0.08, 0.176, 0.13, true); } }
      for (const y of [0.02, 0.36]) { box(g, "paint", 0, y, 0, 1.1, 0.03, 0.28, 0x8a6a48); let x = -0.46; while (x < 0.42) { const w = l(0.08, 0.13); if (l() < 0.45) mug(g, [x, y + 0.03, l(-0.02, 0.06)], l); else if (l.one(2)) loose(g, "card", (g) => { box(g, "paint", x, y + 0.03, 0, w * 0.8, l(0.15, 0.25), 0.1, l.pick([0xc83a2c, 0xe0b040, 0x3f6f8a, 0x4a7a4a, 0xd8d0bc])); plate(g, [x - w * 0.25, x + w * 0.25, y + 0.08, y + 0.13], 0.0505, 0xf0ead8); }); else { const tint = l.pick([0xa8c0b8, 0x8a5a30, 0xc8b898]); loose(g, bottled(tint), (g) => lathe(g, "paint", [x, y + 0.03, 0], [[0.045, 0], [0.045, 0.13], [0.03, 0.15], [0.036, 0.155], [0.036, 0.18], [0, 0.18]], { seg: 7, tint })); } x += w + 0.04; } }
    });
    note(g, [-0.2, 1.42, -back + 0.028], l, "YOUR MUG", "YOUR JOB");
  });
}
/** A sheet stuck up with tape, with two short lines on it. */
export function note(g: Kit, [x, y, z]: V3, l: Luck, a: string, b: string) { const t = l(-0.05, 0.05), P = (u: number, v: number): V3 => [x + u - v * t, y + v + u * t, z]; print(g, [P(-0.15, -0.105), P(0.15, -0.105), P(0.15, 0.105), P(-0.15, 0.105)], 0xeee8d4); for (const e of [-1, 1]) print(g, [[x + e * 0.13 - 0.03, y + 0.085, z + 0.001], [x + e * 0.13 + 0.03, y + 0.085, z + 0.001], [x + e * 0.13 + 0.03, y + 0.115, z + 0.001], [x + e * 0.13 - 0.03, y + 0.115, z + 0.001]], 0xc8b878); const fit = (s: string) => 0.042 * Math.min(1, 0.25 / textWidth(s, 0.042)); say(g, a, x, y + 0.012, z + 0.002, fit(a), 0x28324a, { mid: true }); say(g, b, x, y - 0.06, z + 0.002, fit(b), 0xb03a28, { mid: true }); }

// ---------------------------------------------------------------- the store

const SHELF = [0.62, 1.13, 1.63, 0.11] as const;
/** Boxes, bins and rolls along one unit of steel shelves, 1.1 long. */
export function stock(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 5); placed(g, p, yaw, () => {
    for (const y of SHELF) {
      let x = -0.48; const kind = l(); while (x < 0.36) {
        const w = kind < 0.35 ? 0.22 : l(0.16, 0.36), h = kind < 0.35 ? 0.17 : l(0.14, 0.34), d = l(0.26, 0.38), c = x + w / 2; if (x + w > 0.5) break;
        loose(g, "card", (g) => { if (kind < 0.35) { const t = l.pick([0x3f6f8a, 0xb8492c, 0xd0a23a]); box(g, "paint", c, y, 0.02, w - 0.02, 0.08, 0.36, t); box(g, "paint", c, y + 0.08, -0.04, w - 0.02, 0.09, 0.24, shade(t, 0.85)); plate(g, [c - 0.05, c + 0.05, y + 0.02, y + 0.06], 0.2005, 0xe8e2cc); }
        else if (l.one(5)) lathe(g, "paint", [c, y + 0.09, 0.02], [[0.03, -0.12], [0.09, -0.12], [0.09, 0.12], [0.03, 0.12]], { seg: 9, pitch: Math.PI / 2, tint: l.pick([0xd0a23a, 0x2a2e30, 0xd8d4c4]) });
        else { const t = l.pick([0xa8875c, 0x9c7a50, 0xb39468, 0x8f7450]); box(g, "paint", c, y, l(-0.04, 0.04), w - 0.015, h, d, t); const z = 0.045 + d / 2; plate(g, [c - 0.022, c + 0.022, y, y + h], z, blend(t, 0xd8c890, 0.6)); if (l.one(2)) { plate(g, [c + 0.02, Math.min(c + 0.1, c + w / 2 - 0.02), y + h * 0.4, y + h * 0.75], z + 0.001, 0xeae5d2); plate(g, [c + 0.028, c + 0.06, y + h * 0.52, y + h * 0.58], z + 0.002, INK); } } });
        x += w + l(0, 0.07); if (l.one(6)) x += 0.18;
      }
    }
    plate(g, [-0.12, 0.12, 2.055, 2.1], 0.262, 0xe8b02e); say(g, `${"ABCD"[Math.floor(l(0, 4))]}-${1 + Math.floor(l(0, 5))}`, 0, 2.062, 0.263, 0.03, INK, { mid: true });
  });
}

// ---------------------------------------------------------------- the workshop

/** Workbench 3.6 long, 0.9 deep and 0.92 high with a vice on it, and the tools on the wall `back` behind its middle. */
export function bench(g: Kit, p: V3, yaw: number, back: number) {
  const l = luck(p), C = 0x4a6a70; placed(g, p, yaw, () => {
    box(g, "paint", 0, 0.85, 0, 3.64, 0.07, 0.92, 0x8a6442, 0.01); /* on paint and not the printed sheet, which shines white under the lamps */ const mark = (x: number, w: number, y: number, z: number, d: number, t: number) => g.poly("paint", [[x, y, z + d], [x + w, y, z + d], [x + w, y, z], [x, y, z]], [0, 1, 0], [[x, z + d], [x + w, z + d], [x + w, z], [x, z]], t, false, false); for (let i = 1; i < 4; i++) mark(-1.8, 3.6, 0.9225, -0.46 + i * 0.23, 0.007, 0x4a3420); for (let i = 0; i < 7; i++) { const x = l(-1.6, 1.6), z = l(-0.35, 0.35); mark(x, l(0.05, 0.3), 0.9235, z, l(0.01, 0.07), l.pick([0x5a3e28, 0x70502f, 0x6a4a30])); }
    box(g, "paint", 0, 0.1, -0.04, 3.5, 0.75, 0.78, 0x1c2224); for (const x of [-1.75, -0.6, 0.6, 1.75]) box(g, "paint", x, 0, 0, 0.08, 0.85, 0.84, C); box(g, "paint", 0, 0.1, 0.04, 3.5, 0.05, 0.8, C);
    for (const e of [-1, 1]) drawers(g, e * 1.175, 1.05, 0.17, 0.66, 0.41, C, l, 3); for (let i = 0; i < 4; i++) { const w = l(0.17, 0.24), h = l(0.15, 0.4); box(g, "paint", -0.42 + i * 0.27, 0.15, 0.3, w, h, 0.18, l.pick([0xa8875c, 0xb8492c, 0x3f6f8a, 0x6e7679])); } box(g, "paint", 0, 0.76, 0.41, 1.1, 0.07, 0.02, C);
    // vice
    placed(g, [1.35, 0.92, 0.3], 0, () => { const t = 0x3a6a8a; lathe(g, "paint", [0, 0, 0], [[0.1, 0], [0.1, 0.02], [0.06, 0.05], [0.06, 0.09]], { seg: 8, tint: t }); box(g, "paint", 0, 0.08, -0.03, 0.12, 0.1, 0.2, t, 0.012); for (const z of [0.04, 0.12]) { box(g, "paint", 0, 0.13, z + 0.025, 0.17, 0.09, 0.05, t, 0.008); box(g, "paint", 0, 0.2, z + (z < 0.1 ? 0.045 : 0.005), 0.17, 0.035, 0.012, STEEL); } lathe(g, "paint", [0, 0.11, 0.16], [[0.018, 0], [0.018, 0.11], [0, 0.11]], { seg: 6, pitch: Math.PI / 2, tint: STEEL }); box(g, "paint", 0.03, 0.02, 0.255, 0.014, 0.2, 0.014, STEEL); });
    // the job: an engine cover in bits, and a tin of screws
    box(g, "paint", -0.05, 0.92, 0.05, 0.4, 0.09, 0.28, 0x7c8488, 0.02); for (let i = 0; i < 5; i++) box(g, "paint", -0.19 + i * 0.07, 1.01, 0.05, 0.02, 0.03, 0.24, 0x6a7276); for (let i = 0; i < 6; i++) lathe(g, "paint", [0.28 + l(0, 0.22), 0.92, l(-0.1, 0.25)], [[0.014, 0], [0.014, 0.012], [0, 0.012]], { seg: 6, tint: 0xb8b090 }); lathe(g, "paint", [0.62, 0.92, -0.1], [[0.055, 0], [0.055, 0.1], [0.048, 0.1], [0, 0.07]], { seg: 9, tint: (_, j) => (j < 2 ? [0.5, 0.1, 0.06] : [0.25, 0.24, 0.2]) });
    placed(g, [-0.95, 0.92, 0.12], 0.5, () => { box(g, "paint", 0, 0, 0, 0.035, 0.03, 0.3, 0x8a5a30); box(g, "paint", 0, 0, -0.16, 0.13, 0.035, 0.035, 0x4a5256); });
    // the board of tools
    placed(g, [0, 1.25, -back + 0.02], 0, () => {
      box(g, "paint", 0, 0, 0, 3.3, 1.15, 0.03, 0xb49a6c); for (const [x, y, w, h] of [[0, -0.02, 3.36, 0.04], [0, 1.13, 3.36, 0.04], [-1.66, 0, 0.04, 1.15], [1.66, 0, 0.04, 1.15]] as const) box(g, "paint", x, y, 0.01, w, h, 0.045, C); for (let r = 0; r < 5; r++) for (let c = 0; c < 16; c++) dotAt(g, -1.56 + c * 0.208, 0.12 + r * 0.23, 0.0155, 0.009, 0x3a2c1c, 1, 4);
      const z = 0.032, bar = (g: Kit, x: number, y: number, w: number, h: number, t: number, d = 0.025) => box(g, "paint", x, y, z, w, h, d, t); /** where a tool hangs when somebody hasn't walked off with it */ const ghost = (r: Rect) => plate(g, r, 0.016, 0xe8dcb8);
      for (let i = 0; i < 6; i++) { const x = -1.5 + i * 0.1, h = 0.18 + i * 0.045; if (i === 3) { ghost([x - 0.014, x + 0.014, 0.95 - h, 0.95]); ghost([x - 0.03, x + 0.03, 0.93, 0.98]); continue; } loose(g, TOOL, (g) => { bar(g, x, 0.95 - h, 0.022, h, 0xa4acb0, 0.014); dotAt(g, x, 0.96, z + 0.008, 0.032, 0xa4acb0, 1, 7); dotAt(g, x, 0.965, z + 0.009, 0.014, 0x7a6a4a, 1, 6); }); }
      for (let i = 0; i < 5; i++) { const x = -0.72 + i * 0.09, c = [0xc83a2c, 0xc83a2c, 0xe0b040, 0xe0b040, 0x3f6f8a][i]!; loose(g, TOOL, (g) => { bar(g, x, 0.84, 0.032, 0.12, c); bar(g, x, 0.62 - i * 0.015, 0.011, 0.22 + i * 0.015, 0xb4bcc0, 0.01); }); }
      loose(g, TOOL, (g) => { bar(g, 0.05, 0.45, 0.035, 0.42, 0x8a5a30); bar(g, 0.05, 0.86, 0.17, 0.055, 0x4a5256, 0.05); }); loose(g, TOOL, (g) => { bar(g, 0.28, 0.5, 0.03, 0.36, 0x2a2e30); bar(g, 0.28, 0.85, 0.13, 0.05, 0x9aa2a5, 0.04); });
      print(g, [[0.52, 0.71, z], [1.02, 0.62, z], [1.02, 0.78, z], [0.52, 0.765, z]], 0x7c868a, 1, "metal"); for (let i = 0; i < 16; i++) { const x = 0.52 + i * 0.031, y = 0.71 - i * 0.0056; print(g, [[x, y, z], [x + 0.016, y - 0.013, z], [x + 0.031, y - 0.0056, z]], 0x7c868a, 1, "metal"); } bar(g, 1.09, 0.62, 0.14, 0.16, 0x8a5a30); lathe(g, "rubber", [1.4, 0.72, z], [[0.12, -0.02], [0.17, -0.02], [0.17, 0.03], [0.12, 0.03]], { seg: 10, pitch: Math.PI / 2, tint: 0xd08030 }); for (let i = 0; i < 7; i++) { const x = -1.5 + i * 0.16; bar(g, x, 0.1, 0.13, 0.1, i % 3 ? 0x3f6f8a : 0xb8492c, 0.09); plate(g, [x - 0.03, x + 0.03, 0.12, 0.15], z + 0.0465, 0xe8e2cc); } say(g, "PUT IT BACK", 0.5, 0.2, 0.017, 0.1, 0x8a2f22);
    });
  });
}

// ---------------------------------------------------------------- the washroom

/** Along the top of the wash island, 3.4 long: three bowls to share between both sides, and their taps. */
export function basins(g: Kit, p: V3) {
  const l = luck(p); placed(g, p, Math.PI / 2, () => {
    for (let i = -1; i < 2; i++) { const x = i * 1.08; lathe(g, "paint", [x, 0, 0], [[0.15, 0], [0.235, 0.12], [0.25, 0.135], [0.232, 0.135], [0.13, 0.03], [0, 0.02]], { seg: 22, tint: (_, j) => (j < 4 ? [1.15, 1.2, 1.25] : [0.8, 0.85, 0.88]) }); dotAt3(g, x, 0.0235, 0, 0.028, 0x3a4044); tap(g, [x + 0.14, 0.2, 0], 0.17, () => { lathe(g, "paint", [x + 0.32, 0, 0], [[0.03, 0], [0.02, 0.02], [0.015, 0.25], [0, 0.262]], { seg: 6, tint: 0xe2e8ea }); box(g, "paint", x + 0.23, 0.235, 0, 0.2, 0.02, 0.024, 0xe2e8ea); box(g, "paint", x + 0.14, 0.2, 0, 0.02, 0.04, 0.02, 0xe2e8ea); box(g, "paint", x + 0.32, 0.262, 0, 0.018, 0.014, 0.09, 0xe2e8ea); }); }
    for (const x of [-0.53, 0.55]) { const t = l.pick([0xe07a5a, 0x5aa08a, 0xe0c060]); loose(g, bottled(t), (g) => { lathe(g, "paint", [x, 0, 0.16], [[0.035, 0], [0.035, 0.12], [0.012, 0.145], [0.012, 0.17], [0, 0.17]], { seg: 7, tint: t }); box(g, "paint", x + 0.015, 0.17, 0.16, 0.05, 0.012, 0.016, 0xe8e4d8); }); } placed(g, [-0.5, 0, -0.2], 0.4, () => { box(g, "cloth", 0, 0, 0, 0.24, 0.05, 0.16, 0xd8d4c4, 0.015); box(g, "cloth", 0.01, 0.05, 0, 0.23, 0.045, 0.15, 0x7ab0a8, 0.015); });
  });
}
const dotAt3 = (g: Kit, x: number, y: number, z: number, r: number, tint: number) => print(g, Array.from({ length: 8 }, (_, i): V3 => { const a = (-i / 8) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }), tint);
/** One shower, against a tiled wall: valve, riser, rose, soap dish and a drain at its feet. */
export function shower(g: Kit) {
  const c = 0xf0f4f6; box(g, "paint", 0, 1.02, 0.02, 0.22, 0.09, 0.035, c, 0.01); for (const e of [-1, 1]) lathe(g, "paint", [e * 0.09, 1.065, 0.035], [[0.026, 0], [0.032, 0.035], [0, 0.04]], { seg: 6, pitch: Math.PI / 2, tint: e > 0 ? 0x3a6ab0 : 0xb04038 }); lathe(g, "paint", [0, 1.1, 0.045], [[0.012, 0], [0.012, 1.08]], { seg: 6, tint: c }); for (const y of [1.35, 2.05]) box(g, "paint", 0, y, 0.025, 0.04, 0.03, 0.05, c); box(g, "paint", 0, 2.165, 0.19, 0.022, 0.022, 0.31, c); lathe(g, "paint", [0, 2.08, 0.34], [[0.1, 0], [0.1, 0.018], [0.03, 0.045], [0.015, 0.09]], { seg: 10, tint: c });
  box(g, "paint", 0.32, 1.2, 0.055, 0.2, 0.014, 0.1, c); box(g, "paint", 0.3, 1.214, 0.055, 0.08, 0.028, 0.05, 0xe8c8b0, 0.01); lathe(g, "paint", [0.38, 1.214, 0.06], [[0.022, 0], [0.024, 0.13], [0.014, 0.14], [0.014, 0.165], [0, 0.165]], { seg: 6, tint: 0x4a9ab0 });
  for (let i = 0; i < 4; i++) plate3(g, -0.11, 0.11, 0.0225 - 1e-3, 0.7 - 0.075 + i * 0.05, 0.022, 0x20282a);
}

// ---------------------------------------------------------------- the plant room

/** Hot water tank, 0.95 in radius and 2.3 high, and the flue that goes up into the ceiling. */
export function tank(g: Kit, p: V3, yaw: number, n: number) {
  const l = luck(p, 2), T = near(l, n ? 0xb8622e : 0x3f7a80, 0.04); placed(g, p, yaw, () => {
    const c = (f: number): V3 => { const h = shade(T, f); return [(((h >> 16) & 255) / 255) ** 2.2, (((h >> 8) & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2]; }; lathe(g, "paint", [0, 0, 0], [[0.97, 0], [0.97, 0.1], [0.92, 0.12], [0.92, 0.7], [0.92, 1.98], [0.84, 2.14], [0.6, 2.25], [0.3, 2.3]], { seg: 28, tint: (u, j) => (j < 2 ? [0.03, 0.032, 0.035] : c(j < 4 ? 0.8 + 0.16 * Math.sin(u * 40) * Math.sin(u * 23) : 1)) });
    for (const y of [0.62, 1.32, 1.94]) { lathe(g, "paint", [0, y, 0], [[0.921, 0], [0.934, 0.004], [0.934, 0.05], [0.921, 0.054]], { seg: 28, tint: 0x8f9698 }); box(g, "paint", 0.0, y - 0.006, 0.95, 0.06, 0.066, 0.05, 0x8f9698); }
    lathe(g, "paint", [0, 2.29, 0], [[0.36, 0], [0.36, 0.05], [0.29, 0.06], [0.29, 1.32]], { seg: 16, tint: 0x8d9698 }); for (const y of [2.72, 3.2]) lathe(g, "paint", [0, y, 0], [[0.291, 0], [0.305, 0.004], [0.305, 0.05], [0.291, 0.054]], { seg: 16, tint: 0x5e676a });
    // front: hatch, gauge, valve and a lamp
    placed(g, [0, 0, 0.925], 0, () => { box(g, "paint", 0, 0.76, 0, 0.5, 0.5, 0.06, shade(T, 0.72), 0.012); for (const [x, y] of [[-0.21, 0.8], [0.21, 0.8], [-0.21, 1.22], [0.21, 1.22]] as const) dotAt(g, x, y, 0.031, 0.014, 0xb0b8ba, 1, 6); pull(g, 0.12, 1.0, 0.03, 0.12, true); say(g, n ? "HOT 2" : "HOT 1", 0, 0.86, 0.0315, 0.07, 0xe8e2cc, { mid: true });
      lathe(g, "paint", [-0.12, 1.62, -0.01], [[0.1, 0], [0.1, 0.05], [0.085, 0.06]], { seg: 12, pitch: Math.PI / 2, tint: 0x5e676a }); dotAt(g, -0.12, 1.62, 0.048, 0.086, 0xeee8d4, 1.15, 12); for (let i = 0; i < 7; i++) { const a = -0.6 + (i / 6) * (Math.PI + 1.2), q = Math.cos(a), s = Math.sin(a); line(g, [-0.12 + q * 0.06, 1.62 + s * 0.06], [-0.12 + q * 0.077, 1.62 + s * 0.077], 0.049, 0.005, i < 2 ? 0xc83a2c : INK); } line(g, [-0.12, 1.62], [-0.165, 1.665], 0.05, 0.007, 0xc83a2c);
      box(g, "paint", 0.16, 1.55, 0, 0.12, 0.16, 0.06, 0x3a4246); plate(g, [0.12, 0.2, 1.64, 1.68], 0.031, 0xff9a30, 2.6); plate(g, [0.12, 0.2, 1.59, 1.61], 0.031, 0x50e080, 2); });
    placed(g, [0.72, 0, 0.62], 0.86, () => { lathe(g, "paint", [0, 0, 0.12], [[0.045, 0], [0.045, 0.5]], { seg: 7, tint: 0x9a5a34 }); box(g, "paint", 0, 0.42, 0.06, 0.09, 0.09, 0.2, 0x9a5a34, 0.02); lathe(g, "paint", [0, 0.5, 0.12], [[0.062, 0], [0.062, 0.03], [0.02, 0.04], [0.02, 0.13]], { seg: 7, tint: 0x8f9698 }); lathe(g, "paint", [0, 0.62, 0.12], [[0.075, 0], [0.09, 0], [0.09, 0.02], [0.075, 0.02]], { seg: 10, tint: 0xc83a2c }); for (const a of [0, 1.57]) placed(g, [0, 0.625, 0.12], a, () => box(g, "paint", 0, 0, 0, 0.16, 0.012, 0.018, 0xc83a2c)); });
  });
}

// ---------------------------------------------------------------- on any wall

/** A door folded back flat against the wall: hinges on the side `s`, 0.84 wide. */
export function leaf(g: Kit, s: 1 | -1, tint: number, lock = false) {
  box(g, "paint", 0, 0.015, 0.03, 0.84, 2.45, 0.044, tint, 0.006); plate(g, [-0.38, 0.38, 0.05, 0.3], 0.065, 0x8d9698, 1, "metal"); plate(g, [-0.11, 0.11, 1.38, 1.98], 0.065, 0x15191c); plate(g, [-0.085, 0.085, 1.405, 1.955], 0.077, 0x35484c, [1, 1, 1.5, 1.5], "gloss"); const x = -s * 0.33; if (lock) { plate(g, [x - 0.03, x + 0.03, 0.92, 1.18], 0.065, 0xb0b8ba, 1, "metal"); box(g, "paint", x + s * 0.045, 1.07, 0.08, 0.12, 0.02, 0.018, 0xb0b8ba); dotAt(g, x, 0.96, 0.074, 0.012, INK, 1, 6); } else { plate(g, [x - 0.045, x + 0.045, 0.98, 1.24], 0.065, 0xb0b8ba, 1, "metal"); line(g, [x - 0.025, 1.05], [x + 0.02, 1.16], 0.074, 0.004, 0xd8dcdc); } for (const y of [0.3, 1.2, 2.1]) box(g, "paint", s * 0.425, y, 0.03, 0.022, 0.11, 0.05, 0x8d9698); line(g, [x - 0.02, 0.7], [x + s * 0.2, 0.64], 0.053, 0.006, shade(tint, 0.6)); line(g, [-0.3, 0.42], [0.1, 0.47], 0.053, 0.008, shade(tint, 0.65));
}
/** Lit sign over a door, its middle at 0, 0. */
export function doorSign(g: Kit, text: string) { const w = text.length * 0.115 + 0.22; box(g, "paint", 0, -0.13, 0.03, w, 0.26, 0.06, 0x23282b, 0.006); plate(g, [-w / 2 + 0.02, w / 2 - 0.02, -0.11, 0.11], 0.067, 0x0f3c40, [1.5, 1.5, 2, 2]); say(g, text, 0, -0.06, 0.073, 0.12, 0xd0fff4, { lit: 2.6, mid: true }); }
/** Fire extinguisher on its hook, with its sign. One with a hole in it lets everything out at once. */
export function extinguisher(g: Kit) { machine(g, 5, [], { cue: "steam_hiss", steam: true, hull: hullOf([-0.1, 0.3, 0.01], [0.1, 0.84, 0.19]) }); lathe(g, "paint", [0, 0.32, 0.1], [[0.05, 0], [0.072, 0.02], [0.072, 0.4], [0.03, 0.47], [0.024, 0.5], [0, 0.5]], { seg: 9, tint: (_, j) => (j < 3 ? [0.45, 0.035, 0.02] : [0.05, 0.05, 0.05]) }); box(g, "paint", 0, 0.6, 0.015, 0.05, 0.2, 0.03, GREY); box(g, "paint", 0.03, 0.82, 0.1, 0.12, 0.015, 0.025, DARK); placed(g, [0.075, 0.58, 0.12], 0, () => box(g, "rubber", 0, 0, 0, 0.02, 0.22, 0.02, 0x333333), { roll: 0.12 }); plate(g, [-0.045, 0.045, 0.46, 0.6], 0.173, 0xeae4d0); plate(g, [-0.035, 0.035, 0.55, 0.575], 0.174, 0xb03a28); plate(g, [-0.11, 0.11, 1.28, 1.58], 0.012, 0xb63a28); print(g, [[-0.05, 1.33, 0.013], [0.05, 1.33, 0.013], [0.045, 1.46, 0.013], [0, 1.54, 0.013], [-0.045, 1.44, 0.013]], 0xf4ecd8); }
/** Cork board with a rota, a lost duck and whatever else was going. 1.5 by 0.9. */
export function noticeboard(g: Kit, l: Luck) {
  box(g, "paint", 0, 0, 0.012, 1.5, 0.9, 0.025, 0x9a7448); for (const [x, y, w, h] of [[0, -0.02, 1.56, 0.04], [0, 0.88, 1.56, 0.04], [-0.76, 0, 0.04, 0.9], [0.76, 0, 0.04, 0.9]] as const) box(g, "paint", x, y, 0.02, w, h, 0.04, 0x6a4c30);
  const z = 0.026, sheet = (x: number, y: number, w: number, h: number, t: number, make?: () => void) => { const q = l(-0.05, 0.05); placed(g, [x, y, z + l(0.001, 0.004)], 0, () => { plate(g, [0, w, 0, h], 0, t); dotAt(g, w / 2, h - 0.018, 0.002, 0.011, l.pick([0xc83a2c, 0xe0b040, 0x3f6f8a]), 1, 6); make?.(); }, { roll: q }); };
  const words = (w: number, h: number, n: number) => { for (let i = 0; i < n; i++) plate(g, [0.02, l(w * 0.5, w - 0.02), h - 0.06 - i * 0.028, h - 0.051 - i * 0.028], 0.001, i ? 0x74747c : 0x28324a); };
  sheet(-0.7, 0.42, 0.44, 0.38, 0xf0ead8, () => { say(g, "NIGHTS", 0.03, 0.31, 0.001, 0.042, 0xb03a28); for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) plate(g, [0.03 + c * 0.064, 0.085 + c * 0.064, 0.03 + r * 0.052, 0.07 + r * 0.052], 0.001, l() < 0.45 ? 0x7ab0a8 : l.one(5) ? 0xe07a5a : 0xd8d2bc); });
  sheet(-0.18, 0.36, 0.34, 0.45, 0xf4d868, () => { say(g, "LOST", 0.17, 0.36, 0.001, 0.06, INK, { mid: true }); dotAt(g, 0.15, 0.2, 0.001, 0.062, 0xe8a020, 1, 10); dotAt(g, 0.2, 0.275, 0.002, 0.04, 0xe8a020, 1, 9); print(g, [[0.235, 0.262, 0.003], [0.28, 0.27, 0.003], [0.235, 0.29, 0.003]], 0xd85a28); dotAt(g, 0.212, 0.285, 0.004, 0.007, INK, 1, 5); say(g, "1 DUCK", 0.17, 0.06, 0.001, 0.045, INK, { mid: true }); });
  sheet(0.24, 0.5, 0.21, 0.3, 0xeee8d4, () => words(0.21, 0.3, 7)); sheet(0.48, 0.46, 0.22, 0.3, 0xe8e2cc, () => words(0.22, 0.3, 6)); sheet(-0.66, 0.07, 0.3, 0.21, 0xeee8d4, () => words(0.3, 0.21, 4)); sheet(-0.3, 0.05, 0.21, 0.27, 0xb8d8d0, () => words(0.21, 0.27, 5)); sheet(0.22, 0.06, 0.45, 0.34, 0xeee8d4, () => { say(g, "03.17", 0.225, 0.2, 0.001, 0.07, INK, { mid: true }); say(g, "AGAIN", 0.225, 0.08, 0.001, 0.07, 0xb03a28, { mid: true }); });
}
/** Plain electric clock, 0.3 across, at seventeen minutes past three. */
export function clock(g: Kit, r = 0.17) { lathe(g, "paint", [0, 0, 0], [[r, 0], [r, 0.04], [r * 0.93, 0.05]], { seg: 18, pitch: Math.PI / 2, tint: 0x2a3032 }); dotAt(g, 0, 0, 0.044, r * 0.94, 0xeee8d4, 1.2, 18); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); line(g, [c * r * 0.74, s * r * 0.74], [c * r * 0.87, s * r * 0.87], 0.045, i % 3 ? r * 0.035 : r * 0.07, INK); } const hand = (turn: number, long: number, w: number, z: number) => line(g, [-Math.sin(turn) * long * 0.15, -Math.cos(turn) * long * 0.15], [Math.sin(turn) * long, Math.cos(turn) * long], z, w, INK); hand((3.28 / 12) * Math.PI * 2, r * 0.5, r * 0.08, 0.046); hand((17 / 60) * Math.PI * 2, r * 0.76, r * 0.05, 0.047); }
/** One on a wall, for somebody to shoot off it. */
export const wallClock = (g: Kit, r?: number) => loose(g, CLOCK, (q) => clock(q, r));
/** Light switches with a bit of pipe going up to the ceiling. */
export function switches(g: Kit, up: number) { box(g, "paint", 0, 0, 0.015, 0.15, 0.09, 0.03, IVORY, 0.004); for (const e of [-1, 1]) box(g, "paint", e * 0.035, 0.028, 0.032, 0.03, 0.035, 0.014, 0xe8e4d4); g.cyl("paint", 0.0, 0.09, 0.018, 0.011, 0.011, up, 5, { solid: false, caps: false, tint: 0x8a9092 }); }
/** Way to somewhere, on an enamel plate 1.7 wide. */
export function wayTo(g: Kit, text: string, way: 1 | -1) { box(g, "paint", 0, -0.17, 0.012, 1.7, 0.34, 0.024, 0x1f5558, 0.005); plate(g, [-0.82, 0.82, -0.145, -0.135], 0.0245, CREAM); plate(g, [-0.82, 0.82, 0.135, 0.145], 0.0245, CREAM); arrow(g, way * 0.66, 0, 0.0245, 0.2, way, SUN); say(g, text, -way * 0.12, -0.075, 0.0245, 0.15, CREAM, { mid: true }); for (const x of [-0.81, 0.81]) for (const y of [-0.12, 0.12]) dotAt(g, x, y, 0.025, 0.01, 0x9aa2a5, 1, 5); }
export { TEAL };
