import { SEAM } from "./seams";
import { instead } from "../../parts/hand";
import type { Kit } from "../../kit";
import { around, beam, paint, pole, prism, type V3 } from "../../parts/forms";
import type { Land } from "../../parts/ground";
import { place } from "../../parts/plan";
import { machine } from "../../parts/machine";
import { landing, planks, rail, stairs } from "../../parts/ways";
import { shade } from "../../steelwork";

const OAK = paint("woodLight", 0xc49c78), RAW = paint("woodLight", 0xd8b890), HIDE = [0xa87850, 0x8a6040, 0xb88c60, 0x98704c];
export const LIFT = 2.6;

/** Boards side by side on a wall that runs along `axis`, with ragged ends. One plain board behind stops feet; a bullet goes through. */
function boards(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, tint = 0xd8b48c) {
  const n = Math.max(1, Math.round((b - a) / 0.34)), p = (b - a) / n; for (let i = 0; i < n; i++) { const c0 = a + p * i + 0.01, c1 = c0 + p - 0.02, lo = y0 - k.rand(0, 0.08), hi = y1 + k.rand(-0.02, 0.1), o = { bevel: 0, tint: shade(tint, k.rand(0.72, 1.12)), solid: false } as const; if (axis === "x") k.slab("woodLight", c0, c1, lo, hi, at - 0.04, at + 0.04, o); else k.slab("woodLight", at - 0.04, at + 0.04, lo, hi, c0, c1, o); }
  const drawn = k.batches; k.batches = new Map(); if (axis === "x") k.slab("wood", a, b, y0, y1, at - 0.05, at + 0.05, { bevel: 0 }); else k.slab("wood", at - 0.05, at + 0.05, y0, y1, a, b, { bevel: 0 }); k.batches = drawn;
}
/** Old timber that groans when a round goes into it. `feel` draws roughly what's wood, a little proud of it. */
const groans = (k: Kit, feel: () => void) => machine(k, 1.6, [], { cue: "mill_creak", feel });
/**
 * A tower on wheels, 6 m by 7, facing +z with its front at z 0. A stair goes up to every deck, one side and then the other.
 * `levels` decks 2.6 m apart. `clad` has hides on it, a deck at the very top, and its front lowered onto a wall `reach` metres off.
 */
export function siegeTower(k: Kit, p: V3, levels: number, o: { clad?: boolean; /** where the front comes down: how far off and how high */ drop?: [number, number]; yaw?: number } = {}) {
  place(k, { x: p[0], y: p[1], z: p[2], yaw: o.yaw ?? 0 }, () => {
    const W = 3, D = 7, T = levels * LIFT, top = o.clad ? T + LIFT : T, base = 0.02;
    for (const x of [-W, W]) for (const z of [-D, -D / 2, 0]) k.box("woodLight", x, 0, z, 0.26, top + (z === -D || o.clad ? 0.95 : 0.4) - (o.clad && z > -D / 2 - 0.1 ? LIFT - 0.4 : 0), 0.26, { tint: 0xc49c78, bevel: 0.02 });
    for (const x of [-W, W]) for (let i = 0; i < levels; i++) { const [a, b] = i % 2 ? [-D, 0] : [0, -D]; beam(k, OAK, [x * 1.03, i * LIFT + 0.2, a], [x * 1.03, (i + 1) * LIFT - 0.1, b], 0.1, 0.18); }
    for (const x of [-W - 0.35, W + 0.35]) for (const z of [-D + 1, -1]) { k.cyl("wood", x + 0.13, 0.62, z, 0.62, 0.62, 0.26, 16, { roll: Math.PI / 2, tint: 0xb08c68 }); k.cyl("rust", x + 0.17, 0.62, z, 0.16, 0.16, 0.34, 10, { roll: Math.PI / 2, solid: false }); }
    groans(k, () => { for (const x of [-W, W]) { for (const z of [-D, -D / 2, 0]) k.box("wood", x, 0, z, 0.36, top, 0.36); if (o.clad) k.box("wood", x, 0.1, -D / 2, 0.42, T, D); } k.box("wood", 0, 0.3, 0.02, W * 2, o.clad ? T : LIFT + 1.4, 0.36); });
    planks(k, -W, W, base, -D, 0, "z", 0xb89c80);
    // each deck leaves a hole over the stair that comes up through it
    const lane = (i: number) => (i % 2 ? 1 : -1), foot = (i: number) => (i % 2 ? -0.95 : -D + 0.95), dir = (i: number) => (i % 2 ? -1 : 1), flights = o.clad ? levels + 1 : levels;
    for (let i = 0; i < flights; i++) {
      const g = dir(i), z = foot(i), end = z + g * LIFT * 1.42, x = lane(i) * 2.15, y = i * LIFT + (i ? 0 : base), Y = (i + 1) * LIFT, a = Math.min(z + g * 0.7, end), b = Math.max(z + g * 0.7, end), half = i === levels, r: [number, number, number, number] = [-W, W, -D, half ? -D + 2.6 : 0];
      stairs(k, x, y, z, g > 0 ? "z+" : "z-", 1.4, Y - y, { kind: "open", hideStringerEnd: true, m: RAW, run: LIFT * 1.42 }); for (const [x0, x1, z0, z1] of around(r, half ? [] : [[x - 0.8, x + 0.8, a, b]])) if (x1 - x0 > 0.2 && z1 - z0 > 0.2) planks(k, x0, x1, Y, z0, z1, "z", 0xc8ac8c);
      for (const zz of [r[2], r[3]]) beam(k, OAK, [-W, Y - 0.1, zz], [W, Y - 0.1, zz], 0.2, 0.26); for (const xx of [-W, W]) beam(k, OAK, [xx, Y - 0.1, r[2]], [xx, Y - 0.1, r[3]], 0.2, 0.26);
      if (!half) { const s = lane(i), e = x - s * 0.8; rail(k, [e, Y, a], [e, Y, b], "wood"); rail(k, [x - 0.75, Y, g > 0 ? a : b], [x + 0.75, Y, g > 0 ? a : b], "wood"); }
    }
    if (o.clad) {
      for (let i = 0; i < levels; i++) { const y = i * LIFT; boards(k, "x", 0.02, -W + 0.1, W - 0.1, y + (i ? 0 : 0.3), y + LIFT - 0.2); for (const x of [-W - 0.02, W + 0.02]) { boards(k, "z", x, -D + 0.1, -0.1, y + 0.1, y + (i ? 0.95 : LIFT - 0.2)); if (i) boards(k, "z", x, i % 2 ? -D + 0.1 : -3.4, i % 2 ? -3.8 : -0.1, y + 0.95, y + LIFT - 0.2, 0xb09070); } }
      // wet hides, so it won't burn
      for (let i = 0; i < 13; i++) { const s = i % 3, y = k.rand(1.6, T - 0.9), w = k.rand(1.5, 2.3), h = k.rand(1.3, 1.9), t = [k.pick(HIDE)]; const layer = Math.floor(i / 3) * 0.018; if (s === 0) { const x = k.rand(-W + 0.2, W - w), hide = (g: Kit, z: number) => g.drape([x, y + h, z], [x + w, y + h - 0.1, z], [x + w, y, z], [x, y + 0.1, z], 0.05, t, 1, "wall"); instead(k, () => hide(k, 0.12), (g) => hide(g, 0.12 + layer)); } else { const e = s === 1 ? 1 : -1, x = e * (W + 0.16), z = k.rand(-D + 0.2, -w - 0.2), hide = (g: Kit, X: number) => g.drape([X, y + h * 0.7, z], [X, y + h * 0.7, z + w], [X, y, z + w], [X, y + 0.1, z], 0.05, t, 1, "wall"); instead(k, () => hide(k, x), (g) => hide(g, x + e * layer)); } }
      for (const x of [-W, W]) { rail(k, [x, T, -D + 0.1], [x, T, 0], "wood"); boards(k, "z", x, -D + 0.1, -D + 2.6, top, top + 0.95); } boards(k, "x", -D + 2.58, -W + 0.1, 1.2, top, top + 0.95); rail(k, [-W, top, -D + 0.04], [W, top, -D + 0.04], "wood"); boards(k, "x", 0.02, -W + 0.1, -1.35, T, T + 1.0); boards(k, "x", 0.02, 1.35, W - 0.1, T, T + 1.0);
      if (o.drop) { const [r, y] = o.drop; prism(k, RAW, "x", -1.25, 1.25, [[-0.06, T], [r, y], [r, y - 0.12], [-0.06, T - 0.12]]); for (let i = 1; i < 8; i++) beam(k, OAK, [-1.25, T + ((y - T) * i) / 8 + 0.02, (r * i) / 8], [1.25, T + ((y - T) * i) / 8 + 0.02, (r * i) / 8], 0.06, 0.04); for (const x of [-1.3, 1.3]) { k.cable([x, T + 2.2, -0.1], [x, (T + y) / 2, r * 0.6], 0.05, 0.03); k.box("woodLight", x, T, -0.02, 0.2, 2.4, 0.2, { tint: 0xc49c78 }); } }
    } else { for (const [a, b] of [[[-W, T, -D], [W, T, -D]], [[-W, T, -D], [-W, T, 0]], [[W, T, -D], [W, T, 0]]] as [V3, V3][]) rail(k, a, b, "wood"); boards(k, "x", -0.02, -W + 0.1, 0.4, T, T + 0.95); boards(k, "x", 0.02, -W + 0.1, W - 0.1, 0.3, LIFT - 0.2); boards(k, "x", 0.02, -W + 0.1, 0.9, LIFT, LIFT + 1.4); for (let i = 0; i < 6; i++) k.box("woodLight", W + 1.3 + (i % 3) * 0.05, 0.04 + i * 0.09, -3, 0.34, 0.08, 4.4, { yaw: k.rand(-0.06, 0.06), solid: i === 5, bevel: 0, tint: shade(0xe0c098, k.rand(0.85, 1.05)) }); }
  });
}
/** A trebuchet about to throw toward +z. Its arm is a beam you can run up, to a lookout's perch at the short end. */
export function trebuchet(k: Kit, p: V3, yaw = 0) {
  place(k, { x: p[0], y: p[1], z: p[2], yaw }, () => {
    const Y = 5.2; for (const x of [-1.5, 1.5]) { beam(k, OAK, [x, 0.34, -4.2], [x, 0.34, 4.2], 0.36, 0.34, true); for (const z of [-3.2, 3.2]) beam(k, OAK, [x, 0.3, z], [x, Y + 0.3, z * 0.06], 0.3, 0.34, true); beam(k, OAK, [x, 2.4, -1.9], [x, 2.4, 1.9], 0.2, 0.24); beam(k, OAK, [x * 2, 0.2, 0], [x, 3.4, 0], 0.18, 0.2); } for (const z of [-4, -1.6, 1.6, 4]) k.box("woodLight", 0, 0, z, 6.2 - Math.abs(z) * 0.6, 0.26, 0.34, { tint: 0xc49c78 });
    pole(k, paint("rust"), [-1.9, Y, 0], [1.9, Y, 0], 0.14, true); const at = (z: number): number => Y + 0.45 + z * 0.56; // the arm
    prism(k, RAW, "x", -0.46, 0.46, [[-8.9, at(-8.9)], [3, at(3)], [3, at(3) - 0.5], [-8.9, at(-8.9) - 0.22]]); for (let z = -8.4; z < 3; z += 0.55) beam(k, paint("wood", 0x9a7a5c), [-0.46, at(z) + 0.03, z], [0.46, at(z) + 0.03, z], 0.07, 0.05); for (const z of [-6, -3, 1.2]) prism(k, paint("rust"), "x", -0.5, 0.5, [[z, at(z) + 0.02], [z + 0.2, at(z + 0.2) + 0.02], [z + 0.2, at(z + 0.2) - 0.5], [z, at(z) - 0.5]], false);
    groans(k, () => { prism(k, RAW, "x", -0.52, 0.52, [[-8.9, at(-8.9) + 0.06], [3, at(3) + 0.06], [3, at(3) - 0.56], [-8.9, at(-8.9) - 0.28]]); for (const x of [-1.5, 1.5]) for (const z of [-3.2, 3.2]) beam(k, OAK, [x, 0.3, z], [x, Y + 0.3, z * 0.06], 0.42, 0.46); k.box("wood", 0, 1.45, 2.4, 2.14, 2.2, 2.04); });
    landing(k, -0.95, 0.95, at(3), 2.9, 4.7, { kind: "wood", rails: ["x0", "x1"] }); boards(k, "x", 4.68, -0.95, 0.95, at(3) - 0.1, at(3) + 0.95);
    // the box of stones that does the work
    for (const x of [-0.6, 0.6]) beam(k, OAK, [x, at(2.4) - 0.3, 2.4], [x, 3.6, 2.4], 0.1, 0.1); k.box("woodLight", 0, 1.5, 2.4, 2, 2.1, 1.9, { tint: 0xa08060 }); for (const y of [1.6, 3.3]) k.box("rust", 0, y, 2.4, 2.08, 0.14, 1.98, { solid: false }); for (let i = 0; i < 8; i++) k.box("greyRock", k.rand(-0.7, 0.7), 3.45, 2.4 + k.rand(-0.6, 0.6), 0.5, 0.36, 0.45, { yaw: k.rand(0, 3), bevel: 0.1, solid: false });
    k.cable([0, at(-8.7), -8.7], [0, 0.5, -5.4], -0.1, 0.03); k.sack("greyRock", 0, 0.02, -5, 0.8, 0.75, 0.8, 0.4, 0xd8d4cc); for (const [x, z] of [[2.9, -5], [3.5, -5.6], [2.8, -6], [3.2, -5.4]] as const) k.sack("greyRock", x, z === -5.4 ? 0.52 : 0, z, 0.72, 0.62, 0.7, x * 3, 0xd8d4cc);
  });
}
/** Woven basket packed with earth, 1.25 high. Rows of them are the besiegers' wall. */
export function gabions(k: Kit, land: Land, a: [number, number], b: [number, number]) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.92)); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, y = land.sit(x, z, 0.4), t = shade(0xd0b080, k.rand(0.82, 1.08)), h = k.rand(1.16, 1.24); k.cyl("thatch", x, y, z, 0.44, 0.48, h, 10, { tint: t }); k.cyl("soil", x, y + h - 0.02, z, 0.44, 0.2, 0.13, 10, { solid: false }); for (const q of [0.25, 0.8]) k.cyl("wood", x, y + q, z, 0.485, 0.49, 0.09, 10, { solid: false, caps: false, tint: 0xc49c78 }); }
}
/** A shield on wheels, propped toward the castle. You can duck behind it, and there's a slot to shoot through. */
export function mantlet(k: Kit, land: Land, x: number, z: number, yaw = 0) {
  place(k, { x, y: land.sit(x, z, 0.8), z, yaw }, () => { boards(k, "x", 0, -1.2, -0.3, 0.25, 1.95); boards(k, "x", 0, 0.3, 1.2, 0.25, 1.95); boards(k, "x", 0, -0.3, 0.3, 0.25, 1.05); boards(k, "x", 0, -0.3, 0.3, 1.6, 1.95); for (const y of [0.5, 1.75]) k.box("woodLight", 0, y, -0.1, 2.5, 0.12, 0.1, { solid: false, tint: 0xb08c68 }); for (const e of [-1, 1]) { beam(k, OAK, [e * 0.9, 1.6, -0.1], [e * 0.9, 0.2, -1.3], 0.09, 0.12); k.cyl("wood", e * 1.32 + 0.05, 0.36, -0.2, 0.36, 0.36, 0.1, 12, { roll: Math.PI / 2, solid: false, tint: 0xb08c68 }); } k.drape([-1.1, 1.9, 0.09], [0.2, 1.85, 0.09], [0.25, 0.6, 0.09], [-1.0, 0.7, 0.09], 0.05, [k.pick(HIDE)], 1, "wall"); });
}
/** Sharpened stakes leaning toward +z. They stop your legs and nothing else. */
export function stakes(k: Kit, land: Land, a: [number, number], b: [number, number]) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.55); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, y = land.y(x, z), e = i % 2 ? 0.25 : -0.15; k.cyl("woodLight", x, y - 0.1, z - 0.4, 0.075, 0.07, 1.35, 6, { pitch: 0.62, yaw: e, solid: false, tint: shade(0xc8a888, k.rand(0.85, 1.1)) }); const q = 1.25, d = Math.sin(0.62) * q; k.cyl("woodLight", x + Math.sin(e) * d, y - 0.1 + Math.cos(0.62) * q, z - 0.4 + Math.cos(e) * d, 0.07, 0.005, 0.28, 6, { pitch: 0.62, yaw: e, solid: false, tint: 0xf0d8b0 }); }
  const drawn = k.batches; k.batches = new Map(); beam(k, OAK, [a[0], land.y(...a) + 0.9, a[1]], [b[0], land.y(...b) + 0.9, b[1]], 0.8, 1.1, true); k.batches = drawn;
}
/** Two-wheeled cart. `load` fills it; without one it's empty and tipped back. */
export function cart(k: Kit, p: V3, yaw = 0, load: "hay" | "stones" | "none" = "hay") {
  place(k, { x: p[0], y: p[1], z: p[2], yaw }, () => { k.box("woodLight", 0, 0.72, 0, 1.5, 0.1, 2.6, { tint: 0xb89878 }); for (const e of [-1, 1]) { boards(k, "z", e * 0.74, -1.3, 1.3, 0.8, 1.25); k.box("woodLight", e * 0.5, 0.66, 2, 0.1, 0.1, 1.7, { solid: false, tint: 0xc49c78 }); k.cyl("wood", e * 0.92 + 0.05, 0.66, 0, 0.66, 0.66, 0.1, 16, { roll: Math.PI / 2, solid: false, tint: 0x8a6a4c }); k.cyl("woodLight", e * 0.92 + 0.07, 0.66, 0, 0.5, 0.5, 0.14, 16, { roll: Math.PI / 2, solid: false, tint: 0xc8a880 }); k.cyl("rust", e * 0.92 + 0.12, 0.66, 0, 0.14, 0.14, 0.26, 8, { roll: Math.PI / 2, solid: false }); } boards(k, "x", -1.3, -0.72, 0.72, 0.8, 1.25); k.box("woodLight", 0, 0, 1.2, 0.1, 0.7, 0.1, { solid: false }); const drawn = k.batches; k.batches = new Map(); k.box("woodLight", 0, 0, 0, 1.7, 0.72, 1.4); k.batches = drawn;
    if (load === "hay") { k.box("thatch", 0, 0.8, 0, 1.36, 0.8, 2.4, { bevel: 0.25 }); k.box("thatch", 0, 1.5, -0.1, 0.9, 0.35, 1.7, { bevel: 0.15, yaw: 0.1 }); } if (load === "stones") for (let i = 0; i < 7; i++) k.sack("greyRock", (i % 2 ? 0.3 : -0.32), 0.82 + (i > 5 ? 0.45 : 0), -0.9 + Math.floor(i / 2) * 0.62, 0.6, 0.55, 0.6, i, 0xd8d4cc); });
}
/** The besiegers' own wall: logs on end, with a step behind it to shoot over. Front at `z`, from x `a` to `b`, on ground at `y`. `ramps` say where you get up. */
export function palisade(k: Kit, z: number, a: number, b: number, y: number, ramps: [number, 1 | -1][], /** the weak places along it, where the logs aren't the map's */ weak: readonly number[] = []) {
  const { wide } = SEAM.logs, open = (x: number) => weak.some((w) => Math.abs(x - w) < wide), runs = [a, ...weak.toSorted((p, q) => p - q).flatMap((w) => [w - wide, w + wide]), b];
  const n = Math.round((b - a) / 0.36); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) / n) * (b - a), h = 3.05 + k.rand(-0.12, 0.16), t = shade(0xb89470, k.rand(0.75, 1.1)); if (open(x)) continue; k.cyl("woodLight", x, y - 0.3, z, 0.19, 0.17, h + 0.3, 7, { solid: false, tint: t, caps: false }); k.cyl("woodLight", x, y + h, z, 0.17, 0.02, 0.32, 7, { solid: false, tint: 0xe0c49c, caps: false }); }
  for (let i = 0; i < runs.length; i += 2) { const p = runs[i]!, q = runs[i + 1]!, drawn = k.batches; k.batches = new Map(); k.slab("wood", p, q, y - 0.3, y + 3.1, z - 0.15, z + 0.15, { bevel: 0 }); k.batches = drawn; for (const h of [0.7, 2.3]) beam(k, OAK, [p, y + h, z - 0.22], [q, y + h, z - 0.22], 0.1, 0.16); }
  /* it steps up over a weak place, for whoever comes in under it */ const deck = [a, ...weak.toSorted((p, q) => p - q).flatMap((w) => [w - wide - 0.25, w + wide + 0.25]), b]; for (let i = 0; i + 1 < deck.length; i++) landing(k, deck[i]!, deck[i + 1]!, y + (i % 2 ? 2.2 : 1.95), z - 1.9, z - 0.2, { kind: "wood", legs: y }); for (const [x, d] of ramps) { prism(k, RAW, "z", z - 3.3, z - 1.92, [[x, y - 0.02], [x + d * 3.6, y + 1.95], [x + d * 3.6, y + 1.8], [x, y - 0.2]]); for (let i = 1; i < 9; i++) k.box("woodLight", x + d * i * 0.4, y + i * 0.4 * 0.547, z - 2.61, 0.06, 0.04, 1.36, { solid: false, bevel: 0, tint: 0xb08c68 }); }
}
