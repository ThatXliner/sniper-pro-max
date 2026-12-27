/** What you see of the straddle carrier from arm's length: the yokes its wheels sit in, bolted plates, cabinets with doors, the cab, the frame that grips the load, and the load. Every function draws over a plain solid that the map keeps. */
import type { Kit } from "../../kit";
import { linear } from "../../kit";
import { CAN_W, FT40 } from "../../steelwork";
import { solid as facets, paint, type V2, type V3 } from "../../parts/forms";
import { fruit } from "../../parts/odds";
import { rgb } from "../../parts/mesh";
import { at, cut, long, say, tidy, type Face } from "./letters";
import { flat, rail as bar, ribs } from "./box";
import { chip, facing, hose, luck, lump4, plank, quad, shade, wheel, wire } from "./bits";

export const HAZARD = 0xe2a92c, FRAME = 0xd9622b;
const BLACK = 0x222426, STEEL = 0xb0b4b2, DIM = shade(FRAME, 0.62), CREAM = 0xf4eee0, S = "shipPaint" as const;

/** Black and yellow bars across a plate, cut off square at its edges. */
export function stripes(k: Kit, f: Face, u0: number, u1: number, v0: number, v1: number, d: number, bars = 0.16) {
  chip(k, f, (u0 + u1) / 2, v0, u1 - u0, v1 - v0, d - 0.01, d, HAZARD, S, 0.004); const h = v1 - v0;
  for (let u = u0 - h; u < u1; u += bars * 2) { const q = cut(cut([[u, v0], [u + bars, v0], [u + bars + h, v1], [u + h, v1]] as V2[], 0, u0 + 0.005, 1), 0, u1 - 0.005, -1); if (q.length > 2) k.poly(S, q.map(([a, b]) => at(f, a, b, d + 0.002)), f.n, q, BLACK, false, false); }
}
/** Bolt heads in a row or a frame round a plate. */
const bolts = (k: Kit, f: Face, spots: V2[], d: number, r = 0.018) => { for (const [u, v] of spots) chip(k, f, u, v - r, r * 2, r * 2, d, d + 0.016, 0x8a8f8c, "plating", r * 0.45); };
const four = (u: number, v: number, w: number, h: number): V2[] => [[u - w, v - h], [u + w, v - h], [u - w, v + h], [u + w, v + h]];

/** One wheel, in a yoke that hangs from the beam over it. */
export function driven(k: Kit, x: number, z: number) {
  wheel(k, [x, 0.72, z], 0.72, 0.54, "x", 0, { nuts: 10, seg: 40 });
  for (const e of [1, -1] as const) { const f = facing(e > 0 ? "x+" : "x-", [x + e * 0.33, 0, z]), c = shade(FRAME, 0.9); facets(k, paint(S, c), sheet(f, [[-0.2, 1.06], [0.2, 1.06], [0.11, 0.6], [-0.11, 0.6]], 0, 0.045), false); k.cyl("plating", ...at(f, 0, 0.72, 0.04), 0.075, 0.065, 0.05, 8, { roll: e > 0 ? -Math.PI / 2 : Math.PI / 2, tint: 0x8a8f8c }); bolts(k, f, [[-0.13, 1.0], [0.13, 1.0]], 0.045); }
}
/** The faces of a plate cut to a shape and `d0` to `d1` out of a face. */
const sheet = (f: Face, line: V2[], d0: number, d1: number): V3[][] => [line.map(([u, v]) => at(f, u, v, d1)), ...line.map((p, i) => { const q = line[(i + 1) % line.length]!; return [at(f, p[0], p[1], d0), at(f, q[0], q[1], d0), at(f, q[0], q[1], d1), at(f, p[0], p[1], d1)]; })];
/** What turns the wheels: a casting under the beam with a motor through it and hoses up into the frame. */
export function drive(k: Kit, x: number, z: number, e: 1 | -1) {
  lump4(k, S, x - 0.34, x + 0.34, 0.62, 1.05, z - 0.18, z + 0.18, DIM, { top: false, under: true }); k.cyl("enamel", x - 0.38, 0.72, z, 0.21, 0.21, 0.76, 12, { roll: -Math.PI / 2, tint: 0x4a5054 }); for (const q of [-0.3, -0.18, 0.18, 0.3]) k.cyl("enamel", x + q - 0.012, 0.72, z, 0.235, 0.235, 0.024, 12, { roll: -Math.PI / 2, tint: 0x5a6064 });
  for (const s of [1, -1] as const) { const f = facing(s > 0 ? "x+" : "x-", [x + s * 0.38, 0.72, z]); chip(k, f, 0, -0.09, 0.18, 0.18, 0, 0.03, 0x33383c, "enamel"); bolts(k, f, four(0, 0, 0.13, 0.13), 0, 0.014); } hose(k, [[x - e * 0.39, 0.8, z + 0.05], [x - e * 0.5, 0.88, z + 0.1], [x - e * 0.46, 1.06, z + 0.16], [x - e * 0.36, 1.16, z + 0.2]], 0.018, 0x1c1c1e); hose(k, [[x - e * 0.39, 0.72, z - 0.05], [x - e * 0.53, 0.8, z - 0.08], [x - e * 0.47, 1.04, z - 0.14], [x - e * 0.36, 1.18, z - 0.18]], 0.018, 0x1c1c1e);
}
/** Plates, covers, notes and pipes on the long beam over the wheels. `e` is the side of the map it's on. */
export function beamParts(k: Kit, e: 1 | -1) {
  const O = facing(e > 0 ? "x+" : "x-", [e * 3.05, 1.05, 0]), I = facing(e > 0 ? "x-" : "x+", [e * 2.35, 1.05, 0]), l = luck([e * 2.7, 1.4, 0], 21);
  for (const f of [O, I]) {
    for (const v of [0.02, 0.62]) chip(k, f, 0, v, 10.9, 0.06, -0.004, 0.02, shade(FRAME, 0.9), S); for (const u of [-1.4, 1.4]) { chip(k, f, u, 0.17, 0.62, 0.34, 0, 0.016, shade(FRAME, l(0.84, 1)), S); bolts(k, f, [...four(u, 0.34, 0.27, 0.13), [u, 0.21], [u, 0.47]], 0.016, 0.014); }
    // how hard the tyres should be, over each of them
    for (const u of [-4.3, -1.5 - 0.95, 1.5 + 0.95, 4.3]) say(k, f, "9 BAR", u, 0.28, 0.075, CREAM, { mid: true, d: 0.003 });
    bar(k, { ...f, o: at(f, -5.1, 0.12, 0), u: f.v, v: f.u }, 0, 0, 10.2, 0.03, 0.02, 0x3a3d40, "enamel", 6); for (let u = -4.8; u < 5; u += 1.6) chip(k, f, u, 0.085, 0.05, 0.07, 0, 0.055, 0x6a6e70, "plating");
  }
  say(k, O, "SAFE LOAD 40 T", 0, 0.29, 0.13, CREAM, { mid: true, d: 0.003 });
  for (const s of [1, -1] as const) { const f = facing(s > 0 ? "z+" : "z-", [e * 2.7, 1.05, s * 5.5]); stripes(k, f, -0.3, 0.3, 0.08, 0.62, 0.014); for (const u of [-0.2, 0.2]) { chip(k, f, u, -0.08, 0.1, 0.09, -0.03, 0.05, BLACK, "rubber"); } k.cyl("paint", e * 2.7, 1.75, s * 5.3, 0.07, 0.07, 0.03, 8, { tint: BLACK }); k.cyl("paint", e * 2.7, 1.78, s * 5.3, 0.055, 0.045, 0.1, 8, { tint: 0xe08a20 }); }
}
/** What's bolted to a leg: feet, a pipe with clamps, a box of switches, a number. */
export function leg(k: Kit, e: 1 | -1, z: number, no: string) {
  const O = facing(e > 0 ? "x+" : "x-", [e * 2.98, 1.75, z]), I = facing(e > 0 ? "x-" : "x+", [e * 2.42, 1.75, z]);
  lump4(k, S, e * 2.7 - 0.345, e * 2.7 + 0.345, 1.75, 1.79, z - 0.48, z + 0.48, shade(FRAME, 0.85)); for (const f of [O, I]) { bolts(k, { ...f, o: at(f, 0, 0.04, 0), u: [-f.u[0], 0, -f.u[2]], v: f.n, n: f.v }, [[-0.42, 0.032], [-0.2, 0.032], [0.2, 0.032], [0.42, 0.032]], 0, 0.02); say(k, f, no, 0, 1.12, 0.42, CREAM, { mid: true, d: 0.004 }); for (const v of [0.9, 3.7]) { for (const u of [-0.32, 0, 0.32]) bolts(k, f, [[u, v]], 0.03, 0.02); } }
  for (const s of [1, -1] as const) { const f = facing(s > 0 ? "z+" : "z-", [e * 2.7, 1.79, z + s * 0.4]); facets(k, paint(S, shade(FRAME, 0.9)), [[-0.02, 0.02].map((u) => at(f, u, 0, 0.08)), [at(f, 0.015, 0, 0), at(f, 0.015, 0, 0.08), at(f, 0.015, 0.3, 0)], [at(f, -0.015, 0, 0), at(f, -0.015, 0, 0.08), at(f, -0.015, 0.3, 0)], [at(f, 0.015, 0, 0.08), at(f, -0.015, 0, 0.08), at(f, -0.015, 0.3, 0), at(f, 0.015, 0.3, 0)]], false); }
  const p: Face = { ...I, o: at(I, 0.3, 0, 0) }; bar(k, p, 0, 0.02, 6.2, 0.045, 0.024, 0x3a3d40, "enamel", 6); for (let v = 0.5; v < 6; v += 1.3) chip(k, p, 0, v, 0.1, 0.05, 0, 0.074, 0x8a8f8c, "plating");
  // the big red button, at the height of a hand
  chip(k, I, -0.12, -0.42, 0.24, 0.3, 0.02, 0.1, HAZARD, "enamel"); const c = at(I, -0.12, -0.25, 0.1), way = e > 0 ? Math.PI / 2 : -Math.PI / 2; k.cyl("paint", c[0], c[1], c[2], 0.05, 0.045, 0.03, 10, { roll: way, tint: 0xc02820 }); say(k, I, "STOP", -0.12, -0.38, 0.05, 0x1a1a1c, { mid: true, d: 0.102, s: "paint" });
}
/** A steel cabinet standing on `y`: a plinth, a lid that oversails, doors on two sides with hinges and latches, louvres on the others. */
export function cabinet(k: Kit, x0: number, x1: number, y: number, h: number, z0: number, z1: number, tint: number, doors: "x" | "z", words: string, warn = false) {
  const l = luck([x0, y, z0], 22); lump4(k, "enamel", x0 + 0.04, x1 - 0.04, y, y + 0.08, z0 + 0.04, z1 - 0.04, 0x2a2c2e, { top: false }); lump4(k, S, x0 + 0.012, x1 - 0.012, y + 0.08, y + h - 0.05, z0 + 0.012, z1 - 0.012, tint, { top: false, under: true });
  for (const w of ["x+", "x-", "z+", "z-"] as const) {
    const X = w[0] === "x", W = X ? z1 - z0 : x1 - x0, f = facing(w, w === "x+" ? [x1 - 0.012, y, z1] : w === "x-" ? [x0 + 0.012, y, z0] : w === "z+" ? [x0, y, z1 - 0.012] : [x1, y, z0 + 0.012]); chip(k, f, W / 2, h - 0.07, W, 0.07, 0, 0.018, shade(tint, 0.85), S);
    if (w[0] === doors) { const n = W > 0.9 ? 2 : 1, q = (W - 0.1) / n; for (let i = 0; i < n; i++) { const u = 0.05 + q * (i + 0.5); chip(k, f, u, 0.12, q - 0.025, h - 0.23, 0, 0.018, shade(tint, l(0.95, 1.08)), S); const side = n === 1 || i ? 1 : -1, hinge = u + side * (q / 2 - 0.03); for (const v of [0.22, h - 0.32]) chip(k, f, hinge, v, 0.035, 0.1, 0.012, 0.034, STEEL, "plating"); const g = u - side * (q / 2 - 0.09); chip(k, f, g, h * 0.45, 0.05, 0.16, 0.018, 0.028, BLACK, "enamel"); chip(k, f, g, h * 0.45 + 0.02, 0.028, 0.11, 0.028, 0.046, STEEL, "plating"); if (i === 0 && words) say(k, f, words, u, h - 0.28, Math.min(0.075, (0.075 * (q - 0.12)) / long(words, 0.075)), CREAM, { mid: true, d: 0.02 }); if (warn && i === n - 1) { const v = h * 0.62; k.poly("paint", ([[u - 0.1, v], [u + 0.1, v], [u, v + 0.17]] as V2[]).map(([a, b]) => at(f, a, b, 0.0195)), f.n, [[0, 0], [1, 0], [0.5, 1]], HAZARD, false, false); k.poly("paint", tidy([[u + 0.012, v + 0.125], [u - 0.03, v + 0.06], [u - 0.002, v + 0.066], [u - 0.012, v + 0.022], [u + 0.03, v + 0.082], [u + 0.004, v + 0.078]]).map(([a, b]) => at(f, a, b, 0.021)), f.n, [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], 0x1a1a1c, false, false); } } }
    else louvres(k, f, W / 2, h * 0.32, W * 0.62, h * 0.36, tint, 5);
  }
  const t = facing("up", [x0 - 0.01, y + h, z1 + 0.01]); flat(k, t, 0, x1 - x0 + 0.02, 0, z1 - z0 + 0.02, 0, shade(tint, 0.92));
}
/** Slats over a dark opening. */
function louvres(k: Kit, f: Face, u: number, v: number, w: number, h: number, tint: number, n: number) {
  quad(k, "rubber", f, u - w / 2, u + w / 2, v, v + h, 0.002, linear(0x161718)); for (const [a, b, c, e] of [[u - w / 2, v + h / 2, 0.03, h + 0.03], [u + w / 2, v + h / 2, 0.03, h + 0.03], [u, v, w, 0.03], [u, v + h, w, 0.03]] as const) chip(k, f, a, b - e / 2, c, e, 0, 0.02, shade(tint, 0.88), S);
  const p = h / n; for (let i = 0; i < n; i++) { const y = v + i * p; k.poly(S, [at(f, u - w / 2 + 0.015, y + 0.004, 0.03), at(f, u + w / 2 - 0.015, y + 0.004, 0.03), at(f, u + w / 2 - 0.015, y + p * 0.8, 0.004), at(f, u - w / 2 + 0.015, y + p * 0.8, 0.004)], [f.n[0] * 0.8 + f.v[0] * 0.6, f.n[1] * 0.8 + f.v[1] * 0.6, f.n[2] * 0.8 + f.v[2] * 0.6], [[0, y], [w, y], [w, y + p], [0, y + p]], shade(tint, 0.95), false, false); }
}
/** The engine's house on the deck, standing `h` over `y`. */
export function engine(k: Kit, X: number, Z: number, y: number, h: number, tint: number) {
  lump4(k, S, -X, X, y, y + h, -Z, Z, tint, { top: false }); const sides = [facing("x+", [X, y, Z]), facing("x-", [-X, y, -Z])];
  sides.forEach((f, i) => { const W = Z * 2; chip(k, f, W / 2, 0, W, 0.1, 0, 0.025, 0x3a3d40, "enamel"); louvres(k, f, W * 0.3, 0.24, 1.55, 0.78, 0x55595a, 7); chip(k, f, W * 0.76, 0.18, 1.15, 0.94, 0, 0.016, shade(tint, 0.96), S); for (const v of [0.32, 0.9]) chip(k, f, W * 0.76 + 0.545, v, 0.04, 0.12, 0.01, 0.036, STEEL, "plating"); chip(k, f, W * 0.76 - 0.46, 0.58, 0.05, 0.18, 0.016, 0.05, BLACK, "enamel"); say(k, f, i ? "MIND THE NOISE" : "HOT INSIDE", W * 0.76 + 0.05, 0.92, 0.075, 0xb02a24, { mid: true, d: 0.018 }); });
  for (const [f, e] of [[facing("z+", [-X, y, Z]), 1], [facing("z-", [X, y, -Z]), -1]] as const) {
    const W = X * 2; chip(k, f, W / 2, 0, W, 0.1, 0, 0.025, 0x3a3d40, "enamel");
    if (e > 0) { for (const s of [-1, 1]) { chip(k, f, W / 2 + s * 0.48, 0.17, 0.92, 0.96, 0, 0.018, shade(tint, s > 0 ? 0.97 : 1.02), S); for (const v of [0.3, 0.9]) chip(k, f, W / 2 + s * 0.92, v, 0.04, 0.12, 0.01, 0.036, STEEL, "plating"); chip(k, f, W / 2 + s * 0.09, 0.56, 0.05, 0.18, 0.018, 0.05, BLACK, "enamel"); } say(k, f, "NO BALL GAMES", W / 2 + 0.5, 0.86, 0.068, 0x33383c, { mid: true, d: 0.02 }); }
    else { louvres(k, f, W / 2, 0.2, 1.5, 0.86, 0x55595a, 8); k.cyl("plating", W / 2 - X - 0.75 + 0.02, y + 0.12, -Z - 0.05, 0.03, 0.03, 0.02, 6, { pitch: -Math.PI / 2, tint: STEEL }); }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) lump4(k, "plating", a * (X - 0.15) - 0.05, a * (X - 0.15) + 0.05, y + h + 0.06, y + h + 0.14, b * (Z - 0.2) - 0.012, b * (Z - 0.2) + 0.012, 0x8a8f8c); say(k, facing("up", [0, y + h + 0.06, 0.9]), "NO STEP", 0, 0, 0.2, CREAM, { mid: true, d: 0.004 });
}
/** Where somebody sits to drive it: glass on every side between posts, a door off the walkway, wipers, lamps and mirrors. Its middle is x, z. */
export function cab(k: Kit, x: number, z: number, y0: number, y1: number, out: 1 | -1) {
  const X = 0.66, Z = 0.76, h = y1 - y0, white = 0xf0ece0, seal = rgb(0x1a1c1e);
  for (const w of ["x+", "x-", "z+", "z-"] as const) {
    const s = w[1] === "+" ? 1 : -1, W = w[0] === "x" ? Z * 2 : X * 2, f = facing(w, w[0] === "x" ? [x + s * X, y0, z + s * Z] : [x - s * X, y0, z + s * Z]); quad(k, "glass", f, 0, W, 0, h, 0, [1, 1, 1]); for (const u of [0.035, W - 0.035]) { chip(k, f, u, 0, 0.1, h, 0, 0.03, white, S); quad(k, "rubber", f, u < 1 ? 0.085 : W - 0.1, u < 1 ? 0.1 : W - 0.085, 0.1, h - 0.1, 0.004, seal); } for (const v of [0, h - 0.1]) chip(k, f, W / 2, v, W, 0.1, 0, 0.03, white, S);
    chip(k, f, W / 2, h * 0.36, W - 0.14, 0.05, 0, 0.024, white, S);
    if (w === "z+" || w === "z-") { const m = (s as number) === out; if (m) { bar(k, f, W * 0.78, 0.5, 1.1, 0.05, 0.012, STEEL, "plating", 5); wire(k, f, [W * 0.34, h * 0.4], [W * 0.6, h * 0.86], 0.016, rgb(0x2a2c2e), 0.012, "enamel"); chip(k, f, W * 0.34, h * 0.36, 0.09, 0.06, 0.02, 0.055, 0x2a2c2e, "enamel"); say(k, f, "CAB 1", W / 2, h - 0.085, 0.065, 0x33383c, { mid: true, d: 0.032 }); } }
    else { wire(k, f, [W * 0.5, h * 0.4], [W * 0.74, h * 0.84], 0.016, rgb(0x2a2c2e), 0.012, "enamel"); wire(k, f, [W * 0.62, h * 0.66], [W * 0.78, h * 0.94], 0.02, rgb(0x141516), 0.022, "rubber"); chip(k, f, W * 0.5, h * 0.36, 0.09, 0.06, 0.02, 0.055, 0x2a2c2e, "enamel"); }
  }
  // lamps on brackets under the roof and a mirror on an arm
  for (const s of [-1, 1]) { const p: V3 = [x + s * 0.5, y0 - 0.2, z + out * 0.62]; lump4(k, "enamel", p[0] - 0.09, p[0] + 0.09, p[1] - 0.06, p[1] + 0.07, p[2] - 0.06, p[2] + 0.05, 0x2a2c2e, { under: true }); quad(k, "lampWarm", facing(out > 0 ? "z+" : "z-", [p[0], p[1], p[2] + (out > 0 ? 0.05 : -0.06)]), -0.07, 0.07, -0.045, 0.055, 0.002, [1, 1, 1]); }
  hose(k, [[x + 0.7, y1 - 0.3, z + out * 0.8], [x + 0.95, y1 - 0.32, z + out * 0.95], [x + 0.95, y1 - 0.7, z + out * 0.95]], 0.014, 0x2a2c2e, "enamel", 5); lump4(k, "enamel", x + 0.85, x + 1.05, y1 - 0.85, y1 - 0.5, z + out * 0.95 - 0.03, z + out * 0.95 + 0.03, 0x2a2c2e, { under: true });
}
/** The frame that grips a box by its corners: sheaves for the ropes, flaps that guide it down and the pins that lock. */
export function gripper(k: Kit, y: number) {
  for (const e of [-1, 1] as const) {
    for (const x of [-1, 1]) { k.cyl("plating", x - 0.05, y + 0.4, e * 2.6, 0.19, 0.19, 0.1, 14, { roll: -Math.PI / 2, tint: 0x5a5e60 }); lump4(k, S, x - 0.09, x - 0.06, y + 0.24, y + 0.5, e * 2.6 - 0.1, e * 2.6 + 0.1, DIM); lump4(k, S, x + 0.06, x + 0.09, y + 0.24, y + 0.5, e * 2.6 - 0.1, e * 2.6 + 0.1, DIM); lump4(k, S, x - 0.12, x + 0.12, y + 0.14, y + 0.24, e * 2.6 - 0.14, e * 2.6 + 0.14, HAZARD, { under: true }); }
    const f = facing(e > 0 ? "z+" : "z-", [0, y - 0.02, e * 6.07]); stripes(k, f, -1.1, 1.1, 0.03, 0.27, 0.012, 0.12);
    for (const x of [-1, 1]) { const g = facing(x > 0 ? "x+" : "x-", [x * 1.22, y - 0.3, e * 5.95]); facets(k, paint(S, FRAME), sheet(g, [[-0.16, 0.5], [0.16, 0.5], [0.16, 0.02], [0.08, -0.14], [-0.08, -0.14], [-0.16, 0.02]], 0, 0.035), false); bolts(k, g, [[-0.09, 0.4], [0.09, 0.4]], 0.035, 0.02); }
  }
  for (const s of [1, -1] as const) { const f = facing(s > 0 ? "x+" : "x-", [s * 0.5, y, 0]); say(k, f, "40 T", 0, 0.08, 0.16, 0x1a1a1c, { mid: true, d: 0.004 }); for (const u of [-2.2, 2.2]) chip(k, f, u, 0.05, 0.5, 0.2, 0, 0.012, shade(HAZARD, 0.9), S); }
}
/** The half-height bin it was carrying: pressed sides in and out, castings, cross members below, and what's left of the fruit. `y` is its floor. */
export function load(k: Kit, y: number, tint: number) {
  const L = FT40 / 2, HW = CAN_W / 2, l = luck([0, y, 0], 23), dark = shade(tint, 0.6), rail = shade(tint, 0.78), y0 = y - 0.16;
  lump4(k, S, -HW, HW, y0, y - 0.03, -L, L, dark, { top: false }); flat(k, facing("down", [-HW, y0, -L]), 0, CAN_W, 0, L * 2, -0.1, 0x24262a, "rubber"); for (let z = -L + 0.3; z < L; z += 0.82) lump4(k, S, -HW + 0.06, HW - 0.06, y0, y0 + 0.1, z - 0.04, z + 0.04, rail, { top: false, under: true }); for (const e of [-1, 1]) lump4(k, S, e * (HW - 0.05) - 0.05, e * (HW - 0.05) + 0.05, y0 - 0.001, y0 + 0.05, -L, L, dark, { top: false, under: true });
  // boards, the odd one new
  const F = facing("up", [-HW + 0.1, y, L]); for (let i = 0; i < 9; i++) { const w = (CAN_W - 0.2) / 9; for (let j = 0; j < 4; j++) plank(k, F, i * w + 0.004, (i + 1) * w - 0.004, j * (L / 2) + 0.004, (j + 1) * (L / 2) - 0.004, 0, l.one(9) ? 0xd8b888 : shade(0x9a7a5c, l(0.78, 1.12)), l, true); } flat(k, F, 0, CAN_W - 0.2, 0, L * 2, -0.012, 0x1a1612, "wood");
  for (const e of [1, -1] as const) {
    const O = facing(e > 0 ? "x+" : "x-", [e * HW, y, e * L]), I = facing(e > 0 ? "x-" : "x+", [e * (HW - 0.1), y, -e * L]); ribs(k, { ...O, o: at(O, 0.15, -0.03, 0.012) }, L * 2 - 0.3, 1.03, 0.036, tint, l, { rust: 0.25, mud: 0.2 }); ribs(k, { ...I, o: at(I, 0.15, 0, 0) }, L * 2 - 0.3, 1.0, -0.03, shade(tint, 0.92), l, { rust: 0.2, mud: 0.4 });
    for (const u of [0.075, L * 2 - 0.075]) { chip(k, O, u, -0.14, 0.17, 1.22, -0.03, 0.03, rail, S); chip(k, O, u, -0.16, 0.178, 0.12, 0.02, 0.04, dark, S); chip(k, O, u, 0.99, 0.178, 0.12, 0.02, 0.04, dark, S); chip(k, I, u, 0, 0.15, 1.02, -0.07, 0.032, rail, S, 0.004); }
    lump4(k, S, e * (HW - 0.05) - 0.085, e * (HW - 0.05) + 0.085, y + 1, y + 1.1, -L, L, rail, { under: true });
    // where the end gates came off: empty hinges
    for (const s of [1, -1] as const) { const f = facing(s > 0 ? "z+" : "z-", [e * (HW - 0.05), y, s * L]); flat(k, f, -0.05 - (s === e ? 0.045 : 0), 0.05 + (s === e ? 0 : 0.045), -0.03, 1.01, 0.004, rail); flat(k, { ...f, n: [-f.n[0], 0, -f.n[2]], u: [-f.u[0], 0, -f.u[2]] }, -0.05 - (s === e ? 0 : 0.045), 0.05 + (s === e ? 0.045 : 0), -0.03, 1.01, 0.002, rail); for (const v of [0.16, 0.72]) k.cyl("plating", ...at(f, 0, v, 0.03), 0.028, 0.028, 0.12, 6, { tint: 0x8a8f8c }); }
    say(k, O, "FRUIT, MOSTLY", L, 0.36, 0.34, CREAM, { mid: true, d: 0.016 });
  }
  // one crate of bananas dropped on its corner, one that wasn't
  const box = (x: number, z: number, burst: boolean) => { const w = 0.27, d = 0.2, c = 0xc89a64; for (const [a, b, p, q] of [[x - w, x - w + 0.012, z - d, z + d], [x + w - 0.012, x + w, z - d, z + d], [x - w, x + w, z - d, z - d + 0.012], [x - w, x + w, z + d - 0.012, z + d]] as const) lump4(k, "paint", a, b, y + 0.004, y + 0.24, p, q, c); flat(k, facing("up", [x - w, y + 0.12, z + d]), 0, w * 2, 0, d * 2, 0, 0x6a4a2c, "paint"); for (const s of [1, -1] as const) { const f = facing(s > 0 ? "z+" : "z-", [x, y, z + s * d]); flat(k, f, -w + 0.02, w - 0.02, 0.05, 0.17, 0.002, 0x2f6a44, "paint"); say(k, f, "BANANAS", 0, 0.08, 0.06, 0xf0d050, { mid: true, d: 0.0035, s: "paint" }); } for (let i = 0; i < 4; i++) fruit(k, "banana", [x - 0.15 + (i % 2) * 0.28, y + 0.17, z - 0.07 + Math.floor(i / 2) * 0.14], l, { ripe: l(0.45, 0.7), yaw: l(0, 6) }); if (burst) { k.poly("paint", [[x - w, y + 0.23, z + d], [x + w, y + 0.23, z + d], [x + w - 0.03, y + 0.1, z + d + 0.17], [x - w + 0.03, y + 0.1, z + d + 0.17]].reverse() as V3[], [0, 0.8, 0.6], [[0, 0], [1, 0], [1, 1], [0, 1]], c, false, false); for (const [a, b] of [[-0.34, 0.42], [0.1, 0.5], [0.42, 0.3], [-0.05, 0.86]] as const) fruit(k, "banana", [x + a, y + 0.03, z + b], l, { ripe: l(0.5, 1), yaw: l(0, 6), whole: true }); } };
  box(0.72, 1.9, true); box(-0.74, -2.2, false); box(-0.78, -2.72, false);
}
