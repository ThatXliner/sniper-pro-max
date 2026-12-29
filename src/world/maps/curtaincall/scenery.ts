import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { beam, mix, on, paint, pole, prism, spot, type Face, type V2, type V3 } from "../../parts/forms";
import { blend, instead, lathe, luck, lump, near, pare, seen, under, type Lathe, type Luck } from "../../parts/hand";
import { gull, write } from "../../parts/odds";
import { rgb, skin } from "../../parts/mesh";
import { hung } from "../../parts/hung";
import { item } from "../../parts/inside";
import { place } from "../../parts/plan";
import { rail, stairs, takeoff } from "../../parts/ways";
import { cast, cord, cut, hoop, lying, mould, oval, plush, rod, sheet, topper, wicker, type Copy } from "./craft";

const PINE = 0xf0d0a4, GILTY = 0xe0b458, FOAM = 0xf0f8f8, TAU = Math.PI * 2;
/** Up the skin of something: a colour for each row. */
const rows = (...hex: number[]) => { const c = hex.map((h) => rgb(h)); return (_: number, j: number): V3 => c[Math.min(j, c.length - 1)]!; };
/** A bag of sand, tied at the neck. 35 triangles. */
export const sandbag = (g: Kit, x: number, y: number, z: number, yaw: number, s = 1) => plush(g, () => lathe(g, "carpet", [x, y, z], [[0.15 * s, 0], [0.17 * s, 0.09 * s], [0.04 * s, 0.17 * s], [0.07 * s, 0.22 * s]], { seg: 7, yaw, tint: rows(0x8a7450, 0xc0a478, 0xb89c70, 0xd0b488), dent: (u) => 1 + 0.18 * Math.sin(u * TAU * 2) }));
/** Timber that holds a flat up from behind: a sloping brace and a foot, with `ballast` to go on it. */
function brace(g: Kit, x: number, z: number, deep: number, high: number) { beam(g, paint("woodLight", PINE), [x, 0.05, z - deep], [x, high, z - 0.05], 0.06); g.box("woodLight", x, 0, z - deep / 2, 0.08, 0.06, deep, { bevel: 0, tint: PINE }); }
const ballast = (g: Kit, x: number, z: number, deep: number) => sandbag(g, x, 0.05, z - deep + 0.08, x * 7);

/** Painted sea, cut out of ply: a wave you can crouch behind, with the timber showing on the side the public never sees. */
export function waves(k: Kit, x0: number, x1: number, z: number, tint: number, high = 0.96) {
  instead(k, () => k.slab("woodLight", x0, x1, 0, high, z - 0.05, z + 0.05, { bevel: 0 }), (g) => { 
    // it rocks on its foot when it's hit or somebody runs along it. The bags that hold it down stay put
    hung(g, [(x0 + x1) / 2, 0, z], () => {
    const n = Math.max(2, Math.round((x1 - x0) / 1.05)), p = (x1 - x0) / n, fine = 6, N = n * fine, X = (i: number) => x0 + (i / fine) * p, bow = (i: number, off = 0) => { const t = (((i / fine + off) % 1) + 1) % 1; return (Math.abs(t - 0.5) * 2) ** 1.7; };
    // every crest a little different, and each leans the way the wind goes
    const top = (i: number) => high - 0.05 + bow(i) * (0.2 + 0.06 * Math.sin(Math.round(i / fine) * 2.4)), lean = (i: number, h: number) => X(i) + (i % N ? 0.12 * bow(i) * Math.max(0, h - 0.6) : 0), strip = (o: number, low: (i: number) => number, hi: (i: number) => number, c: Lathe["tint"], mid?: (i: number) => number) => skin(g, "paint", Array.from({ length: N + 1 }, (_, i) => (mid ? [low, mid, hi] : [low, hi]).map((f): V3 => [lean(i, f(i)), f(i), z + o])), { tint: c, soup: false, solid: false });
    strip(0.05, () => 0, top, rows(shade(tint, 0.42), shade(tint, 0.95), shade(tint, 1.3)), (i) => top(i) * 0.62);
    strip(0.056, (i) => top(i) - 0.05 - 0.1 * bow(i), top, rows(0xc8e4e8, FOAM)); for (const [h, off, w] of [[0.66, 0.5, 0.05], [0.36, 0, 0.04], [0.1, 0.5, 0.03]] as const) strip(0.055, (i) => h - 0.03 + bow(i, off) * 0.16, (i) => h - 0.03 + bow(i, off) * 0.16 + w * (0.4 + bow(i, off)), rows(blend(tint, 0xffffff, 0.55)));
    skin(g, "woodLight", Array.from({ length: N + 1 }, (_, i) => [[lean(N - i, 0), 0, z - 0.05], [lean(N - i, top(N - i)), top(N - i), z - 0.05], [lean(N - i, top(N - i)), top(N - i), z + 0.05]] as V3[]), { tint: PINE, soup: false, solid: false, crease: 0.8 });
    for (const e of [0, 1]) { const x = e ? x1 : x0, c: V3[] = [[x, 0, z - 0.05], [x, 0, z + 0.05], [x, top(e * N), z + 0.05], [x, top(e * N), z - 0.05]]; g.poly("woodLight", e ? c.reverse() : c, [e ? 1 : -1, 0, 0], c.map((q) => [q[2], q[1]]), PINE, false); }
    for (let x = x0 + 0.5; x < x1; x += 1.7) brace(g, x, z, 0.62, high - 0.15);
    }, { yoke: [1, 0], most: 0.07, weight: 3, beat: 7, dies: 0.1, light: true, solid: true }); for (let x = x0 + 0.5; x < x1; x += 1.7) ballast(g, x, z, 0.62);
  });
}
/** A skerry of painted ply on a braced frame, taller than a person and thick enough to stop a round. Cut in facets, lit from the left, and somebody has moved in on top. */
export function rock(k: Kit, x: number, z: number, w: number, high: number, tint = 0x6a7888) {
  const at = (u: number, v: number): V2 => [x + u * w, v * high], shape = [at(-0.5, 0), at(0.5, 0), at(0.42, 0.62), at(0.12, 1), at(-0.24, 0.9), at(-0.46, 0.5)];
  instead(k, () => prism(k, paint("paint", tint), "z", z - 0.05, z + 0.05, shape), (g) => {
    const l = luck([x, 0, z], 3), f: Face = { k: g, side: "z+", at: z }, edge: V2[] = [[-0.5, 0], [-0.17, 0], [0.17, 0], [0.5, 0], [0.48, 0.32], [0.41, 0.6], [0.3, 0.7], [0.13, 1], [-0.02, 0.92], [-0.13, 0.96], [-0.27, 0.84], [-0.36, 0.55], [-0.46, 0.45]], A: V2 = [-0.2, 0.42], B: V2 = [0.2, 0.36], C: V2 = [0.02, 0.7];
    const tri = (p: V2, q: V2, r: V2, t: number) => cut(f, "paint", [p, q, r].map(([u, v]) => at(u, v)), 0.05, blend(shade(tint, t * l(0.92, 1.08)), 0x8a70a0, t < 0.8 ? 0.2 : 0)), E = (i: number) => edge[i]!;
    for (const [i, j, m, t] of [[0, 1, A, 0.75], [1, 2, B, 0.6], [2, 3, B, 0.45], [3, 4, B, 0.5], [4, 5, B, 0.6], [5, 6, B, 0.72], [6, 7, C, 0.7], [7, 8, C, 1.15], [8, 9, C, 1.6], [9, 10, C, 1.75], [10, 11, A, 1.5], [11, 12, A, 1.3], [12, 0, A, 1.05]] as const) tri(E(i), E(j), m, t); tri(A, E(1), B, 0.85); tri(A, B, C, 1.05); tri(B, E(6), C, 0.8); tri(C, E(10), A, 1.35);
    // the edge of the ply, the bare back, spray round its foot
    skin(g, "woodLight", [...edge.slice(3), E(0)].map(([u, v]) => { const [a, b] = at(u, v); return [[a, b, z - 0.05], [a, b, z + 0.05]] as V3[]; }), { tint: PINE, soup: false, solid: false, crease: 0.99 }); cut({ k: g, side: "z-", at: z - 0.05 }, "woodLight", edge.map(([u, v]) => at(u, v)), 0, PINE);
    const n = 12; for (const [o, h, c, s] of [[0.066, 0.3, 0xa8ccd4, 1], [0.08, 0.2, FOAM, 2.3]] as const) skin(g, "paint", Array.from({ length: n + 1 }, (_, i): V3[] => { const u = -0.52 + (1.04 * i) / n; return [[x + u * w, 0, z + o], [x + u * w, h * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.3 + s + x))), z + o]]; }), { tint: c, soup: false, solid: false });
    for (const e of [-0.25, 0.25]) { brace(g, x + e * w, z, 0.82, high * 0.7); ballast(g, x + e * w, z, 0.82); } gull(g, [x + 0.11 * w, high * 0.985, z], l(-0.6, 0.6));
  });
}
export const DECK = 2.2;
/** The ship everybody drowns on in the third act. Painted on the house side, scaffolding on ours. Steps go up at both ends of the back. */
export function ship(k: Kit) {
  const z0 = -10.2, z1 = -7.4, L = 5.4, f = (y: number) => L - 0.9 + (y / 3) * 1.6, stern = (y: number) => -L - (y / 3) * 0.35, pine = paint("woodLight", PINE), spar = paint("wood", 0xe4b488);
  // decks, and the hull the public sees
  pare(k, () => k.slab("woodLight", -L, L, DECK - 0.14, DECK, z0, z1, { bevel: 0, tint: PINE }), (_x, _y, z) => z > 0.9);
  instead(k, () => { for (let i = 0; i < 6; i++) { const y0 = i * 0.53 + 0.01; prism(k, paint("siding", 0x9c5c3c), "z", z1, z1 + 0.09, [[stern(y0), y0], [f(y0), y0], [f(y0 + 0.53), y0 + 0.525], [stern(y0 + 0.53), y0 + 0.525]]); } }, (g) => {
    const side: Face = { k: g, side: "z+", at: z1 }, top = 3.19, strake = (y: number, h: number, tint: number, o = 0.09) => cut(side, "wood", [[stern(y), y], [f(y), y], [f(y + h), y + h], [stern(y + h), y + h]], o, tint);
    lying(g, () => [0x6a4038, 0x7a4a3c, 0xd08058, 0xc47850, 0xd08458, 0xb86c48].forEach((c, i) => { const h = top / 6; strake(i * h, h, c); if (i) strake(i * h - 0.012, 0.024, 0x3a2420, 0.092); })); cut({ k: g, side: "z-", at: z1 }, "woodLight", [[stern(0), 0], [f(0), 0], [f(top), top], [stern(top), top]], 0, PINE);
    for (const [y, t] of [[1.5, GILTY], [top, GILTY]] as const) { beam(g, paint("enamel", t), [stern(y) - 0.04, y, z1 + 0.09], [f(y) + 0.06, y, z1 + 0.09], 0.15, 0.09); } beam(g, spar, [f(0) + 0.02, 0, z1 + 0.05], [f(top) + 0.02, top, z1 + 0.05], 0.16, 0.12); beam(g, spar, [stern(0) - 0.02, 0, z1 + 0.05], [stern(top) - 0.02, top, z1 + 0.05], 0.14, 0.1);
    // round ports with somebody's lamp on in one, the sea along her foot, and her name
    for (let i = 0; i < 6; i++) { const x = -4.4 + i * 1.6, at: V3 = [x, 1.02, z1 + 0.09]; lathe(g, "enamel", at, [[0.3, 0], [0.27, 0.05], [0.22, 0.02]], { seg: 12, pitch: Math.PI / 2, tint: GILTY }); cut(side, i === 4 ? "lampAmber" : "paint", oval(x, 1.02, 0.23, 0.23, 12), 0.1, i === 4 ? 0x907050 : 0x24384a); if (i !== 4) cut(side, "paint", [[x - 0.12, 0.98], [x - 0.02, 0.98], [x + 0.1, 1.16], [x + 0.02, 1.18]], 0.104, 0x5a7a90); }
    write(g, "UNSINKABLE 2", [2.6, 2.33, z1 + 0.105], [1, 0, 0], [0, 1, 0], 0.4, 0xf4dca0, { middle: true, thick: 0.06, s: "enamel" });
    // who else but
    { const x = f(top) + 0.02, z = z1 + 0.05, gold = rgb(0xf0b430); lump(g, "paint", [x, top + 0.2, z], [0.42, 0.27, 0.26], (_u, j) => (j ? gold : rgb(0xd89020)), { seg: 9, rows: 3 }); lump(g, "paint", [x + 0.27, top + 0.58, z], [0.21, 0.21, 0.2], () => gold, { seg: 9, rows: 3 }); lathe(g, "paint", [x - 0.3, top + 0.24, z], [[0.13, 0], [0.09, 0.16], [0, 0.3]], { seg: 5, roll: Math.PI / 4, tint: 0xd89020 }); lathe(g, "paint", [x + 0.44, top + 0.55, z], [[0.09, 0], [0.085, 0.08], [0, 0.22]], { seg: 6, roll: -Math.PI / 2, tint: 0xe07828 });
      for (const e of [-1, 1]) { const h: Face = { k: g, side: e > 0 ? "z+" : "z-", at: z }; cut(h, "paint", oval(x + 0.35, top + 0.64, 0.05, 0.06, 8), 0.185, 0xfaf4e4); cut(h, "paint", oval(x + 0.37, top + 0.64, 0.024, 0.032, 6), 0.19, 0x201c1c); cut(h, "paint", [[x - 0.26, top + 0.22], [x - 0.1, top + 0.1], [x + 0.14, top + 0.2], [x + 0.1, top + 0.32], [x - 0.14, top + 0.33]], 0.262, 0xd89020); } } rod(g, "wood", [f(top) - 0.6, top - 0.1, z1 + 0.05], [f(top) + 1.5, top + 0.55, z1 + 0.05], 0.07, 0xe4b488, 6, 0.04);
  });
  for (const s of [-1, 1]) rail(k, [s * (L - 0.04), DECK, z0 + 1.2], [s * (L - 0.04), DECK, z1], "wood"); rail(k, [-L, DECK, z0 + 0.04], [1.3, DECK, z0 + 0.04], "wood"); rail(k, [2.7, DECK, z0 + 0.04], [L, DECK, z0 + 0.04], "wood");
  // legs and braces behind
  for (const x of [-L + 0.1, -2.7, 0, 2.7, L - 0.1]) { for (const z of [z0 + 0.1, z1 - 0.15]) pare(k, () => k.box("woodLight", x, 0, z, 0.12, DECK - 0.14, 0.12, { tint: PINE, bevel: 0 }), (_x, y) => Math.abs(y) > 0.9); beam(k, pine, [x, 0.1, z0 + 0.1], [x, DECK - 0.2, z1 - 0.15], 0.07); }
  for (const s of [-1, 1] as const) stairs(k, s * (L + 3.2), 0, z0 + 0.6, s > 0 ? "x-" : "x+", 1.1, DECK, { kind: "open", m: pine, rails: [s > 0 ? 1 : -1], rail: "wood", run: 3.2 });
  // mast, yard, a sail furled out of the way, and a crow's nest under the clouds
  const m = -1.2, zz = -8.8; pole(k, spar, [m, DECK, zz], [m, 5.35, zz], 0.16, true, 12);
  instead(k, () => k.cyl("wood", m, 4.5, zz, 0.75, 0.95, 0.14, 14, { tint: 0xdcac80 }), (g) => { const n = 14; lathe(g, "wood", [m, 4.38, zz], [[0.16, 0], [0.62, 0.12], [0.95, 0.26], [1.0, 0.76], [0.93, 0.76], [0.88, 0.26], [0.16, 0.26]], { seg: n, tint: (u, j) => rgb(shade(j > 4 ? 0x9a7050 : 0xd8a878, Math.round(u * n) % 2 ? 1 : 0.78)) }); for (const h of [0.36, 0.64]) lathe(g, "enamel", [m, 4.38 + h, zz], [[0.975 + (h - 0.36) * 0.09, 0], [0.985 + (h - 0.36) * 0.09, 0.07]], { seg: n, tint: 0x3a3e44 }); });
  seen(k, (g) => {
    for (const s of [-1, 1]) rod(g, "wood", [m, 3.95, zz + 0.2], [m + s * 2.95, 3.95, zz + 0.2], 0.08, 0xe4b488, 7, 0.045); const c = rgb(0xf4e8cc), knots = 7, line: V2[] = []; for (let i = 0; i <= knots * 2; i++) line.push([i === 0 || i === knots * 2 ? 0.05 : i % 2 ? 0.2 : 0.11, (i / knots / 2) * 5.4]);
    lathe(g, "paint", [m + 2.7, 3.76, zz + 0.2], line, { seg: 8, roll: Math.PI / 2, tint: (u, j) => { const q = (j % 2 ? 1 : 0.6) * (0.85 + 0.15 * Math.cos(u * TAU * 4)); return [c[0] * q, c[1] * q, c[2] * q]; }, dent: (u, j) => 1 + (j % 2 ? 0.14 : 0) * Math.cos(u * TAU * 4) }); for (let i = 1; i < knots; i++) lathe(g, "enamel", [m + 2.7 - (i / knots) * 5.4 + 0.03, 3.79, zz + 0.2], [[0.17, 0], [0.17, 0.06]], { seg: 7, roll: Math.PI / 2, tint: 0xa88450 });
    // shrouds with rungs of rope
    for (const s of [-1, 1]) { const foot = s > 0 ? z1 : z0, P = (e: number, t: number): V3 => [m + mix(e * 0.4, e * 2 + s * 0.2, t), mix(4.45, DECK, t), mix(zz + s * 0.12, foot, t)]; for (const e of [-0.5, 0, 0.5]) rod(g, "enamel", P(e, 0), P(e, 1), 0.014, 0x9a7a50, 3); for (let i = 1; i < 7; i++) cord(g, "enamel", [P(-0.5, i / 7), P(0, i / 7 + 0.01), P(0.5, i / 7)], 0.009, 0xb8986a, 3); }
    // the wheel, bolted to its post
    const hub: V3 = [3.36, DECK + 1.05, -8.9]; hoop(g, "wood", hub, [0, 0, 1], [0, 1, 0], 0.4, 0.07, 0.06, 0xd89868, 16); hoop(g, "enamel", [hub[0] - 0.034, hub[1], hub[2]], [0, 0, 1], [0, 1, 0], 0.4, 0.025, 0.01, GILTY, 16); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, y = Math.sin(a), z = Math.cos(a); rod(g, "wood", hub, [hub[0], hub[1] + y * 0.44, hub[2] + z * 0.44], 0.02, 0xe4b488, 4); lathe(g, "wood", [hub[0], hub[1] + y * 0.44, hub[2] + z * 0.44], [[0.02, 0], [0.03, 0.1], [0, 0.125]], { seg: 5, pitch: Math.PI / 2 - a, tint: i === 2 ? 0xf0d070 : 0xe4b488 }); } lathe(g, "enamel", [3.46, hub[1], hub[2]], [[0.1, 0], [0.09, 0.14], [0, 0.17]], { seg: 9, roll: Math.PI / 2, tint: GILTY });
    lathe(g, "enamel", [3.62, DECK + 0.9, -8.9], [[0.17, 0], [0.16, 0.1], [0.08, 0.2], [0, 0.23]], { seg: 10, tint: GILTY });
  });
  k.box("wood", 3.6, DECK, -8.9, 0.3, 0.9, 0.3, { tint: 0xd0a070, bevel: 0 });
  k.prop("wine_barrel_01", -4.2, DECK, -8.0, 0.4); k.prop("wine_barrel_01", -3.4, DECK, -7.85, 1.4); k.prop("wooden_crate_02", 1.2, DECK, -7.8, 1.5);
}
/** One billow, flat at the back and full in front, white on top and violet underneath. `s` is the way it faces along z. */
function puff(g: Kit, x: number, y: number, z: number, r: number, s: number, l: Luck, both = false) { const a = rgb(0xffffff), b = rgb(l.pick([0xa8b0d8, 0xb8b0dc, 0xb0bce0])), n = 11; lathe(g, "paint", [x, y, z], both ? [[0, -0.02], [r, -0.02], [r, 0.02], [0, 0.07]] : [[r, -0.02], [r, 0.02], [0, 0.07]], { seg: n, pitch: (s * Math.PI) / 2, tint: (u, j) => { const q = both ? j - 1 : j, up = q > 1 || q < 0 ? 0.7 : 0.5 - 0.5 * s * Math.sin(u * TAU), t = Math.max(0, Math.min(1, up * 1.3)); return [mix(b[0], a[0], t), mix(b[1], a[1], t), mix(b[2], a[2], t)]; } }); }
/** A cloud on ropes, thick enough to stand on: flat on top, all billows in front. */
export function cloud(k: Kit, x: number, y: number, z: number, w: number, d: number, up: number) {
  k.slab("woodLight", x - w / 2, x + w / 2, y - 0.16, y, z - d / 2, z + d / 2, { bevel: 0, tint: PINE });
  seen(k, (g) => {
    const l = luck([x, y, z], 4); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const cx = x + (i / 5 - 0.5) * w * 1.02, r = (i % 5 ? 0.46 : 0.36) + l(0, 0.14); puff(g, cx, y - 0.26 - (i % 2) * 0.12, z + s * (d / 2 + 0.05 + (i % 2) * 0.05), r, s, l, true); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const px = x + a * (w / 2 - 0.12), pz = z + b * (d / 2 - 0.1); rod(g, "enamel", [px, y, pz], [px, up, pz], 0.016, 0xb89c70, 4); hoop(g, "enamel", [px, y + 0.05, pz], [1, 0, 0], [0, 1, 0], 0.05, 0.02, 0.02, 0x3a3e44, 6); }
  });
  for (const e of [-1, 1]) takeoff(k, [x - w / 2 + 0.3, z + e * (d / 2 - 0.12)], [x + w / 2 - 0.3, z + e * (d / 2 - 0.12)], y + 0.003);
}
/** A small one that only hangs there. */
export function cloudlet(k: Kit, x: number, y: number, z: number, s: number, up: number) { seen(k, (g) => hung(g, [x, up, z], () => { const l = luck([x, y, z], 5); for (const [a, b, r, o] of [[0, 0.25, 0.8, 0], [-0.9, 0, 0.6, 0.05], [0.9, 0, 0.55, 0.06], [0.3, -0.1, 0.5, 0.1]] as const) puff(g, x + a * s, y + b * s, z + o, r * s, 1, l, true); for (const e of [-0.8, 0.8]) rod(g, "enamel", [x + e * s, y + 0.3, z], [x + e * s, up, z], 0.012, 0xb89c70, 3); }, { weight: 1.5, most: 0.25, dies: 0.08, hit: "cloth" })); }
/** The moon: ply, muslin and a lot of light bulbs. She's dozed off, it's a long opera. */
export function moon(k: Kit, x: number, y: number, z: number, r: number, up: number) {
  seen(k, (g) => { hung(g, [x, up, z], () => {
    const f: Face = { k: g, side: "z+", at: z }, n = 28; lathe(g, "paint", [x, y, z], [[r, 0], [r, 0.07], [r * 0.9, 0.1], [0, 0.1]], { seg: n, pitch: Math.PI / 2, tint: rows(0xc8a868, 0xf8d890, 0xfff0c8, 0xfffcf0) });
    const put = (pts: V2[], o: number, t: number) => cut(f, "paint", pts.map(([a, b]) => [x + a * r, y + b * r]), 0.1 + o, t); for (const [a, b, q, t] of [[-0.62, 0.4, 0.17, 0xe8dcc8], [0.62, -0.28, 0.2, 0xe8dcc8], [-0.2, -0.74, 0.12, 0xe4d8c4], [0.5, 0.62, 0.11, 0xe4d8c4], [0.1, 0.8, 0.07, 0xe8dcc8]] as const) { put(oval(a, b, q, q, 12), 0.006, t); put(oval(a + 0.02, b - 0.02, q * 0.78, q * 0.78, 12), 0.012, shade(t, 1.12)); }
    const arc = (cx: number, cy: number, a: number, b: number, from: number, to: number, w: number, t: number, m = 8) => { for (let i = 0; i < m; i++) { const P = (j: number, q: number): V2 => { const e = mix(from, to, j / m), wide = q * w * Math.sin(Math.PI * Math.max(0.12, Math.min(0.88, j / m))); return [cx + Math.cos(e) * (a + wide), cy + Math.sin(e) * (b + wide)]; }; put([P(i, -0.5), P(i, 0.5), P(i + 1, 0.5), P(i + 1, -0.5)], 0.018, t); } };
    for (const e of [-1, 1]) { put(oval(e * 0.42, -0.14, 0.13, 0.09, 12), 0.008, 0xf4c0b0); arc(e * 0.28, 0.16, 0.13, 0.1, Math.PI, TAU, 0.045, 0x6a5060); arc(e * 0.28, 0.2, 0.17, 0.15, Math.PI * 0.2, Math.PI * 0.8, 0.03, 0xb09880, 6); } arc(0, -0.2, 0.22, 0.16, Math.PI * 1.12, Math.PI * 1.88, 0.05, 0xa05050); put([[-0.03, 0.02], [-0.07, -0.13], [0.05, -0.12]], 0.018, 0xe0c8a8);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; lathe(g, "lampWarm", [x + Math.cos(a) * r * 0.955, y + Math.sin(a) * r * 0.955, z + 0.08], [[0.055, 0], [0, 0.08]], { seg: 5, pitch: Math.PI / 2 }); } for (const e of [-1, 1]) rod(g, "enamel", [x + e * r * 0.6, y + r * 0.78, z], [x + e * r * 0.6, up, z], 0.02, 0xb89c70, 4);
  }, { yoke: [1, 0], weight: 3, most: 0.09, dies: 0.05, hit: "wood" });
  });
  for (const e of [-1, 1]) k.lamp([x + e * 1.6, y - 0.4, z + 2.2], 0xe0e8ff, 60, 18);
}
/** Side masking: a tall painted flat on a brace. A coast at dusk, with cypresses on it. */
export function flat(k: Kit, x: number, z: number, w: number, high: number, tint: number, trees = true) {
  instead(k, () => { k.slab("paint", x - w / 2, x + w / 2, 0, high, z - 0.04, z + 0.04, { bevel: 0, tint }); if (trees) for (let i = 0; i < 5; i++) { const r = mix(0.3, 0.75, k.rand()); k.rand(x - w / 2 + r, x + w / 2 - r); k.rand(0.4, high * 0.62); } }, (g) => {
    const l = luck([x, 0, z], 6), f: Face = { k: g, side: "z+", at: z }, a = x - w / 2, b = x + w / 2, m = 6, sky = l.pick([[0xe8b890, 0x8a90a8], [0xe0a898, 0x7a80a8], [0xd8c0a0, 0x6a8aa0]] as const), sea = 1.5;
    skin(g, "paint", [a, b].map((u) => [[u, sea, z + 0.04], [u, mix(sea, high, 0.45), z + 0.04], [u, high, z + 0.04]] as V3[]), { tint: rows(sky[0], blend(sky[0], sky[1], 0.7), shade(sky[1], 0.7)), soup: false, solid: false }); for (const s of [-1, 1]) cut({ k: g, side: s > 0 ? "x+" : "x-", at: x + (s * w) / 2 }, "woodLight", [[z - 0.04, 0], [z + 0.04, 0], [z + 0.04, high], [z - 0.04, high]], 0, PINE); cut({ k: g, side: "z-", at: z - 0.04 }, "limewash", [[a, 0], [b, 0], [b, high], [a, high]], 0, 0xc8b89c);
    const band = (o: number, h: (i: number) => number, low: number, c0: number, c1: number) => skin(g, "paint", Array.from({ length: m + 1 }, (_, i) => [[mix(a, b, i / m), low, z + o], [mix(a, b, i / m), h(i), z + o]] as V3[]), { tint: rows(c0, c1), soup: false, solid: false }), q = l(0, 9);
    const sun = x + l(-0.5, 0.5); cut(f, "paint", oval(sun, sea + l(0.7, 1.2), 0.3, 0.3, 14), 0.044, 0xf8e0b0); band(0.048, (i) => sea + 0.35 + 0.3 * Math.sin(i * 0.9 + q), sea - 0.1, 0x7088a0, 0x90a0b4); band(0.052, () => sea, 0.6, shade(tint, 0.7), shade(tint, 1.25)); for (let i = 0; i < 4; i++) { const u = sun + l(-0.25, 0.25), y = sea - 0.12 - i * 0.16, e = 0.3 - i * 0.04; cut(f, "paint", [[u - e, y], [u, y - 0.02], [u + e, y], [u, y + 0.02]], 0.056, 0xf4d8b0); }
    band(0.06, (i) => 0.85 + 0.28 * Math.sin(i * 1.1 + q * 2), 0.35, 0x3f5a48, 0x6a8a5a); band(0.068, (i) => 0.45 + 0.16 * Math.sin(i * 1.7 + q), 0, 0x2c4038, 0x48684c); if (!trees) return;
    for (let i = 0; i < 3; i++) { const u = x + (i - 1) * 0.72 + l(-0.16, 0.16), h = l(1.9, 3.1), r = l(0.2, 0.28), y = 0.5 + l(-0.1, 0.15), c = l.pick([0x2f5044, 0x3a5c48, 0x34584f]), o = 0.074 + i * 0.006; for (const [s, t] of [[-1, 1.4], [1, 0.8]] as const) { const p: V2[] = [[u, y], [u + s * r * 0.8, y + h * 0.12], [u + s * r, y + h * 0.36], [u + s * r * 0.55, y + h * 0.75], [u, y + h]]; cut(f, "paint", s > 0 ? p : p.reverse(), o, shade(c, t)); } cut(f, "paint", [[u - 0.04, y - 0.2], [u + 0.04, y - 0.2], [u + 0.04, y + 0.05], [u - 0.04, y + 0.05]], o - 0.003, 0x4a3428); }
  });
  seen(k, (g) => { for (const e of [-1, 1]) g.slab("woodLight", x + e * (w / 2 - 0.05) - 0.05, x + e * (w / 2 - 0.05) + 0.05, 0, high, z - 0.1, z - 0.04, { bevel: 0, tint: PINE }); for (const y of [0, high * 0.5, high - 0.1]) laidRail(g, x - w / 2, x + w / 2, y, z); const l = luck([x, 1, z], 7); write(g, l.pick(["ACT 3", "THIS SIDE BACK", "NOT ACT 2", "TOP"]), [x + (l.one(2) ? 0.02 : -0.04), 1.75, z - 0.045], [-1, 0, 0], [0, 1, 0], 0.2, 0x4a4a50, { l, middle: true }); beam(g, paint("woodLight", PINE), [x, 0.05, z - 1.3], [x, high * 0.7, z - 0.1], 0.07); sandbag(g, x, 0, z - 1.26, x, 1.25); });
}
function laidRail(g: Kit, a: number, b: number, y: number, z: number) { const from = g.batches.get("woodLight")?.uv.length ?? 0; g.slab("woodLight", a, b, y, y + 0.1, z - 0.1, z - 0.04, { bevel: 0, tint: PINE }); const uv = g.batches.get("woodLight")!.uv; for (let i = from; i < uv.length; i += 2) [uv[i], uv[i + 1]] = [uv[i + 1]!, -uv[i]!]; }
/** Rolled cloths and whatever else never got struck. The end of each shows how it's wound. */
export function rolls(k: Kit, x: number, y: number, z: number, long: number, n = 4) {
  for (let i = 0; i < n; i++) { const r = 0.17, row = i < 3 ? 0 : 1, px = x + (i % 3) * 0.36 + row * 0.18, py = y + r + row * 0.3, hue = k.pick([0x8aa0b8, 0xd8c8a0, 0xa86858, 0x7a9a80]);
    instead(k, () => pole(k, paint("cloth", hue), [px, py, z], [px, py, z + long], r, true, 9), (g) => { const l = luck([px, py, z], 8), off = l(-0.18, 0.18), c = rgb(hue), dim = rgb(shade(hue, 0.35)); plush(g, () => { lathe(g, "carpet", [px, py, z + off], [[0, 0.03], [r * 0.93, 0], [r, 0.02], [r, long - 0.02], [r * 0.93, long], [0, long - 0.03]], { seg: 8, pitch: Math.PI / 2, tint: (_, j) => (j === 0 || j === 5 ? dim : c) }); }); for (const t of [0.18, 0.82]) lathe(g, "enamel", [px, py, z + off + long * t], [[r + 0.008, 0], [r + 0.008, 0.05]], { seg: 8, pitch: Math.PI / 2, tint: 0xc8a878 }); });
  }
}
const WORDS = ["WIGS", "HATS", "BEARDS", "FISH", "TEETH", "ACT 3", "SPARE SEA", "SWORDS", "CAPES", "GULLS", "FOG", "CROWNS", "DO NOT SIT"];
/** Wicker skip with straps, rope handles and what's in it chalked on the front. */
export function hamper(k: Kit, x: number, y: number, z: number, yaw = 0) {
  place(k, { x, y, z, yaw }, () => instead(k, () => { k.box("thatch", 0, 0.05, 0, 1.15, 0.72, 0.7, { tint: 0xe0c088, bevel: 0.03 }); k.box("thatch", 0, 0.77, 0, 1.2, 0.12, 0.75, { tint: 0xc8a468, bevel: 0.03 }); }, (g) => {
    const l = luck([0, 0, 0], 9), tone = l.pick([0xf0d0a0, 0xe0b888, 0xf4dcb0]), word = l.pick(WORDS); pare(g, () => wicker(g, () => { g.box("parquet", 0, 0.03, 0, 1.12, 0.74, 0.68, { tint: shade(tone, 0.85), bevel: 0 }); g.box("parquet", 0, 0.77, 0, 1.2, 0.12, 0.75, { tint: tone, bevel: 0 }); }), under);
    for (const e of [-0.38, 0.38]) { for (const f of [-1, 1]) beam(g, paint("wood", 0x8a5038), [e, 0.04, f * 0.346], [e, 0.77, f * 0.346], 0.07, 0.016); g.box("wood", e, 0.765, 0, 0.07, 0.135, 0.765, { bevel: 0, tint: 0x8a5038 }); cut({ k: g, side: "z+", at: 0.356 }, "enamel", [[e - 0.045, 0.68], [e + 0.045, 0.68], [e + 0.045, 0.75], [e - 0.045, 0.75]], 0.002, GILTY); }
    for (const e of [-1, 1]) cord(g, "enamel", [[e * 0.565, 0.56, -0.14], [e * 0.62, 0.47, -0.08], [e * 0.62, 0.47, 0.08], [e * 0.565, 0.56, 0.14]], 0.016, 0xc8a878, 3);
    const wide = Math.min(0.64, word.length * 0.085 + 0.08); cut({ k: g, side: "z+", at: 0.342 }, "limewash", [[-wide / 2, 0.31], [wide / 2, 0.31], [wide / 2, 0.5], [-wide / 2, 0.5]], 0, 0xf0e4c8); write(g, word, [0, 0.405, 0.344], [1, 0, 0], [0, 1, 0], 0.11, 0x3a3034, { l, middle: true });
  }));
}
/** One ring of cloth: half its width across the hanger, half its thickness, its height, how deep its folds go and how far its edge wanders, all in metres. */
type Ring = readonly [number, number, number, number?, number?];
/** Cloth round some rings, hem first, three corners to each of its `folds` (or `n` corners and none), no two folds the same depth or width, dark where they go in, and most of them on the broad side. `z` moves it along the hanger. */
function cloth(g: Kit, rings: readonly Ring[], folds: number, n = folds * 3, z = 0) {
  const wave = (i: number) => [0.9, 0.35, -1.1][i % 3]! * (0.85 + 0.25 * Math.sin(i * 2.3 + 1)), turn = (i: number) => { const a = -((i + (folds ? 0.2 * Math.sin(i * 1.7) : 0)) / n) * TAU - Math.PI / 2; return folds ? a - 0.18 * Math.sin(a * 2) : a; };
  skin(g, "carpet", Array.from({ length: n }, (_, i) => rings.map(([w, d, h, f = 0, e = 0]): V3 => { const a = turn(i), q = folds ? f * wave(i) : 0; return [Math.cos(a) * (d + q), h + e * (0.4 * Math.sin(a * 2 + 0.7) + 0.3 * Math.sin(a * 3) - 0.35 * wave(i)), z + Math.sin(a) * (w + q)]; })), { closed: true, soup: false, solid: false, crease: -0.1, tint: (i, j) => { const q = 1.12 + (folds ? (0.4 * wave(i) - 0.2) * Math.min(1, (rings[j]![3] ?? 0) / 0.02) : 0); return [q, q, q]; } });
}
/** A thing on a hanger, made once and hung as often as you like. It hangs side on to its rail, so what shows is a shoulder, a sleeve and the edge of a skirt. */
const worn = (make: (g: Kit) => void) => mould((g) => { plush(g, () => make(g)); hook(g); });
/** Wire hook over the rail. */
const hook = (g: Kit) => cord(g, "enamel", [[0, 1.6, 0], [0.028, 1.715, 0], [0, 1.785, 0]], 0.006, 0x9a9ea2, 3);
/** A bare hanger, the shoulders of it bent wood. */
const HANGER = mould((g) => { hook(g); cord(g, "wood", [[0, 1.52, -0.2], [0, 1.61, 0], [0, 1.52, 0.2]], 0.014, 0xd8a878, 3); rod(g, "wood", [0, 1.525, -0.19], [0, 1.525, 0.19], 0.009, 0xd8a878, 3); });
/** A round sleeve from the shoulder over the elbow to the wrist, each point [how far out, how high, how thick, how far forward]. */
const sleeve = (g: Kit, s: number, line: readonly (readonly [number, number, number, number])[]) => { const n = 10; skin(g, "carpet", Array.from({ length: n }, (_, i) => { const a = -(i / n) * TAU; return line.map(([o, h, r, x]): V3 => [x + Math.cos(a) * r, h, s * o + Math.sin(a) * r]); }), { closed: true, soup: false, solid: false, crease: 0.1, tint: (_, j) => { const q = j === 1 ? 0.86 : 1.12; return [q, q, q]; } }); };
const GOWN = worn((g) => {
  cloth(g, [[0.31, 0.12, 0.37, 0.036, 0.024], [0.19, 0.078, 0.8, 0.024], [0.085, 0.045, 1.14, 0.004]], 6); cloth(g, [[0.09, 0.05, 1.12], [0.165, 0.068, 1.43], [0.07, 0.03, 1.55]], 0, 8);
  // the puff of a sleeve is a round cushion on its side, gathered in where it's sewn on
  for (const s of [-1, 1]) lathe(g, "carpet", [0, 1.44, s * 0.135], [[0.04, -0.03], [0.094, 0.045], [0.072, 0.1], [0, 0.125]], { seg: 10, pitch: (s * Math.PI) / 2, tint: (u, j) => { const q = (j === 0 ? 0.6 : 1.08) + (j < 3 ? 0.14 * Math.cos(u * TAU * 5) : 0); return [q, q, q]; } });
  skin(g, "enamel", Array.from({ length: 10 }, (_, i) => { const a = -(i / 10) * TAU - Math.PI / 2; return [1.105, 1.155].map((h): V3 => [Math.cos(a) * 0.066, h, Math.sin(a) * 0.107]); }), { closed: true, soup: false, solid: false, crease: 0, tint: () => rgb(GILTY) });
});
const COAT = worn((g) => {
  cloth(g, [[0.215, 0.09, 0.7, 0.032, 0.02], [0.135, 0.054, 1.15, 0.006]], 6); cloth(g, [[0.146, 0.064, 1.13], [0.185, 0.07, 1.46], [0.06, 0.035, 1.61]], 0, 8);
  for (const s of [-1, 1]) sleeve(g, s, [[0.215, 0.92, 0.056, 0.045], [0.235, 1.22, 0.047, 0.012], [0.18, 1.51, 0.054, 0], [0.1, 1.572, 0.03, 0]]);
  for (const e of [-1, 1]) cut({ k: g, side: e > 0 ? "x+" : "x-", at: e * 0.077 }, "paint", [[0, 1.2], [0.045, 1.5], [-0.045, 1.5]], 0, 0xf0ead8);
});
const CAPE = worn((g) => { cloth(g, [[0.265, 0.12, 0.42, 0.036, 0.026], [0.165, 0.06, 1.42, 0.01]], 6); cloth(g, [[0.205, 0.09, 1.34], [0.13, 0.05, 1.55], [0.062, 0.04, 1.585], [0.09, 0.06, 1.65]], 0, 10); });
const ROBE = worn((g) => {
  cloth(g, [[0.225, 0.105, 0.5, 0.032, 0.022], [0.16, 0.058, 1.3, 0.008]], 6); cloth(g, [[0.172, 0.068, 1.285], [0.17, 0.05, 1.53], [0.06, 0.035, 1.6]], 0, 8);
  for (const s of [-1, 1]) { sleeve(g, s, [[0.265, 1.0, 0.098, 0.02], [0.17, 1.51, 0.052, 0], [0.095, 1.565, 0.03, 0]]); lathe(g, "limewash", [0.02, 0.97, s * 0.268], [[0.112, 0], [0.108, 0.055]], { seg: 10, tint: 0xf4ecd8 }); }
});
/** Two legs clipped to the bar of a hanger by the waist. */
const BREECHES = mould((g) => { hook(g); cord(g, "wood", [[0, 1.5, -0.2], [0, 1.61, 0], [0, 1.5, 0.2]], 0.014, 0xd8a878, 3); plush(g, () => { for (const [z, low] of [[-0.085, 0.86], [0.085, 0.89]] as const) cloth(g, [[0.058, 0.045, low, 0.006, 0.008], [0.092, 0.066, 1.16, 0.012], [0.09, 0.03, 1.5, 0.004]], 0, 8, z); }); });
const HUES = [0xd84a50, 0x5078c0, 0xf0c868, 0x58a078, 0xfff4e0, 0xa05aa0, 0xe89060, 0x78b0c0, 0xf0b8b8, 0x6a6478];
/** What hangs along `long` metres of bar whose middle is at `x`: close together here, pushed apart there, a bare hanger where somebody is on stage. */
export function hangings(g: Kit, l: Luck, long: number, first: readonly number[] = []) {
  const put = new Map<Kit, Copy[]>([GOWN, COAT, CAPE, ROBE, BREECHES, HANGER].map((m) => [m, []])); let x = -long / 2 + 0.12, i = 0; while (x < long / 2 - 0.08) {
    const c = first[i] !== undefined && !l.one(3) ? first[i]! : l.pick(HUES), m = l.pick([GOWN, COAT, CAPE, COAT, GOWN, ROBE, BREECHES, HANGER]), t = rgb(near(l, c, 0.16)); put.get(m)!.push({ p: [x, 0, 0], yaw: l(-0.3, 0.3) + (l.one(2) ? Math.PI : 0), tint: t, only: "carpet" }); x += (m === HANGER || m === BREECHES ? 0.15 : m === GOWN ? 0.285 : 0.24) + (l.one(5) ? 0.2 : l(-0.02, 0.05)); i++;
  } for (const [m, at] of put) cast(g, m, at);
}
/** Costumes on a wheeled rail. */
export function costumes(k: Kit, x: number, y: number, z: number, yaw: number) {
  place(k, { x, y, z, yaw }, () => {
    const all: { c: number; h: number }[] = []; for (let i = 0; i < 9; i++) all.push({ c: k.pick([0xb83a42, 0x3a5a98, 0xe0b458, 0x3f7a5a, 0xf0e4d0, 0x7a3f78]), h: k.rand(0.9, 1.25) });
    instead(k, () => k.box("cloth", 0, 0, 0, 1.8, 1.7, 0.3, { bevel: 0 }), (g) => {
      const l = luck([0, 0, 0], 10), steel = 0xb8c0c4; for (const e of [-1, 1]) { rod(g, "enamel", [e * 0.92, 0.07, 0], [e * 0.92, 1.75, 0], 0.022, steel, 6); g.box("enamel", e * 0.92, 0.07, 0, 0.045, 0.04, 0.56, { bevel: 0, tint: steel }); for (const f of [-1, 1]) lathe(g, "paint", [e * 0.92 - 0.015, 0.036, f * 0.25], [[0.036, 0], [0.036, 0.03], [0, 0.032]], { seg: 5, roll: -Math.PI / 2, tint: 0x2a2a2e }); } g.cyl("enamel", -0.96, 1.75, 0, 0.022, 0.022, 1.92, 6, { roll: -Math.PI / 2, tint: steel }); rod(g, "enamel", [-0.92, 0.12, 0], [0.92, 0.12, 0], 0.016, steel, 4);
      hangings(g, l, 1.72, all.map(({ c }) => HUES[[0xb83a42, 0x3a5a98, 0xe0b458, 0x3f7a5a, 0xf0e4d0, 0x7a3f78].indexOf(c)]!));
      if (l.one(2)) topper(g, [l(-0.6, 0.6), 1.76, 0]);
    });
  });
}
/** Dressing table with a ring of bulbs, and all it takes to look like that from the gallery. */
export function vanity(k: Kit, x: number, y: number, z: number, yaw: number) {
  place(k, { x, y, z, yaw }, () => { instead(k, () => k.slab("wood", -0.7, 0.7, 0, 0.78, 0, 0.5, { tint: 0xe8d8c0, bevel: 0.01 }), (g) => {
    const l = luck([0, 0, 0], 11), f = (at: number): Face => ({ k: g, side: "z+", at }), tone = l.pick([0xe0c0a0, 0xc89a80, 0xb8c0a8]);
    lying(g, () => g.slab("wood", -0.72, 0.72, 0.73, 0.78, 0, 0.53, { bevel: 0, tint: tone })); pare(g, () => { for (const e of [-1, 1]) g.slab("wood", e * 0.68, e * 0.26, 0, 0.73, 0.02, 0.48, { bevel: 0, tint: shade(tone, 0.8) }); }, (_x, h) => Math.abs(h) > 0.9); g.slab("wood", -0.26, 0.26, 0.6, 0.73, 0.02, 0.44, { bevel: 0, tint: shade(tone, 0.7) });
    lying(g, () => { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const u = e * 0.47, h = 0.05 + i * 0.225, o = l.one(6) ? 0.1 : 0.006; if (o > 0.05) g.slab("wood", u - 0.18, u + 0.18, h, h + 0.2, 0.48, 0.58, { bevel: 0, tint: shade(tone, 0.95) }); else cut(f(0.48), "wood", [[u - 0.18, h], [u + 0.18, h], [u + 0.18, h + 0.2], [u - 0.18, h + 0.2]], o, tone); lathe(g, "enamel", [u, h + 0.1, 0.48 + o], [[0.022, 0], [0, 0.025]], { seg: 5, pitch: Math.PI / 2, tint: GILTY }); } });
    // the looking-glass: what's in it is only paint, but it's the right paint
    g.slab("enamel", -0.56, 0.56, 0.85, 1.87, 0.02, 0.07, { bevel: 0, tint: 0xd8a860 }); skin(g, "paint", [-0.44, 0.44].map((u) => [[u, 0.96, 0.075], [u, 1.3, 0.075], [u, 1.76, 0.075]] as V3[]), { tint: rows(0x6a7480, 0x9aa8b0, 0xc4d0d4), soup: false, solid: false }); for (const [u, w] of [[-0.24, 0.12], [-0.06, 0.04]] as const) cut(f(0.075), "paint", [[u - 0.14, 0.97], [u - 0.14 + w, 0.97], [u + 0.2 + w, 1.75], [u + 0.2, 1.75]], 0.003, 0xc8d6dc);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) lathe(g, "lampWarm", [e * 0.5, 1.02 + i * 0.225, 0.07], [[0.037, 0], [0, 0.06]], { seg: 6, pitch: Math.PI / 2 }); for (const u of [-0.25, 0, 0.25]) lathe(g, "lampWarm", [u, 1.815, 0.07], [[0.037, 0], [0, 0.06]], { seg: 6, pitch: Math.PI / 2 });
    const kind = l.pick([0, 1, 2]); if (kind === 0) write(g, "BREAK A LEG", [0, 1.36, 0.081], [1, 0.12, 0], [0, 1, 0], 0.092, 0xc02840, { l, middle: true }); else if (kind === 1) { write(g, "SMILE", [0.12, 1.56, 0.081], [1, -0.08, 0], [0, 1, 0], 0.1, 0xc02840, { l, middle: true }); }
    for (const [u, h, t] of [[-0.36, 1.62, 0xe8d8b0], [0.37, 1.1, 0xd0b8a0], [0.3, 1.02, 0xb8c0c8]] as const) if (!l.one(3)) { cut(f(0.075), "limewash", [[u - 0.06, h], [u + 0.06, h - 0.01], [u + 0.065, h + 0.16], [u - 0.055, h + 0.17]], 0.006, 0xf4f0e4); cut(f(0.075), "paint", [[u - 0.045, h + 0.03], [u + 0.048, h + 0.02], [u + 0.05, h + 0.145], [u - 0.043, h + 0.155]], 0.009, shade(t, 0.55)); cut(f(0.075), "paint", oval(u, h + 0.09, 0.022, 0.03, 6), 0.012, t); }
    // pots, a brush in one, a letter, and somebody's hair
    for (const [u, w, c] of [[-0.42, 0.24, 0xb83a42], [-0.27, 0.33, 0xe0b458], [0.1, 0.26, 0xf0e0d0], [0.24, 0.36, 0x3a5a98]] as const) lathe(g, "enamel", [u + l(-0.03, 0.03), 0.78, w], [[0.038, 0], [0.042, 0.07], [0.03, 0.09], [0, 0.09]], { seg: 7, tint: c }); rod(g, "wood", [-0.42, 0.85, 0.24], [-0.36, 1.02, 0.22], 0.007, 0xc89060, 3); sheet(g, 0.02, 0.784, 0.4, l(-0.5, 0.5), 0.14, 0.2, 0xf4ecd8);
    if (kind === 2) { const c = rgb(l.pick([0xe8dcc8, 0xc87a34, 0x8a4a80, 0xe0c060])); lathe(g, "wood", [0.48, 0.78, 0.27], [[0.08, 0], [0.03, 0.03], [0.03, 0.12]], { seg: 6, tint: 0xa07050 }); lump(g, "paint", [0.48, 0.97, 0.29], [0.07, 0.1, 0.085], () => rgb(0xe8c8a8), { seg: 8, rows: 2 }); for (const e of [-1, 1]) cut({ k: g, side: "z+", at: 0.37 }, "paint", oval(0.48 + e * 0.024, 0.985, 0.011, 0.008, 5), 0, 0x302420); plush(g, () => lump(g, "carpet", [0.48, 1.0, 0.228], [0.125, 0.13, 0.1], (u, j) => { const q = (Math.round(u * 8) % 2 ? 0.75 : 1.1) * (1 - 0.1 * j); return [c[0] * q, c[1] * q, c[2] * q]; }, { seg: 8, rows: 3, dent: (u) => 1 + 0.12 * Math.cos(u * TAU * 4) })); }
  }); k.lamp([0, 1.5, 1.5], 0xffd8a8, 9, 6); });
}
/** The monster of act two, on whatever wall it has been stood against: three humps, a head, and a face only its painter could love. `u` is its middle, `y` the ground. About 90 triangles. */
export function serpent(f: Face, u: number, y: number, s: number, way = 1) {
  const skinTone = 0x3f8a6a, belly = 0xe8d890, put = (pts: V2[], o: number, t: number) => { const q = pts.map(([a, b]): V2 => [u + a * s * way, y + b * s]); cut(f, "paint", way > 0 ? q : q.reverse(), o, t); };
  const arch = (cx: number, r: number, w: number, t: number, o: number, spikes = false) => { const n = 7, P = (i: number, q: number): V2 => { const a = Math.PI * (1 - i / n); return [cx + Math.cos(a) * q * 0.85, Math.sin(a) * q * 1.15]; }; for (let i = 0; i < n; i++) { put([P(i, r - w), P(i + 1, r - w), P(i + 1, r), P(i, r)], o, i % 2 ? t : shade(t, 0.88)); if (spikes && i > 0 && i < n - 1) put([P(i, r), P(i + 1, r), P(i + 0.7, r + 0.14)].reverse(), o - 0.004, 0xe0843c); } };
  for (const [cx, r] of [[1.15, 0.5], [0.05, 0.68]] as const) { arch(cx, r, 0.32, skinTone, 0.02, true); arch(cx, r - 0.2, 0.12, belly, 0.026); }
  put([[2.05, 0], [1.75, 0], [1.9, 0.35], [2.3, 0.62], [2.18, 0.3]].reverse() as V2[], 0.02, skinTone); put([[-1.45, 0], [-1.1, 0], [-1.05, 0.75], [-1.2, 1.25], [-1.5, 1.2], [-1.5, 0.7]], 0.02, skinTone); put([[-1.45, 0], [-1.32, 0], [-1.36, 0.7], [-1.42, 1.1], [-1.5, 0.7]], 0.026, belly);
  put([[-1.08, 1.12], [-0.98, 1.42], [-1.2, 1.66], [-1.62, 1.6], [-2.15, 1.38], [-2.16, 1.27], [-1.6, 1.24]], 0.03, 0x4a9a76); put([[-1.4, 1.2], [-1.25, 1.16], [-1.62, 1.08], [-2.02, 1.06], [-2.04, 1.13], [-1.6, 1.24]].reverse() as V2[], 0.03, shade(skinTone, 0.85)); for (let i = 0; i < 4; i++) put([[-2.08 + i * 0.13, 1.28 - i * 0.008], [-2.03 + i * 0.13, 1.17], [-1.98 + i * 0.13, 1.272 - i * 0.008]], 0.036, 0xf8f4e4);
  put(oval(-1.36, 1.5, 0.11, 0.11, 10).map((p) => p), 0.036, 0xf8f0d0); put(oval(-1.4, 1.48, 0.045, 0.06, 8), 0.042, 0x201c1c); put([[-1.52, 1.62], [-1.5, 1.57], [-1.22, 1.68], [-1.22, 1.74]], 0.044, 0x2c5a48); put(oval(-2.06, 1.36, 0.025, 0.02, 5), 0.036, 0x2c5a48); for (const [a, b] of [[-1.12, 1.62], [-1.02, 1.45]] as const) put([[a - 0.06, b - 0.06], [a + 0.08, b - 0.08], [a + 0.24, b + 0.16]], 0.028, 0xe0843c);
}
/** Shelves of hats, heads and hat boxes, where the map's own set of parts would have put books. Same frame, same dice. */
export function props(k: Kit, x: number, y: number, z: number, yaw: number) {
  instead(k, () => item(k, "shelves", x, y, z, yaw), (o) => place(o, { x, y, z, yaw }, () => seen(o, (g) => {
    const l = luck([0, 0, 0], 12), wood = 0xb08058; for (const e of [-0.77, 0.77]) g.box("wood", e, 0, 0.21, 0.06, 2, 0.42, { bevel: 0, tint: wood }); cut({ k: g, side: "z+", at: 0.03 }, "wood", [[-0.74, 0], [0.74, 0], [0.74, 2], [-0.74, 2]], 0, 0x8a6448); lying(g, () => { for (const h of [0.12, 0.6, 1.08, 1.56, 1.95]) g.box("wood", 0, h, 0.215, 1.48, 0.045, 0.4, { bevel: 0, tint: 0xc09068 }); });
    for (const h of [0.165, 0.645, 1.125, 1.605]) for (let u = -0.6; u < 0.62; ) { const wide = thing(g, [u, h, 0.22 + l(-0.03, 0.03)], l, h > 1.5); u += wide + l(0.02, 0.1); }
    const word = l.pick(["HEADS", "CROWNS", "ACT 1", "MISC FISH", "SPARE HATS"]); cut({ k: g, side: "z+", at: 0.415 }, "limewash", [[-0.3, 1.955], [0.3, 1.955], [0.3, 2.07], [-0.3, 2.07]], 0.006, 0xf0e4c8); write(g, word, [0, 2.013, 0.424], [1, 0, 0], [0, 1, 0], 0.075, 0x3a3034, { l, middle: true });
  })));
}
/** Something out of the property master's store, standing at `p`. Gives how much shelf it takes. 20 to 70 triangles. */
function thing(g: Kit, p: V3, l: Luck, low: boolean): number {
  const [x, y, z] = p, kind = l.pick(["hatbox", "topper", "crown", "head", "cloth", "hatbox", "mask", "skull", "cloth", low ? "crown" : "head"] as const), c = l.pick([0xb83a42, 0x3a5a98, 0xe0b458, 0x3f7a5a, 0xe8dcc4, 0x7a3f78]);
  if (kind === "hatbox") { const r = l(0.11, 0.15), h = l(0.14, 0.22), a = rgb(c), b = rgb(blend(c, 0xffffff, 0.6)); lathe(g, "paint", p, [[r, 0], [r, h], [r * 1.06, h], [r * 1.06, h + 0.04], [0, h + 0.045]], { seg: 10, tint: (u, j) => (j < 2 ? (Math.round(u * 10) % 2 ? a : b) : a) }); return r * 2 + 0.04; }
  if (kind === "topper") { topper(g, p, l.pick([0x24242a, 0x4a3428, 0x5a5a64])); return 0.32; }
  if (kind === "crown") { lathe(g, "enamel", p, [[0.1, 0], [0.105, 0.05], [0.12, 0.13]], { seg: 10, tint: GILTY, dent: (u, j) => (j === 2 && Math.round(u * 10) % 2 ? 0.86 : 1) }); lathe(g, "enamel", [x, y + 0.13, z], [[0.115, -0.13], [0.1, -0.08], [0.09, 0]].reverse() as V2[], { seg: 10, tint: 0x9a7838 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; lathe(g, "paint", [x + Math.cos(a) * 0.102, y + 0.035, z + Math.sin(a) * 0.102], [[0, 0], [0.018, 0.018], [0, 0.036]], { seg: 4, tint: c }); } return 0.27; }
  if (kind === "head") { const wig = rgb(l.pick([0xe8dcc8, 0xc87a34, 0x4a3020, 0xe0c060, 0xb84a50])); lathe(g, "wood", p, [[0.07, 0], [0.028, 0.03], [0.035, 0.12]], { seg: 6, tint: 0xa07050 }); lump(g, "paint", [x, y + 0.2, z + 0.015], [0.068, 0.1, 0.085], () => rgb(0xe4c8a4), { seg: 8, rows: 3 }); for (const e of [-1, 1]) cut({ k: g, side: "z+", at: z + 0.094 }, "paint", oval(x + e * 0.024, y + 0.215, 0.011, 0.008, 5), 0, 0x302420); plush(g, () => lump(g, "carpet", [x, y + 0.235, z - 0.035], [0.115, 0.125, 0.085], (u, j) => { const q = (Math.round(u * 8) % 2 ? 0.7 : 1.15) * (1 - 0.1 * j); return [wig[0] * q, wig[1] * q, wig[2] * q]; }, { seg: 8, rows: 2, dent: (u) => 1 + 0.14 * Math.cos(u * TAU * 4) })); return 0.25; }
  if (kind === "mask") { const f: Face = { k: g, side: "z+", at: z + 0.02 }, u = x, h = y + 0.17; cut(f, "paint", oval(u, h, 0.11, 0.16, 10), 0, blend(c, 0xffffff, 0.35)); for (const e of [-1, 1]) cut(f, "paint", oval(u + e * 0.045, h + 0.035, 0.026, 0.018, 6), 0.004, 0x201c1c); cut(f, "paint", [[u - 0.05, h - 0.06], [u, h - 0.095], [u + 0.05, h - 0.06], [u, h - 0.075]], 0.004, 0x8a2c34); rod(g, "wood", [x, y, z - 0.02], [x, h, z + 0.01], 0.012, 0xc09068, 4); return 0.25; }
  if (kind === "skull") { lump(g, "limewash", [x, y + 0.11, z], [0.075, 0.085, 0.095], () => rgb(0xf0e6cc), { seg: 8, rows: 2 }); g.box("limewash", x, y, z + 0.035, 0.09, 0.07, 0.09, { bevel: 0, tint: 0xe4d8bc }); for (const e of [-1, 1]) cut({ k: g, side: "z+", at: z + 0.092 }, "paint", oval(x + e * 0.03, y + 0.105, 0.02, 0.022, 6), 0, 0x201c1c); return 0.18; }
  let h = y; const n = Math.floor(l(2, 5)); plush(g, () => { for (let i = 0; i < n; i++) { const t = l(0.045, 0.075); g.box("carpet", x + l(-0.01, 0.01), h, z, 0.27, t, 0.3, { bevel: 0, tint: near(l, l.pick(HUES), 0.1), yaw: l(-0.06, 0.06) }); h += t; } }); return 0.3;
}
/** Coats and cloaks on pegs along a wall, so flat that nobody can bump into them. */
export function pegs(k: Kit, f: Face, a: number, b: number, y: number) {
  seen(k, (g) => { const h: Face = { ...f, k: g }, l = luck([f.at, y, a], 13); lying(g, () => on(h, "wood", (a + b) / 2, y + 1.72, 0.02, b - a, 0.12, 0.04, { tint: 0xa87850 })); const yaw = f.side[0] === "x" ? (f.side[1] === "+" ? 0 : Math.PI) : f.side[1] === "+" ? -Math.PI / 2 : Math.PI / 2, put = new Map<Kit, Copy[]>([GOWN, COAT, CAPE, ROBE].map((m) => [m, []]));
    for (let u = a + 0.3; u < b - 0.2; u += 0.58) { const at = spot(h, u, y + 1.76, 0.07); rod(g, "enamel", spot(h, u, y + 1.75, 0.03), at, 0.012, GILTY, 4); if (l.one(4)) { if (l.one(2)) topper(g, [at[0], y + 1.6, at[2]]); continue; } const p = spot(h, u + l(-0.02, 0.02), y, 0.115); put.get(l.pick([GOWN, COAT, CAPE, COAT, ROBE]))!.push({ p: [p[0], y - 0.02, p[2]], yaw: yaw + l(-0.1, 0.1), tint: rgb(near(l, l.pick(HUES), 0.14)), only: "carpet" }); } for (const [m, all] of put) cast(g, m, all); });
}
/** The tailor's corner: a table with a machine on it, a gown half made, and a dummy that has stopped complaining about the pins. */
export function tailor(k: Kit, x: number, y: number, z: number, yaw: number) {
  place(k, { x, y, z, yaw }, () => { instead(k, () => { k.box("wood", 0, 0, 0, 1.7, 0.78, 0.75, { bevel: 0 }); k.box("wood", 1.3, 0, 0, 0.34, 1.5, 0.3, { bevel: 0 }); }, (g) => {
    const pine = 0xc89a70; lying(g, () => { g.box("wood", 0, 0.73, 0, 1.72, 0.05, 0.78, { bevel: 0, tint: pine }); g.box("wood", 0, 0.6, 0.33, 1.5, 0.1, 0.04, { bevel: 0, tint: shade(pine, 0.8) }); g.box("wood", 0, 0.18, 0, 1.5, 0.04, 0.6, { bevel: 0, tint: shade(pine, 0.8) }); }); for (const a of [-0.76, 0.76]) for (const b of [-0.31, 0.31]) g.box("wood", a, 0, b, 0.08, 0.73, 0.08, { bevel: 0, tint: shade(pine, 0.75) });
    // the machine
    const ink = 0x24262c, m = -0.3; g.box("wood", m, 0.78, -0.02, 0.46, 0.05, 0.22, { bevel: 0, tint: 0x8a5a3c }); g.box("enamel", m, 0.83, -0.02, 0.4, 0.02, 0.17, { bevel: 0, tint: ink }); g.box("enamel", m + 0.14, 0.85, -0.02, 0.08, 0.2, 0.1, { bevel: 0, tint: ink }); g.box("enamel", m - 0.02, 1.02, -0.02, 0.38, 0.075, 0.085, { bevel: 0, tint: ink }); g.box("enamel", m - 0.17, 0.9, -0.02, 0.06, 0.14, 0.07, { bevel: 0, tint: ink }); rod(g, "enamel", [m - 0.17, 0.845, -0.02], [m - 0.17, 0.92, -0.02], 0.006, 0xd0d4d8, 3); lathe(g, "enamel", [m + 0.18, 1.0, -0.02], [[0.075, 0], [0.075, 0.025], [0, 0.03]], { seg: 10, roll: -Math.PI / 2, tint: GILTY }); cut({ k: g, side: "z+", at: 0.025 }, "enamel", [[m - 0.12, 1.045], [m + 0.09, 1.045], [m + 0.09, 1.07], [m - 0.12, 1.07]], 0, GILTY); lathe(g, "carpet", [m + 0.08, 1.095, -0.02], [[0.022, 0], [0.022, 0.05], [0, 0.05]], { seg: 6, tint: 0xb83a42 });
    // cloth over the edge, reels, shears, a tape
    plush(g, () => { const c = rgb(0x3f7a8a); skin(g, "carpet", Array.from({ length: 8 }, (_, i): V3[] => { const u = 0.7 - i * 0.12, w = i % 2 ? 0.02 : -0.012; return [[u, 0.36 + (i % 3) * 0.05, 0.42 + w * 2], [u, 0.7, 0.405 + w], [u, 0.8, 0.405 + w * 0.5], [u - 0.03, 0.787 + (i % 2) * 0.012, -0.1 - (i % 3) * 0.04]]; }).reverse(), { soup: false, solid: false, crease: 0.2, tint: (i, j) => { const q = (i % 2 ? 0.7 : 1.1) * (j ? 1 : 0.85); return [c[0] * q, c[1] * q, c[2] * q]; } }); }); for (const [u, w, c] of [[-0.68, 0.1, 0xe0b458], [-0.6, 0.18, 0xb83a42], [-0.72, 0.24, 0x3f7a5a], [-0.62, -0.02, 0xf0e4d0]] as const) lathe(g, "paint", [u, 0.78, w], [[0.035, 0], [0.022, 0.012], [0.024, 0.075], [0.035, 0.085], [0, 0.088]], { seg: 6, tint: (_, j) => rgb(j === 1 || j === 2 ? c : 0xd8b080) }); for (const e of [-1, 1]) rod(g, "enamel", [0.02 + e * 0.05, 0.79, 0.26], [0.02 - e * 0.03, 0.79, 0.02], 0.009, 0xc8ccd0, 3);
    // the dummy, in a bodice with a tape round its neck
    const d = 1.3; for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(g, "wood", [d + Math.sin(a) * 0.24, 0.02, Math.cos(a) * 0.24], [d, 0.22, 0], 0.022, 0xa87850, 4, 0.016); } rod(g, "wood", [d, 0.14, 0], [d, 0.95, 0], 0.022, 0xa87850, 5); const squash = (u: number) => 1 - 0.32 * Math.abs(Math.sin(u * TAU)); plush(g, () => lathe(g, "carpet", [d, 0.9, 0], [[0.17, 0], [0.18, 0.1], [0.12, 0.27], [0.175, 0.47], [0.17, 0.57], [0.06, 0.64], [0.055, 0.7]], { seg: 10, dent: squash, tint: (_, j) => rgb(j < 3 ? 0xd8c4a0 : j < 5 ? 0xa83a4a : 0xe0d0b0) })); lathe(g, "wood", [d, 1.59, 0], [[0.058, 0], [0.03, 0.03], [0.035, 0.07], [0, 0.1]], { seg: 8, tint: 0xa87850 }); cord(g, "paint", [[d - 0.09, 1.2, 0.115], [d - 0.07, 1.5, 0.08], [d, 1.56, -0.05], [d + 0.07, 1.5, 0.08], [d + 0.1, 1.12, 0.12]], 0.011, 0xf0d050, 3);
  }); });
}
