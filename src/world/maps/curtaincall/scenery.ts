import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { beam, mix, paint, pole, prism, unseen, type Paint, type V2 } from "../../parts/forms";
import { place } from "../../parts/plan";
import { rail, stairs, takeoff } from "../../parts/ways";

const PINE = 0xf0d0a4;
/** Painted sea, cut out of ply: a wave you can crouch behind, with the timber showing on the side the public never sees. */
export function waves(k: Kit, x0: number, x1: number, z: number, tint: number, high = 0.96) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.55)), p = (x1 - x0) / n, top = (i: number) => high - 0.02 + Math.abs(Math.sin(i * 0.9)) * 0.28;
  unseen(k, () => k.slab("woodLight", x0, x1, 0, high, z - 0.05, z + 0.05, { bevel: 0 }));
  for (let i = 0; i < n; i++) { const a = x0 + p * i, q: V2[] = [[a, 0], [a + p, 0], [a + p, top(i + 1)], [a, top(i)]]; prism(k, paint("paint", tint), "z", z, z + 0.05, q, false); prism(k, paint("woodLight", PINE), "z", z - 0.05, z, q, false); prism(k, paint("paint", 0xf0f8f8), "z", z + 0.05, z + 0.062, [[a, top(i) - 0.09], [a + p, top(i + 1) - 0.09], [a + p, top(i + 1)], [a, top(i)]], false); prism(k, paint("paint", shade(tint, 1.35)), "z", z + 0.05, z + 0.06, [[a, top(i) * 0.5], [a + p, top(i + 1) * 0.5], [a + p, top(i + 1) * 0.5 + 0.07], [a, top(i) * 0.5 + 0.07]], false); }
  for (let x = x0 + 0.5; x < x1; x += 1.7) { beam(k, paint("woodLight", PINE), [x, 0.05, z - 0.6], [x, high - 0.15, z - 0.05], 0.06); k.box("woodLight", x, 0, z - 0.35, 0.07, 0.06, 0.6, { solid: false, bevel: 0, tint: PINE }); k.sack("cloth", x, 0.05, z - 0.55, 0.3, 0.14, 0.24, 0.3, 0x8a7a60); }
}
/** A skerry of painted ply on a braced frame, taller than a person and thick enough to stop a round. */
export function rock(k: Kit, x: number, z: number, w: number, high: number, tint = 0x6a7888) {
  const at = (u: number, v: number): V2 => [x + u * w, v * high], shape = [at(-0.5, 0), at(0.5, 0), at(0.42, 0.62), at(0.12, 1), at(-0.24, 0.9), at(-0.46, 0.5)];
  prism(k, paint("paint", tint), "z", z - 0.05, z + 0.05, shape); prism(k, paint("paint", shade(tint, 1.4)), "z", z + 0.05, z + 0.066, [at(-0.2, 0.3), at(0.05, 0.45), at(0.1, 0.94), at(-0.2, 0.84)], false); prism(k, paint("paint", shade(tint, 0.7)), "z", z + 0.05, z + 0.066, [at(0.14, 0.12), at(0.42, 0.1), at(0.36, 0.56), at(0.2, 0.7)], false);
  // foam round its foot
  for (const [u0, u1, a, b] of [[-0.49, -0.2, 0.1, 0.06], [-0.2, 0.1, 0.06, 0.12], [0.1, 0.48, 0.12, 0.07]] as const) prism(k, paint("paint", 0xf0f8f8), "z", z + 0.05, z + 0.09, [at(u0, 0), at(u1, 0), at(u1, b), at(u0, a)], false);
  for (const e of [-0.25, 0.25]) { beam(k, paint("woodLight", PINE), [x + e * w, 0.05, z - 0.8], [x + e * w, high * 0.7, z - 0.06], 0.07); k.box("woodLight", x + e * w, 0, z - 0.45, 0.08, 0.07, 0.8, { solid: false, bevel: 0, tint: PINE }); }
}
export const DECK = 2.2;
/** The ship everybody drowns on in the third act. Painted on the house side, scaffolding on ours. Steps go up at both ends of the back. */
export function ship(k: Kit) {
  const z0 = -10.2, z1 = -7.4, L = 5.4, hull = paint("siding", 0x9c5c3c), trim = paint("paint", 0xe0b458);
  // decks and the hull the public sees
  k.slab("woodLight", -L, L, DECK - 0.14, DECK, z0, z1, { bevel: 0, tint: PINE }); for (let x = -L + 0.3; x < L; x += 0.3) k.slab("wood", x - 0.008, x + 0.008, DECK, DECK + 0.004, z0, z1, { solid: false, bevel: 0, tint: 0x7a5a40 });
  for (let i = 0; i < 6; i++) { const y0 = i * 0.53 + 0.01, f = (y: number) => L - 0.9 + (y / 3) * 1.6, stern = (y: number) => -L - (y / 3) * 0.35; prism(k, paint(hull.surf, shade(hull.tint, i % 2 ? 1 : 0.88)), "z", z1, z1 + 0.09, [[stern(y0), y0], [f(y0), y0], [f(y0 + 0.53), y0 + 0.525], [stern(y0 + 0.53), y0 + 0.525]]); }
  for (const y of [1.55, 3.14]) k.slab(trim.surf, -L - 0.25, L + 0.5, y, y + 0.1, z1 + 0.05, z1 + 0.16, { solid: false, bevel: 0.02, tint: trim.tint }); for (let i = 0; i < 6; i++) { const x = -4.4 + i * 1.5; k.box("paint", x, 0.85, z1 + 0.1, 0.6, 0.5, 0.05, { solid: false, bevel: 0.01, tint: GILTY }); k.box("rubber", x, 0.9, z1 + 0.12, 0.48, 0.4, 0.04, { solid: false, bevel: 0 }); }
  for (const s of [-1, 1]) rail(k, [s * (L - 0.04), DECK, z0 + 1.2], [s * (L - 0.04), DECK, z1], "wood"); rail(k, [-L, DECK, z0 + 0.04], [1.3, DECK, z0 + 0.04], "wood"); rail(k, [2.7, DECK, z0 + 0.04], [L, DECK, z0 + 0.04], "wood");
  // legs and braces behind
  for (const x of [-L + 0.1, -2.7, 0, 2.7, L - 0.1]) { for (const z of [z0 + 0.1, z1 - 0.15]) k.box("woodLight", x, 0, z, 0.12, DECK - 0.14, 0.12, { tint: PINE, bevel: 0 }); beam(k, paint("woodLight", PINE), [x, 0.1, z0 + 0.1], [x, DECK - 0.2, z1 - 0.15], 0.07); }
  for (const s of [-1, 1] as const) stairs(k, s * (L + 3.2), 0, z0 + 0.6, s > 0 ? "x-" : "x+", 1.1, DECK, { kind: "open", m: paint("woodLight", PINE), rails: [s > 0 ? 1 : -1], rail: "wood", run: 3.2 });
  // mast, yard, a sail furled out of the way, and a crow's nest under the clouds
  const m = -1.2, zz = -8.8; pole(k, paint("wood", 0xe4b488), [m, DECK, zz], [m, 5.35, zz], 0.16, true, 12); k.cyl("wood", m, 4.5, zz, 0.75, 0.95, 0.14, 14, { tint: 0xdcac80 }); k.cyl("wood", m, 4.64, zz, 0.95, 1.0, 0.5, 14, { solid: false, caps: false, tint: 0xd0a070 }); beam(k, paint("wood", 0xe4b488), [m - 2.9, 3.95, zz + 0.2], [m + 2.9, 3.95, zz + 0.2], 0.14); for (let i = 0; i < 6; i++) k.sack("cloth", m - 2.4 + i * 0.95, 3.6, zz + 0.2, 1.05, 0.32, 0.34, 0, 0xf0e4c8); for (const s of [-1, 1]) for (const e of [-0.5, 0.5]) k.cable([m + e * 0.4, 4.5, zz + 0.1], [m + e * 2 + s * 0.2, DECK, s > 0 ? z1 : z0], 0.02, 0.012);
  // the wheel, a barrel or two of nothing, and a cannon that goes pop
  k.box("wood", 3.6, DECK, -8.9, 0.3, 0.9, 0.3, { tint: 0xd0a070 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; beam(k, paint("wood", 0xe4b488), [3.43, DECK + 1.05, -8.9], [3.43, DECK + 1.05 + Math.sin(a) * 0.55, -8.9 + Math.cos(a) * 0.55], 0.04); const b = ((i + 1) / 8) * Math.PI * 2; beam(k, paint("wood", 0xe4b488), [3.43, DECK + 1.05 + Math.sin(a) * 0.42, -8.9 + Math.cos(a) * 0.42], [3.43, DECK + 1.05 + Math.sin(b) * 0.42, -8.9 + Math.cos(b) * 0.42], 0.05); }
  k.prop("wine_barrel_01", -4.2, DECK, -8.0, 0.4); k.prop("wine_barrel_01", -3.4, DECK, -7.85, 1.4); k.prop("wooden_crate_02", 1.2, DECK, -7.8, 1.5);
}
const GILTY = 0xe0b458;
/** A cloud on ropes, thick enough to stand on: flat on top, all billows in front. */
export function cloud(k: Kit, x: number, y: number, z: number, w: number, d: number, up: number) {
  k.slab("woodLight", x - w / 2, x + w / 2, y - 0.16, y, z - d / 2, z + d / 2, { bevel: 0, tint: PINE });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const cx = x + (i / 4 - 0.5) * w * 1.02, r = 0.42 + 0.2 * Math.sin(i * 2.1 + x + s) ** 2, cy = y - 0.3; disc(k, cx, cy, z + s * (d / 2 + 0.03 + (i % 2) * 0.03), r, s, i % 2 ? 0xe4e8f4 : 0xfafaff); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.cable([x + a * (w / 2 - 0.12), y, z + b * (d / 2 - 0.1)], [x + a * (w / 2 - 0.12), up, z + b * (d / 2 - 0.1)], 0, 0.016);
  for (const e of [-1, 1]) takeoff(k, [x - w / 2 + 0.3, z + e * (d / 2 - 0.12)], [x + w / 2 - 0.3, z + e * (d / 2 - 0.12)], y + 0.003);
}
/** Flat round of ply facing `s` along z. */
export function disc(k: Kit, x: number, y: number, z: number, r: number, s: number, tint: number, m: Paint["surf"] = "paint") { k.cyl(m, x, y, z - (s > 0 ? 0.03 : -0.03), r, r, 0.06, 20, { pitch: (s * Math.PI) / 2, solid: false, tint }); }
/** The moon: ply, muslin and a lot of light bulbs. */
export function moon(k: Kit, x: number, y: number, z: number, r: number, up: number) {
  disc(k, x, y, z, r, 1, 0xfff4d0, "limewash"); disc(k, x, y, z + 0.07, r * 0.94, 1, 0xfffcf0); for (const [a, b, q, t] of [[-0.35, 0.3, 0.24, 0xd8d8e8], [0.3, -0.1, 0.32, 0xdcdcea], [-0.15, -0.45, 0.16, 0xd4d4e6], [0.42, 0.45, 0.13, 0xd8d8e8]] as const) disc(k, x + a * r, y + b * r, z + 0.1, q * r, 1, t);
  for (const e of [-1, 1]) k.cable([x + e * r * 0.6, y + r * 0.7, z], [x + e * r * 0.6, up, z], 0, 0.02); for (const e of [-1, 1]) k.lamp([x + e * 1.6, y - 0.4, z + 2.2], 0xe0e8ff, 60, 18);
}
/** Side masking: a tall painted flat on a brace. */
export function flat(k: Kit, x: number, z: number, w: number, high: number, tint: number, trees = true) {
  k.slab("paint", x - w / 2, x + w / 2, 0, high, z - 0.04, z + 0.04, { bevel: 0, tint }); for (const e of [-1, 1]) k.slab("woodLight", x + e * (w / 2 - 0.05) - 0.05, x + e * (w / 2 - 0.05) + 0.05, 0, high, z - 0.1, z - 0.04, { solid: false, bevel: 0, tint: PINE }); for (const y of [0, high * 0.5, high - 0.1]) k.slab("woodLight", x - w / 2, x + w / 2, y, y + 0.1, z - 0.1, z - 0.04, { solid: false, bevel: 0, tint: PINE }); beam(k, paint("woodLight", PINE), [x, 0.05, z - 1.3], [x, high * 0.7, z - 0.1], 0.07); k.box("rubber", x, 0, z - 1.3, 0.3, 0.16, 0.26, { solid: false, bevel: 0.02 });
  // rocks and spray painted down it
  if (trees) for (let i = 0; i < 5; i++) { const r = mix(0.3, 0.75, k.rand()), cx = k.rand(x - w / 2 + r, x + w / 2 - r), cy = k.rand(0.4, high * 0.62); if (r < w / 2) disc(k, cx, cy, z + 0.055 + i * 0.004, r * 0.9, 1, shade(tint, i % 2 ? 1.45 : 0.72)); }
}
/** Rolled cloths, hampers and whatever else never got struck. */
export function rolls(k: Kit, x: number, y: number, z: number, long: number, n = 4) { for (let i = 0; i < n; i++) { const r = 0.17, row = i < 3 ? 0 : 1; pole(k, paint("cloth", k.pick([0x8aa0b8, 0xd8c8a0, 0xa86858, 0x7a9a80])), [x + (i % 3) * 0.36 + row * 0.18, y + r + row * 0.3, z], [x + (i % 3) * 0.36 + row * 0.18, y + r + row * 0.3, z + long], r, true, 9); } }
export function hamper(k: Kit, x: number, y: number, z: number, yaw = 0) { place(k, { x, y, z, yaw }, () => { k.box("thatch", 0, 0.05, 0, 1.15, 0.72, 0.7, { tint: 0xe0c088, bevel: 0.03 }); k.box("thatch", 0, 0.77, 0, 1.2, 0.12, 0.75, { tint: 0xc8a468, bevel: 0.03 }); for (const e of [-0.38, 0.38]) k.box("wood", e, 0.04, 0, 0.07, 0.87, 0.77, { solid: false, bevel: 0, tint: 0xa07054 }); }); }
/** Costumes on a wheeled rail. */
export function costumes(k: Kit, x: number, y: number, z: number, yaw: number) { place(k, { x, y, z, yaw }, () => { for (const e of [-1, 1]) { pole(k, paint("enamel", 0xb8c0c4), [e * 0.9, 0.05, 0], [e * 0.9, 1.75, 0], 0.025); k.box("enamel", e * 0.9, 0.04, 0, 0.05, 0.05, 0.55, { solid: false, bevel: 0, tint: 0x888888 }); } pole(k, paint("enamel", 0xb8c0c4), [-0.9, 1.75, 0], [0.9, 1.75, 0], 0.025); for (let i = 0; i < 9; i++) { const c = k.pick([0xb83a42, 0x3a5a98, 0xe0b458, 0x3f7a5a, 0xf0e4d0, 0x7a3f78]), h = k.rand(0.9, 1.25); prism(k, paint("carpet", c), "x", -0.8 + i * 0.19, -0.68 + i * 0.19, [[-0.14, 1.68], [0.14, 1.68], [0.27, 1.68 - h], [-0.27, 1.68 - h]], false); } unseen(k, () => k.box("cloth", 0, 0, 0, 1.8, 1.7, 0.3, { bevel: 0 })); }); }
/** Dressing table with a ring of bulbs. */
export function vanity(k: Kit, x: number, y: number, z: number, yaw: number) { place(k, { x, y, z, yaw }, () => { k.slab("wood", -0.7, 0.7, 0, 0.78, 0, 0.5, { tint: 0xe8d8c0, bevel: 0.01 }); k.slab("wood", -0.55, 0.55, 0.85, 1.85, 0.02, 0.07, { solid: false, tint: 0xc8a050, bevel: 0.01 }); k.slab("pane", -0.46, 0.46, 0.94, 1.76, 0.07, 0.085, { solid: false, bevel: 0, tint: 0xffffff }); for (const e of [-0.505, 0.505]) for (let i = 0; i < 5; i++) k.cyl("lampWarm", e, 0.98 + i * 0.18, 0.08, 0.035, 0.02, 0.05, 7, { pitch: Math.PI / 2, solid: false }); k.lamp([0, 1.5, 1.5], 0xffd8a8, 9, 6); for (const [u, c] of [[-0.4, 0xb83a42], [-0.2, 0xe0b458], [0.35, 0x3a5a98]] as const) k.cyl("enamel", u, 0.78, 0.25, 0.04, 0.035, 0.12, 8, { solid: false, tint: c }); }); }
