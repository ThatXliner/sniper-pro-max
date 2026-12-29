/** Late Street, the station under the annex, and the train that never leaves it. All of it is only looked at: walls, floors and what stops you are in `annex.ts`. */
import type { Kit, Opening } from "../../kit";
import { paint, prism, type Face } from "../../parts/forms";
import { lathe, luck, lump, near } from "../../parts/hand";
import { hung } from "../../parts/hung";
import { button, flaps, hullOf, machine, shakes } from "../../parts/machine";
import { limb, noise, rgb, type V2, type V3 } from "../../parts/mesh";
import { litter } from "../../parts/drinks";
import { shade, textWidth } from "../../steelwork";
import { arrow, box, coat, CREAM, DEEP, dotAt, hang, INK, line, on, pad, picture, placed, plate, print, RED, say, STEEL, strokes, SUN, TEAL } from "./bits";
import { clock } from "./gear";

const NAME = "LATE STREET";
/** Words painted on the floor, to be read looking along `d`. */
function floorSay(g: Kit, text: string, x: number, y: number, z: number, d: V2, size: number, tint: number) { const r: V2 = [-d[1], d[0]], w = textWidth(text, size); for (const s of strokes(text, 0.17)) { const q = s.map(([u, v]): V2 => [u * size - w / 2, (v - 0.5) * size]); g.poly("paint", q.map(([u, v]): V3 => [x + r[0] * u + d[0] * v, y, z + r[1] * u + d[1] * v]), [0, 1, 0], q, tint, false, false); } }

/** What the boards say, where to and when, and what each says once somebody has shot it. Its title goes last. */
const TRAINS = [["LATE STREET", "NOW"], ["DEPOT", "4 MIN"], ["HARBOUR", "19 MIN"], ["NOWHERE", "NEVER"]] as const;
const DAFT = [
  { title: "NOT TRAINS", rows: [["THE SEA", "YES"], ["SOUP", "SOON"], ["RHUBARB", "88 MIN"], ["BEHIND YOU", "NOW"]] },
  { title: "EXCUSES", rows: [["LEAVES", "MANY"], ["THE MOON", "FULL"], ["1 DUCK", "AGAIN"], ["YOU", "MOSTLY"]] },
] as const;
/** What goes by on the way. No two letters of a row are at the same one, so nobody ever reads a whole line of it. */
const BLUR = [["MARMALADE", "3.17"], ["UPSTAIRS", "ASK"], ["KETTLE 5", "LATE"], ["SIDEWAYS", "MAYBE"], ["TUESDAY", "99 MIN"]] as const;
/** The upper or lower half of some words `size` high, their middle at x, 0, and cut along it. */
function halfSay(g: Kit, text: string, x: number, z: number, size: number, upper: boolean, tint: number, lit: number, s?: "paint") {
  const w = upper ? 1 : -1; for (const q of strokes(text, 0.16)) { const p = q.map(([u, v]): V2 => [x + u * size, (v - 0.5) * size]), kept = p.flatMap((a, i): V2[] => { const b = p[(i + 1) % p.length]!, t = a[1] / (a[1] - b[1]); return [...(a[1] * w >= 0 ? [a] : []), ...(a[1] * b[1] < 0 ? [[a[0] + (b[0] - a[0]) * t, 0] as V2] : [])]; }); if (kept.length < 3) continue; const at = kept.map(([u, v]): V3 => [u, v, z]); if (s) g.poly(s, at, [0, 0, 1], kept, tint, false, false); else print(g, at, tint, lit); }
}
/** How far apart letters 0.11 high are, how far up and down a leaf goes from the crack, and seconds from one leaf to the next. */
const STEP = (0.11 * 5.6) / 6, LEAF = 0.092, FLIP = 0.085;
/** A split-flap board that hangs over the platform, read from both ends, its underside at 0. A hit anywhere on it sends every letter clattering round, row by row, and they settle one after another on something daft. The last letter takes its time, and then the title goes too. */
function departures(g: Kit, which: 0 | 1) {
  const W = 2.5, H = 1.08, D = 0.44, FACE = 0x1d2529; box(g, "paint", 0, 0.06, 0, W - 0.1, H - 0.1, 0.03, 0x0c1012); for (const e of [-1, 1]) { g.box("paint", e * (W / 2 - 0.03), 0, 0, 0.06, H, D, { solid: false, bevel: 0.01, tint: FACE }); box(g, "paint", e * 0.95, H, 0, 0.03, 6.8 - 3.1 - H, 0.03, 0x5a6266); box(g, "paint", e * 0.95, 3.62, 0, 0.12, 0.06, 0.12, 0x5a6266); }
  g.box("paint", 0, 0, 0, W - 0.12, 0.06, D, { solid: false, bevel: 0.01, tint: FACE }); g.box("paint", 0, H - 0.2, 0, W - 0.12, 0.2, D, { solid: false, bevel: 0.01, tint: FACE });
  const daft = DAFT[which], secs = 5.6, parts = [0, Math.PI].flatMap((yaw) => {
    const way = yaw ? -1 : 1, axis: V3 = [way, 0, 0], l = luck([yaw, 0, 0], 3), blur = l(0, 5) | 0;
    const rows = TRAINS.flatMap((now, i) => [0, 1].flatMap((c) => { const says = [now, BLUR[(blur + i) % 5]!, BLUR[(blur + i + 2) % 5]!, BLUR[(blur + i + 3) % 5]!, daft.rows[i]!].map((r) => r[c]!), x0 = c ? 0.42 : -1.1, n = c ? 6 : 11, at: V3 = [0, 0.785 - i * 0.2, way * 0.125], tint = !c && !i ? 0xffe0a0 : 0xffb040;
      placed(g, at, yaw, () => plate(g, [x0 - 0.05, x0 + n * STEP, -LEAF, LEAF], -0.002, 0x0c1012, 1, "matt"));
      return Array.from({ length: n }, (_, j) => { const last = i === 3 && c === 1 && j === daft.rows[3]![1].length - 1, turns = last ? 24 : 9 + 5 * (l(0, 3) | 0), x = x0 + j * STEP; return flaps(g, at, axis, 5, turns, (k, upper) => placed(g, at, yaw, () => { plate(g, [x - 0.0145, x + STEP - 0.0185, upper ? 0.0015 : -LEAF, upper ? LEAF : -0.0015], 0.004, upper ? 0x1a2024 : 0x12171a, 1, "matt"); const ch = says[k]![j]; if (ch && ch !== " ") halfSay(g, ch, x, 0.0065, 0.11, upper, tint, 2.4); }), { wait: i * 0.42 + (j + c * 12) * 0.022 + l(0, 0.07), secs: turns * (last ? 0.125 : FLIP) }); }).flat();
    }));
    const at: V3 = [0, H - 0.1, way * (D / 2 + 0.001)], titles = ["DEPARTURES", "DELAYS", daft.title];
    return [...rows, ...flaps(g, at, axis, 3, 2, (k, upper) => placed(g, at, yaw, () => { const y = upper ? 0 : -0.07, q: V2[] = [[-0.6, y], [0.6, y], [0.6, y + 0.07], [-0.6, y + 0.07]]; g.poly("paint", q.map(([u, v]): V3 => [u, v, 0.0005]), [0, 0, 1], q, FACE, false, false); halfSay(g, titles[k]!, -textWidth(titles[k]!, 0.09) / 2, 0.0025, 0.09, upper, 0xf0ebda, 1, "paint"); }), { wait: 5, secs: 0.4 })];
  });
  machine(g, secs, parts, { once: true, cue: "flap_board", hull: hullOf([-W / 2, 0, -D / 2], [W / 2, H, D / 2]) });
}

// ---------------------------------------------------------------- along the walls

/** Station name on an enamel plate, 3.3 by 0.62, its middle at 0, 0. */
function nameplate(g: Kit) { box(g, "paint", 0, -0.31, 0.02, 3.3, 0.62, 0.04, 0xfaf6ea, 0.006); for (const y of [-0.25, 0.25]) box(g, "paint", 0, y - 0.022, 0.0415, 3.18, 0.044, 0.004, TEAL); say(g, NAME, 0, -0.14, 0.0435, 0.28, INK, { mid: true, bold: 0.17, s: "paint" }); for (const x of [-1.6, 1.6]) for (const y of [-0.26, 0.26]) dotAt(g, x, y, 0.0425, 0.014, 0x8a9296, 1, 6); }
/** Glazed case with an advert in it, 1.5 across. */
function advert(g: Kit, id: "advertA" | "advertB", lit: number) { const h = id === "advertA" ? 0.58 : 0.5; box(g, "paint", 0, -h - 0.07, 0.03, 1.64, h * 2 + 0.14, 0.06, 0x3a4448, 0.01); picture(g, [-0.75, 0.75, -h, h], 0.067, id, lit); for (const x of [-0.79, 0.79]) dotAt(g, x, 0, 0.067, 0.013, 0xb0b8ba, 1, 6); }
/** The whole night network, which is three lines and a rat run. 1.7 by 1.1. */
function lineMap(g: Kit) {
  box(g, "paint", 0, -0.55, 0.02, 1.7, 1.1, 0.04, 0x3a4448, 0.008); const z = 0.044; plate(g, [-0.81, 0.81, -0.51, 0.51], z, 0xf0ebda); plate(g, [-0.81, 0.81, 0.38, 0.51], z + 0.004, DEEP); say(g, "YOU ARE HERE", -0.76, 0.405, z + 0.01, 0.075, CREAM);
  const way = (pts: V2[], t: number, out: number) => { for (let i = 0; i + 1 < pts.length; i++) line(g, pts[i]!, pts[i + 1]!, z + out, 0.03, t); for (const p of pts.slice(1, -1)) dotAt(g, p[0], p[1], z + out + 0.0025, 0.015, t, 1, 8); }, stop = (x: number, y: number, name = 0.12) => { dotAt(g, x, y, z + 0.018, 0.026, INK, 1, 8); dotAt(g, x, y, z + 0.022, 0.015, 0xf8f4e8, 1, 8); plate(g, [x + 0.035, x + 0.035 + name, y + 0.022, y + 0.034], z + 0.01, 0x5a5c60); };
  way([[-0.74, 0.2], [-0.3, 0.2], [0.05, -0.15], [0.7, -0.15]], TEAL, 0.004); way([[-0.7, -0.36], [-0.35, -0.36], [0.15, 0.14], [0.15, 0.32]], SUN, 0.008); way([[-0.6, 0.02], [-0.1, 0.02], [0.3, 0.02], [0.52, 0.24], [0.74, 0.24]], RED, 0.012);
  for (const [x, y, w] of [[-0.68, 0.2, 0.14], [-0.46, 0.2, 0.09], [0.18, -0.15, 0.12], [0.42, -0.15, 0.16], [0.64, -0.15, 0.09], [-0.56, -0.36, 0.13], [-0.2, -0.21, 0.1], [0.15, 0.28, 0.14], [-0.5, 0.02, 0.1], [-0.3, 0.02, 0.09], [0.36, 0.08, 0.12], [0.66, 0.24, 0.08]] as const) stop(x, y, w); dotAt(g, -0.12, 0.02, z + 0.022, 0.045, RED); dotAt(g, -0.12, 0.02, z + 0.026, 0.028, 0xf8f4e8); plate(g, [0.3, 0.76, -0.46, -0.28], z + 0.004, 0xdcd6c2); for (let i = 0; i < 3; i++) { plate(g, [0.33, 0.4, -0.335 - i * 0.045, -0.32 - i * 0.045], z + 0.01, [TEAL, SUN, RED][i]!); plate(g, [0.43, 0.66 + i * 0.03, -0.333 - i * 0.045, -0.322 - i * 0.045], z + 0.01, 0x6a6c70); }
}
/** Where the speaking posts are along the platform. */
const HELP = [-2.4, 26];
/** The blue button on one. */
function call(g: Kit) { lathe(g, "paint", [0, -0.05, 0.12], [[0.055, 0], [0.055, 0.012], [0.035, 0.02], [0.035, 0.03]], { seg: 10, pitch: Math.PI / 2, tint: STEEL }); dotAt(g, 0, -0.05, 0.151, 0.034, 0x70c8ff, 2.4, 10); }
/** Speaking post, without its button. */
function help(g: Kit) { box(g, "paint", 0, -0.45, 0.06, 0.36, 0.95, 0.12, 0x2f5f9a, 0.015); plate(g, [-0.14, 0.14, 0.28, 0.42], 0.1205, 0xf0ebda, 1.5); say(g, "HELP", 0, 0.315, 0.1212, 0.07, 0x2f5f9a, { mid: true }); for (let i = 0; i < 5; i++) plate(g, [-0.08, 0.08, 0.1 + i * 0.026, 0.113 + i * 0.026], 0.1205, 0x101820); say(g, "OR DONT", 0, -0.3, 0.1212, 0.042, 0xdce8f4, { mid: true }); }
/** Bin on the wall, with something sticking out. */
function bin(g: Kit) { lathe(g, "paint", [0, 0.3, 0.17], [[0.13, 0], [0.155, 0.02], [0.17, 0.5], [0.18, 0.5], [0.18, 0.53], [0.155, 0.53], [0.14, 0.45], [0, 0.4]], { seg: 12, tint: (_, j) => (j > 5 ? [0.02, 0.02, 0.022] : j > 2 ? [0.28, 0.3, 0.31] : [0.03, 0.12, 0.125]) }); box(g, "paint", 0, 0.45, 0.02, 0.08, 0.3, 0.04, 0x5a6266); print(g, [[-0.06, 0.76, 0.2], [0.05, 0.74, 0.22], [0.07, 0.9, 0.19], [-0.03, 0.92, 0.17]], 0xe8e0c8); }

/** Steel bench of three seats, 1.14 long, for in front of a wall. */
export function bench(g: Kit, p: V3, yaw: number) {
  const l = luck(p); placed(g, p, yaw, () => {
    for (const x of [-0.42, 0.42]) { box(g, "paint", x, 0, 0.0, 0.05, 0.4, 0.06, 0x3a4448); box(g, "paint", x, 0, 0, 0.09, 0.02, 0.36, 0x3a4448); box(g, "paint", x, 0.36, 0, 0.05, 0.04, 0.38, 0x3a4448); } box(g, "paint", 0, 0.37, 0.05, 1.12, 0.035, 0.05, 0x3a4448);
    for (let i = -1; i < 2; i++) { const t = near(l, 0x2c7c7e, 0.05), x = i * 0.38; box(g, "paint", x, 0.405, 0.03, 0.355, 0.03, 0.4, t, 0.012); placed(g, [x, 0.44, -0.18], 0, () => { box(g, "paint", 0, 0, 0, 0.355, 0.4, 0.025, t, 0.01); for (let r = 0; r < 3; r++) plate(g, [-0.11, 0.11, 0.12 + r * 0.08, 0.15 + r * 0.08], 0.0131, 0x0e2426); }, { pitch: -0.16 }); for (let r = 0; r < 3; r++) print(g, [[x - 0.11, 0.4355, -0.03 + r * 0.08], [x + 0.11, 0.4355, -0.03 + r * 0.08], [x + 0.11, 0.4355, -0.055 + r * 0.08], [x - 0.11, 0.4355, -0.055 + r * 0.08]], 0x0e2426); }
    for (const x of [-0.19, 0.19]) { box(g, "paint", x, 0.43, 0.13, 0.022, 0.18, 0.03, STEEL); box(g, "paint", x, 0.6, 0.03, 0.03, 0.02, 0.24, STEEL); }
  });
}

/** Signs, bands of coloured tile and everything else on the walls and the platforms. */
export function dress(g: Kit) {
  const east: Face = { k: g, side: "x-", at: -12.3 }, west: Face = { k: g, side: "x+", at: -26.75 }, doors: V2[] = [[32.7, 35.3], [-35.3, -32.7], [27.1, 28.9], [5.1, 6.9], [-6.1, -4.3], [-28.9, -27.1]], high = doors.slice(0, 2);
  // bands of coloured tile all the way round, a course of dark ones along the foot
  for (const f of [east, west]) { const low = f === east ? doors : [], up = f === east ? high : []; coat(f, "whiteTile", -39.75, 39.75, 0.02, 0.34, 0x3a6a6a, low, { step: 5 }); coat(f, "whiteTile", -39.75, 39.75, 2.76, 3.24, 0x3f9a98, up, { step: 5, dirt: 0.25 }); coat(f, "whiteTile", -39.75, 39.75, 3.3, 3.36, 0xe0a83a, up, { step: 10, dirt: 0.2 }); }
  for (const s of [-1, 1] as const) { const f: Face = { k: g, side: s > 0 ? "z-" : "z+", at: s * 39.75 }; coat(f, "whiteTile", -26.75, -12.3, 0.02, 0.34, 0x3a6a6a, [], { step: 5 }); coat(f, "whiteTile", -26.75, -12.3, 2.76, 3.24, 0x3f9a98, [], { step: 5, dirt: 0.25 }); hang(f, -19.4, 2.0, nameplate); hang(f, -14.4, 1.75, (q) => lineMap(q)); hang(f, -24.4, 1.75, (q) => advert(q, "advertA", 1.4)); hang(f, -19.4, 4.4, (q) => say(q, "LAST TRAIN", 0, 0, 0.012, 0.9, 0x2a7274, { mid: true, bold: 0.18, s: "whiteTile" })); }
  for (const z of [24.4, 14.6, 0.4, -14.6, -24.4]) hang(east, z, 2.05, nameplate); for (const z of [30, 18, 6, -6, -18, -30]) hang(west, z, 2.05, nameplate);
  for (const [z, id, lit] of [[18.2, "advertA", 1.5], [11.4, "advertB", 1.5], [-11.4, "advertA", 1.5], [-18.2, "advertB", 1.5], [31, "advertB", 1.3], [-31, "advertA", 1.3]] as const) hang(east, z, 1.72, (q) => advert(q, id, lit)); for (const [z, id] of [[24, "advertB"], [12, "advertA"], [0, "advertB"], [-12, "advertA"], [-24, "advertB"]] as const) hang(west, z, 1.72, (q) => advert(q, id, 1.4));
  for (const z of [3.4, -8.0]) hang(east, z, 1.7, lineMap); for (const z of HELP) hang(east, z, 1.35, help); for (const z of [19.75, 7.6, -7.0, -19.75]) hang(east, z, 0, bin); for (const z of [19.75, -19.75]) hang(west, z, 0, bin);
  // pipes and a tray of wires over the band, and the boxes they feed
  for (const f of [east, west]) { for (const [y, r, t] of [[4.0, 0.05, 0x8d9698], [4.16, 0.03, 0xa8432f]] as const) g.cyl("paint", f.at + (f === east ? -0.1 : 0.1), y, -39.7, r, r, 79.4, 6, { pitch: Math.PI / 2, solid: false, caps: false, tint: t }); for (let z = -36; z <= 36; z += 6) { on(f, "paint", z, 3.92, 0.06, 0.06, 0.32, 0.12, { tint: 0x4a5256 }); if (z % 12 === 0) { on(f, "paint", z + 1.4, 3.75, 0.09, 0.34, 0.5, 0.18, { tint: 0x7c8a8c }); on(f, "paint", z + 1.4, 3.8, 0.185, 0.26, 0.4, 0.01, { tint: 0x8f9c9c }); } } }
  // the edge: a white line and knobbly yellow slabs, relaid here and there
  for (const [x, d] of [[-20.7, -1], [-17.3, 1]] as const) {
    for (let i = 0; i < 40; i++) { const z = -40 + i * 2, q = 0.82 + 0.28 * noise(i * 0.9 + x, 3), c = rgb(i % 11 === 7 ? 0xc8b060 : 0xf0b428), t = 0.01, a = x + d * 0.14, b = x + d * 0.54, lo = Math.min(a, b), hi = Math.max(a, b); const v: V3[] = [[lo, 0.031, z + 2 - t], [hi, 0.031, z + 2 - t], [hi, 0.031, z + t], [lo, 0.031, z + t]]; g.poly("paint", v, [0, 1, 0], v.map((p): V2 => [p[0] * 1.0, p[2]]), ((Math.min(255, Math.round(c[0] ** 0.4545 * 255 * q)) << 16) | (Math.round(c[1] ** 0.4545 * 255 * q) << 8) | Math.round(c[2] ** 0.4545 * 255 * q)), false, false); for (const o of [0.06, 0.14, 0.26, 0.34]) { const e = lo + o; print(g, [[e - 0.012, 0.037, z + 1.93], [e + 0.012, 0.037, z + 1.93], [e + 0.012, 0.037, z + 0.07], [e - 0.012, 0.037, z + 0.07]], 0x8a6420, 1, "matt"); } }
    box(g, "paint", x + d * 0.07, 0.0205, 0, 0.09, 0.006, 80, 0xd8d4c8); for (const z of [-22, -7.4, 0, 7.4, 22]) floorSay(g, "MIND THE GAP", x + d * 0.78, 0.0275, z, [-d, 0], 0.2, 0xd8d0b8);
  }
  // rails with a shine along the top, chairs under them, and what's fallen off the platform
  for (const x of [-19.7, -18.3]) { box(g, "paint", x, -1.13, 0, 0.13, 0.03, 56, 0x4a3a30); box(g, "paint", x, -1.1, 0, 0.035, 0.09, 56, 0x5a4434); box(g, "paint", x, -1.02, 0, 0.075, 0.035, 56, 0x6a5648); print(g, [[x - 0.028, -0.979, 28], [x + 0.028, -0.979, 28], [x + 0.028, -0.979, -28], [x - 0.028, -0.979, -28]], 0xb0a898, 1, "matt"); }
  for (const [x, y, t] of [[-20.62, -0.35, 0x3a3c40], [-20.62, -0.45, 0x8a3428], [-17.38, -0.4, 0x3a3c40]] as const) { g.cyl("rubber", x, y, -28, 0.028, 0.028, 56, 5, { pitch: Math.PI / 2, solid: false, caps: false, tint: t }); for (let z = -26; z < 28; z += 4) box(g, "paint", x, y - 0.05, z, 0.12, 0.1, 0.05, 0x6a7276); }
  for (const [x, z, y] of [[-19.1, 22.4, -1.15], [-18.7, 16.2, -1.15], [-19.4, 13.1, -1.15], [-19.2, -15.4, -1.15], [-18.6, -20.8, -1.15], [-13.3, 21.9, 0.02], [-25.9, -20, 0.02], [-16.1, -11.2, 0.02]] as const) litter(g, [x, y, z], luck([x, y, z])); rat(g, [-18.8, -1.15, 19], 1);
  const over = [30, 12, -12, -30].map((z) => hung(g, [-14.05, 6.8, z], () => placed(g, [-14.05, 3.05, z], 0, () => { box(g, "paint", 0, 0, 0, 2.2, 0.5, 0.14, 0x1d2529, 0.012); for (const s of [-0.95, 0.95]) { box(g, "paint", s, 0.5, 0, 0.03, 3.3, 0.03, 0x5a6266); box(g, "paint", s, 3.74, 0, 0.12, 0.06, 0.12, 0x5a6266); } for (const b of [0, Math.PI]) placed(g, [0, 0, 0], b, () => { const back = b > 0, exit = (z > 0) !== back ? 1 : -1; plate(g, [-1.07, 1.07, 0.04, 0.46], 0.076, 0x0e2a30, [1.4, 1.4, 1.9, 1.9]); plate(g, [-1.07, 1.07, 0.04, 0.075], 0.082, 0x38d8c0, 2); const way = exit as 1 | -1; arrow(g, way * 0.9, 0.27, 0.087, 0.2, way, 0xffc850, { lit: 2.4 }); say(g, "WAY OUT", -way * 0.18, 0.18, 0.087, 0.18, 0xe8fffa, { lit: 2.4, mid: true }); }); }), { yoke: [1, 0], weight: 0.9, most: 0.35 }));
  for (const z of [6, -6]) placed(g, [-14.05, 3.1, z], 0, () => departures(g, z > 0 ? 0 : 1));
  over.push(hung(g, [-14.05, 6.86, 0], () => placed(g, [-14.05, 3.2, 0], 0, () => { box(g, "paint", 0, 0.36, 0, 0.05, 3.3, 0.05, 0x5a6266); for (const b of [0, Math.PI]) placed(g, [0, 0, 0], b, () => clock(g, 0.38)); }), { weight: 0.9, most: 0.3 }));
  // ask for help and what comes is a train, behind the far wall and not stopping. It's low and soon gone, and all that shows is what hangs, trembling
  for (const z of HELP) machine(g, 6.5, [button([1, 0, 0], () => hang(east, z, 1.35, call), 0.012), ...over.map((n, i) => shakes(g, n, [1, 0, 0], 0.012, 52 + i * 3))], { once: true, cue: "train_by", hull: hullOf([-12.46, 0.9, z - 0.18], [-12.3, 1.85, z + 0.18]) });
}
/** A big one, and it isn't scared of you. */
export function rat(g: Kit, p: V3, yaw: number) { placed(g, p, yaw, () => { const c = rgb(0x8a7a6c), d = rgb(0x5a4a40); lump(g, "cloth", [0, 0.07, -0.04], [0.085, 0.1, 0.17], (u, j) => (Math.sin(u * 40) > 0.4 && j < 2 ? d : c), { seg: 9, rows: 3 }); lathe(g, "cloth", [0, 0.09, 0.09], [[0.06, 0], [0.05, 0.05], [0.018, 0.13], [0, 0.14]], { seg: 7, pitch: Math.PI / 2 + 0.15, tint: 0x5a4c42 }); for (const s of [-1, 1]) { lathe(g, "cloth", [s * 0.042, 0.135, 0.1], [[0, 0], [0.028, 0.012], [0, 0.014]], { seg: 6, pitch: 1.2, yaw: s * 0.5, tint: 0xa87870 }); dotAt(g, s * 0.025, 0.112, 0.158, 0.007, 0xff9060, 1.6, 5); for (const z of [-0.14, 0.08]) box(g, "cloth", s * 0.05, 0, z, 0.03, 0.03, 0.06, 0x8a665c); } dotAt(g, 0, 0.074, 0.231, 0.01, 0xb87a70, 1, 5); limb(g, "cloth", [[0, 0.05, -0.18], [0.05, 0.02, -0.28], [0.0, 0.015, -0.38], [-0.08, 0.015, -0.46]], (t) => 0.014 * (1 - t * 0.7), 4, { soup: false, solid: false, tint: 0x9a6e64 }); }); }

// ---------------------------------------------------------------- the train

/** One carriage, open at every door and at both ends. */
export function carriage(g: Kit, x0: number, x1: number, z0: number, z1: number, H: number, cuts: Opening[]) {
  const mid = (x0 + x1) / 2, body = 0xd6d2c2, inner = 0xc8ccc0, RUBBER = 0x1a1e20, windows = cuts.filter((c) => c.sill), doors = cuts.filter((c) => !c.sill), sides: readonly [Face, Face][] = [[{ k: g, side: "x-", at: x0 }, { k: g, side: "x+", at: x0 + 0.1 }], [{ k: g, side: "x+", at: x1 }, { k: g, side: "x-", at: x1 - 0.1 }]], gaps = doors.map((d): V2 => [d.at - 0.85, d.at + 0.85]);
  g.slab("rubber", x0, x1, -0.16, 0.03, z0, z1, { tint: 0x7c8488 }); g.slab("paint", x0 + 0.1, x1 - 0.1, -0.95, -0.16, z0 + 0.4, z1 - 0.4, { tint: 0x24292c, bevel: 0 });
  for (const [out, inn] of sides) {
    const x = out.at + (out.side === "x-" ? 0.05 : -0.05); g.wall("paint", "z", x, z0 + 0.1, z1 - 0.1, 0.03, H, 0.1, cuts, { tint: body });
    coat(out, "paint", z0, z1, 0.62, 0.95, RED, gaps, { dirt: 0.3 }); coat(out, "paint", z0, z1, 0.965, 0.995, SUN, gaps, { dirt: 0.15, step: 4 }); coat(out, "paint", z0, z1, 0.035, 0.2, 0x3a4246, gaps, { dirt: 0.35 }); coat(out, "paint", z0, z1, 2.24, 2.5, DEEP, [], { dirt: 0.2, step: 3 });
    coat(inn, "paint", z0 + 0.1, z1 - 0.1, 0.035, 1.05, 0x5f8a88, gaps, { dirt: 0.35, out: 0.006 }); coat(inn, "paint", z0 + 0.1, z1 - 0.1, 2.2, H, inner, [], { dirt: 0.15, out: 0.006, step: 3 });
    for (const w of windows) { const y0 = 0.03 + w.sill!, y1 = y0 + w.h; for (const f of [out, inn]) { const o = 0.012; for (const y of [y0 - 0.045, y1 - 0.012]) on(f, "rubber", w.at, y, o, w.w + 0.09, 0.057, 0.03, { tint: 0x33383a }); for (const e of [-1, 1]) on(f, "rubber", w.at + e * (w.w / 2 + 0.016), y0, o, 0.057, w.h, 0.03, { tint: 0x33383a }); } on(inn, "paint", w.at, y0 - 0.004, -0.05, w.w, 0.012, 0.1, { tint: STEEL }); }
    for (const d of doors) {
      for (const e of [-1, 1]) { on(out, "paint", d.at + e * 0.835, 0.03, -0.05, 0.03, 2.15, 0.13, { tint: RUBBER }); /** each half has slid back along the outside */ hang(out, d.at + e * (0.87 + 0.4), 0, (q) => { box(q, "paint", 0, 0.06, 0.03, 0.8, 2.08, 0.034, near(luck([x, 0, d.at + e]), body, 0.04), 0.008); box(q, "paint", 0, 0.62, 0.054, 0.8, 0.33, 0.003, shade(RED, 0.9)); box(q, "paint", 0, 0.965, 0.054, 0.8, 0.03, 0.003, shade(SUN, 0.95)); plate(q, [-0.27, 0.27, 1.12, 1.98], 0.06, RUBBER, 1, "matt"); plate(q, [-0.245, 0.245, 1.145, 1.955], 0.072, 0x3a5258, [1, 1, 1.4, 1.4], "gloss"); const lead = (out.side === "x-" ? e : -e) * -0.385; box(q, "rubber", lead, 0.07, 0.03, 0.03, 2.06, 0.05, 0x33383a); }); }
      on(out, "paint", d.at, 2.18, -0.045, 1.7, 0.03, 0.12, { tint: RUBBER }); g.box("tread", x, 0.028, d.at, 0.12, 0.008, 1.68, { solid: false, bevel: 0, tint: 0xe8b02e }); hang(out, d.at + 1.02, 2.1, (q) => plate(q, [-0.04, 0.04, 0.01, 0.09], 0.02, 0xff8a30, 2.2));
      hang(inn, d.at, 2.36, (q) => { box(q, "paint", 0, -0.1, 0.015, 1.6, 0.22, 0.03, 0xe8e2d0); plate(q, [-0.72, 0.72, -0.012, 0.012], 0.035, TEAL); for (let i = 0; i < 9; i++) { dotAt(q, -0.68 + i * 0.17, 0, 0.041, 0.02, INK, 1, 6); plate(q, [-0.72 + i * 0.17, -0.63 + i * 0.17, i % 2 ? 0.04 : -0.05, i % 2 ? 0.05 : -0.04], 0.041, 0x5a5c60); } });
    }
    for (const c of [-3.7, 3.7]) { hang(out, c, 2.37, (q) => { box(q, "paint", 0, -0.11, 0.015, 1.5, 0.22, 0.03, INK); say(q, NAME, 0, -0.055, 0.037, 0.11, 0xffb040, { lit: 2.5, mid: true }); }); [-1.15, 0, 1.15].forEach((u, i) => hang(inn, c + u, 2.29, (q) => { const id = (["advertB", "advertA", "advertB"] as const)[(i + (c > 0 ? 1 : 0)) % 3]!, w = id === "advertA" ? 0.24 : 0.285; box(q, "paint", 0, -0.21, 0.012, w * 2 + 0.05, 0.43, 0.02, 0x5a6266); picture(q, [-w, w, -0.19, 0.19], 0.034, id, 1.25); })); }
    for (const z of [-9.72, 9.72]) hang(out, z, 1.35, (q) => { say(q, z > 0 ? "0317" : "0318", 0, 0, 0.012, 0.16, 0x3a4246, { mid: true, s: "paint" }); }); 
  }
  // the ends: a cab window either side of the way through
  for (const s of [-1, 1] as const) {
    const zz = s > 0 ? z1 : z0, f: Face = { k: g, side: s > 0 ? "z+" : "z-", at: zz }, back: Face = { k: g, side: s > 0 ? "z-" : "z+", at: zz - s * 0.1 }; g.wall("paint", "x", zz - s * 0.05, x0, x1, 0.03, H, 0.1, [{ at: mid, w: 1.1, h: 2.1 }], { tint: RED }); coat(back, "paint", x0 + 0.1, x1 - 0.1, 0.035, H, inner, [[mid - 0.55, mid + 0.55]], { dirt: 0.25, out: 0.006 }); coat(back, "paint", mid - 0.55, mid + 0.55, 2.14, H, inner, [], { dirt: 0.25, out: 0.006 }); coat(f, "paint", x0, x1, 0.035, 0.5, 0xe0b030, [[mid - 0.55, mid + 0.55]], { dirt: 0.4 });
    for (const e of [-1, 1]) hang(f, mid + e * 1.07, 0, (q) => {
      plate(q, [-0.4, 0.4, 1.1, 2.02], 0.012, RUBBER, 1, "matt"); plate(q, [-0.36, 0.36, 1.14, 1.98], 0.017, 0x2c4248, [1, 1, 1.5, 1.5], "gloss"); print(q, [[-0.36, 1.5, 0.022], [-0.2, 1.5, 0.022], [0.1, 1.98, 0.022], [-0.1, 1.98, 0.022]], 0x4a6a70, 1.3, "gloss"); placed(q, [0.05, 1.14, 0.03], 0, () => { box(q, "paint", 0, 0, 0, 0.018, 0.62, 0.012, INK); box(q, "rubber", 0.02, 0.3, 0.006, 0.022, 0.42, 0.012, 0x222222); }, { roll: 0.42 }); dotAt(q, 0.05, 1.14, 0.034, 0.03, 0x3a4246);
      box(q, "paint", 0, 0.68, 0.02, 0.56, 0.24, 0.04, 0x23282b, 0.015); for (const [u, t, lit] of [[-0.14, 0xfff0d0, 3], [0.14, s > 0 ? 0xfff0d0 : 0xff3a28, s > 0 ? 3 : 2.4]] as const) { lathe(q, "paint", [u, 0.8, 0.035], [[0.095, 0], [0.095, 0.03], [0.082, 0.032]], { seg: 14, pitch: Math.PI / 2, tint: STEEL }); dotAt(q, u, 0.8, 0.066, 0.082, t, lit, 14); }
      for (let i = 0; i < 4; i++) print(q, [[-0.44 + i * 0.22, 0.24, 0.0135], [-0.33 + i * 0.22, 0.24, 0.0135], [-0.22 + i * 0.22, 0.48, 0.0135], [-0.33 + i * 0.22, 0.48, 0.0135]], INK, 1, "matt"); for (const y of [0.55, 1.05]) box(q, "paint", 0, y, 0.04, 0.5, 0.022, 0.022, STEEL); box(q, "paint", (e === s ? 1 : -1) * -0.47, 1.1, 0.045, 0.024, 0.8, 0.024, SUN);
    });
    hang(f, mid, 2.34, (q) => { box(q, "paint", 0, -0.13, 0.03, 1.5, 0.27, 0.06, INK, 0.01); say(q, "LAST TRAIN", 0, -0.075, 0.067, 0.15, 0xffb040, { lit: 2.6, mid: true }); }); for (const e of [-1, 1]) on(f, "rubber", mid + e * 0.57, 0.03, 0.0, 0.06, 2.12, 0.16, { tint: 0x33383a }); on(f, "rubber", mid, 2.13, 0, 1.2, 0.05, 0.16, { tint: 0x33383a });
    // buffer beam, coupling, hoses, and the first pair of wheels
    placed(g, [mid, 0, zz], s > 0 ? 0 : Math.PI, () => { box(g, "paint", 0, -0.42, -0.1, 2.9, 0.26, 0.3, 0x3a4246, 0.02); box(g, "paint", 0, -0.5, 0.12, 0.22, 0.2, 0.36, 0x2a3034, 0.02); box(g, "paint", 0, -0.55, 0.34, 0.34, 0.3, 0.12, 0x4a5256, 0.02); for (const x of [-0.5, 0.42, 0.55]) limb(g, "rubber", [[x, -0.3, 0.06], [x, -0.55, 0.14], [x * 0.9, -0.62, 0.05], [x * 0.85, -0.5, -0.02]], () => 0.022, 5, { solid: false, soup: false, tint: 0x3a3a3c }); for (const x of [-0.7, 0.7]) { lathe(g, "paint", [x - 0.06, -0.56, -0.75], [[0.44, 0], [0.44, 0.025], [0.4, 0.03], [0.4, 0.12]], { seg: 16, roll: -Math.PI / 2, tint: 0x5a5048 }); } });
  }
  // roof, with its edges turned over, and two coolers on it
  prism(g, paint("paint", 0xa8aca4), "z", z0, z1, [[x0 - 0.02, H], [x1 + 0.02, H], [x1 + 0.02, H + 0.08], [x1 - 0.22, H + 0.22], [x0 + 0.22, H + 0.22], [x0 - 0.02, H + 0.08]], false); for (const z of [-2.7, 2.7]) { box(g, "paint", mid, H + 0.22, z, 1.6, 0.28, 4.6, 0x7d868a, 0.05); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) box(g, "paint", mid + e * 0.802, H + 0.27, z - 1.7 + i * 0.85, 0.01, 0.17, 0.6, 0x3a4246); }
  // inside: seats, rails and straps
  for (const c of [-3.7, 3.7]) for (const [x, s] of [[x0 + 0.4, 1], [x1 - 0.4, -1]] as const) placed(g, [x, 0.03, c], s * Math.PI / 2, () => { box(g, "paint", 0, 0, -0.06, 3.06, 0.3, 0.36, 0x3a4a4c); for (let i = 0; i < 6; i++) { const u = -1.29 + i * 0.516, t = i % 2 ? 0x2a7072 : 0x347f80; pad(g, "cloth", u, 0.3, 0.0, 0.5, 0.13, 0.5, t); pad(g, "cloth", u, 0.42, -0.2, 0.5, 0.52, 0.1, t); for (const [a, b] of [[-0.12, 0.05], [0.1, 0.14], [0.0, 0.3]] as const) plate(g, [u + a - 0.02, u + a + 0.02, 0.5 + b, 0.54 + b], -0.1495, i % 2 ? 0xe0a83a : 0xc85a3a); } for (const e of [-1, 1]) { box(g, "paint", e * 1.555, 0, 0, 0.03, 0.9, 0.52, 0x4a5a5c, 0.006); lathe(g, "paint", [e * 1.555, 0.88, 0.24], [[0.017, 0], [0.017, 1.6]], { seg: 6, tint: SUN }); } });
  for (const x of [x0 + 0.78, x1 - 0.78]) { g.cyl("paint", x, 2.06, -9.6, 0.017, 0.017, 19.2, 6, { pitch: Math.PI / 2, solid: false, caps: false, tint: SUN }); for (const z of [-9.6, -5.55, -1.85, 1.85, 5.55, 9.6]) box(g, "paint", x, 2.06, z, 0.03, H - 2.06, 0.03, SUN); for (const c of [-3.7, 3.7]) for (let i = 0; i < 5; i++) { const z = c - 1.2 + i * 0.6, lean = 0.05 * Math.sin(z * 5 + x); hung(g, [x, 2.07, z], () => { box(g, "paint", x, 1.94, z, 0.035, 0.13, 0.012, 0x3a3a3c); print(g, [[x, 1.95, z], [x, 1.83, z + 0.055 + lean], [x, 1.83, z - 0.055 + lean]], 0xd8d4c4); print(g, [[x, 1.95, z], [x, 1.83, z - 0.055 + lean], [x, 1.83, z + 0.055 + lean]], 0xd8d4c4); }, { light: true, soft: true, weight: 0.3, most: 0.5 }); } }
  for (const z of [-5.9, -1.5, 1.5, 5.9]) { lathe(g, "paint", [mid, 0.03, z], [[0.05, 0], [0.05, 0.02], [0.022, 0.035], [0.022, H - 0.06], [0.05, H - 0.045], [0.05, H - 0.03]], { seg: 8, tint: SUN }); box(g, "paint", mid, 1.2, z, 0.075, 0.13, 0.075, 0xb63a28, 0.01); }
}
