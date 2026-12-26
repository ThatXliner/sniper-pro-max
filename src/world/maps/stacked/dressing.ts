import type { Kit } from "../../kit";
import { DRINK_PARTS, DRINK_SHEET, MARKS, MARK_SHEET, type DrinkCell, type MarkId } from "../../marks";
import { rod, shade } from "../../steelwork";
import { against, bottle, BOTTLE_IDS, can, CAN_IDS, moved, spirit, standing } from "../../parts/drinks";
import { on, spot, step, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { lathe, luck, near, type Luck } from "../../parts/hand";
import { mark, strip } from "../../parts/wear";
import { runOf } from "../../parts/ways";

/*
 * What people put on their walls and shelves. It's all looked at and never touched, so call it from inside `seen`.
 * The pictures are bits of the sheets that the map's murals and drinks already come from.
 */

/** Pieces of the town's own paintings that make a picture by themselves. */
export const ART = {
  cat: [150, 100, 740, 560], street: [660, 60, 860, 290], nap: [0, 0, 2048, 700], octopus: [90, 760, 860, 740], cup: [140, 1550, 220, 250], clock: [392, 1836, 170, 172], fish: [610, 1786, 290, 210], sock: [220, 1820, 150, 204], cone: [770, 850, 170, 340],
  soup: [1040, 730, 720, 310], bowl: [1740, 740, 300, 350], menu: [1024, 720, 1024, 664], chicken: [1254, 1392, 660, 640], face: [1620, 1392, 300, 300],
} as const satisfies Record<string, DrinkCell>;
export type Print = keyof typeof ART | keyof typeof DRINK_PARTS;
const cellOf = (id: Print): [DrinkCell, "murals" | "drinks", number] => (id in ART ? [ART[id as keyof typeof ART], "murals", 2048] : [DRINK_PARTS[id as keyof typeof DRINK_PARTS], "drinks", DRINK_SHEET]);
export const tall = (id: Print, w: number) => { const [c] = cellOf(id); return (w * c[3]) / c[2]; };
/** A picture on a wall, its middle at `u`, `y`. 2 triangles. `glow` is over 1 for one with a light in it. */
export function print(f: Face, id: Print, u: number, y: number, w: number, o: { h?: number; out?: number; glow?: number; tilt?: number; tint?: number } = {}) {
  const { k } = f, [[cx, cy, cw, ch], s, S] = cellOf(id), h = o.h ?? tall(id, w), yaw = yawOf(f.side), right = f.side === "z+" || f.side === "x-", back = k.mirrored, [c, d] = [Math.cos(o.tilt ?? 0), Math.sin(o.tilt ?? 0)], e = 1.5;
  const at: V2[] = right ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[1, -1], [-1, -1], [-1, 1], [1, 1]], P = at.map(([a, b]) => { const x = (a * w) / 2, v = (b * h) / 2; return spot(f, u + x * c - v * d, y + x * d + v * c, o.out ?? 0.006); });
  const uv = at.map(([a, b]): V2 => { const t = (a + 1) / 2, q = right === back ? 1 - t : t; return [(cx + e + (cw - 2 * e) * q) / S, 1 - (cy + ch - e - (ch - 2 * e) * ((b + 1) / 2)) / S]; });
  k.poly(s, P, [Math.sin(yaw), 0, Math.cos(yaw)], uv, o.tint ?? 0xffffff, false, false); const fade = (k.batches.get(s)!.fade ??= []); for (let i = 0; i < 4; i++) fade.push(id in ART ? 1 : o.glow ?? 1);
}
/** The same behind a frame, hung not quite straight. */
export function framed(f: Face, id: Print, u: number, y: number, w: number, tint = 0x9a6a44, h = tall(id, w)) {
  const l = luck(spot(f, u, y, 0), 61), t = l(-0.025, 0.025), b = 0.05, deep = 0.03; on(f, "wood", u, y - h / 2 - b, deep / 2, w + b * 2, h + b * 2, deep, { tint }); on(f, "paint", u, y - h / 2 - 0.012, deep / 2 + 0.003, w + 0.024, h + 0.024, deep, { tint: 0xf4ece0 }); print(f, id, u, y, w, { h, out: deep + 0.007, tilt: t });
}
/** A bill pasted up, gone yellow, with tape at the top. */
export const bill = (f: Face, id: Print, u: number, y: number, w: number) => { const l = luck(spot(f, u, y, 0), 62), h = tall(id, w), t = l(-0.05, 0.05); print(f, id, u, y, w, { tilt: t, tint: near(l, 0xf0e4cc, 0.05) }); for (const e of [-1, 1]) on(f, "paint", u + e * w * 0.44, y + h / 2 - 0.035, 0.006, 0.05, 0.06, 0.006, { tint: 0xd8ccaa }); };

/** Something flat on the floor, off the same sheet as the dirt on the walls: oil, sawdust, soot. */
export function spill(g: Kit, id: MarkId, p: V3, w: number, tint: number, strength = 0.8, yaw = 0) {
  const [x, y, cw, ch] = MARKS[id], h = (w * ch) / cw, [c, s] = [Math.cos(yaw), Math.sin(yaw)], at: V2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; g.poly("wear", at.map(([a, b]): V3 => { const u = (a * w) / 2, v = (b * h) / 2; return [p[0] + u * c + v * s, p[1] + 0.006, p[2] - u * s + v * c]; }), [0, 1, 0], at.map(([a, b]): V2 => [(x + 2 + ((cw - 4) * (a + 1)) / 2) / MARK_SHEET, 1 - (y + 2 + ((ch - 4) * (b + 1)) / 2) / MARK_SHEET]), tint, false, false); const f = (g.batches.get("wear")!.fade ??= []); for (let i = 0; i < 4; i++) f.push(strength);
}
/** Light switch or socket, with the pipe its wire comes down in, since nobody wants to cut into the wall. */
export function plug(f: Face, u: number, y: number, top: number, socket = false) { on(f, "paint", u, y - 0.06, 0.012, 0.08, 0.12, 0.024, { tint: 0xf4f0e4 }); if (socket) for (const e of [-1, 1]) on(f, "rubber", u + e * 0.016, y - 0.008, 0.025, 0.01, 0.014, 0.004); else on(f, "paint", u, y - 0.02, 0.03, 0.03, 0.045, 0.012, { tint: 0xd8d0bc }); on(f, "paint", u, y + 0.06, 0.009, 0.02, top - y - 0.06, 0.018, { tint: 0xe4dccc }); mark(f, "blotch", u, y, { wide: 0.34, tint: 0x40352a, strength: 0.28, out: 0.003 }); }
/** Boots along the foot of a wall, and where a chair rubs or a hand goes. Few and low, because it's indoors. */
export function lived(f: Face, a: number, b: number, y: number) { const l = luck(spot(f, a, y, 0), 63); strip(f, "grime", a, b, y + 0.13, l(0.25, 0.4), { tint: 0x40352a, strength: l(0.45, 0.7), slide: l(0, 9), out: 0.004 }); }

const wood = (l: Luck) => near(l, 0xb08058, 0.1);
/** A plank on two brackets. `y` is its top. */
export function plank(f: Face, u: number, y: number, w: number, deep = 0.22) { const l = luck(spot(f, u, y, 0), 64); on(f, "woodLight", u, y - 0.03, deep / 2, w, 0.03, deep, { tint: wood(l) }); for (const e of [-1, 1]) { const a = u + e * w * 0.36; rod(f.k, spot(f, a, y - 0.2, 0.01), spot(f, a, y - 0.03, deep - 0.04), 0.009, 0x3a3e44, "shipPaint", 4); } }
/** Whatever is sold in tins, bottles and boxes, along a shelf from one end to the other, faces out and never quite in line. */
export function goods(f: Face, u: number, y: number, w: number, deep: number, high = 0.4, salt = 0) {
  const l = luck(spot(f, u, y, 0), 65 + salt), s = against(f, u); let x = -w / 2 + 0.05; while (x < w / 2 - 0.05) {
    const what = l(), left = w / 2 - 0.03 - x, n = l.pick([2, 3, 3]); if (what < 0.28) { const id = l.pick(CAN_IDS); for (let i = 0; i < n && x < w / 2 - 0.05; i++, x += 0.075) can(moved(s, [x + 0.02, y, deep + l(-0.015, 0.015)]), id, { seg: 7, show: 1.35, stood: true, turn: l(-0.4, 0.4) }); x += 0.03; }
    else if (what < 0.44) { const id = l.pick(BOTTLE_IDS); for (let i = 0; i < n && x < w / 2 - 0.05; i++, x += 0.075) bottle(moved(s, [x + 0.02, y, deep + l(-0.015, 0.015)]), id, { seg: 7, show: 1.35, turn: l(-0.4, 0.4) }); x += 0.03; }
    else if (what < 0.92 && left > 0.2) { const [id, bw, tint] = l.pick([["bowl", 0.17, 0xd8d0ec], ["face", 0.18, 0x9cc4f0], ["cat", 0.2, 0xf4d078], ["fish", 0.2, 0xa8dcd0], ["cup", 0.16, 0xa8dcd0]] as const), h = Math.min(high - 0.04, tall(id, bw) * l(1, 1.25)), r = (s.put([1, 0, 0])[f.side[0] === "x" ? 2 : 0]! - s.put([0, 0, 0])[f.side[0] === "x" ? 2 : 0]!); for (let i = 0; i < 2 && x + bw < w / 2; i++, x += bw + 0.012) { const c = u + (x + bw / 2) * r; on(f, "paint", c, y, deep - 0.05, bw, h, 0.14, { tint }); print(f, id, c, y + h / 2, bw - 0.012, { h: h - 0.012, out: deep + 0.022 }); } x += 0.03; }
    else x += l(0.08, 0.2);
  }
}
/** Pegs by a door, with somebody's things on them. */
export function pegs(f: Face, u: number, y: number, tints: readonly number[]) {
  const l = luck(spot(f, u, y, 0), 66), w = tints.length * 0.24; on(f, "wood", u, y - 0.04, 0.012, w, 0.08, 0.024, { tint: wood(l) });
  tints.forEach((t, i) => { const a = u + (i - (tints.length - 1) / 2) * 0.24, d = l(0.55, 0.9), g = l(0.09, 0.12); rod(f.k, spot(f, a, y, 0.02), spot(f, a, y + 0.03, 0.08), 0.01, 0x3a3e44, "shipPaint", 4); if (!t) return; for (const [x0, x1, o0, o1] of [[-g, -0.02, 0.03, 0.09], [-0.02, 0.05, 0.09, 0.075], [0.05, g, 0.075, 0.03]] as const) f.k.poly("cloth", [spot(f, a + x0 * 1.3, y - d, o0 + 0.02), spot(f, a + x1 * 1.3, y - d + l(-0.02, 0.02), o1 + 0.02), spot(f, a + x1 * 0.4, y + 0.02, 0.07), spot(f, a + x0 * 0.4, y + 0.02, 0.05)], faceOf(f, x0 < -0.03 ? -0.5 : x0 > 0 ? 0.5 : 0), [[x0, 0], [x1, 0], [x1, d], [x0, d]], x0 === -0.02 ? shade(t, 1.06) : t, false, false); });
}
const faceOf = (f: Face, lean = 0): V3 => { const [x, z] = step(f.side), L = Math.hypot(1, lean); return f.side[0] === "x" ? [x / L, 0, lean / L] : [lean / L, 0, z / L]; };
/** A clock that stopped. */
export function clock(f: Face, u: number, y: number, r = 0.17, rim = 0xc83a30) { const yaw = yawOf(f.side); lathe(f.k, "paint", spot(f, u, y, 0), [[r, 0], [r, 0.04], [r * 0.86, 0.045]], { seg: 14, yaw, pitch: Math.PI / 2, tint: rim, from: 0 }); print(f, "clock", u, y - 0.012, r * 1.5, { out: 0.042 }); }
/** The cupboard everybody has under the stairs, with a door made of whatever was left. */
export function cupboard(f: Face, u: number, y: number, tint: number) {
  const l = luck(spot(f, u, y, 0), 67); on(f, "wood", u, y, 0.012, 0.86, 1.72, 0.024, { tint: shade(tint, 0.7) }); for (let i = 0; i < 4; i++) on(f, "wood", u - 0.29 + i * 0.193, y + 0.04, 0.022, 0.186, 1.62, 0.026, { tint: near(l, tint, 0.09) }); for (const h of [0.3, 1.32]) { on(f, "wood", u, y + h, 0.045, 0.74, 0.1, 0.022, { tint: shade(tint, 0.85) }); on(f, "enamel", u - 0.3, y + h + 0.02, 0.06, 0.2, 0.05, 0.01, { tint: 0x2b3036 }); } on(f, "enamel", u + 0.31, y + 0.86, 0.05, 0.03, 0.14, 0.04, { tint: 0x2b3036 }); mark(f, "blotch", u + 0.28, y + 0.92, { wide: 0.4, tint: 0x2c241c, strength: 0.5, out: 0.037 });
}
/** Leaning in a corner, where it has always been. */
export function broom(f: Face, u: number, y: number, tint = 0x3a8ac8) { rod(f.k, spot(f, u, y + 0.16, 0.24), spot(f, u + 0.1, y + 1.45, 0.02), 0.013, 0xd8b080, "wood", 5); on(f, "paint", u, y + 0.11, 0.24, 0.3, 0.05, 0.06, { tint }); on(f, "cloth", u, y, 0.24, 0.28, 0.12, 0.09, { tint: 0xd8b868 }); }
/** Tools on a board, each inside its painted outline, and one outline with nothing in it. */
export function tools(f: Face, u: number, y: number, board = 0xe8dcc0) {
  const l = luck(spot(f, u, y, 0), 68), { k } = f, W = 1.5, H = 0.78, steel = 0xb8bec4, grip = [0xc83a30, 0xe8b030, 0x2f6f80, 0x9a6a44] as const, at = (a: number, b: number, o = 0.035) => spot(f, u + a, y + b, o); on(f, "paint", u, y, 0.01, W, H, 0.02, { tint: board }); for (const e of [-1, 1]) on(f, "wood", u + e * W / 2, y - 0.02, 0.014, 0.04, H + 0.04, 0.028, { tint: 0x8a6448 });
  const bar = (a: V2, b: V2, r: number, tint: number, s: "paint" | "wood" | "zinc" = "paint") => rod(k, at(...a), at(...b), r, tint, s, 5), flat = (pts: V2[], tint: number, o: number) => { const P = pts.map(([a, b]) => at(a, b, o)), right = f.side === "z+" || f.side === "x-"; k.poly("paint", right ? P : P.reverse(), faceOf(f), right ? pts : [...pts].reverse(), tint, false, false); };
  // spanners by size, pliers, a hammer, screwdrivers and a saw
  for (let i = 0; i < 5; i++) { const x = -0.66 + i * 0.085, h = 0.34 - i * 0.04; if (i === 3) { flat([[x - 0.02, 0.66 - h], [x + 0.02, 0.66 - h], [x + 0.02, 0.66], [x - 0.02, 0.66]], shade(board, 0.55), 0.022); continue; } bar([x, 0.66 - h], [x, 0.66], 0.01, steel); for (const q of [0.66, 0.66 - h]) on(f, "paint", u + x, y + q - 0.02, 0.035, 0.05, 0.04, 0.014, { tint: steel }); }
  bar([-0.13, 0.3], [-0.13, 0.62], 0.014, 0xa87848, "wood"); on(f, "paint", u - 0.13, y + 0.62, 0.05, 0.15, 0.05, 0.045, { tint: 0x4a5056 }); for (let i = 0; i < 4; i++) { const x = 0.02 + i * 0.07, h = l(0.1, 0.16); bar([x, 0.62], [x, 0.52], 0.016, grip[i]!); bar([x, 0.52], [x, 0.52 - h], 0.005, steel); }
  flat([[0.24, 0.2], [0.66, 0.28], [0.66, 0.36], [0.24, 0.34]], 0xc8ccd0, 0.03); on(f, "wood", u + 0.24, y + 0.17, 0.035, 0.1, 0.19, 0.03, { tint: 0xa8683c }); for (const e of [-1, 1]) bar([0.5 + e * 0.03, 0.66], [0.5 - e * 0.02, 0.5], 0.011, grip[0]); lathe(k, "rubber", at(-0.45, 0.14, 0.03), [[0.1, 0], [0.12, 0.02], [0.1, 0.04]], { seg: 10, yaw: yawOf(f.side), pitch: Math.PI / 2, tint: 0xe8b030 });
}
/** A diamond of cloth on two sticks with its tail hanging. */
export function kite(f: Face, u: number, y: number, r: number, a: number, b: number) {
  const right = f.side === "z+" || f.side === "x-" ? 1 : -1, { k } = f, P = (x: number, h: number, o: number) => spot(f, u + x * right, y + h, o), n = faceOf(f), w = r * 0.78; for (const [x, h, t] of [[w, r, a], [w, -r, b], [-w, -r, a], [-w, r, b]] as const) { const q: V3[] = [P(0, 0, 0.05), P(x, 0, 0.03), P(0, h, 0.03)]; k.poly("cloth", x * h > 0 ? q : [q[0]!, q[2]!, q[1]!], n, [[0, 0], [w, 0], [0, r]], t, false, false); }
  rod(k, P(0, -r, 0.056), P(0, r, 0.056), 0.006, 0xc89860, "wood", 4); rod(k, P(-w, 0, 0.056), P(w, 0, 0.056), 0.006, 0xc89860, "wood", 4); let p = P(0, -r, 0.03); for (let i = 0; i < 4; i++) { const q = P(Math.sin(i * 1.7 + u) * 0.09, -r - 0.16 * (i + 1), 0.03); rod(k, p, q, 0.003, 0xf4ece0, "cloth", 3); on(f, "cloth", f.side[0] === "x" ? q[2] : q[0], q[1] - 0.02, 0.03, 0.11, 0.05, 0.01, { tint: i % 2 ? a : b }); p = q; }
}
/** Pots on whatever is hot: a flat bottom, a belly and a lid. */
export function pot(g: Kit, p: V3, r: number, tint: number) { lathe(g, "paint", p, [[r * 0.8, 0], [r, r * 0.35], [r, r * 1.1], [r * 1.06, r * 1.15], [0, r * 1.4]], { seg: 10, tint }); lathe(g, "rubber", [p[0], p[1] + r * 1.36, p[2]], [[0.018, 0], [0.024, 0.03], [0, 0.04]], { seg: 6 }); }
/** What's left on a table: `n` things round its middle. */
export function table(g: Kit, p: V3, n: number) { const l = luck(p, 69); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + l(-0.4, 0.4), r = l(0.22, 0.38), s = standing(g, [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r], l(0, 6)); if (l.one(3)) spirit(s, l); else if (l.one(2)) bottle(s, l.pick(BOTTLE_IDS), { seg: 8 }); else can(s, l.pick(CAN_IDS), { seg: 8, crushed: l.one(4) }); } }
/** Yellow and black along an edge people hit their shins on. */
export function hazard(f: Face, a: number, b: number, y: number, h: number, o = 0.008, tint = 0xe8b830) {
  const n = Math.max(2, Math.round((b - a) / (h * 1.1))), w = (b - a) / n, right = f.side === "z+" || f.side === "x-"; on(f, "paint", (a + b) / 2, y, o / 2, b - a, h, o, { tint }); for (let i = 0; i < n; i++) { const x = a + w * i, q: V2[] = [[x, y], [x + w * 0.5, y], [x + w, y + h], [x + w * 0.5, y + h]], P = q.map(([u, v]) => spot(f, u, v, o + 0.003)); f.k.poly("paint", right ? P : P.reverse(), faceOf(f), right ? q : [...q].reverse(), 0x2b3036, false, false); }
}
/** A wheel in a wall of pulleys: rim with a groove for the rope, spokes, hub and the bolts round it. Lies flat. */
export function bullwheel(g: Kit, p: V3, r: number, tint: number) {
  const dark = shade(tint, 0.6); lathe(g, "paint", p, [[r - 0.2, -0.02], [r, -0.02], [r, 0.05], [r - 0.09, 0.09], [r - 0.09, 0.15], [r, 0.19], [r, 0.26], [r - 0.2, 0.26], [r - 0.2, -0.02]], { seg: 28, tint: (u, j) => { const v = j > 1 && j < 5 ? 0.16 : 0.86 + 0.14 * Math.sin(u * 44); return [((tint >> 16) & 255) / 255 * v, ((tint >> 8) & 255) / 255 * v * 0.6, (tint & 255) / 255 * v * 0.5]; } });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a); g.box("paint", p[0] + c * (r - 0.2) * 0.5, p[1] + 0.06, p[2] + s * (r - 0.2) * 0.5, r - 0.2, 0.1, 0.16, { yaw: -a, solid: false, bevel: 0, tint: i ? tint : near(luck(p, i), tint, 0.2) }); for (const q of [0.32]) g.cyl("paint", p[0] + c * q, p[1] + 0.2, p[2] + s * q, 0.035, 0.035, 0.05, 6, { solid: false, tint: 0xb8bec4 }); }
  lathe(g, "paint", p, [[0.42, 0], [0.42, 0.2], [0.22, 0.24], [0.2, 0.38], [0, 0.42]], { seg: 14, tint: dark });
}
/** A pipe up the wall beside a flight of steps, on brackets, worn bright where hands go, over a strip of paint that climbs with it. */
export function handrail(f: Face, x: number, y: number, tint: number) {
  const run = runOf(3), P = (t: number, h: number, o: number) => spot(f, x + run * t, y + 3 * t + h, o), n = 6; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; rod(f.k, P(a, 0.95, 0.075), P(b, 0.95, 0.075), 0.021, i % 5 === 2 ? 0xb8bec0 : 0x3f5d60, "enamel", 6); rod(f.k, P(a + 0.08, 0.86, 0.008), P(a + 0.08, 0.95, 0.075), 0.009, 0x2b3036, "shipPaint", 4); }
  const n2 = faceOf(f); for (const [lo, hi, t] of [[0.36, 0.5, tint], [0.54, 0.58, 0xf4ece0]] as const) f.k.poly("limewash", [P(0, lo, 0.009), P(1, lo, 0.009), P(1, hi, 0.009), P(0, hi, 0.009)], n2, [[0, 0], [run, 0], [run, 0.2], [0, 0.2]], t, false, false);
}
/** What people waiting for a cable car have put down, about as big as the bench it stands in for. */
export function luggage(g: Kit, [x, y, z]: V3) {
  const l = luck([x, y, z], 72); for (const [dz, h0, long, high, deep, tint] of [[-0.55, 0, 0.62, 0.42, 0.4, 0x8a5a3c], [-0.58, 0.42, 0.5, 0.2, 0.36, 0x3f6a78], [0.02, 0, 0.46, 0.34, 0.36, 0xc8a050], [0.56, 0, 0.56, 0.5, 0.42, 0xa84838]] as const) { const o = { yaw: l(-0.1, 0.1), solid: false }; g.box("paint", x, y + h0, z + dz, deep, high, long, { ...o, bevel: 0.03, tint }); for (const e of [-0.3, 0.3]) g.box("wood", x, y + h0, z + dz + e * long, deep + 0.012, high + 0.006, 0.035, { ...o, bevel: 0, tint: shade(tint, 0.55) }); g.box("paint", x - deep / 2 - 0.015, y + h0 + high * 0.7, z + dz, 0.03, 0.03, 0.13, { ...o, bevel: 0, tint: 0x2b3036 }); }
  print({ k: g, side: "x-", at: x - 0.21 }, "stickerA", z + 0.48, y + 0.2, 0.18, { out: 0.02, tilt: 0.2 });
}
/** What you see through the bar's window: bottles against a tiled wall, under a light. */
export function hatch(f: Face, u: number, y: number) {
  on(f, "whiteTile", u, y, 0.02, 1.08, 0.88, 0.006, { tint: 0xf0c890 }); on(f, "woodLight", u, y - 0.02, 0.17, 1.24, 0.04, 0.34, { tint: 0xd0a070 }); on(f, "woodLight", u, y + 0.44, 0.05, 1.06, 0.025, 0.09, { tint: 0xb08058 }); const s = against(f, u), l = luck(spot(f, u, y, 0), 73); for (let i = 0; i < 11; i++) if (!l.one(7)) spirit(moved(s, [-0.46 + i * 0.092, y + 0.465, 0.055]), l, l(0.2, 0.28), 0.034, { lit: [1.3, 1.7], show: 1.35 }); for (let i = 0; i < 6; i++) if (!l.one(4)) bottle(moved(s, [-0.42 + i * 0.09, y + 0.02, 0.07]), BOTTLE_IDS[i % 3]!, { seg: 7, show: 1.35, lit: [1.2, 1.4] }); can(moved(s, [0.36, y + 0.02, 0.25]), "beige", { seg: 8 }); print(f, "pricesB", u, y + 0.84, 1.06, { out: 0.03, h: 0.07, glow: 1.2 });
}
