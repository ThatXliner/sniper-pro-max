import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { blend, lathe, luck, near } from "../../parts/hand";
import { button, machine, shifts, slides } from "../../parts/machine";
import { duck, write } from "../../parts/odds";
import { bag, lone, sizeOf, type Sort } from "./luggage";
import { band, block, disc, inner, ribbon, sheet, shell, spotAt, wheel, type Spot } from "./shape";

/*
 * What moves the luggage about: belts, air cargo tins, tugs and their trolleys, and the wheels under all of it. All of it is drawn round solid boxes that were there before.
 */
const PI = Math.PI, BLACK = 0x1e2024, STEEL = 0xaab2b6, YELLOW = 0xe8b830;
/** A plain rectangle on a wall that faces z, by its lower left corner. */
const card = (s: Spot, x: number, y: number, z: number, w: number, h: number, tint: number) => sheet(s, "paint", [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], tint);
/** Slanted black stripes on a yellow edge. */
export function hazard(s: Spot, x: number, y: number, z: number, w: number, h: number, step = 0.16, upright = false) {
  card(s, x, y, z, w, h, YELLOW); const n = Math.max(1, Math.round((upright ? h : w) / step)), q = (upright ? h : w) / n;
  for (let i = 0; i < n; i++) sheet(s, "paint", upright ? [[x, y + i * q, z + 0.002], [x + w, y + (i + 0.35) * q, z + 0.002], [x + w, y + (i + 0.85) * q, z + 0.002], [x, y + (i + 0.5) * q, z + 0.002]] : [[x + i * q, y, z + 0.002], [x + (i + 0.5) * q, y, z + 0.002], [x + (i + 0.85) * q, y + h, z + 0.002], [x + (i + 0.35) * q, y + h, z + 0.002]], BLACK);
}
/** A small wheel for a trolley. 40 triangles. */
function castor(g: Kit, at: V3, r: number, w: number, out: 1 | -1, rim: number, seg = 10) { lathe(g, "paint", at, [[r, 0], [r, w], [r * 0.4, w]], { seg, roll: -out * (PI / 2), tint: 0x2c2b2b }); const s = spotAt(g, at, out * (PI / 2)); disc(s, "paint", [0, 0, w + 0.002], r * 0.56, rim, 8); disc(s, "paint", [0, 0, w + 0.004], r * 0.2, 0x3a3e42, 5); }

/** A belt in its trough, with whatever is going round on it. */
export function trough(g: Kit, [x0, x1, z0, z1]: readonly [number, number, number, number], y: number, high: number, o: { bags?: number; ends?: string } = {}) {
  const X = x1 - x0 > z1 - z0, long = X ? x1 - x0 : z1 - z0, wide = X ? z1 - z0 : x1 - x0, s = spotAt(g, [(x0 + x1) / 2, y, (z0 + z1) / 2], X ? 0 : -PI / 2), l = luck([x0, y, z0], 5), H = wide / 2, tint = near(l, STEEL, 0.05);
  block(s, "paint", 0, 0, 0, long - 0.1, 0.1, wide - 0.14, BLACK, { bare: "tu" }); block(s, "paint", 0, 0.09, 0, long, high - 0.09, wide, tint, { bare: "tu", low: 0.7 });
  // the steel lip, then the belt a hair under your feet
  const top = high + 0.004, lip = 0.12, T = blend(tint, 0xffffff, 0.15); for (const [a, b, c, d] of [[-long / 2, long / 2, H - lip, H], [-long / 2, long / 2, -H, lip - H], [-long / 2, lip - long / 2, lip - H, H - lip], [long / 2 - lip, long / 2, lip - H, H - lip]] as const) sheet(s, "paint", [[a, top, d], [b, top, d], [b, top, c], [a, top, c]], T);
  const a = long / 2 - lip, h = H - lip, up = high + 0.012; sheet(s, "rubber", [[-a, up, h], [a, up, h], [a, up, -h], [-a, up, -h]], 0x5a5e62); const n = Math.round((2 * a) / 0.34), pitch = (2 * a) / n, slats = () => { for (let i = 0; i < n; i++) { const u = -a + i * pitch; sheet(s, "paint", [[u, up + 0.002, h], [u + 0.022, up + 0.002, h], [u + 0.022, up + 0.002, -h], [u, up + 0.002, -h]], 0x17181a); } }, buttons: (() => void)[] = [];
  // both long sides: a rubber rail that takes the knocks, the joins between panels, and a red button nobody may press. Shooting it is another matter
  for (const f of [0, 1]) { const q = inner(s, [0, 0, 0], f * PI); block(q, "paint", 0, high - 0.17, H + 0.012, long, 0.07, 0.03, BLACK, { bare: "bu" }); const m = Math.max(1, Math.round(long / 1.6)); for (let i = 1; i < m; i++) card(q, -long / 2 + (i / m) * long - 0.006, 0.1, H + 0.002, 0.012, high - 0.28, 0x33383c); for (let i = 0; i < m; i++) if (l.one(5)) { const u = -long / 2 + ((i + 0.5) / m) * long; if (high > 0.7 || l.one(2)) { block(q, "paint", u, high - 0.36, H + 0.02, 0.12, 0.13, 0.05, YELLOW, { bare: "bu" }); buttons.push(() => disc(q, "paint", [u, high - 0.295, H + 0.052], 0.038, 0xc02a20, 8)); } else for (let j = 0; j < 4; j++) card(q, u - 0.2, 0.15 + j * 0.035, H + 0.002, 0.4, 0.014, 0x22262a); } }
  const space = Math.floor(long / 1.5), bags: { u: number; draw: () => void }[] = []; for (let i = 0; i < space; i++) if (l() < (o.bags ?? 0.7)) { const u = (i + l(0.25, 0.75)) * 1.5, yaw = (X ? PI / 2 : 0) + l(-0.35, 0.35); bags.push({ u, draw: () => lone(g, X ? [x0 + u, y + up, (z0 + z1) / 2] : [(x0 + x1) / 2, y + up, z0 + u], yaw, i) }); }
  if (!buttons.length) { slats(); for (const b of bags) b.draw(); return; }
  // it moves on three slats and takes the bags along, as far as the end or the next one lets them
  const along: V3 = X ? [1, 0, 0] : [0, 0, 1]; let room = long - 0.45; const ride = bags.reverse().map(({ u, draw }) => { const far = Math.max(0, Math.min(3 * pitch, room - u)); room = u + far - 0.75; return shifts(along, far, draw); });
  machine(g, 3, [button(X ? [0, 0, 1] : [1, 0, 0], () => { for (const b of buttons) b(); }, 0), slides(along, pitch, 3, slats), ...ride], { once: true });
}
/** The island in the middle of the reclaim, `w` by `h` by `d`: steel panels, and a mouth with rubber strips at each end of both sides where the bags come out. */
export function island(g: Kit, [x, y, z]: V3, [w, h, d]: V3) {
  const l = luck([x, y, z]); for (const [long, deep, yaw] of [[d, w, PI / 2], [d, w, -PI / 2], [w, d, 0], [w, d, PI]] as const) {
    const s = spotAt(g, [x, y, z], yaw), Z = deep / 2, flank = long === d; block(s, "paint", 0, 0, 0, long, h, deep, 0x8f999f, { bare: "tublr", low: 0.7 }); block(s, "paint", 0, h - 0.07, Z + 0.01, long + 0.04, 0.07, 0.05, 0x59626a, { bare: "bu" });
    const n = Math.round(long / 1.3); for (let i = 1; i < n; i++) card(s, -long / 2 + (i / n) * long - 0.007, 0.02, Z + 0.002, 0.014, h - 0.1, 0x3a4248); if (!flank) continue;
    for (const e of [-1, 1]) { const c = e * (long / 2 - 1), W = 1.3; card(s, c - W / 2, 0.52, Z + 0.004, W, 0.72, 0x0c0d0f); for (let i = 0; i < 9; i++) { const u = c - W / 2 + (i / 9) * W, k = l(-0.02, 0.05); sheet(s, "paint", [[u + 0.008 + k * 0.3, 0.54, Z + 0.05 + k], [u + W / 9 - 0.006 + k * 0.3, 0.54, Z + 0.05 + k], [u + W / 9 - 0.004, 1.22, Z + 0.012], [u + 0.004, 1.22, Z + 0.012]], [0x26282c, 0x26282c, 0x16181a, 0x16181a], { both: true }); } block(s, "paint", c, 1.22, Z + 0.03, W + 0.1, 0.07, 0.06, 0x59626a, { bare: "b" }); for (const q of [-1, 1]) block(s, "paint", c + q * (W / 2 + 0.025), 0.5, Z + 0.015, 0.05, 0.74, 0.03, 0x59626a, { bare: "bu" }); }
  }
  const s = spotAt(g, [x, y, z]); sheet(s, "paint", [[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]], 0x7c868c); for (let i = 1; i < 6; i++) { const u = -d / 2 + (i / 6) * d; sheet(s, "paint", [[-w / 2, h + 0.002, u + 0.008], [w / 2, h + 0.002, u + 0.008], [w / 2, h + 0.002, u - 0.008], [-w / 2, h + 0.002, u - 0.008]], 0x3a4248); } duck(g, [x + l(-0.6, 0.6), y + h, z + l(-2, 2)], l(0, 6), 2.2);
}
/** Luggage trolleys pushed into each other, their handles in a row. `long` runs along z. */
export function rack(g: Kit, [x, y, z]: V3, long: number, tint: number) {
  const l = luck([x, y, z]), n = 6, METAL = 0xb0b8bc, flip = l.one(2) ? PI : 0; for (let i = 0; i < n; i++) {
    const s = spotAt(g, [x + l(-0.015, 0.015), y, z + ((i + 0.5) / n - 0.5) * (long - 0.5) * (flip ? -1 : 1)], flip + l(-0.02, 0.02)); for (const e of [-1, 1]) { ribbon(s, "paint", [[e * 0.27, 0.2, 0.42], [e * 0.29, 0.2, -0.24], [e * 0.3, 1.0, -0.36]], [1, 0, 0], 0.035, METAL); ribbon(s, "paint", [[e * 0.27, 0.2, 0.42], [e * 0.29, 0.2, -0.24], [e * 0.3, 1.0, -0.36]], [0, 0.6, 0.8], 0.035, blend(METAL, 0x000000, 0.25)); { const q = inner(s, [e * 0.27, 0.085, -0.2], e * (PI / 2)); sheet(q, "paint", Array.from({ length: 8 }, (_, j): V3 => [Math.cos((j / 8) * 2 * PI) * 0.085, Math.sin((j / 8) * 2 * PI) * 0.085, 0]), 0x1c1d20, { both: true }); disc(q, "paint", [0, 0, 0.003], 0.045, 0x8a9296, 6); } }
    sheet(s, "paint", [[-0.27, 0.21, 0.42], [0.27, 0.21, 0.42], [0.29, 0.21, -0.24], [-0.29, 0.21, -0.24]], blend(METAL, 0x202428, 0.35), { both: true }); for (const u of [-0.09, 0.09]) ribbon(s, "paint", [[u, 0.215, -0.24], [u, 0.68, -0.31]], [1, 0, 0], 0.02, METAL); ribbon(s, "paint", [[-0.3, 0.68, -0.31], [0.3, 0.68, -0.31]], [0, 1, 0], 0.03, METAL); block(s, "paint", 0, 0.985, -0.37, 0.66, 0.055, 0.05, near(l, tint, 0.08), {});
    if (l.one(2)) { card(s, -0.2, 0.42, -0.26 - 0.01, 0.4, 0.2, l.pick([0xf0ece0, 0xd8a83c, 0x3a7a8a])); write(g, l.pick(["LOST", "KELP", "SOCKS", "WHALE"]), s.put([0, 0.48, -0.262]), s.way([1, 0, 0]), s.way([0, 1, 0]), 0.075, 0x2a2e34, { middle: true, l }); }
  }
}

const LINES: readonly (readonly [string, number])[] = [["KELP AIR", 0x2f6f6a], ["GULL", 0x35587e], ["TORTOISE", 0x4f6f3c], ["MOTH AIR", 0x6a4a78], ["SARDINE", 0xb8482e]];
/** An air cargo tin 1.56 wide, 1.62 high and 1.52 deep, one corner cut off so it fits in a round plane. The solid one is the same shape. */
export function tin(g: Kit, body: number, band: number) {
  const l = luck([0, 0, 0], 3), s = spotAt(g, [0, 0, 0]), [name, livery] = l.pick(LINES), alu = near(l, l.one(4) ? blend(livery, 0xc8c8c0, 0.25) : body, 0.1), rail = blend(alu, 0x6a7276, 0.6), D = 0.76, P: [number, number][] = [[-0.45, 0.04], [0.78, 0.04], [0.78, 1.62], [-0.78, 1.62], [-0.78, 0.45]], shadeLow = blend(alu, 0x40382e, 0.42);
  block(s, "paint", 0.165, 0, 0, 1.26, 0.07, 1.56, 0x7c8488, { bare: "tu" });
  for (const f of [1, -1]) {
    const q = inner(s, [0, 0, 0], f > 0 ? 0 : PI), X = (x: number) => x * f, seen = (p: [number, number][], z: number) => { const r = p.map(([x, y]): V3 => [X(x), y, z]); return f > 0 ? r : r.reverse(); }, tone = [shadeLow, shadeLow, alu, alu, blend(alu, shadeLow, 0.6)]; sheet(q, "paint", seen(P, D), f > 0 ? tone : tone.slice().reverse());
    // a rail round the edge, standing proud, and the pressed ribs that keep the sheet stiff
    const mid = [0.1, 0.85]; P.forEach((p, i) => { const t = P[(i + 1) % 5]!, k = (v: [number, number]): [number, number] => { const dx = mid[0]! - v[0], dy = mid[1]! - v[1], m = Math.hypot(dx, dy); return [v[0] + (dx / m) * 0.085, v[1] + (dy / m) * 0.085]; }; sheet(q, "paint", seen([p, t, k(t), k(p)], D + 0.014), rail); });
    for (const y of [0.52, 1.24]) { const a = -0.7; sheet(q, "paint", seen([[a, y - 0.012], [0.7, y - 0.012], [0.7, y + 0.012], [a, y + 0.012]], D + 0.003), blend(alu, 0x30343a, 0.35)); }
    if (f > 0 === l.one(2) || l.one(3)) { sheet(q, "paint", seen([[-0.69, 0.7], [0.69, 0.7], [0.69, 1.12], [-0.69, 1.12]], D + 0.004), livery); write(g, name, q.put([0, 0.79, D + 0.007]), q.way([1, 0, 0]), q.way([0, 1, 0]), name.length > 6 ? 0.2 : 0.25, 0xf2eee0, { middle: true, l }); }
    else { write(g, `${l.pick(["AKE", "LD3", "BAG", "HUH"])} ${100 + Math.floor(l(0, 899))}`, q.put([X(0.08), 0.88, D + 0.004]), q.way([1, 0, 0]), q.way([0, 1, 0]), 0.16, 0x2c3238, { middle: true, l }); sheet(q, "paint", seen([[0.36, 0.2], [0.6, 0.2], [0.6, 0.42], [0.36, 0.42]], D + 0.004), l.pick([0xf0ece0, band, YELLOW])); }
  }
  // the lid, the plain side and the cut corner
  sheet(s, "paint", [[-0.78, 1.62, D], [0.78, 1.62, D], [0.78, 1.62, -D], [-0.78, 1.62, -D]], blend(alu, 0x6a6458, 0.25)); for (const x of [-0.3, 0.26]) sheet(s, "paint", [[x, 1.624, D], [x + 0.03, 1.624, D], [x + 0.03, 1.624, -D], [x, 1.624, -D]], rail);
  const b = inner(s, [0, 0, 0], -PI / 2); sheet(b, "paint", [[-D, 0.45, 0.78], [D, 0.45, 0.78], [D, 1.62, 0.78], [-D, 1.62, 0.78]], alu); sheet(b, "paint", [[-D, 0.04, 0.45], [D, 0.04, 0.45], [D, 0.45, 0.78], [-D, 0.45, 0.78]], [shadeLow, shadeLow, alu, alu]); for (const [y, h] of [[0.45, 0.07], [1.55, 0.07], [1.0, 0.03]] as const) card(b, -D, y, 0.784, 2 * D, h, rail); for (const u of [-D, D - 0.07]) card(b, u, 0.45, 0.786, 0.07, 1.17, rail);
  // the side it's loaded from: a canvas curtain strapped down, or a door with a bar across it
  const c = inner(s, [0, 0, 0], PI / 2), Z = 0.78; if (l.one(2)) {
    const cloth = near(l, l.pick([band, 0x3a4a5a, 0x7a6a4a, 0x4a5a44]), 0.12), low = blend(cloth, 0x14120e, 0.4); sheet(c, "cloth", [[-D, 0.07, Z + 0.004], [D, 0.07, Z + 0.004], [D, 0.62, Z + 0.035], [-D, 0.62, Z + 0.035]], [low, low, cloth, cloth]); sheet(c, "cloth", [[-D, 0.62, Z + 0.035], [D, 0.62, Z + 0.035], [D, 1.6, Z + 0.006], [-D, 1.6, Z + 0.006]], cloth); for (const u of [-0.42, 0, 0.42]) { ribbon(c, "paint", [[u, 1.58, Z + 0.014], [u, 0.62, Z + 0.042], [u, 0.09, Z + 0.012]], [1, 0, 0], 0.045, 0xc8a03c, false); block(c, "paint", u, l(0.5, 0.75), Z + 0.05, 0.075, 0.07, 0.03, 0x6a7074, { bare: "bu" }); } ribbon(c, "paint", [[-D, 1.1, Z + 0.028], [D, 1.1, Z + 0.028]], [0, 1, 0], 0.045, 0xc8a03c, false);
  } else {
    sheet(c, "paint", [[-D, 0.04, Z], [D, 0.04, Z], [D, 1.62, Z], [-D, 1.62, Z]], [shadeLow, shadeLow, alu, alu]); for (const [u, y, w, h] of [[-D, 0.07, 0.07, 1.55], [D - 0.07, 0.07, 0.07, 1.55], [-D, 1.55, 2 * D, 0.07], [-D, 0.07, 2 * D, 0.07]] as const) card(c, u, y, Z + 0.012, w, h, rail); for (const y of [0.45, 0.83, 1.2]) card(c, -D + 0.08, y, Z + 0.003, 2 * D - 0.16, 0.02, blend(alu, 0x30343a, 0.4)); card(c, -0.008, 0.14, Z + 0.004, 0.016, 1.4, 0x32383c); block(c, "paint", 0, 0.68, Z + 0.03, 1.34, 0.06, 0.04, 0x8a4a30, { bare: "bu" }); block(c, "paint", 0.3, 0.62, Z + 0.055, 0.06, 0.18, 0.03, BLACK, { bare: "bu" }); card(c, -0.6, 0.95, Z + 0.006, 0.34, 0.2, 0xf0ece0); card(c, -0.57, 1.09, Z + 0.008, 0.28, 0.03, 0xb03024);
  }
}

/** The tug at the front of a train, its nose to +z. */
export function tug(g: Kit) {
  const l = luck([0, 0, 0], 9), s = spotAt(g, [0, 0, 0]), body = near(l, YELLOW, 0.06), dim = blend(body, 0x000000, 0.35); shell(s, "paint", [0, 0.3, 0], [1.4, 0.7, 2.4], { r: 0.12, b: 0.1, tint: body, low: 0.55 }); block(s, "paint", 0, 0.2, 0, 1.24, 0.14, 2.2, BLACK, { bare: "tu" });
  // the nose: a grille, two lamps and a bumper that has met things
  card(s, -0.36, 0.5, 1.203, 0.72, 0.34, 0x121315); for (let i = 0; i < 4; i++) block(s, "paint", 0, 0.53 + i * 0.08, 1.205, 0.7, 0.03, 0.025, dim, { bare: "b" }); for (const e of [-1, 1]) { disc(s, "paint", [e * 0.49, 0.68, 1.204], 0.105, 0x2a2c30, 12); disc(s, "paint", [e * 0.49, 0.68, 1.209], 0.08, 0xf4efd8, 12); disc(s, "paint", [e * 0.49, 0.51, 1.205], 0.035, 0xe07a20, 8); } block(s, "rubber", 0, 0.3, 1.22, 1.36, 0.14, 0.12, 0x44484c, { bare: "b" });
  // the lid of the bonnet, the well your feet go in, the dash and the wheel
  card(inner(s, [0, 1.003, 0.7], 0, -PI / 2), -0.52, -0.42, 0, 1.04, 0.84, blend(body, 0xffffff, 0.12)); for (let i = 0; i < 5; i++) card(inner(s, [0, 1.005, 0.7], 0, -PI / 2), -0.22, -0.1 + i * 0.07, 0, 0.44, 0.03, 0x17181a);
  card(inner(s, [0, 1.004, -0.05], 0, -PI / 2), -0.6, -0.28, 0, 1.2, 0.52, 0x141516); block(s, "paint", 0, 0.99, 0.24, 1.18, 0.16, 0.1, BLACK, { bare: "u" }); for (const u of [0.12, 0.3, 0.44]) disc(s, "paint", [u, 1.07, 0.186], 0.045, 0xe8e4d4, 8);
  const w = inner(s, [-0.3, 1.3, -0.02], 0, -0.95), R = 0.19, seg = 12; for (let i = 0; i < seg; i++) { const p = (a: number, r: number, z: number): V3 => [Math.cos((a / seg) * PI * 2) * r, Math.sin((a / seg) * PI * 2) * r, z]; sheet(w, "paint", [p(i, R - 0.02, 0), p(i, R + 0.012, 0), p(i + 1, R + 0.012, 0), p(i + 1, R - 0.02, 0)], 0x15161a, { both: true }); } ribbon(w, "paint", [[-R, 0, 0], [R, 0, 0]], [0, 1, 0], 0.03, 0x15161a); ribbon(s, "paint", [[-0.3, 1.3, -0.02], [-0.3, 1.08, 0.2]], [1, 0, 0], 0.045, BLACK);
  // two seats that have been sat in, taped where they split
  for (const e of [-1, 1]) { shell(s, "cloth", [e * 0.33, 0.99, -0.7], [0.58, 0.15, 0.62], { r: 0.05, b: 0.05, tint: 0x34363c, low: 1 }); shell(s, "cloth", [e * 0.33, 1.08, -1.04], [0.58, 0.47, 0.13], { r: 0.09, b: 0.04, tint: 0x34363c, low: 0.8 }); } card(inner(s, [-0.42, 1.143, -0.62], 0.5, -PI / 2), -0.11, -0.025, 0, 0.22, 0.05, 0xa8aaa4);
  // hazard stripes at the back, the hook, a number and the lamp that says it's coming
  const b = inner(s, [0, 0, 0], PI); hazard(b, -0.58, 0.36, 1.203, 1.16, 0.12); for (const e of [-1, 1]) card(b, e * 0.5 - 0.06, 0.62, 1.203, 0.12, 0.09, 0xb02820); block(b, "paint", 0, 0.42, 1.25, 0.14, 0.1, 0.12, BLACK, {}); block(s, "paint", 0.6, 0.98, -1.02, 0.04, 0.86, 0.04, BLACK, { bare: "tu" }); lathe(g, "paint", s.put([0.6, 1.84, -1.02]), [[0.07, 0], [0.065, 0.09], [0.03, 0.13], [0, 0.13]], { seg: 8, tint: 0xe87a18 });
  for (const e of [-1, 1] as const) { const q = inner(s, [0, 0, 0], e * (PI / 2)); write(g, String(1 + Math.floor(l(0, 8))), q.put([e * -0.0, 0.62, 0.703]), q.way([1, 0, 0]), q.way([0, 1, 0]), 0.2, 0x24282c, { middle: true, l }); for (const z of [-0.75, 0.75]) { wheel(g, [e * 0.5, 0.3, z], 0.3, 0.23, e, 0xc8c4b8, { seg: 12, plain: true }); ribbon(s, "paint", [[e * 0.72, 0.36, z - 0.37], [e * 0.72, 0.6, z - 0.25], [e * 0.72, 0.68, z], [e * 0.72, 0.6, z + 0.25], [e * 0.72, 0.36, z + 0.37]], [1, 0, 0], 0.1, BLACK); } }
}
/** A trolley behind it. The bags stand in two rows with their backs together, or there's a sheet over the lot. */
export function trolley(g: Kit, c: number, tint: number, sheeted: boolean) {
  const l = luck([0, 0, c], 4), s = spotAt(g, [0, 0, c]), iron = 0x4a5258; block(s, "plating", 0, 0.42, 0, 1.5, 0.12, 2.4, 0x8a9298, { bare: "" }); for (const e of [-1, 1]) block(s, "paint", e * 0.752, 0.44, 0, 0.012, 0.08, 2.4, near(l, tint, 0.1), { bare: "tu" });
  block(s, "paint", 0, 0.45, 1.5, 0.07, 0.06, 0.74, iron, { bare: "b" }); disc(inner(s, [0, 0.515, 1.86], 0, -PI / 2), "paint", [0, 0, 0], 0.08, iron, 8);
  // plates at both ends, in a frame, with a hole to lift it by
  for (const e of [-1, 1]) for (const f of [0, 1]) { const q = inner(s, [0, 0.54, e * 1.14], f * PI), pale = near(l, 0x8e979c, 0.08); sheet(q, "plating", [[-0.72, 0, 0.022], [0.72, 0, 0.022], [0.72, 0.92, 0.022], [-0.72, 0.92, 0.022]], [0x5c625f, 0x5c625f, pale, pale]); if (f === (e > 0 ? 0 : 1)) hazard(q, -0.6, 0.08, 0.026, 1.2, 0.11, 0.2); }
  for (const e of [-1, 1]) { for (const u of [-1, 1]) block(s, "paint", u * 0.725, 0.54, e * 1.14, 0.05, 0.95, 0.06, near(l, tint, 0.1), { bare: "u" }); block(s, "paint", 0, 1.45, e * 1.14, 1.42, 0.05, 0.06, near(l, tint, 0.1), { bare: "lr" }); }
  for (const a of [-1, 1] as const) for (const b of [-0.8, 0.8]) { castor(g, [a * 0.55, 0.2, c + b], 0.2, 0.13, a, 0xc0bcb0); block(s, "paint", a * 0.52, 0.2, b, 0.05, 0.24, 0.09, iron, { bare: "tu" }); }
  if (sheeted) {
    const t = near(l, 0x3a5a7a, 0.12), q = inner(s, [0, 0.54, 0]); shell(q, "cloth", [0, 0, 0], [1.32, 1.1, 2.12], { r: 0.2, b: 0.13, per: 2, tint: t, low: 0.6 }); for (const z of [-0.62, 0.05, 0.66]) band(q, "paint", [0, 0, 0], [1.32, 1.1], 0.2, z, 0.045, 0xd0b050, 0.008, false); for (const e of [-1, 1]) { const f = inner(q, [0, 0, 0], e * (PI / 2)); sheet(f, "cloth", [[-1.0, 0, 0.7], [1.0, 0, 0.7], [0.98, 0.2, 0.665], [-0.98, 0.2, 0.665]], [blend(t, 0, 0.6), blend(t, 0, 0.6), blend(t, 0, 0.25), blend(t, 0, 0.25)]); write(g, "NOT OURS", f.put([0, 0.5, 0.664]), f.way([1, 0, 0]), f.way([0, 1, 0]), 0.19, 0xe8e0cc, { middle: true, l }); }
  } else {
    block(s, "cloth", 0, 0.54, 0, 0.5, 0.5, 1.9, 0x1e1d1c, { bare: "u" }); for (const e of [-1, 1]) for (let u = -1.0; u < 0.78;) { let kind = l.pick<Sort>(["hard", "soft", "trunk", "hard", "pack", "carton"]), size = sizeOf(kind, l); if (u + size[0] > 1.12) { kind = "pack"; size = sizeOf(kind, l); } bag(inner(spotAt(g, [e * (0.5 - size[2] * 0.12), 0.54, c + u + size[0] / 2], e * (PI / 2)), [0, 0, -0.06], l(-0.06, 0.06), -0.06), kind, l, size, { back: true }); u += size[0] + 0.01; }
    for (const u of [-0.62, 0.02, 0.62]) lone(g, [l(-0.08, 0.08), 1.09, c + u], PI / 2 + l(-0.3, 0.3), 2);
  }
}
/** The housing a dock's door rolls up into, `z` the middle of it, and the bumpers either side. It faces +x from `x`. */
export function dock(g: Kit, x: number, z: number, tint: number) {
  const s = spotAt(g, [x, 0, z], PI / 2), l = luck([x, 0, z]), dirt = blend(tint, 0x201a14, 0.3); block(s, "paint", 0, 3.42, 0.32, 4, 0.48, 0.24, tint, { bare: "b", low: 0.8 }); block(s, "paint", 0, 3.87, 0.33, 4.08, 0.05, 0.3, 0x59626a, { bare: "b" }); for (const e of [-1, 1]) { block(s, "paint", e * 1.98, 3.38, 0.33, 0.06, 0.52, 0.28, 0x59626a, { bare: "b" }); block(s, "paint", e * 1.95, 0, 0.3, 0.2, 3.4, 0.2, dirt, { bare: "tub" }); hazard(s, e * 1.95 - 0.1, 0, 0.402, 0.2, 1.3, 0.24, true); block(s, "rubber", e * 1.95, 0.5, 0.45, 0.18, 0.5, 0.1, 0x3a3c40, { bare: "b" }); }
  // the last of the door, which never goes all the way up
  sheet(s, "shutter", [[-1.85, 3.12, 0.2], [1.85, 3.12, 0.2], [1.85, 3.44, 0.2], [-1.85, 3.44, 0.2]], 0xa8b0b2, { both: true }); block(s, "paint", 0, 3.08, 0.2, 3.7, 0.06, 0.05, BLACK, {}); ribbon(s, "paint", [[1.5, 3.1, 0.24], [1.5 + l(-0.05, 0.05), 1.7, 0.25]], [1, 0, 0], 0.014, 0xc8b890);
}
