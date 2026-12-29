import type { Kit, LooseKind } from "../../kit";
import { on, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { aglow, lathe, luck, type Luck, lump, turned } from "../../parts/hand";
import { loose, LOOSE } from "../../parts/loose";
import { rgb } from "../../parts/mesh";
import { crock, write } from "../../parts/odds";
import { weeds } from "../../parts/used";
import { shade } from "../../steelwork";
import { age, board, cord, flake, frame, ghost, grain, lying, plank, quad, rock, seen, sheet, shift, stamp, upon, type Board } from "./carve";
import { BEAD, BEASTS, BROW, CURL, DAYS, DUCK, EYES, FANGS, HANDS, HOOK, KING, PORTER, QUETZAL, SKULL, SNAKE } from "./pictures";
import type { Quarry } from "./temple";

const tone = (hex: number, f = 1) => { const c = rgb(hex, f); return (p: V3): V3 => { const a = age(p); return [c[0] * a[0], c[1] * a[1], c[2] * a[2]]; }; };
/** Paint on stone after a thousand rains: strong in places, nearly gone in others. */
export const faded = (dye: number, bare: number) => { const d = rgb(dye), b = rgb(bare); return (p: V3): V3 => { const t = Math.max(0, Math.min(1, (grain(p[0] * 1.3 + p[1] * 0.7 + 11, p[2] * 1.3 + p[1] * 1.9) - 0.28) * 3.4)), a = age(p); return [0, 1, 2].map((i) => (b[i]! + (d[i]! - b[i]!) * t) * a[i]!) as V3; }; };

/** Fired clay, which goes to thin pieces that lie about for a while, with a little dust. */
const CLAY: LooseKind = { ...LOOSE.pot, bits: [{ n: 12, size: 0.085, hex: 0x9a4a2c, cloth: true }, { n: 6, size: 0.05, hex: 0x6e3220, cloth: true }, { n: 14, size: 0.018, hex: 0xa8583a }], dust: { n: 6, hex: 0xc8a888 }, off: ["pot_smash", 0.9, 1.1] };
/** A pot that stands by itself, and smashes when it's shot. */
export const jar = (g: Kit, ...o: Parameters<typeof crock> extends [Kit, ...infer R] ? R : never) => loose(g, CLAY, (q) => crock(q, ...o));
/** The old fret, for the light and the dice of it. */
export function fretShape(f: Face, u: number, y: number, s: number, m: Paint, turn: 1 | -1 = 1) {
  const p = (a: number, b: number, w: number, h: number) => on(f, m.surf, u + turn * a * s, y + b * s, 0.035, w * s, h * s, 0.09, { tint: m.tint }); p(0, 0, 1, 0.16); p(-0.42, 0.16, 0.16, 0.68); p(0.02, 0.84, 1.04, 0.16); p(0.46, 0.42, 0.16, 0.42); p(0.2, 0.42, 0.4, 0.16); p(0.08, 0.26, 0.16, 0.16);
}
/** One mark in a painted band: a curl or a bead, turn and turn about. */
export function mark(f: Face, u: number, y: number, s: number, m: Paint, i: number, out = 0.066) { seen(f.k, (g) => { const at = board({ ...f, k: g }, u, y, out); if (i % 2) stamp(g, shift(at, 0, s * 0.1), BEAD, { cell: s * 0.17, deep: 0.04, tint: m.tint }); else stamp(g, at, CURL, { cell: s * 0.2, deep: 0.04, tint: m.tint, flip: i % 4 === 2 }); }); }

/** The plainer ones, for walls nobody can stand close to for long. */
const FAR = [QUETZAL, SNAKE, SKULL, DUCK];
/** A sunk panel in a wall with a painted floor and something carved in it. `at` is the middle of its foot. */
export function panel(f: Face, u: number, y: number, w: number, h: number, dye: Paint, trim: Paint, which: number, near = true) {
  seen(f.k, (g) => {
    const at = board({ ...f, k: g }, u, y, 0.012), l = luck(at.o, 5); frame(g, shift(at, 0, 0, -0.012), w, h, 0.13, 0.075, shade(trim.tint, 0.96)); sheet(g, dye.surf, at, -w / 2 + 0.12, w / 2 - 0.12, 0.12, h - 0.12, 4, 2, faded(dye.tint, shade(trim.tint, 0.8)));
    const H = h - 0.4, one = (x: number, pic: (typeof BEASTS)[number], flip: boolean) => { const cell = Math.min(H / pic.rows.length, 0.09); stamp(g, shift(at, x, 0.2 + (H - cell * pic.rows.length) / 2), pic, { cell, deep: near ? 0.05 : 0.02, tint: shade(trim.tint, 1.04), flip, green: 0.4, flat: !near }); };
    if (which % 3 === 0 && w > 2) { const cell = Math.min((w - 0.5) / 27, H / 7); for (const e of [-1, 1]) stamp(g, shift(at, e * cell * 6.9, 0.2 + (H - cell * 7) / 2), HOOK, { cell, deep: near ? 0.05 : 0.02, tint: shade(trim.tint, 1.04), flip: e < 0, green: 0.4, flat: !near }); }
    else { one(0, near ? BEASTS[(which - Math.floor(which / 3)) % BEASTS.length]! : FAR[which % FAR.length]!, l.one(2)); if (w > 2 && near) for (const e of [-1, 1]) stamp(g, shift(at, e * (w / 2 - 0.42), 0.2 + H / 2 - 0.2), DAYS[(which * 2 + (e + 1) / 2) % 6]!, { cell: 0.066, deep: 0.045, tint: trim.tint, green: 0.4 }); }
  });
}
/** Bare stone and lime showing where a band of paint has let go. */
export function peel(f: Face, u0: number, u1: number, y0: number, y1: number, bare: Paint, out: number, every = 1.5) { seen(f.k, (g) => { const b = board({ ...f, k: g }, 0, 0, out), l = luck([u0, y0, f.at], 9), s = b.r[0] + b.r[2]; for (let u = u0 + l(0.2, every); u < u1 - 0.3; u += l(every * 0.5, every * 1.5)) { const low = l.one(2); flake(g, "sandstone", b, u * s, low ? y0 : y1, l(0.1, 0.42), l(0.04, 0.12), shade(bare.tint, l(0.8, 0.95)), l, 9, low ? -1 : 1); } }); }

// ---------------------------------------------------------------- stones that stand by themselves

/** A king's stone: one slab with a round head, him on both faces and the days of his reign down the sides. */
export function kingstone(k: Kit, x: number, y: number, z: number, yaw: number, q: Quarry, high: number) {
  const l = luck([x, y, z], 3); seen(k, (g) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), W = 0.61, D = 0.26, H = high - 0.12, way = (a: number, b: number): V3 => [c * a + s * b, 0, -s * a + c * b], at = (a: number, h: number, b: number): V3 => [x + c * a + s * b, y + h, z - s * a + c * b], S = "limewash" as const, tint = shade(q.trim.tint, l(0.62, 0.76)), t = tone(tint), low = tone(shade(tint, 0.72)), broken = l.one(3);
    rock(g, [x, y - 0.1, z], 1.7, 0.28, 1, shade(q.trim.tint, 0.9), { yaw, round: 0.07, rim: 0.05, green: 0.5 });
    // its outline from the foot, up one side and over the top
    const arc = Array.from({ length: 7 }, (_, i): V2 => { const a = Math.PI * (i / 6); return [Math.cos(a) * W, H - 0.42 + Math.sin(a) * 0.42]; }), line: V2[] = [[W * 0.97, 0.16], ...arc, [-W * 0.97, 0.16]]; if (broken) line.splice(3, 2, [W * 0.36, H - 0.2], [W * 0.12, H - 0.24]);
    for (const e of [-1, 1]) { const b: Board = { o: at(0, 0, e * D), r: way(e, 0), u: [0, 1, 0], n: way(0, e) }, L = e > 0 ? line : line.map(([a, h]): V2 => [-a, h]).reverse(); for (let i = 1; i < L.length - 1; i++) { const P = [L[0]!, L[i]!, L[i + 1]!].map(([a, h]) => upon(b, a * 0.95, h - (h > 0.3 ? 0.03 : 0))); quad(g, S, P, t); }
      const cell = 0.057; frame(g, shift(b, 0, 0.26, -0.004), 1.1, KING.rows.length * cell + 0.24, 0.06, 0.03, tint, S); sheet(g, S, shift(b, 0, 0, 0.003), -0.5, 0.5, 0.31, 0.45 + KING.rows.length * cell, 2, 3, low); stamp(g, shift(b, 0.02, 0.37), KING, { cell, deep: 0.05, tint: shade(tint, 1.1), s: S, flip: e < 0, green: 0.4 }); }
    for (let i = 0; i + 1 < line.length; i++) { const [a, h] = line[i]!, [b, v] = line[i + 1]!; for (const m of [D, -D]) { const P = [at(a, h, m * 0.93), at(b, v, m * 0.93), at(b * 0.95, v - (v > 0.3 ? 0.03 : 0), m), at(a * 0.95, h - (h > 0.3 ? 0.03 : 0), m)]; quad(g, S, m > 0 ? P : [P[1]!, P[0]!, P[3]!, P[2]!], (p) => { const f = t(p); return [f[0] * 1.12, f[1] * 1.12, f[2] * 1.12]; }); } quad(g, S, [at(a, h, -D * 0.93), at(b, v, -D * 0.93), at(b, v, D * 0.93), at(a, h, D * 0.93)], t); }
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) stamp(g, { o: at(e * W * 0.985, 0.36 + i * 0.52, 0), r: way(0, -e), u: [0, 1, 0], n: way(e, 0) }, DAYS[(i + (e > 0 ? 3 : 0) + Math.floor(l(0, 6))) % 6]!, { cell: 0.066, deep: 0.03, tint: shade(tint, 1.1), s: S, green: 0.4 });
    weeds(g, l, at(0.7, 0.17, 0.4), 4);
  });
}
/** A square pillar of stones that don't quite line up, with a painted one among them. */
export function pillar(k: Kit, x: number, z: number, h: number, wide: number, q: Quarry, o: { cap?: boolean; band?: boolean }) {
  seen(k, (g) => {
    const l = luck([x, 0, z], 12), top = o.cap ? h - 0.26 : h; rock(g, [x, 0, z], 1.12, 0.26, 1.12, q.trim.tint, { round: 0.06, green: 0.4 });
    const cuts = [0.26]; if (o.band) cuts.push(0.8, 1.3); while (top - cuts.at(-1)! > 0.95) cuts.push(cuts.at(-1)! + l(0.55, 0.8)); cuts.push(top);
    for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i]!, b = cuts[i + 1]!, band = o.band && a === 0.8, last = i + 2 === cuts.length, w = wide * (band ? 1.03 : l(0.95, 1)); rock(g, [x + l(-0.02, 0.02), a, z + l(-0.02, 0.02)], w, b - a, w, band ? q.dye.tint : shade(q.block, l(0.92, 1.06)), { yaw: l(-0.03, 0.03), s: band ? "limewash" : "concrete", round: 0.07, rim: 0.035, foot: true, topless: !last || !!o.cap, green: 0.4 }); if (band) for (const side of ["x-", "x+", "z-", "z+"] as const) { const f: Face = { k: g, side, at: (side[0] === "x" ? x : z) + (side[1] === "+" ? 1 : -1) * w / 2 }; stamp(g, board(f, side[0] === "x" ? z : x, a + 0.08, -0.004), DAYS[Math.floor(l(0, 6))]!, { cell: 0.056, deep: 0.035, tint: q.trim.tint, green: 0.4 }); } }
    if (o.cap) rock(g, [x, h - 0.26, z], 1.12, 0.26, 1.12, q.trim.tint, { round: 0.06, foot: true, topless: true, under: true }); else { weeds(g, l, [x + 0.1, h, z - 0.12], 4); }
  });
}
/** The great snake with its chin on the plaza: `at` is the middle of the block it was cut from, and it looks toward -z. */
export function serpent(k: Kit, x: number, y: number, z: number, q: Quarry) {
  seen(k, (g) => {
    const cell = 0.083, long = FANGS.rows[0]!.length * cell, half = 0.42, tint = shade(q.trim.tint, 0.8); rock(g, [x, y - 0.2, z], 1.3, 0.42, 1.3, q.block, { round: 0.06, green: 0.5 }); const Y = y + 0.22;
    for (const e of [-1, 1]) { stamp(g, { o: [x, Y, z], r: [0, 0, -e], u: [0, 1, 0], n: [e, 0, 0] }, FANGS, { cell, deep: half, tint, s: "limewash", flip: e > 0, lean: 0.25, green: 0.4 });
      // a painted eye with a lid, a nostril, and three plumes laid back along its neck
      const eye: V3 = [x + e * (half + 0.0), Y + 9.1 * cell, z - long / 2 + 4.6 * cell]; lathe(g, "limewash", eye, [[0.115, 0], [0.1, 0.05], [0.05, 0.075], [0, 0.08]], { seg: 9, roll: -e * Math.PI / 2, tint: q.dye.tint }); lathe(g, "greyRock", [eye[0] + e * 0.07, eye[1], eye[2] - 0.02], [[0.045, 0], [0, 0.03]], { seg: 7, roll: -e * Math.PI / 2, tint: 0x24201c });
      for (let i = 0; i < 4; i++) { const h = Y + (2.4 + i * 2.35) * cell, z0 = z + 0.12, z1 = z + long / 2 - 0.03 - (i % 2) * 0.07, near = x + e * (half + 0.006), far = x + e * (half + 0.035), P: V3[] = [[near, h, z0], [far, h + 0.02, z1], [far, h + 0.13, z1], [near, h + 0.16, z0]]; quad(g, "limewash", e > 0 ? [P[1]!, P[0]!, P[3]!, P[2]!] : P, faded(q.dye.tint, tint)); }
    }
    // brow between the eyes and a forked tongue
    rock(g, [x, Y + 10.6 * cell, z - 0.1], half * 2 + 0.06, 0.13, 0.62, tint, { s: "limewash", round: 0.05 }); for (const e of [-1, 1]) quad(g, "limewash", [[x + e * 0.07 - 0.05, Y + 0.3, z - long / 2 - 0.13], [x + e * 0.07 + 0.05, Y + 0.3, z - long / 2 - 0.13], [x + 0.05, Y + 0.36, z - 0.2], [x - 0.05, Y + 0.36, z - 0.2]].map((p) => p as V3).reverse(), tone(0xa03a30));
  });
}
/** The green stone everybody came for. A stout person of about three thousand, with a good view of the bridge. */
export function idol(k: Kit, x: number, y: number, z: number, yaw: number) {
  seen(k, (g) => {
    const J = 0x2f9a78, P = 0x6fd0a8, c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, h: number, b: number): V3 => [x + c * a + s * b, y + h, z - s * a + c * b], o = { yaw, s: "enamel" as const, plain: true, foot: true };
    rock(g, at(0, -0.1, 0), 1.7, 0.3, 1, 0x2a8064, { ...o, foot: false }); rock(g, at(0, 0.2, 0), 1.16, 0.34, 0.56, J, { ...o, round: 0.09 }); rock(g, at(0, 0.54, 0), 1.0, 0.78, 0.48, J, { ...o, round: 0.14, taper: -0.05 }); rock(g, at(0, 1.3, 0), 1.22, 0.92, 0.56, J, { ...o, round: 0.16, rim: 0.1 }); rock(g, at(0, 2.2, 0), 1.24, 0.2, 0.62, P, { ...o, round: 0.08 }); rock(g, at(0, 2.4, 0), 0.9, 0.24, 0.46, J, { ...o, round: 0.1, taper: 0.06 });
    for (const e of [-1, 1]) { const b: Board = { o: at(0, 0, e * 0.275), r: [c * e, 0, -s * e], u: [0, 1, 0], n: [s * e, 0, c * e] }, m = { s: "enamel" as const, plain: true }; stamp(g, shift(b, 0, 1.4), BROW, { ...m, cell: 0.066, deep: 0.055, tint: J }); stamp(g, shift(b, 0, 1.79, 0.0), EYES, { ...m, cell: 0.05, deep: 0.03, tint: 0xf0e2b0 }); stamp(g, shift(b, 0, 0.6, -0.03), HANDS, { ...m, cell: 0.066, deep: 0.07, tint: P }); for (let i = 0; i < 5; i++) stamp(g, shift(b, (i - 2) * 0.23, 2.21, 0.035), BEAD, { ...m, cell: 0.034, deep: 0.03, tint: 0xf0e2b0 }); for (const d of [-1, 1]) stamp(g, shift(b, d * 0.29, 0.25, 0.0), CURL, { ...m, cell: 0.05, deep: 0.03, tint: P, flip: d < 0 }); }
    for (const e of [-1, 1]) lathe(g, "enamel", at(e * 0.6, 1.62, 0), [[0.15, 0], [0.15, 0.05], [0.06, 0.07], [0.06, 0.03], [0, 0.03]], { seg: 10, yaw, roll: -e * Math.PI / 2, tint: P });
  });
}

// ---------------------------------------------------------------- things people left

const TAU = Math.PI * 2;
/** Beeswax, burnt down. The flame is only there if somebody has been today. */
export function candle(g: Kit, p: V3, h: number, lit: boolean, tint = 0xf0e4c4) { lathe(g, "paint", p, [[0.055, 0], [0.026, 0.012], [0.024, h], [0.008, h - 0.006]], { seg: 6, tint }); if (lit) aglow(g, () => lathe(g, "lampAmber", [p[0], p[1] + h, p[2]], [[0.004, 0], [0.012, 0.018], [0, 0.055]], { seg: 5 })); }
export function cob(g: Kit, p: V3, yaw: number, l: Luck, pitch = Math.PI / 2) { const c = rgb(l.pick([0xe8b83a, 0xe8b83a, 0xd88a2a, 0x7a2a34, 0xf0e4c0])); lathe(g, "paint", p, [[0.014, 0], [0.031, 0.04], [0.027, 0.12], [0, 0.18]], { seg: 5, yaw, pitch, tint: (u, j) => { const f = 0.75 + 0.35 * ((Math.round(u * 5) + j) % 2); return [c[0] * f, c[1] * f, c[2] * f]; } }); lathe(g, "thatch", p, [[0, -0.09], [0.034, 0.05]], { seg: 5, yaw, pitch, tint: 0xc8c08a }); }
/** A basket, which jumps when it's shot and takes along what's in it. */
export function basket(k: Kit, p: V3, r: number, h: number, l: Luck, full: (g: Kit) => void = () => {}) { loose(k, "basket", (g) => { const c = rgb(l.pick([0xc8a060, 0xb08848, 0xd0b478])), d = rgb(0x7a3a28); lathe(g, "thatch", p, [[r * 0.78, 0], [r, h * 0.45], [r * 1.02, h * 0.62], [r * 0.94, h], [r * 0.86, h * 0.97], [r * 0.7, h * 0.25], [0, h * 0.25]], { seg: 10, yaw: l(0, TAU), tint: (u, j) => { const q = (j === 1 || j === 2) && Math.round(u * 10) % 2 ? d : c, f = j > 4 ? 0.35 : 0.9; return [q[0] * f, q[1] * f, q[2] * f]; } }); full(g); }); }
/** Reeds woven two ways, with a frayed end. */
export function mat(g: Kit, at: Board, w: number, h: number, l: Luck) { const a = rgb(l.pick([0xd8bc80, 0xc8a868])), b = rgb(l.pick([0x9a4a34, 0x4a7a64, 0xa88848])), n = Math.max(3, Math.round(w / 0.2)); for (let i = 0; i < n; i++) sheet(g, "thatch", shift(at, 0, 0, (i % 2) * 0.003), -w / 2 + (w * i) / n, -w / 2 + (w * (i + 1)) / n, i % 2 ? 0.01 : 0, h - (i % 2) * 0.01, 1, 1, () => (i % 3 === 1 ? b : a)); }
/** The stone they ground maize on, with its roller and today's flour. */
export function metate(g: Kit, p: V3, yaw: number) { const f = turned(p, yaw).put; for (const [a, b] of [[-0.12, -0.18], [0.12, -0.18], [0, 0.2]] as V2[]) lathe(g, "greyRock", f([a, 0, b]), [[0.035, 0], [0.05, 0.13]], { seg: 5, tint: 0x8a8880 }); rock(g, f([0, 0.12, 0]), 0.36, 0.07, 0.56, 0x9a9890, { s: "greyRock", yaw, round: 0.05, rim: 0.02, foot: true }); lathe(g, "greyRock", f([-0.24, 0.235, 0.05]), [[0, 0], [0.036, 0.02], [0.042, 0.24], [0.036, 0.46], [0, 0.48]], { seg: 7, yaw: yaw + Math.PI / 2, pitch: Math.PI / 2, tint: 0x7c7a74 }); lump(g, "paint", f([0.02, 0.185, -0.14]), [0.09, 0.03, 0.07], 0xf0dc9a, { seg: 7, rows: 2, yaw }); }
/** The ball they played with: solid rubber, and as heavy as a cat. */
export function ball(g: Kit, p: V3, r: number, l: Luck) { lump(g, "paint", [p[0], p[1] + r * 0.98, p[2]], [r, r, r], (u, j) => { const f = 0.7 + 0.4 * grain(u * 9, j * 1.3); return [0.05 * f, 0.038 * f, 0.03 * f]; }, { seg: 12, rows: 6, whole: true, yaw: l(0, 6), pitch: 0.4 }); }
/** An offering shelf: whatever was in the house, set out nicely. `w` is how long the shelf is, along x turned by `yaw`. */
export function offerings(g: Kit, p: V3, yaw: number, w: number, l: Luck, lit: boolean) { const f = turned(p, yaw).put; for (let u = -w / 2 + 0.1; u < w / 2 - 0.05; ) { const n = l(), z = l(-0.1, 0.1); if (n < 0.45) { const m = l.one(3) ? 3 : 2; for (let i = 0; i < m; i++) candle(g, f([u + i * 0.07, 0, z + (i % 2) * 0.08]), l(0.03, 0.16), lit && l.one(2), l.pick([0xf0e4c4, 0xe8d4a0, 0xc8483a])); u += m * 0.07 + 0.08; } else if (n < 0.62) { cob(g, f([u, 0.03, z - 0.05]), yaw + l(-0.4, 0.4), l); cob(g, f([u + 0.09, 0.03, z - 0.04]), yaw + l(-0.4, 0.4), l); u += 0.22; } else { jar(g, l.pick(["bowl", "jar", "bowl"] as const), f([u + 0.06, 0, z]), l(0.06, 0.1), l(0.07, 0.17), l, { tint: l.pick([0xa8482c, 0xc87a48, 0x7a3a2c, 0xd8b088]), seg: 8 }); u += 0.26; } } }

/** Lime plaster with a painting on it, what's left of it: a king, and people bringing him things. */
export function mural(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, q: Quarry, from = 0) {
  seen(k, (g) => {
    const b = board({ ...f, k: g }, 0, 0, 0.012), s = b.r[0] + b.r[2], l = luck([u0, y0, f.at], 21), w = u1 - u0, h = y1 - y0, m = (u0 + u1) / 2 * s, at = shift(b, m, y0), base = rgb(0xe8dcc0), dye = rgb(q.dye.tint), n = Math.max(3, Math.round(w / 0.5)), edge = (i: number, top: boolean) => (top ? h : 0) + (top ? -1 : 1) * 0.16 * grain(i * 0.9 + from * 3 + (top ? 9 : 0), u0);
    // plaster with a ragged top and bottom, and a painted ground under their feet
    for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, c = a + w / n, L = [edge(i, false), edge(i + 1, false)], T = [edge(i, true), edge(i + 1, true)], t = (d: readonly number[]) => (p: V3): V3 => { const v = age(p, 0.1); return [d[0]! * v[0], d[1]! * v[1], d[2]! * v[2]]; }; quad(g, "limewash", [upon(at, a, 0.3), upon(at, c, 0.3), upon(at, c, h - 0.3), upon(at, a, h - 0.3)], t(base)); quad(g, "limewash", [upon(at, a, L[0]!), upon(at, c, L[1]!), upon(at, c, 0.3), upon(at, a, 0.3)], t(dye)); quad(g, "limewash", [upon(at, a, h - 0.3), upon(at, c, h - 0.3), upon(at, c, T[1]!), upon(at, a, T[0]!)], t(dye)); }
    const ink = [0x9a3a28, 0x2a3a3a, 0xc88a30, 0x2f6a5c, 0x6a2a24], cell = (h - 0.72) / 26, step = 19 * cell, many = Math.max(1, Math.floor((w - 0.2) / step)); for (let i = 0; i < many; i++) { const x = (i - (many - 1) / 2) * step, king = (i + from) % 4 === 0; stamp(g, shift(at, x, 0.34, 0.006), king ? KING : PORTER, { cell: king ? cell : cell * 1.12, deep: 0, flat: true, tint: ink[(i + from) % ink.length]!, s: "limewash", green: 0 }); if (!king) stamp(g, shift(at, x + cell * 2, h - 0.36 - cell * 5, 0.006), BEAD, { cell: cell * 0.8, deep: 0, flat: true, tint: ink[(i + from + 2) % ink.length]!, s: "limewash" }); }
    for (let i = 0; i < w * 1.1; i++) flake(g, "sandstone", shift(at, 0, 0, 0.01), l(-w / 2 + 0.3, w / 2 - 0.3), l(0.2, h - 0.25), l(0.06, 0.24), l(0.05, 0.16), shade(q.wall.tint, 0.92), l);
  });
}

// ---------------------------------------------------------------- the way over

/** A rope bridge as `bridge` makes it, for feet and light, hung from real ropes with a board every hand's breadth and a few gone. */
export function ropeBridge(k: Kit, was: () => void, a: V3, b: V3, w: number) {
  ghost(k, was); const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(6, Math.round(L / 0.9)), sag = L * 0.055, dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, half = w / 2 - 0.08, P = (t: number, x: number, up = 0): V3 => [a[0] + dx * L * t + dz * x, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t) + up, a[2] + dz * L * t - dx * x];
  seen(k, (g) => {
    const l = luck(a, 61), HEMP = 0xc8bca0, boards = Math.round(L / 0.235); const sink = (t: number) => { const i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, y = (v: number) => a[1] + (b[1] - a[1]) * v - 4 * sag * v * (1 - v); return y(i / n) * (1 - u) + y((i + 1) / n) * u; };
    for (let i = 0; i < boards; i++) { const t = (i + 0.5) / boards, wide = (L / boards) * l(0.8, 0.95), e = w / 2 - 0.12 + l(-0.03, 0.05), y = sink(t) - a[1], turn = l(-0.035, 0.035) / L, A = P(t - turn, -e), B = P(t + turn, e); A[1] = B[1] = a[1] + y; A[1] += l(-0.006, 0.004); plank(g, A, B, wide, 0.04, l.one(14) ? 0xe8dcc0 : 0xb8ac98, l, { under: true }); }
    for (const e of [-1, 1]) { const hand: V3[] = [], mid: V3[] = [], foot: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n, bow = Math.sin(t * Math.PI) * 0.05; hand.push(P(t, e * (half + bow), 0.97)); foot.push(P(t, e * (half - 0.03), -0.07)); if (i % 2 === 0) mid.push(P(t, e * (half + bow * 0.5), 0.5)); if (i && i < n) { cord(g, [P(t, e * half, -0.07), P(t, e * (half + bow), 0.98)], 0.013, HEMP, 3); } } cord(g, hand, 0.026, HEMP, 5); cord(g, mid, 0.014, HEMP, 3); cord(g, foot, 0.028, shade(HEMP, 0.8), 4);
      // the posts, with the hand rope wound round them
      for (const t of [0, 1]) { const p = P(t, e * (w / 2 - 0.02), -0.4); lathe(g, "wood", p, [[0.115, 0], [0.105, 1.45], [0.085, 1.68], [0, 1.72]], { seg: 8, tint: (_u, j) => { const c = rgb(0x9a7a5c, j ? 1 : 0.6); return c; } }); for (const h of [1.33, 1.39]) { const c: V3 = [p[0], p[1] + h, p[2]]; cord(g, Array.from({ length: 8 }, (_, i): V3 => [c[0] + Math.cos((i / 7) * TAU) * 0.118, c[1] + i * 0.006, c[2] + Math.sin((i / 7) * TAU) * 0.118]), 0.024, HEMP, 4); } } }
  });
}
/** A deck round a tree: four runs of boards, each stopping against the side of the next. */
export function treeDeck(k: Kit, was: () => void, x: number, y: number, z: number, R: number, hole: number) {
  ghost(k, was); seen(k, (g) => {
    const l = luck([x, y, z], 62); for (let s = 0; s < 4; s++) { const c = Math.round(Math.cos(s * Math.PI / 2)), q = Math.round(Math.sin(s * Math.PI / 2)), at = (a: number, b: number, h = 0): V3 => [x + c * a + q * b, y + h, z - q * a + c * b], n = Math.round((R + hole) / 0.25), p = (R + hole) / n; for (let i = 0; i < n; i++) { const a = -R + p * (i + 0.5); plank(g, at(a, hole + l(-0.03, 0.02)), at(a, R + l(0, 0.05)), p - 0.014, 0.05, 0xb89870, l, { under: true }); } for (const b of [hole + 0.12, R - 0.16]) plank(g, at(-R + 0.03, b, -0.05), at(hole, b, -0.05), 0.1, 0.16, 0x8a7058, l, { under: true, s: "woodLight" }); }
  });
}

// ---------------------------------------------------------------- the survey

/** Everything on a digger's table, about 1.2 m by 0.7, its middle at `p`. */
export function finds(g: Kit, p: V3, yaw: number, l: Luck) {
  const f = turned(p, yaw).put, flatOn = (a: number, b: number, r: number): Board => lying(f([a, 0.004, b]), yaw + r);
  // a plan held down by the mug, a tray in squares with a pot in bits, a trowel, a brush, a scale and a label
  sheet(g, "paint", flatOn(-0.3, -0.16, 0.1), -0.24, 0.24, 0, 0.34, 1, 1, () => rgb(0xf0e8d4)); for (let i = 0; i < 3; i++) stamp(g, shift(flatOn(-0.3, -0.16, 0.1), 0, 0.05 + i * 0.09, 0.003 + i * 0.001), { rows: ["#".repeat(9 - i * 3)], cut: 0 }, { cell: 0.036, deep: 0, flat: true, tint: [0xb8c8d8, 0x7a98b8, 0x3a5a80][i]!, s: "paint", plain: true }); cupOf(g, f([-0.45, 0, 0.12]), l);
  for (const [a, b, w, d] of [[0, -0.16, 0.5, 0.02], [0, 0.16, 0.5, 0.02], [-0.25, 0, 0.02, 0.32], [0.25, 0, 0.02, 0.32], [0, 0, 0.01, 0.32], [0, 0, 0.5, 0.01]] as const) g.box("woodLight", ...f([0.22 + a, 0, b]), w, 0.05, d, { yaw, solid: false, bevel: 0, tint: 0xc8a878 });
  for (let i = 0; i < 7; i++) { const c = f([0.22 + (i % 2 ? 0.12 : -0.12) + l(-0.05, 0.05), 0.006, (i % 3 ? 0.08 : -0.08) + l(-0.03, 0.03)]), a = l(0, 6); quad(g, "terracotta", [0, 1, 2, 3].map((j): V3 => [c[0] + Math.cos(a - j * 1.6) * l(0.02, 0.045), c[1] + 0.012, c[2] + Math.sin(a - j * 1.6) * l(0.02, 0.045)]), tone(l.pick([0xffc8a0, 0xe0a080, 0xffffff]))); }
  trowel(g, f([-0.02, 0.012, 0.24]), yaw + 1.2); lathe(g, "wood", f([0.5, 0.02, -0.2]), [[0.012, 0], [0.016, 0.1], [0.02, 0.12]], { seg: 5, yaw: yaw + 0.4, pitch: Math.PI / 2, tint: 0xb08050 }); lathe(g, "thatch", f([0.5 + 0.047, 0.02, -0.2 + 0.11]), [[0.02, 0], [0.028, 0.07], [0, 0.075]], { seg: 6, yaw: yaw + 0.4, pitch: Math.PI / 2, tint: 0x3a3028 });
  for (let i = 0; i < 5; i++) sheet(g, "paint", flatOn(-0.52, -0.24, 0), 0, 0.03, i * 0.04, (i + 1) * 0.04, 1, 1, () => (i % 2 ? [0.02, 0.02, 0.02] : [0.8, 0.8, 0.78]));
}
const cupOf = (g: Kit, p: V3, l: Luck) => lathe(g, "paint", p, [[0.036, 0], [0.04, 0.085], [0.034, 0.085], [0, 0.066]], { seg: 9, yaw: l(0, 6), tint: (_, j) => (j === 3 ? [0.05, 0.025, 0.012] : rgb(0xe8e4d8)) });
export function trowel(g: Kit, p: V3, yaw: number) { const f = turned(p, yaw).put; quad(g, "paint", [f([0, 0.004, 0.15]), f([0.045, 0, 0.03]), f([0, 0.004, 0]), f([-0.045, 0, 0.03])], () => [0.42, 0.42, 0.44]); lathe(g, "wood", f([0, 0.02, -0.03]), [[0, 0], [0.017, 0.01], [0.014, 0.1], [0, 0.11]], { seg: 6, yaw: yaw + Math.PI, pitch: Math.PI / 2, tint: 0xc07840 }); }
/** A dig: pegs and string in squares, one of them dug, with a pot half out of the ground and a label by it. Flat enough to run over. */
export function dig(g: Kit, land: (x: number, z: number) => number, x: number, z: number, nx: number, nz: number, l: Luck, high: number) {
  const S = 1.15, P = (i: number, j: number, up = 0): V3 => { const a = x + (i - nx / 2) * S, b = z + (j - nz / 2) * S; return [a, land(a, b) + up, b]; };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const p = P(i, j, -0.03); lathe(g, "woodLight", p, [[0.017, 0], [0.017, high + 0.06], [0, high + 0.075]], { seg: 4, yaw: l(0, 1), roll: l(-0.08, 0.08), tint: 0xe0c090 }); if (i < nx) cord(g, [P(i, j, high), P(i + 1, j, high)], 0.005, 0xf0ece0, 3); if (j < nz) cord(g, [P(i, j, high), P(i, j + 1, high)], 0.005, 0xf0ece0, 3); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if ((i * 2 + j) % 3 === 2) continue; const c = P(i + 0.5, j + 0.5), n = 4, b = S / 2 - 0.07, s = (i + j) % 2 ? 0.82 : 1, Q = (u: number, v: number): V3 => { const a = c[0] - u, d = c[2] + v; return [a, land(a, d) + 0.018, d]; }; for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) { const A = -b + (2 * b * u) / n, B = -b + (2 * b * v) / n, e = (2 * b) / n; quad(g, "soil", [Q(A, B), Q(A + e, B), Q(A + e, B + e), Q(A, B + e)], (p) => { const f = s * (0.75 + 0.5 * grain(p[0] * 3, p[2] * 3)); return [f, f * 0.95, f * 0.85]; }); } }
  const pot = P(0.55, 0.45); lump(g, "terracotta", [pot[0], pot[1] + 0.0, pot[2]], [0.17, 0.13, 0.17], (u, j) => { const f = 0.7 + 0.4 * grain(u * 7, j * 2); return [f, f * 0.9, f * 0.8]; }, { seg: 9, rows: 3 }); trowel(g, P(0.78, 0.7, 0.03), 0.7);
}
/** A level on three legs, sighted on the other pyramid. */
export function theodolite(g: Kit, p: V3, yaw: number) { const f = turned(p, yaw).put, top: V3 = f([0, 1.18, 0]); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, foot = f([Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42]); plank(g, foot, [top[0] + (foot[0] - top[0]) * 0.12, top[1], top[2] + (foot[2] - top[2]) * 0.12], 0.045, 0.025, 0xe0a840, luck(foot), { up: [foot[0] - top[0], 0.01, foot[2] - top[2]], under: true, ends: false }); } lathe(g, "paint", top, [[0.09, 0], [0.09, 0.03], [0.05, 0.04], [0.05, 0.09], [0, 0.09]], { seg: 9, tint: 0x3a4044 }); for (const e of [-1, 1]) g.box("paint", ...f([e * 0.06, 1.26, 0]), 0.025, 0.17, 0.06, { yaw, solid: false, bevel: 0, tint: 0xd8c84a }); lathe(g, "paint", f([0, 1.38, -0.13]), [[0, 0], [0.026, 0], [0.026, 0.08], [0.036, 0.09], [0.04, 0.27], [0.03, 0.27], [0, 0.25]], { seg: 9, yaw, pitch: Math.PI / 2, tint: (_, j) => (j > 5 ? [0.02, 0.03, 0.06] : rgb(j < 2 ? 0x2a2e30 : 0xd8c84a)) }); }
/** A number on a peg, so nobody loses the thing it stands by. */
export function tag(g: Kit, p: V3, yaw: number, text: string) { const f = turned(p, yaw).put, n = turned([0, 0, 0], yaw).way; g.box("woodLight", ...f([0, 0, -0.012]), 0.03, 0.3, 0.014, { yaw, solid: false, bevel: 0, tint: 0xe0c090 }); g.box("paint", ...f([0, 0.2, 0]), 0.2, 0.13, 0.01, { yaw, solid: false, bevel: 0, tint: 0xf4f0e4 }); write(g, text, f([0, 0.235, 0.009]), n([1, 0, 0]), [0, 1, 0], 0.07, 0x2a2a30, { middle: true }); }
