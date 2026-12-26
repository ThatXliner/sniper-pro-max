import type { Kit } from "../../kit";
import { flat } from "../../shapes";
import { bell } from "../../parts/bells";
import { paint, pole, prism, type V2, type V3 } from "../../parts/forms";
import { ball, limb, placed } from "../../parts/mesh";
import { pendant } from "../../parts/inside";
import { CREAM, MUSTARD, NAVY, RED, TEAL, lampRow } from "./rides";

/** What lines the midway, and what the showmen sleep in. All of them stand at `x,z` and look along +z until turned. */
const show = { solid: false, bevel: 0 } as const, GOLD = 0xe0b04a, TAU = Math.PI * 2;
export type Game = "ducks" | "coconuts" | "sweets" | "teddies" | "cans";

export function teddy(k: Kit, p: V3, s: number, tint: number) { ball(k, "cloth", [p[0], p[1] + s * 0.42, p[2]], s * 0.42, tint); ball(k, "cloth", [p[0], p[1] + s * 1.02, p[2] + s * 0.03], s * 0.31, tint); for (const e of [-1, 1]) { ball(k, "cloth", [p[0] + e * s * 0.24, p[1] + s * 1.3, p[2]], s * 0.12, tint); ball(k, "cloth", [p[0] + e * s * 0.32, p[1] + s * 0.12, p[2] + s * 0.26], s * 0.17, tint); } }
export function balloons(k: Kit, p: V3, n = 9, up = 2.3) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.12 + Math.sqrt(i) * 0.2, q: V3 = [p[0] + Math.cos(a) * r, p[1] + up + 0.5 - r * 0.5 + (i % 3) * 0.2, p[2] + Math.sin(a) * r]; ball(k, "paint", q, 0.19, k.pick([RED, MUSTARD, TEAL, CREAM, 0xc86a9a])); k.cable(p, [q[0], q[1] - 0.19, q[2]], 0.02, 0.004); } }
/** Little flags on a string. */
export function bunting(k: Kit, a: V3, b: V3, sag = 0.5, tints = [RED, CREAM, TEAL, MUSTARD]) { const at = k.cable(a, b, sag, 0.008), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 0.42); for (let i = 1; i < n; i++) { const p = at((i - 0.32) / n), q = at((i + 0.32) / n), m = at(i / n), f: V3[] = [p, [m[0], m[1] - 0.36, m[2]], q]; flat(k, "cloth", f, tints[i % tints.length]!, false); } }

/** A stall you can stand in and shoot out of: counter in front, a way in at the back, boards on top to run along at 2.95. `w` wide, 2.8 deep, its front at z 0. */
export function booth(k: Kit, x: number, z: number, yaw: number, w: number, game: Game, tints: [number, number]) {
  placed(k, [x, 0, z], yaw, () => {
    const h = w / 2, D = 2.8, [c1, c2] = tints, TOP = 2.95; k.slab("woodLight", -h, h, 0, 0.06, -D, 0, { bevel: 0, tint: 0xc8b090 });
    for (const e of [-1, 1]) { k.slab("siding", e > 0 ? h - 0.1 : -h, e > 0 ? h : -h + 0.1, 0, TOP - 0.1, -D, -0.7, { bevel: 0, tint: c1 }); k.box("paint", e * (h - 0.06), 0, -0.06, 0.12, TOP - 0.1, 0.12, { bevel: 0.01, tint: GOLD }); }
    // the back, with the way in at one end
    k.slab("siding", -h, h - 1.65, 0, TOP - 0.1, -D, -D + 0.1, { bevel: 0, tint: c1 }); k.slab("siding", h - 1.65, h, 2.15, TOP - 0.1, -D, -D + 0.1, { bevel: 0, tint: c1 }); k.slab("siding", h - 0.3, h, 0, 2.15, -D, -D + 0.1, { bevel: 0, tint: c1 });
    // and the side the public never sees: corner posts, a painted band, spare boards, the wiring
    for (const e of [-1, 1]) k.box("paint", e * (h - 0.03), 0, -D - 0.01, 0.14, TOP - 0.12, 0.14, { ...show, tint: c2 }); k.slab("paint", -h, h - 1.65, 1.02, 1.3, -D - 0.03, -D, { ...show, tint: c2 }); k.box("wood", -h + 0.75, 0, -D - 0.16, 0.9, 2.3, 0.06, { ...show, pitch: 0.09, tint: 0xb8a080 }); k.box("panel", -h + 1.75, 1.45, -D - 0.06, 0.36, 0.5, 0.12, { ...show, tint: 0x8a9298 }); k.cable([-h + 1.75, 1.45, -D - 0.06], [-h + 1.4, 0.02, -D - 0.5], 0.1, 0.014);
    // the counter, striped below
    k.slab("wood", -h, h, 0, 0.88, -0.62, -0.02, { bevel: 0, tint: 0xb09878 }); k.slab("woodLight", -h - 0.05, h + 0.05, 0.88, 0.95, -0.7, 0.06, { bevel: 0.02, tint: 0xe0c8a0 }); const n = Math.round(w / 0.42), p = w / n; for (let i = 0; i < n; i++) k.slab("paint", -h + p * i, -h + p * (i + 1), 0.06, 0.86, -0.02, 0.005, { ...show, tint: i % 2 ? c1 : c2 });
    // boards on top, and the painted front with its lamps
    k.slab("siding", -h - 0.1, h + 0.1, TOP - 0.12, TOP, -D - 0.1, 0.12, { bevel: 0.01, tint: 0xb8a890 }); for (let i = 1; i < 9; i++) k.slab("rubber", -h - 0.1, h + 0.1, TOP, TOP + 0.004, -D - 0.1 + i * 0.335, -D - 0.09 + i * 0.335, show); k.slab("paint", -h - 0.08, h + 0.08, TOP - 0.42, TOP + 0.02, 0.12, 0.18, { ...show, tint: c1 });
    for (let i = 0; i < n; i++) { const a = -h - 0.08 + ((w + 0.16) * i) / n, b = a + (w + 0.16) / n, y = TOP - 0.42; flat(k, "paint", [[a, y, 0.18], [(a + b) / 2, y - 0.2, 0.18], [b, y, 0.18]], i % 2 ? c1 : c2, false); } lampRow(k, [-h, TOP - 0.05, 0.22], [h, TOP - 0.05, 0.22], 0.45); pendant(k, 0, TOP - 0.12, -1.3, 0.12, 9, c1); k.lamp([0, 2.1, 1.4], 0xffc070, 13, 8);
    // prizes on shelves at the back, clear of the way in
    const s0 = -h + 0.2, s1 = h - 1.9; for (const y of [1.2, 1.75]) { k.slab("woodLight", s0, s1, y, y + 0.04, -D + 0.1, -D + 0.42, { ...show, tint: 0xd8c0a0 }); } const put = (gap: number, f: (u: number, i: number) => void) => { let i = 0; for (let u = s0 + 0.22; u < s1; u += gap) f(u, i++); };
    if (game === "teddies" || game === "ducks" || game === "coconuts") for (const y of [1.24, 1.79]) put(0.42, (u, i) => teddy(k, [u, y, -D + 0.28], 0.3, [0xd8a060, 0xc86a8a, 0x6a9ac0, 0xf0e0c0][(i + Math.round(y * 3)) % 4]!));
    if (game === "ducks") { k.slab("paint", -h + 0.2, h - 0.4, 0.95, 1.06, -0.62, -0.1, { bevel: 0.02, tint: 0x3a7a9a }); for (let u = -h + 0.45; u < h - 0.5; u += 0.42) k.prop("rubber_duck_toy", u, 1.05, -0.36 + Math.sin(u * 4) * 0.1, u * 2, 1); }
    if (game === "coconuts") for (const u of [-1.3, -0.5, 0.3]) { pole(k, paint("paint", c2), [u, 0.06, -1.9], [u, 1.02, -1.9], 0.035); k.cyl("paint", u, 1.0, -1.9, 0.05, 0.13, 0.09, 10, { solid: false, tint: c1 }); ball(k, "bark", [u, 1.2, -1.9], 0.13, 0x9a7048); }
    if (game === "cans") { for (const y of [1.24, 1.79]) for (const u of [-1.5, -0.7, 0.1]) for (const [a, b] of [[-0.12, 0], [0, 0], [0.12, 0], [-0.06, 0.16], [0.06, 0.16], [0, 0.32]] as V2[]) k.cyl("zinc", u + a, y + b, -D + 0.28, 0.05, 0.05, 0.15, 8, { solid: false, tint: a ? 0xe8e8e8 : RED }); }
    if (game === "sweets") { for (const y of [1.24, 1.79]) put(0.26, (u, i) => { k.cyl("glass", u, y, -D + 0.28, 0.085, 0.085, 0.24, 9, { solid: false, tint: [0xe86a9a, 0xf0c040, 0x7ac0a0, 0xe05a3a][i % 4]! }); k.cyl("paint", u, y + 0.24, -D + 0.28, 0.07, 0.06, 0.05, 9, { solid: false, tint: RED }); }); for (const u of [-1.2, -0.75, 1.1]) { pole(k, paint("woodLight"), [u, 0.95, -0.2], [u, 1.25, -0.2], 0.012); ball(k, "cloth", [u, 1.42, -0.2], 0.2, 0xf0a0c0); } }
    // sacks of prizes on the floor behind
    k.sack("cloth", -h + 0.6, 0.06, -D + 0.5, 0.7, 0.45, 0.5, 0.2, 0xc8b080); k.prop("cardboard_box_01", -h + 1.3, 0.06, -D + 0.4, 0.3);
  });
}

/** An eight-sided stall with a counter all round, heaped with prizes, under a hat you can land on. */
export function hoopla(k: Kit, x: number, z: number, tints: [number, number]) {
  const at = (a: number, q: number, y: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q], N = 16, R = 1.75, [c1, c2] = tints; k.cyl("wood", x, 0, z, R, R, 0.9, 16, { tint: 0xc0a888 }); k.cyl("woodLight", x, 0.9, z, R + 0.08, R + 0.08, 0.07, 16, { tint: 0xe8d0a8 });
  for (let i = 0; i < N; i++) { const p = (i / N) * TAU, q = ((i + 1) / N) * TAU; flat(k, "paint", [at(p, R + 0.03, 0.03), at(p, R + 0.03, 0.88), at(q, R + 0.03, 0.88), at(q, R + 0.03, 0.03)], i % 2 ? c1 : c2, false); }
  k.cyl("siding", x, 0.9, z, 0.5, 0.42, 1.9, 8, { tint: c1 }); for (let i = 0; i < 9; i++) { const a = i * 0.698, tall = 0.12 + (i % 3) * 0.12, p = at(a, 1.05 + (i % 2) * 0.25, 0.97); k.box(i % 2 ? "paint" : "woodLight", p[0], p[1], p[2], 0.26, tall, 0.26, { ...show, yaw: a, tint: i % 2 ? c2 : 0xffffff }); if (i % 3 === 0) k.prop("garden_gnome", p[0], p[1] + tall, p[2], -a + Math.PI / 2, 0.8); else if (i % 3 === 1) k.cyl("glass", p[0], p[1] + tall, p[2], 0.07, 0.05, 0.28, 8, { solid: false, tint: 0x6ab0a0 }); else teddy(k, [p[0], p[1] + tall, p[2]], 0.28, 0xd8a060); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4), p = at(a, R - 0.1, 0.95); k.cyl("paint", ...p, 0.05, 0.05, 1.85, 8, { tint: GOLD }); }
  const put = (r0: number, y0: number, r1: number, y1: number, both = true) => { for (let i = 0; i < N; i++) { const p = (i / N) * TAU, q = ((i + 1) / N) * TAU, f = r1 ? [at(p, r0, y0), at(p, r1, y1), at(q, r1, y1), at(q, r0, y0)] : [at(p, r0, y0), at(p, 0, y1), at(q, r0, y0)]; flat(k, "paint", f, i % 2 ? c1 : c2); if (both) flat(k, "paint", [...f].reverse(), 0xe8d8b8); } };
  put(2.15, 2.72, 0, 3.2); for (let i = 0; i < N; i++) { const p = (i / N) * TAU, q = ((i + 1) / N) * TAU; flat(k, "paint", [at(p, 2.16, 2.5), at(p, 2.16, 2.74), at(q, 2.16, 2.74), at(q, 2.16, 2.5)], i % 2 ? c2 : c1); k.box("lampWarm", ...at(p, 2.2, 2.44), 0.08, 0.08, 0.08, show); } k.lamp([x, 2.2, z + 1.5], 0xffc070, 10, 7); k.lamp([x, 2.2, z - 1.5], 0xffc070, 10, 7);
}

/** Pay box: a hatch each way, a flat top at 2.7 and just room behind it for one. */
export function payBox(k: Kit, x: number, z: number) {
  k.box("siding", x, 0, z, 1.7, 2.6, 1.7, { tint: NAVY, bevel: 0.02 }); k.box("paint", x, 2.6, z, 2, 0.12, 2, { tint: CREAM, bevel: 0.03 }); for (const e of [-1, 1]) { k.box("winWarm", x, 1.1, z + e * 0.86, 0.9, 0.75, 0.02, show); k.box("paint", x, 1.02, z + e * 0.93, 1.1, 0.06, 0.24, { ...show, tint: GOLD }); for (const g of [-0.48, 0, 0.48]) k.box("paint", x + g, 1.1, z + e * 0.88, 0.05, 0.78, 0.04, { ...show, tint: GOLD }); k.box("paint", x, 1.88, z + e * 0.88, 1.1, 0.07, 0.05, { ...show, tint: GOLD }); lampRow(k, [x - 0.9, 2.56, z + e * 1.03], [x + 0.9, 2.56, z + e * 1.03], 0.36); lampRow(k, [x + e * 1.03, 2.56, z - 0.9], [x + e * 1.03, 2.56, z + 0.9], 0.36); for (const y of [0.12, 0.62]) k.box("paint", x + e * 0.86, y + 0.4, z, 0.02, 0.4, 1.3, { ...show, tint: y < 0.5 ? RED : MUSTARD }); k.lamp([x, 2, z + e * 2], 0xffc070, 8, 7); }
}

/** Try your strength: a tall board, a bell on top, and a hammer nobody's put away. */
export function striker(k: Kit, x: number, z: number, yaw: number) { placed(k, [x, 0, z], yaw, () => { k.box("woodLight", 0, 0, 0, 1.3, 0.18, 1.4, { bevel: 0.02, tint: RED }); k.cyl("rubber", 0, 0.18, 0.35, 0.2, 0.18, 0.12, 12, { solid: false }); k.box("siding", 0, 0.18, -0.45, 0.55, 5.4, 0.16, { bevel: 0.01, tint: CREAM }); for (let i = 0; i < 9; i++) k.box("paint", 0, 0.75 + i * 0.52, -0.36, 0.4, 0.24, 0.02, { ...show, tint: [TEAL, MUSTARD, RED][Math.floor(i / 3)]! }); k.box("zinc", 0, 0.3, -0.34, 0.05, 5.1, 0.03, show); bell(k, { at: [0, 5.5, -0.35], outline: [[0.24, 0], [0.17, 0.17], [0.02, 0.24]], m: paint("zinc", 0xf0c860), own: () => k.dome("zinc", 0, 5.5, -0.35, 0.24, 1, 0xf0c860, false), solid: false, pivot: 5.74, toll: "chapel", pitch: 1.3, weight: 0.5, most: 0.25, clapper: false }); for (const e of [-1, 1]) for (let y = 0.6; y < 5.6; y += 0.42) k.box("lampWarm", e * 0.31, y, -0.4, 0.07, 0.07, 0.07, show); pole(k, paint("woodLight"), [0.45, 0.22, 0.2], [0.75, 0.95, -0.35], 0.03); k.box("wood", 0.45, 0.19, 0.2, 0.18, 0.18, 0.32, { solid: false, tint: 0xc8a070, bevel: 0.02 }); }); }

/** A showman's living wagon, 6 m long: carved and gilded, with a lantern roof you can lie on at 3.1. */
export function living(k: Kit, x: number, z: number, yaw: number, c1: number, c2: number) {
  placed(k, [x, 0, z], yaw, () => {
    const W = 1.12, L = 3, F = 0.78, E = 2.72; k.slab("siding", -W, W, F, E, -L, L, { bevel: 0, tint: c1 }); k.slab("paint", -W - 0.03, W + 0.03, F - 0.12, F + 0.04, -L - 0.03, L + 0.03, { ...show, tint: GOLD }); k.slab("paint", -W - 0.03, W + 0.03, F + 0.78, F + 0.84, -L - 0.03, L + 0.03, { ...show, tint: GOLD });
    // skirts down to the grass, so nobody is seen by their feet
    for (const e of [-1, 1]) { k.slab("wood", e > 0 ? W - 0.1 : -W + 0.04, e > 0 ? W - 0.04 : -W + 0.1, 0, F - 0.1, -L + 0.1, L - 0.1, { bevel: 0, tint: c2 }); k.slab("wood", -W + 0.1, W - 0.1, 0, F - 0.1, e > 0 ? L - 0.16 : -L + 0.1, e > 0 ? L - 0.1 : -L + 0.16, { bevel: 0, tint: c2 }); for (const w of [-1.9, 1.9]) { k.cyl("tyre", e > 0 ? W - 0.02 : -W - 0.16, 0.42, w, 0.42, 0.42, 0.18, 16, { solid: false, roll: -Math.PI / 2 }); k.cyl("paint", e > 0 ? W + 0.16 : -W - 0.19, 0.42, w, 0.24, 0.24, 0.03, 12, { solid: false, roll: -Math.PI / 2, tint: c2 }); } }
    prism(k, paint("zinc", 0xd8dcd8), "z", -L - 0.12, L + 0.12, [[-W - 0.12, E], [-W * 0.55, E + 0.24], [W * 0.55, E + 0.24], [W + 0.12, E], [W + 0.12, E - 0.06], [-W - 0.12, E - 0.06]]); k.slab("siding", -W * 0.5, W * 0.5, E + 0.2, E + 0.4, -L + 0.4, L - 0.4, { bevel: 0.01, tint: c2 }); k.slab("zinc", -W * 0.56, W * 0.56, E + 0.4, E + 0.46, -L + 0.3, L - 0.3, { bevel: 0.015, tint: 0xe8ece8 });
    for (const e of [-1, 1]) { for (const u of [-1.7, 0, 1.7]) { k.box("winWarm", e * (W + 0.012), F + 0.95, u, 0.02, 0.72, 0.62, show); for (const g of [-1, 1]) k.box("enamel", e * (W + 0.03), F + 0.92, u + g * 0.46, 0.04, 0.78, 0.26, { ...show, tint: c2 }); for (const [y, h] of [[F + 0.88, 0.07], [F + 1.68, 0.09]] as V2[]) k.box("paint", e * (W + 0.05), y, u, 0.09, h, 1.24, { ...show, tint: GOLD }); k.box("paint", e * (W + 0.035), F + 0.95, u, 0.02, 0.72, 0.04, { ...show, tint: CREAM }); } for (const u of [-2.55, -0.86, 0.86, 2.55]) k.box("paint", e * (W + 0.015), F + 0.2, u, 0.02, 0.44, 1.0, { ...show, tint: c2 }); for (const u of [-2.55, -0.86, 0.86, 2.55]) { k.box("paint", e * (W + 0.03), F + 0.31, u, 0.02, 0.22, 0.22, { ...show, pitch: Math.PI / 4, tint: GOLD }); for (const g of [-0.3, 0.3]) k.box("paint", e * (W + 0.03), F + 0.37, u + g, 0.02, 0.1, 0.1, { ...show, pitch: Math.PI / 4, tint: c1 }); } }
    // the door at the end, steps, and a stovepipe
    k.box("wood", 0, F, L + 0.02, 0.8, 1.72, 0.05, { ...show, tint: c2 }); k.box("winWarm", 0, F + 1.05, L + 0.05, 0.4, 0.4, 0.02, show); for (let i = 0; i < 3; i++) k.box("wood", 0, 0, L + 0.28 + i * 0.26, 0.9, 0.6 - i * 0.2, 0.27, { bevel: 0.01, tint: 0xb89878 }); k.box("winWarm", 0, F + 0.95, -L - 0.02, 0.6, 0.7, 0.03, show); k.box("paint", 0, F + 0.87, -L - 0.04, 1.3, 0.08, 0.08, { ...show, tint: GOLD }); k.box("paint", 0, F + 1.65, -L - 0.04, 1.3, 0.09, 0.08, { ...show, tint: GOLD }); for (const g of [-1, 1]) k.box("enamel", g * 0.46, F + 0.93, -L - 0.03, 0.27, 0.74, 0.04, { ...show, tint: c2 }); k.box("paint", 0, F + 0.2, -L - 0.02, 1.7, 0.44, 0.03, { ...show, tint: c2 }); k.cyl("rubber", 0.45, E + 0.15, -1.9, 0.07, 0.07, 0.9, 8, { solid: false }); k.cyl("zinc", 0.45, E + 1.0, -1.9, 0.14, 0.03, 0.14, 8, { solid: false });
  });
}

/** A cabinet of flashing lights that wants your money. Back at z 0. */
export function machine(k: Kit, x: number, z: number, yaw: number, i: number) { placed(k, [x, 0, z], yaw, () => { const c = [RED, NAVY, TEAL, MUSTARD, 0x7a3a6a][i % 5]!; k.slab("panel", -0.34, 0.34, 0, 1.7, 0, 0.62, { bevel: 0.03, tint: c }); k.slab("paint", -0.35, 0.35, 0.84, 0.92, 0.55, 0.86, { bevel: 0.02, tint: 0xd8d0c0 }); k.box((["winBlue", "neonRose", "lampTeal", "winWarm"] as const)[i % 4]!, 0, 1.02, 0.63, 0.5, 0.42, 0.02, show); k.box("lampAmber", 0, 1.5, 0.63, 0.56, 0.13, 0.02, show); k.box("zinc", 0, 0.3, 0.63, 0.3, 0.16, 0.03, show); for (const e of [-0.18, 0, 0.18]) ball(k, "lampAmber", [e, 0.94, 0.74], 0.03); }); }
/** Cable laid over the grass. */
export function cableRun(k: Kit, pts: V2[]) { limb(k, "rubber", pts.map(([x, z]): V3 => [x, 0.02, z]), () => 0.025, 5, { solid: false, soup: false }); }
