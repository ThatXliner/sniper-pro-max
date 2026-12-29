/** What's on the estate in the week of the harvest, for looking at. The boxes that stop feet and bullets are the map's own business. */
import type { Kit } from "../../kit";
import { spirit, standing } from "../../parts/drinks";
import { beam, on, paint, pole, spot, STONE, type Face, type Rect, type V2, type V3 } from "../../parts/forms";
import { ends, lathe, luck, near, pare, turned, under, uneven, type Luck } from "../../parts/hand";
import { add, batch, card, cross, limb, mix, noise, rgb, skin, unit } from "../../parts/mesh";
import { bottle, scrap, write } from "../../parts/odds";
import { shade } from "../../steelwork";

const TAU = Math.PI * 2, IRON = 0x4a4440, OAK = 0xc89a70, BRASS = 0xc0a050;
const bit = (g: Kit, s: Parameters<Kit["box"]>[0], x: number, y: number, z: number, w: number, h: number, d: number, tint: number, yaw = 0) => g.box(s, x, y, z, w, h, d, { bevel: 0, tint, yaw });
/** Whatever this builds on `s`, with its picture stretched or shrunk: `u` and `v` times as many of it. */
function sized(g: Kit, s: Parameters<Kit["box"]>[0], u: number, v: number, make: () => void) { const was = g.batches.get(s)?.uv.length ?? 0; make(); const uv = g.batches.get(s)?.uv ?? []; for (let i = was; i < uv.length; i += 2) { uv[i]! *= u; uv[i + 1]! *= v; } }
/** A stick whose ends run into something: four sides and no more. */
function rung(g: Kit, a: V3, b: V3, w: number, h: number, tint: number, s: Parameters<Kit["box"]>[0] = "wood") {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e = unit(cross(Math.abs(d[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], d)), f = cross(d, e), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (const [n, u, p, q] of [[e, f, w, h], [f, [-e[0], -e[1], -e[2]], h, w], [[-e[0], -e[1], -e[2]], [-f[0], -f[1], -f[2]], w, h], [[-f[0], -f[1], -f[2]], e, h, w]] as [V3, V3, number, number][]) { const c = (o: V3, t: number) => add(add(o, n, p / 2), u, (t * q) / 2); g.poly(s, [c(a, -1), c(a, 1), c(b, 1), c(b, -1)], n, [[0, 0], [q, 0], [q, L], [0, L]], tint, false, false); }
}
export type Grape = "red" | "white";
const SKINS: Record<Grape, readonly number[]> = { red: [0x6a2e62, 0x4c2550, 0x7c3a5c, 0x3e2a58], white: [0xc4c458, 0xaeb84e, 0xd0b85a] };
/** A bunch hanging from `p`: dark and light by turns, so it reads as berries. `n` rows of them. 10 triangles at one, 25 at two. */
export function bunch(g: Kit, p: V3, l: Luck, kind: Grape = "red", s = 1, n: 1 | 2 | 3 = 1, tip = 0) {
  const c = rgb(l.pick(SKINS[kind])), r = 0.062 * s, h = 0.2 * s, line: V2[] = n === 1 ? [[0, -h], [r, -h * 0.4], [0, 0]] : n === 2 ? [[0, -h], [r * 0.8, -h * 0.62], [r, -h * 0.24], [0, 0]] : [[0, -h], [r * 0.7, -h * 0.76], [r * 1.05, -h * 0.46], [r * 0.95, -h * 0.18], [0, 0]], N = n < 3 ? 5 : 6;
  // round stones, an inch across, are as near to grapes as anything we have
  sized(g, "cobble", 1.5, 1.9, () => lathe(g, "cobble", p, line, { seg: N, yaw: l(0, TAU), pitch: tip, roll: l(-0.12, 0.12), dent: (u, j) => ((Math.round(u * N) + j) % 2 ? 1.1 : 0.9), tint: (u, j) => { const f = (Math.round(u * N) + j) % 2 ? 1.25 : 0.8; return [c[0] * f, c[1] * f, c[2] * f]; } }));
}
/** A heap of them on a level box, higher in the middle, with a few leaves that came along. */
export function heap(g: Kit, at: V3, w: number, d: number, high: number, l: Luck, o: { yaw?: number; kind?: Grape; n?: number; leaves?: number; /** in a basket and not a box */ round?: boolean } = {}) {
  const lay = turned(at, o.yaw ?? 0).put, f = ([x, h, z]: V3) => { const v = (x / w) * 2, u = (z / d) * 2; return o.round ? lay([x * Math.sqrt(1 - (u * u) / 2), h, z * Math.sqrt(1 - (v * v) / 2)]) : lay([x, h, z]); }, up = (u: number, v: number) => high * Math.max(0, 1 - u * u) ** 0.5 * Math.max(0, 1 - v * v) ** 0.5, c = rgb(SKINS[o.kind ?? "red"][0]!), I = Math.max(4, Math.round(d / 0.24)), J = Math.max(4, Math.round(w / 0.22)), P = Array.from({ length: J + 1 }, (_, j) => Array.from({ length: I + 1 }, (_, i): V3 => { const u = (i / I) * 2 - 1, v = (j / J) * 2 - 1; return f([v * w * 0.5, up(u, v) - 0.02 + ((i + j) % 2 ? 0.035 : -0.03), u * d * 0.5]); }));
  sized(g, "cobble", 9, 9, () => skin(g, "cobble", P, { solid: false, soup: false, crease: 0, flip: true, tint: (i, j) => { const q = (i + j) % 2 ? 1.1 : 0.45; return [c[0] * q, c[1] * q, c[2] * q]; } })); const n = o.n ?? 12;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + l(0, 0.6), q = Math.sqrt((i + 0.5) / n) * (w < 0.6 ? 0.7 : 0.84), u = Math.cos(a) * q, v = Math.sin(a) * q; bunch(g, f([v * w * 0.5, up(u, v) + 0.055, u * d * 0.5]), l, o.kind, l(1.15, 1.5) * (w < 0.6 ? 0.6 : 1), 2, l.pick([-1, 1]) * l(1.2, 1.7)); }
  for (let i = 0; i < (o.leaves ?? 3); i++) { const u = l(-0.7, 0.7), v = l(-0.7, 0.7), a = l(0, TAU); card(g, { cell: "ivy", at: f([v * w * 0.5, up(u, v) + 0.05, u * d * 0.5]), dir: [Math.cos(a), 0.45, Math.sin(a)], side: [-Math.sin(a), 0, Math.cos(a)], long: 0.24, wide: 0.24, tint: [2.2, 1.7, 0.6], up: 1 }); }
}

// ---------------------------------------------------------------- what grows
/** A spray that faces `out`, its middle at `p`, hanging or climbing at its own angle. Square to the way it faces, or the leaves smear. */
function spray(g: Kit, p: V3, out: V3, turn: number, size: number, tint: V3, round: V3, deep = 0.72) {
  const n = unit(out), e = unit(cross(Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], n)), f = cross(n, e), c = Math.cos(turn), s = Math.sin(turn), dir: V3 = [f[0] * c + e[0] * s, f[1] * c + e[1] * s, f[2] * c + e[2] * s];
  leafy(g, p, dir, cross(dir, n), size / 2, round, tint, deep);
}
/** `card` for one flat square of ivy round `p`, half of it `h` long, along two directions square to each other. A map of vines has eighteen thousand of them, so it's written out. */
function leafy(g: Kit, p: V3, d: V3, e: V3, h: number, round: V3, tint: V3, deep: number) {
  const b = batch(g, "leaves"), { pos, nor, uv, col, idx } = b, q = pos.length / 3, nx = e[1] * d[2] - e[2] * d[1], ny = e[2] * d[0] - e[0] * d[2], nz = e[0] * d[1] - e[1] * d[0], up = ny < 0 ? -0.25 : 0.25;
  for (let i = 0; i < 4; i++) {
    const u = i & 1 ? h : -h, v = i & 2 ? h : -h, f = i & 2 ? 1.08 : deep, x = p[0] + d[0] * v + e[0] * u, y = p[1] + d[1] * v + e[1] * u, z = p[2] + d[2] * v + e[2] * u, ox = x - round[0], oy = y - round[1], oz = z - round[2], ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1, a = ox / ol + nx * up, c = oy / ol + ny * up + 0.45, w = oz / ol + nz * up, l = Math.sqrt(a * a + c * c + w * w) || 1;
    pos.push(x, y, z); nor.push(a / l, c / l, w / l); uv.push(i & 1 ? 0.498 : 0.252, i & 2 ? 0.248 : 0.002); col.push(tint[0] * f, tint[1] * f, tint[2] * f);
  }
  // both halves wound towards the way their first corner faces
  if (nx * nor[q * 3]! + ny * nor[q * 3 + 1]! + nz * nor[q * 3 + 2]! < 0) idx.push(q, q + 3, q + 1, q, q + 2, q + 3); else idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
}
/** One row of vines: old wood at the foot, posts and wires, leaves you can't see through and this year's grapes under them. */
export function vine(g: Kit, a: V3, b: V3, h: number, [r, gr, bl]: V3, kind: Grape) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = unit([b[0] - a[0], 0, b[2] - a[2]]), e: V3 = [d[2], 0, -d[0]], l = luck([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], 201), at = (m: number, y: number, s = 0): V3 => [mix(a[0], b[0], m / L) + e[0] * s, mix(a[1], b[1], m / L) + y, mix(a[2], b[2], m / L) + e[2] * s];
  const posts = Math.max(1, Math.round(L / 4)), stocks = Math.round(L / 1.3);
  // the end posts lean away from the pull of the wires
  pare(g, () => { for (let i = 0; i <= posts; i++) { const m = (L * i) / posts, lean = i === 0 ? -0.16 : i === posts ? 0.16 : l(-0.04, 0.04), p = at(m, -0.1), q = at(m + lean, h + 0.06); g.cyl("wood", ...p, 0.055, 0.045, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), 6, { yaw: Math.atan2(d[0], d[2]), pitch: Math.atan(lean / (h + 0.16)), tint: near(l, 0xd8c8b0, 0.16) }); } }, (_x, y) => y < -0.9);
  for (const y of [0.72, h - 0.1]) limb(g, "rubber", [at(0, y), at(L, y)], () => 0.007, 3, { solid: false, soup: false });
  for (let i = 0; i < stocks; i++) { const m = (L * (i + 0.5)) / stocks, s = l(-0.05, 0.05), t = l(-0.1, 0.1), c = l(0.5, 0.75); limb(g, "bark", [at(m + t, -0.06), at(m - t * 0.4, 0.45, s), at(m + l.pick([-0.12, 0.12]), 1.15, 0.02)], (q) => 0.06 - q * 0.03, 4, { solid: false, soup: false, crease: 0, tint: () => [c, c * 0.84, c * 0.7] }); }
  const n = Math.round(L * 11.6); for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, m = (L * (i + l())) / n, top = i % 9 === 0, y = top ? h + l(-0.06, 0.05) : mix(0.92, h - 0.12, ((i * 0.618) % 1) * 0.9 + l(0, 0.1)), v = l(0.72, 1.28) * (y < 1.1 ? 0.85 : 1), warm = l(0.8, 1.25), out: V3 = add(add([e[0] * s, l(0.05, 0.5), e[2] * s], d, i % 6 < 2 ? l.pick([-1, 1]) * l(0.9, 1.5) : l(-0.4, 0.4)), [0, 0, 0]);
    spray(g, at(m, y, s * l(0.1, 0.24)), out, l(-1.1, 1.1) + (l.one(3) ? Math.PI : 0), l(0.45, 0.66), [r * v * warm, gr * v, bl * v], at(m, y - 0.5));
  }
  const many = Math.round(L * 0.8); for (let i = 0; i < many; i++) { const s = i % 2 ? 1 : -1, m = (L * (i + l(0.1, 0.9))) / many; bunch(g, at(m, l(0.8, 0.98), s * l(0.12, 0.24)), l, kind, l(0.8, 1.15), 2); }
}
const TURNING: readonly V3[] = [[3.2, 0.85, 0.42], [3.3, 1.2, 0.4], [2.5, 0.6, 0.4], [2.9, 1.6, 0.5], [1.6, 1.0, 0.45]];
/** Creeper on a wall, in its autumn red: thick at the foot, thinning out along its own stems. `a` and `b` are its foot, `a` on the left seen from outside. */
export function creeper(g: Kit, a: V3, b: V3, h: number, o: { thick?: number; /** it hangs from the top instead */ hang?: boolean } = {}) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = unit([b[0] - a[0], 0, b[2] - a[2]]), n: V3 = [-d[2], 0, d[0]], l = luck(a, 211), s = l(0, 90), stems = Math.max(2, Math.round(L / 1.6)), roots = Array.from({ length: stems }, (_, i) => (i + l(0.2, 0.8)) / stems), bent = (i: number, t: number) => Math.min(0.98, Math.max(0.02, roots[i]! + (noise(t * 3 + i * 7, s) - 0.5) * (0.9 / L))), n0 = Math.round(L * h * 13 * (o.thick ?? 1)), at = (u: number, y: number, q: number): V3 => [mix(a[0], b[0], u) + n[0] * q, mix(a[1], b[1], u) + y, mix(a[2], b[2], u) + n[2] * q], reach = (u: number) => 0.3 + 0.75 * noise(u * L * 0.55 + s, 2) + 0.18 * (noise(u * L * 2.3, s) - 0.5);
  for (let i = 0; i < stems; i++) { const u = roots[i]!, top = Math.min(1, reach(u)) * h * 0.92, y = (t: number) => (o.hang ? h - t * top : t * top); limb(g, "bark", [0, 0.35, 0.7, 1].map((t) => at(bent(i, t), y(t), 0.03)), (t) => 0.03 - t * 0.02, 3, { solid: false, soup: false, crease: 0, tint: () => [0.55, 0.44, 0.36] }); }
  // leaves keep to the stems, so what's bare is bare and what's covered is covered
  for (let i = 0; i < n0; i++) { const v = l(), w = l(-1, 1), u = Math.min(0.98, Math.max(0.02, bent(i % stems, v) + (w * Math.abs(w) * mix(0.62, 0.3, v)) / L)), q = reach(roots[i % stems]!); if (v > q) continue; const y = (o.hang ? 1 - v : v) * h, c = TURNING[Math.floor(noise(u * L * 0.35 + s, y * 0.3) * 6.2) % TURNING.length]!, f = l(0.65, 1.15), size = l(0.33, 0.5) * mix(1, 0.75, v / q); spray(g, at(u, y, l(0.05, 0.12)), add([n[0], l(0.1, 0.45), n[2]], d, l(-0.35, 0.35)), Math.PI + l(-0.9, 0.9), size, [c[0] * f, c[1] * f, c[2] * f], at(u, y, -0.5), 0.8); }
}
/** The vine over the pergola: up three posts, and hanging along the eave with bunches in it. */
export function arbour(g: Kit, x: number, y: number, posts: readonly number[], eave: number, z0: number, z1: number) {
  const l = luck([x, y, z0], 212), leaf = (p: V3, out: V3, size: number) => { const f = l(0.7, 1.2), c = l.pick(TURNING.slice(1)); spray(g, p, out, Math.PI + l(-0.8, 0.8), size, [c[0] * f, c[1] * f, c[2] * f], add(p, out, -0.6), 0.8); };
  for (const z of posts) { limb(g, "bark", [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [x + Math.cos(t * 7) * 0.12, y + t * eave, z + Math.sin(t * 7) * 0.12]), (t) => 0.045 - t * 0.02, 4, { solid: false, soup: false, crease: 0, tint: () => [0.6, 0.5, 0.4] }); for (let i = 0; i < 13; i++) { const t = 0.3 + 0.7 * ((i + l()) / 13), a = i * 2.4; leaf([x + Math.cos(a) * 0.16, y + t * eave, z + Math.sin(a) * 0.16], [Math.cos(a), 0.3, Math.sin(a)], l(0.28, 0.42)); } }
  for (let z = z0; z < z1; z += 0.17) { const s = l.one(3) ? -1 : 1, up = l.one(4) ? 0.12 : 0; leaf([x + 0.12 * s, y + eave - 0.02 - l(0, 0.3) + up, z], [s, l(0.1, 0.6), l(-0.4, 0.4)], l(0.32, 0.5)); if (l.one(4)) bunch(g, [x - l(0, 0.25), y + eave - 0.24, z], l, "red", l(1, 1.4), 2); }
}
/** Soil in a pot with something red in it. */
export function planted(g: Kit, p: V3, r: number, l: Luck) {
  lathe(g, "soil", p, [[r, -0.01], [0, 0.03]], { seg: 9, tint: 0xa08870 }); const t = l.pick<V3>([[1, 1, 1], [1.2, 0.8, 0.8]]); for (let i = 0; i < 4; i++) { const a = i * 0.8 + l(0, 0.4); card(g, { cell: "flower", at: add(p, [0, -0.02, 0]), dir: [Math.cos(a * 3) * 0.2, 1, Math.sin(a * 3) * 0.2], side: [Math.cos(a), 0, Math.sin(a)], long: r * l(2.2, 3), wide: r * 2.5, tint: t }); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + l(0, 0.8); spray(g, add(p, [Math.cos(a) * r, 0, Math.sin(a) * r]), [Math.cos(a), 0.6, Math.sin(a)], Math.PI + l(-0.4, 0.4), r * l(1.1, 1.6), [1.3, 1.5, 0.8], p); }
}

// ---------------------------------------------------------------- wood
/** A spoked wheel in the plane of x, its middle at 0,0,0 of `p`, turned by `a` along its axle. */
function wheel(g: Kit, [x, y, z]: V3, r: number, a: number) {
  const N = 14, S = 10, roll = -Math.PI / 2, tint = rgb(0xa88468);
  // felloe and iron tyre in one ring: outside, face, inside, face
  lathe(g, "wood", [x, y, z], [[r - 0.09, -0.032], [r - 0.012, -0.032], [r, -0.026], [r, 0.026], [r - 0.012, 0.032], [r - 0.09, 0.032], [r - 0.09, -0.032]], { seg: N, roll, yaw: 0, tint: (_u, j) => (j === 2 || j === 3 ? [0.09, 0.08, 0.075] : tint) });
  for (let i = 0; i < S; i++) { const b = a + (i / S) * TAU; rung(g, [x, y + Math.cos(b) * 0.07, z + Math.sin(b) * 0.07], [x, y + Math.cos(b) * (r - 0.08), z + Math.sin(b) * (r - 0.08)], 0.03, 0.038, 0xb08a68); }
  lathe(g, "wood", [x, y, z], [[0.07, -0.09], [0.1, -0.03], [0.1, 0.03], [0.07, 0.09]], { seg: 8, roll, tint: 0x8a6448 }); for (const e of [-1, 1]) lathe(g, "plating", [x + e * 0.085, y, z], [[0.076, 0], [0.05, e * 0.035], [0, e * 0.04]].map(([q, h]): V2 => [q!, h!]).sort((p, q) => p[1] - q[1]), { seg: 8, roll, tint: IRON });
}
/** A two-wheeled cart with this morning's grapes in it: planks on a frame, wheels you can see through, and its shafts on the ground. */
export function wagon(g: Kit, kind: Grape = "red") {
  const l = luck([0, 0, 0], 221), wood = () => near(l, 0xb08a66, 0.16);
  // floor on two bearers, with the axle under it
  for (let i = 0; i < 5; i++) pare(g, () => bit(g, "wood", -0.6 + i * 0.3, 0.68, 0, 0.29, 0.05, 2.56, wood()), (_x, y) => y > 0.9);
  for (const e of [-1, 1]) { pare(g, () => bit(g, "wood", e * 0.5, 0.56, 0, 0.09, 0.12, 2.6, wood()), (_x, y) => y > 0.9); beam(g, paint("wood", 0xa87a54), [e * 0.5, 0.67, 1.3], [e * 0.38, 0.13, 3.1], 0.075, 0.08); wheel(g, [e * 0.93, 0.62, 0], 0.62, l(0, 1)); }
  bit(g, "wood", 0, 0.57, 0, 1.76, 0.1, 0.1, 0x8a6448); bit(g, "wood", 0, 0.14, 3.0, 0.84, 0.05, 0.06, 0x8a6448);
  // sides: two boards each, held by stakes
  for (const e of [-1, 1]) { for (const y of [0.735, 0.975]) { bit(g, "wood", e * 0.74, y, 0, 0.04, 0.215, 2.6, wood()); pare(g, () => bit(g, "wood", 0, y, e * 1.28, 1.44, 0.215, 0.04, wood()), (x) => Math.abs(x) > 0.9); } for (const z of [-1.15, 0, 1.15]) pare(g, () => bit(g, "wood", e * 0.785, 0.62, z, 0.05, 0.62, 0.07, 0x8a6448), under); }
  heap(g, [0, 0.98, 0], 1.42, 2.5, 0.2, l, { kind, n: 20, leaves: 6 });
}
const CHALK = ["1961 GOOD", "1962 NOT YET", "ASK ME IN MAY", "NO 4 - GRAN", "WEDDING"];
/** A cask you could lose a cellar hand in, lying along x: bent staves, a head of boards let in behind the chime, and a tap. Its lid looks toward `face`. */
export function tun(g: Kit, x: number, y: number, z: number, r: number, long: number, face: 1 | -1, n: number, /** somebody can get round behind it */ back = true) {
  const N = 24, h = long / 2, cy = y + r, l = luck([x, y, z], 231), J = [-1, -0.72, -0.3, 0.3, 0.72, 1], rad = (t: number) => r * (1 - 0.115 * t * t), ring = (t: number, q = 0): V3[] => Array.from({ length: N }, (_, i) => { const a = -(i / N) * TAU; return [x + t * h, cy + Math.cos(a) * (rad(t) + q), z + Math.sin(a) * (rad(t) + q)]; });
  const rows = J.map((t) => ring(t)), stave = Array.from({ length: N }, () => { const c = rgb(near(l, OAK, 0.13)), f = l.one(9) ? 0.72 : 1; return [c[0] * f, c[1] * f, c[2] * f] as V3; });
  skin(g, "woodLight", Array.from({ length: N }, (_, i) => rows.map((q) => q[i]!)), { closed: true, solid: false, soup: false, crease: 0.9, sharp: true, flip: true, tint: (i) => stave[i]! });
  for (const [t, w] of [[-0.93, 0.09], [-0.62, 0.08], [0.62, 0.08], [0.93, 0.09]] as const) { const e = w / 2 / h, lip = [ring(t - e, -0.003), ring(t - e * 0.7, 0.016), ring(t + e, -0.003)]; skin(g, "plating", Array.from({ length: N }, (_, i) => lip.map((q) => q[i]!)), { closed: true, solid: false, soup: false, crease: 0.9, flip: true, tint: IRON }); }
  for (const s of back ? [face, -face] as const : [face]) { // the head sits a hand's breadth inside the ends of the staves
    const X = x + s * h, inX = X - s * 0.09, R = rad(1), q = R - 0.055, edge = [[X, R], [X, q], [inX, q]].map(([px, pr]) => Array.from({ length: N }, (_, i): V3 => { const a = -(i / N) * TAU; return [px!, cy + Math.cos(a) * pr!, z + Math.sin(a) * pr!]; }));
    skin(g, "woodLight", Array.from({ length: N }, (_, i) => edge.map((c) => c[i]!)), { closed: true, solid: false, soup: false, crease: 0.6, flip: s > 0, tint: 0xa87a54 });
    const B = 7, w = (2 * q) / B; for (let i = 0; i < B; i++) { const a = -q + w * i + 0.006, b = -q + w * (i + 1) - 0.006, half = (v: number) => Math.sqrt(Math.max(0, q * q - v * v)), m = (a + b) / 2, pts = ([[a, -half(a)], [b, -half(b)], [m, -half(m)], [b, half(b)], [m, half(m)], [a, half(a)]] as V2[]), order = [pts[0]!, pts[2]!, pts[1]!, pts[3]!, pts[4]!, pts[5]!]; g.poly("wood", (s < 0 ? order : [...order].reverse()).map(([u, v]): V3 => [inX, cy + v, z + u]), [s, 0, 0], (s < 0 ? order : [...order].reverse()).map(([u, v]): V2 => [u + i * 0.37, v]), near(l, 0xb88a60, 0.12), false, false); }
    g.poly("rubber", Array.from({ length: N }, (_, i): V3 => { const a = (s * i * TAU) / N; return [inX - s * 0.004, cy + Math.cos(a) * (q + 0.004), z + Math.sin(a) * (q + 0.004)]; }), [s, 0, 0], Array.from({ length: N }, (): V2 => [0, 0]), 0x3a2c22, false, false);
  }
  const f: Face = { k: g, side: face > 0 ? "x+" : "x-", at: x + face * (h - 0.09) }; for (const v of [-0.3, 0.42]) on(f, "wood", z, cy + v * r, 0.025, Math.sqrt(1 - v * v) * r * 1.62, 0.13, 0.05, { tint: 0x8a6446 });
  // a tap, a bung over it, and what somebody thought of this one
  const o = f.at; pole(g, paint("plating", BRASS), [o, y + r * 0.42, z], [o + face * 0.3, y + r * 0.42, z], 0.035); pole(g, paint("plating", BRASS), [o + face * 0.26, y + r * 0.42, z], [o + face * 0.26, y + r * 0.42 - 0.13, z], 0.026); bit(g, "plating", o + face * 0.2, y + r * 0.42 + 0.03, z, 0.03, 0.09, 0.03, BRASS); bit(g, "plating", o + face * 0.2, y + r * 0.42 + 0.1, z, 0.025, 0.03, 0.16, BRASS); lathe(g, "wood", [o + face * 0.02, y + r * 0.42, z], [[0.09, -0.02], [0.08, 0.03 * face], [0, 0.03 * face]], { seg: 8, roll: -Math.PI / 2, tint: 0x6a4a34 });
  write(g, CHALK[n % CHALK.length]!, [o + face * 0.012, cy + r * 0.13, z], [0, 0, -face], [0, 1, 0], r * 0.15, 0xf4ecdc, { l, middle: true, thick: r * 0.018, s: "limewash" });
  // two cradles, hollowed to take it
  for (const e of [-1, 1]) { const c = x + e * h * 0.55, R = rad(0.55) + 0.01, w = r * 0.78, top = (u: number) => cy - Math.sqrt(R * R - u * u), P = [-1, -0.5, 0, 0.5, 1].map((u) => u * w); for (let i = 0; i < 4; i++) { const [u0, u1] = [P[i]!, P[i + 1]!]; for (const s of [-1, 1]) g.poly("wood", s > 0 ? [[c + 0.11, y, z + u1], [c + 0.11, y, z + u0], [c + 0.11, top(u0), z + u0], [c + 0.11, top(u1), z + u1]] : [[c - 0.11, y, z + u0], [c - 0.11, y, z + u1], [c - 0.11, top(u1), z + u1], [c - 0.11, top(u0), z + u0]], [s, 0, 0], s > 0 ? [[u1, 0], [u0, 0], [u0, top(u0) - y], [u1, top(u1) - y]] : [[u0, 0], [u1, 0], [u1, top(u1) - y], [u0, top(u0) - y]], 0x7a5a40, false, false); } for (const s of [-1, 1]) g.poly("wood", s > 0 ? [[c - 0.11, y, z + w], [c + 0.11, y, z + w], [c + 0.11, top(w), z + w], [c - 0.11, top(w), z + w]] : [[c + 0.11, y, z - w], [c - 0.11, y, z - w], [c - 0.11, top(w), z - w], [c + 0.11, top(w), z - w]], [0, 0, s], [[0, 0], [0.22, 0], [0.22, top(w) - y], [0, top(w) - y]], 0x8a6448, false, false); }
}
/** A basket press, half full, with its screw and its bar, and the way whoever trod it went off. */
export function press(g: Kit, x: number, y: number, z: number, yaw: number) {
  const l = luck([x, y, z], 241), N = 26, R = 0.86; lathe(g, "wood", [x, y, z], [[0.97, 0.0], [0.97, 0.12], [0.93, 0.14], [0.8, 0.14]], { seg: 20, tint: 0x9a7452 }); lathe(g, "paint", [x, y, z], [[R - 0.05, 0.12], [R - 0.05, 0.6]], { seg: 16, tint: 0x3a1c30 });
  pare(g, () => { for (let i = 0; i < N; i++) { const a = (i / N) * TAU; g.box("wood", x + Math.cos(a) * R, y + 0.13, z + Math.sin(a) * R, 0.035, 0.79, 0.16, { yaw: -a, bevel: 0, tint: near(l, 0xb08860, 0.14) }); } }, under);
  for (const h of [0.24, 0.74]) lathe(g, "plating", [x, y + h, z], [[R + 0.02, 0], [R + 0.034, 0.005], [R + 0.034, 0.075], [R + 0.02, 0.08]], { seg: 24, tint: IRON });
  heap(g, [x, y + 0.58, z], 1.6, 1.6, 0.14, l, { n: 14, leaves: 3, round: true });
  const thread: V2[] = []; for (let i = 0; i < 9; i++) thread.push([0.045, 0.62 + i * 0.17], [0.062, 0.7 + i * 0.17]); lathe(g, "plating", [x, y, z], thread, { seg: 8, tint: 0x8a8278 });
  bit(g, "wood", x, y + 1.18, z, 1.5, 0.14, 0.24, 0x9a7452, yaw); lathe(g, "plating", [x, y + 1.32, z], [[0.15, 0], [0.13, 0.1], [0.06, 0.12]], { seg: 8, tint: IRON }); bit(g, "wood", x, y + 2.01, z, 1.9, 0.08, 0.08, 0xb89068, yaw); lathe(g, "plating", [x, y + 1.95, z], [[0.06, 0], [0.1, 0.03], [0.1, 0.17], [0.06, 0.2], [0, 0.2]], { seg: 8, tint: IRON });
  // spout and tub
  pole(g, paint("wood", 0x8a6448), [x + 0.9, y + 0.13, z + 0.35], [x + 1.12, y + 0.1, z + 0.42], 0.05); for (let i = 0; i < 8; i++) foot(g, [x + 1.15 + i * 0.36, y + 0.006 + i * 0.0002, z - 0.35 + Math.sin(i * 0.45) * 0.5 + (i % 2 ? 0.11 : -0.11)], Math.PI / 2 - 0.2 * Math.cos(i * 0.45), i % 2 ? 1 : -1, shade(0x4e2440, 1 + i * 0.07));
}
/** One bare footprint in juice. */
function foot(g: Kit, p: V3, yaw: number, side: 1 | -1, tint: number) { const c = Math.cos(yaw), s = Math.sin(yaw), P = (x: number, z: number): V3 => [p[0] + c * x + s * z, p[1], p[2] - s * x + c * z]; scrap(g, ([[-0.028, -0.12], [0.028, -0.12], [0.036, -0.02], [0.046, 0.07], [0.02, 0.1], [-0.04, 0.09], [-0.036, -0.02]] as V2[]).map(([x, z]) => P(x * side, z)).sort(() => 0).reverse().map((q, i, all) => (side > 0 ? q : all[all.length - 1 - i]!)), tint); for (let i = 0; i < 4; i++) { const x = (-0.03 + i * 0.022) * side, z = 0.118 - Math.abs(i - 0.6) * 0.008; scrap(g, [P(x - 0.009, z), P(x, z + 0.012), P(x + 0.009, z), P(x, z - 0.01)], tint); } }
/** Bottles lying in their pigeonholes, all of the same grandfather's opinion. Back to the wall, `w` wide. It's as deep as the box behind it: 0.36. */
export function rack(f: Face, u: number, y: number, w: number, h: number) {
  const g = f.k, l = luck(spot(f, u, y, 0), 251), cols = Math.round(w / 0.27), rows = Math.round((h - 0.2) / 0.25), cw = (w - 0.08) / cols, ch = (h - 0.16) / rows, wood = 0x9a6c4a; on(f, "wood", u, y, 0.02, w, h, 0.03, { tint: 0x4a3426 });
  for (const e of [-1, 1]) on(f, "wood", u + e * (w / 2 - 0.02), y, 0.18, 0.045, h, 0.36, { tint: wood }); on(f, "wood", u, y + h - 0.05, 0.19, w + 0.08, 0.06, 0.4, { tint: 0x8a5c40 }); on(f, "wood", u, y, 0.18, w, 0.1, 0.35, { tint: wood });
  for (let i = 1; i < cols; i++) pare(g, () => on(f, "wood", u - w / 2 + 0.04 + cw * i, y + 0.1, 0.18, 0.02, h - 0.14, 0.34, { tint: wood }), ends); for (let j = 1; j < rows; j++) on(f, "wood", u, y + 0.1 + ch * j - 0.01, 0.18, w - 0.08, 0.02, 0.34, { tint: wood });
  const [ox, , oz] = spot({ ...f, at: 0 }, 0, 0, 1); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (l() < 0.24) continue; const p = spot(f, u - w / 2 + 0.04 + cw * (i + 0.5), y + 0.1 + ch * j + 0.052, 0.16), t = l.pick([0x2f4a30, 0x24382a, 0x5a3a24, 0x3a2430]); lathe(g, "paint", p, [[0.04, 0.02], [0.014, 0.12], [0.016, 0.2], [0, 0.2]], { seg: 5, yaw: Math.atan2(ox, oz), pitch: Math.PI / 2, tint: (() => { const c = rgb(t), cork = rgb(l.pick([0xb8402c, 0xd8c088, 0x3a3a3a])); return (_u: number, k: number) => (k > 1 ? cork : c); })() }); }
}
/** Somebody important, badly painted, in a gold frame. `w` by `h`, its middle `y` up. */
export function portrait(f: Face, u: number, y: number, w: number, h: number, name: string) {
  const g = f.k, l = luck(spot(f, u, y, 0), 261), gold = 0xc8a050; on(f, "paint", u, y - h / 2, 0.02, w, h, 0.02, { tint: l.pick([0x6a8070, 0x8a7050, 0x5a7088]) }); for (const e of [-1, 1]) { on(f, "paint", u + e * (w / 2 + 0.03), y - h / 2 - 0.06, 0.03, 0.06, h + 0.12, 0.05, { tint: gold }); on(f, "paint", u, y + e * (h / 2 + 0.03) - 0.03, 0.03, w, 0.06, 0.05, { tint: gold }); }
  const oval = (cu: number, cy: number, a: number, b: number, tint: number, o: number, half = false) => { const n = half ? 7 : 10, X = f.side[0] === "x", s = f.side[1] === "+" ? 1 : -1, pts = Array.from({ length: n }, (_, i) => { const t = half ? (i / (n - 1)) * Math.PI : (i / n) * TAU; return [cu + Math.cos(t) * a, cy + Math.sin(t) * b] as V2; }), flip = X ? s > 0 : s < 0, q = flip ? [...pts].reverse() : pts; g.poly("paint", q.map(([a2, b2]) => spot(f, a2, b2, o)), X ? [s, 0, 0] : [0, 0, s], q.map((): V2 => [0, 0]), tint, false, false); };
  const skinTone = l.pick([0xe0b088, 0xc89068, 0xf0c8a0]), hair = l.pick([0x2a2420, 0x8a8a88, 0x6a4028, 0xc8a060]), coat = l.pick([0x5a2430, 0x26323e, 0x3a4a2e]); oval(u, y - h / 2 + 0.01, w * 0.4, h * 0.36, coat, 0.0325, true); oval(u, y + h * 0.09, w * 0.24, h * 0.21, hair, 0.0335); oval(u, y + h * 0.045, w * 0.19, h * 0.175, skinTone, 0.0345); for (const e of [-1, 1]) oval(u + e * w * 0.065, y + h * 0.085, w * 0.018, h * 0.016, 0x201810, 0.0355); if (l.one(2)) oval(u, y + h * 0.005, w * 0.1, h * 0.028, hair, 0.036); else oval(u, y - h * 0.02, w * 0.045, h * 0.012, 0xa04438, 0.036); oval(u, y + h * 0.045, w * 0.025, h * 0.03, shade(skinTone, 0.82), 0.0357);
  const X = f.side[0] === "x", s = f.side[1] === "+" ? 1 : -1; on(f, "paint", u, y - h / 2 - 0.17, 0.012, name.length * 0.05 + 0.08, 0.085, 0.012, { tint: gold }); write(g, name, spot(f, u, y - h / 2 - 0.127, 0.02), X ? [0, 0, -s] : [s, 0, 0], [0, 1, 0], 0.055, 0x2a2018, { middle: true, thick: 0.008 });
}
/** Boards up to the waist round a room, with a rail along them, broken where `gaps` are. */
export function dado(f: Face, a: number, b: number, y: number, high: number, tint: number, gaps: readonly V2[] = []) { let from = a; for (const [p, q] of [...gaps].sort((c, d) => c[0] - d[0]).concat([[b, b]])) { if (p - from > 0.1) pare(f.k, () => { on(f, "wood", (from + p) / 2, y, 0.008, p - from, high, 0.016, { tint }); on(f, "wood", (from + p) / 2, y + high, 0.016, p - from, 0.05, 0.032, { tint: shade(tint, 1.3) }); }, (x, ny, z) => ny < -0.9 || (f.side === "x+" ? x < -0.9 : f.side === "x-" ? x > 0.9 : f.side === "z+" ? z < -0.9 : z > 0.9)); from = Math.max(from, q); } }
/** Plaster overhead, with beams across. */
export function ceiling(g: Kit, parts: readonly Rect[], y: number, tint: number, beams: readonly (readonly [x: number, z0: number, z1: number])[] = []) {
  for (const [x0, x1, z0, z1] of parts) g.poly("limewash", [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], tint, false, false);
  pare(g, () => { for (const [x, z0, z1] of beams) g.slab("wood", x - 0.1, x + 0.1, y - 0.17, y, z0, z1, { bevel: 0, tint: 0xa8805c }); }, (_x, ny, nz) => ny > 0.9 || Math.abs(nz) > 0.9);
}

// ---------------------------------------------------------------- lunch
/** A glass with what's left in it. */
export function glass(g: Kit, p: V3, l: Luck, white = false) { const full = l(0.25, 0.9), wine: V3 = white ? [0.7, 0.55, 0.2] : [0.22, 0.02, 0.04], air: V3 = [0.62, 0.68, 0.66]; lathe(g, "paint", p, [[0.032, 0.004], [0.005, 0.01], [0.005, 0.085], [0.036, 0.125], [0.033, 0.18]], { seg: 6, yaw: l(0, 1), tint: (_u, j) => (j < 3 ? air : j === 3 ? wine : [mix(air[0], wine[0], full), mix(air[1], wine[1], full), mix(air[2], wine[2], full)]) }); }
/** Lunch down a table `long` metres of z: places laid, a loaf, bottles, and everybody gone back to work. */
export function lunch(g: Kit, at: V3, yaw: number, long: number, wide: number, n: number, o: { cloth?: number } = {}) {
  const l = luck(at, 271), t = turned(at, yaw), f = t.put; if (o.cloth !== undefined) { g.box("cloth", at[0], at[1] + 0.001, at[2], wide * 0.5, 0.006, long * 0.98, { bevel: 0, yaw, tint: o.cloth }); }
  for (let i = 0; i < n; i++) { const z = ((i % Math.ceil(n / 2)) - (Math.ceil(n / 2) - 1) / 2) * (long / Math.ceil(n / 2)) * 0.86 + l(-0.04, 0.04), s = i < n / 2 ? -1 : 1, x = s * wide * 0.31; lathe(g, "paint", f([x, 0.004, z]), [[0.06, 0], [0.115, 0.016], [0.08, 0.012], [0, 0.01]], { seg: 10, tint: l.pick([0xf0ece0, 0xe8e0d0, 0x8aa8b8]) }); glass(g, f([x - s * 0.13, 0, z + 0.13]), l, l.one(4)); if (l.one(2)) for (let c = 0; c < 3; c++) lathe(g, "paint", f([x + l(-0.05, 0.05), 0.02, z + l(-0.05, 0.05)]), [[0.02, 0], [0, 0.022]], { seg: 4, tint: l.pick([0xd8a050, 0xe0c890, 0x4a6a2a]) }); }
  for (let i = 0; i < Math.max(2, Math.round(long)); i++) bottle(g, f([l(-0.08, 0.08), 0, (i - (Math.round(long) - 1) / 2) * 0.72 + l(-0.1, 0.1)]), l, false, l.pick([0x2f4a30, 0x24382a, 0x5a3a24]));
  lathe(g, "clay", f([0.04, 0.045, long * 0.16]), [[0, -0.2], [0.045, -0.15], [0.055, 0], [0.045, 0.15], [0, 0.2]], { seg: 7, yaw: yaw + 0.5, pitch: Math.PI / 2, tint: 0xd8a868 }); lathe(g, "paint", f([-0.03, 0.002, -long * 0.17]), [[0.1, 0], [0.1, 0.07], [0, 0.07]], { seg: 9, tint: 0xe8c860 }); scrap(g, [f([-0.03, 0.074, -long * 0.17]), f([0.07, 0.074, -long * 0.17 + 0.03]), f([0.05, 0.074, -long * 0.17 - 0.06])], 0xf4e8b8);
}
/** A chair with a rush seat, facing +z of `yaw`. */
export function chair(g: Kit, p: V3, yaw: number, tint = 0x8a5c3e) {
  const l = luck(p, 281), c = near(l, tint, 0.15), t = turned(p, yaw), S = (a: V3, b: V3, w: number, h = w) => rung(g, t.put(a), t.put(b), w, h, c);
  for (const x of [-0.19, 0.19]) { S([x, 0, 0.19], [x, 0.45, 0.18], 0.035); S([x, 0, -0.19], [x, 0.92, -0.25], 0.035); } g.box("thatch", ...t.put([0, 0.43, 0]), 0.42, 0.045, 0.42, { bevel: 0, yaw, tint: 0xe8d098 }); for (const y of [0.62, 0.76, 0.9]) S([-0.19, y, -0.215 - (y - 0.55) * 0.09], [0.19, y, -0.215 - (y - 0.55) * 0.09], 0.02, 0.06); for (const x of [-0.19, 0.19]) S([x, 0.2, -0.18], [x, 0.2, 0.18], 0.02); S([-0.19, 0.26, 0.19], [0.19, 0.26, 0.19], 0.02);
}
/** What was on a desk before anybody thought of a computer: letters, an inkwell and a candle in a bottle. */
export function letters(g: Kit, p: V3, yaw: number) { const l = luck(p, 291), t = turned(p, yaw).put; for (let i = 0; i < 4; i++) { const x = l(-0.16, 0.1), z = l(-0.1, 0.12), a = l(-0.5, 0.5), c = Math.cos(a), s = Math.sin(a), q = ([[-0.09, -0.13], [-0.09, 0.13], [0.09, 0.13], [0.09, -0.13]] as V2[]).map(([u, v]) => t([x + u * c - v * s, 0.004 + i * 0.003, z + u * s + v * c])); scrap(g, q, l.pick([0xf0e8d4, 0xe8dcc0, 0xf4f0e4])); } lathe(g, "paint", t([0.24, 0, -0.08]), [[0.04, 0], [0.04, 0.04], [0.018, 0.05], [0, 0.05]], { seg: 7, tint: 0x1c2430 }); spirit(standing(g, t([-0.28, 0, -0.1])), l, 0.24, 0.036); lathe(g, "paint", t([-0.28, 0.24, -0.1]), [[0.014, 0], [0.012, 0.1], [0, 0.11]], { seg: 5, tint: 0xf0e8d0 }); }
/** Cheeses on boards, back to the wall. Fills the box behind it: 0.5 deep and `h` high. */
export function cheeses(f: Face, u: number, y: number, w: number, h: number) {
  const g = f.k, l = luck(spot(f, u, y, 0), 301), rows = 4; for (const a of [-1, 1]) for (const d of [0.05, 0.45]) on(f, "wood", u + a * (w / 2 - 0.03), y, d, 0.06, h, 0.06, { tint: 0x9a7452 }); for (let j = 0; j < rows; j++) { const Y = y + 0.12 + (j * (h - 0.2)) / rows; on(f, "woodLight", u, Y, 0.25, w - 0.02, 0.035, 0.48, { tint: 0xc8a078 }); const n = Math.floor(w / 0.4); for (let i = 0; i < n; i++) { if (l.one(6)) continue; const r = l(0.13, 0.18), t = 0.11, p = spot(f, u - w / 2 + (w * (i + 0.5)) / n, Y + 0.036, 0.26); lathe(g, "paint", p, [[r * 0.94, 0], [r, t * 0.5], [r * 0.94, t], [0, t]], { seg: 10, tint: near(l, l.pick([0xe0b860, 0xd8c890, 0xc87840]), 0.1), dent: uneven(l, 0.02) }); } }
}

// ---------------------------------------------------------------- the yard, the garden, the chapel
/** A well with a hole in it, a grating over the hole, and a bucket on a windlass under its own little roof. `y` is the ground and `rim` how high its edge is. */
export function well(g: Kit, x: number, y: number, z: number, rim: number) {
  const N = 22, l = luck([x, y, z], 311), ring = (r: number, h: number): V3[] => Array.from({ length: N }, (_, i) => { const a = -(i / N) * TAU; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; }), turn = (rows: V3[][], s: "blocks" | "limewash", tint: number | ((i: number, j: number) => V3), sharp = false) => skin(g, s, Array.from({ length: N }, (_, i) => rows.map((q) => q[i]!)), { closed: true, solid: false, soup: false, crease: 0.75, tint, sharp });
  turn([ring(1, -0.1), ring(1, rim - 0.1)], "blocks", 0xe8d8c4); const cap = rgb(STONE); turn([ring(1.09, rim - 0.1), ring(1.09, rim - 0.02), ring(1.06, rim), ring(0.72, rim), ring(0.7, rim - 0.03)], "limewash", (i) => { const f = 0.86 + 0.2 * noise(i * 0.9, 3); return [cap[0] * f, cap[1] * f, cap[2] * f]; }, true);
  turn([ring(0.7, rim - 0.03), ring(0.7, 0.06)], "blocks", (_i, j) => (j ? [0.1, 0.12, 0.1] : [0.5, 0.48, 0.42])); g.poly("paint", ring(0.7, 0.07), [0, 1, 0], ring(0, 0).map((): V2 => [0, 0]), 0x101c20, false, false);
  pare(g, () => { for (let i = -3; i <= 3; i++) { const a = i * 0.19, q = Math.sqrt(0.71 * 0.71 - a * a); bit(g, "plating", x + a, y + rim - 0.045, z, 0.025, 0.025, q * 2, IRON); } bit(g, "plating", x, y + rim - 0.03, z, 1.4, 0.02, 0.04, IRON); }, under);
  // windlass, rope and bucket
  pole(g, paint("wood", 0xb08a66), [x - 0.93, y + 1.95, z], [x + 0.93, y + 1.95, z], 0.075); lathe(g, "cloth", [x - 0.24, y + 1.95, z], [[0.08, 0], [0.11, 0.03], [0.1, 0.12], [0.115, 0.22], [0.105, 0.36], [0.11, 0.44], [0.08, 0.47]], { seg: 8, roll: -Math.PI / 2, tint: (_u, j) => (j % 2 ? [0.55, 0.42, 0.24] : [0.3, 0.22, 0.12]) }); for (const [a, b] of [[[0.95, 1.95, 0], [1.12, 1.95, 0]], [[1.1, 1.95, 0], [1.1, 1.66, 0.16]], [[1.1, 1.66, 0.16], [1.3, 1.66, 0.16]]] as const) pole(g, paint("plating", IRON), [x + a[0], y + a[1], z + a[2]], [x + b[0], y + b[1], z + b[2]], 0.018);
  const by = y + rim + 0.16; limb(g, "cloth", [[x + 0.05, y + 1.86, z + 0.1], [x + 0.05, by + 0.5, z + 0.08]], () => 0.014, 4, { solid: false, soup: false, tint: 0xc8a878 }); lathe(g, "wood", [x + 0.05, by, z + 0.08], [[0, 0.01], [0.12, 0], [0.16, 0.3], [0.14, 0.3], [0.12, 0.12], [0, 0.12]], { seg: 9, tint: (u, j) => { const f = j > 3 ? 0.25 : 0.7 + 0.3 * noise(u * 9, 1); return [0.42 * f, 0.26 * f, 0.14 * f]; } }); for (const h of [0.05, 0.22]) lathe(g, "plating", [x + 0.05, by + h, z + 0.08], [[0.126 + h * 0.133, 0], [0.13 + h * 0.133, 0.035]], { seg: 9, tint: IRON }); limb(g, "plating", [-1, -0.6, 0, 0.6, 1].map((t): V3 => [x + 0.05 + t * 0.15, by + 0.3 + Math.sqrt(1 - t * t) * 0.2, z + 0.08]), () => 0.009, 3, { solid: false, soup: false, tint: IRON });
  // its roof
  for (const e of [-1, 1]) { beam(g, paint("wood", 0xa88868), [x + e * 0.95, y + 2.26, z - 0.62], [x + e * 0.95, y + 2.26, z + 0.62], 0.08, 0.08); for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, d = 0.74; g.box("roof", x, y + 2.62 - t * 0.4 - 0.02 + (i % 2) * 0.004, z + e * t * d, 2.36, 0.045, 0.23, { bevel: 0, pitch: e * 0.5 + 0.06 * e, tint: near(l, 0xf0d8c8, 0.12) }); } for (const s of [-1, 1]) beam(g, paint("wood", 0xa88868), [x + s * 0.95, y + 2.62, z], [x + s * 0.95, y + 2.2, z + e * 0.72], 0.06, 0.07); } g.box("roof", x, y + 2.6, z, 2.4, 0.07, 0.16, { bevel: 0.02, tint: 0xd8b8a8 });
}
/** A stone trough with an inside, the water a hand below the edge. */
export function trough(g: Kit, x: number, y: number, z: number, w: number, h: number, d: number) {
  const t = 0.13, o = { bevel: 0.03, tint: 0xf0e4d0 }; pare(g, () => { for (const e of [-1, 1]) { g.box("sandstone", x, y, z + e * (d / 2 - t / 2), w, h, t, o); g.box("sandstone", x + e * (w / 2 - t / 2), y, z, t, h - 0.004, d - t * 1.4, o); } }, under); g.poly("water", [[x - w / 2 + t, y + h - 0.1, z + d / 2 - t], [x + w / 2 - t, y + h - 0.1, z + d / 2 - t], [x + w / 2 - t, y + h - 0.1, z - d / 2 + t], [x - w / 2 + t, y + h - 0.1, z - d / 2 + t]], [0, 1, 0], [[0, 0], [w, 0], [w, d], [0, d]], 0x8a9a8a, false, false);
  pole(g, paint("plating", IRON), [x - w / 2 - 0.12, y, z], [x - w / 2 - 0.12, y + 1.15, z], 0.04); pole(g, paint("plating", IRON), [x - w / 2 - 0.12, y + 1.05, z], [x - w / 2 + 0.28, y + 0.98, z], 0.03); lathe(g, "plating", [x - w / 2 - 0.12, y + 1.15, z], [[0.06, 0], [0.06, 0.05], [0, 0.09]], { seg: 7, tint: IRON });
}
/** The stones round a pool, one by one, and a ladder down into it. `x0..z1` is the outside of them and `top` how high they are. */
export function poolside(g: Kit, x0: number, x1: number, z0: number, z1: number, top: number, wide: number) {
  const l = luck([x0, top, z0], 321), one = (a: number, b: number, c: number, d: number) => { const s = near(l, STONE, 0.07); g.slab("limewash", a, b, top - 0.16, top, c, d, { bevel: 0.018, tint: l.one(11) ? shade(s, 0.84) : s }); }, run = (a: number, b: number, make: (p: number, q: number) => void) => { const n = Math.round((b - a) / 0.92); for (let i = 0; i < n; i++) make(a + ((b - a) * i) / n + 0.006, a + ((b - a) * (i + 1)) / n - 0.006); };
  pare(g, () => { for (const [a, b] of [[z0, z0 + wide], [z1 - wide, z1]] as const) run(x0, x1, (p, q) => one(p, q, a, b)); for (const [a, b] of [[x0, x0 + wide], [x1 - wide, x1]] as const) run(z0 + wide, z1 - wide, (p, q) => one(a, b, p, q)); }, (_x, y) => y < -0.5);
  const [a, b, c, d] = [x0 + wide, x1 - wide, z0 + wide, z1 - wide], y = top - 0.05;
  for (const e of [-0.22, 0.22]) { const z = z1 - 1.5 + e; limb(g, "zinc", [[a - 0.22, top - 0.02, z], [a - 0.22, top + 0.62, z], [a - 0.08, top + 0.76, z], [a + 0.1, top + 0.72, z], [a + 0.14, top + 0.5, z], [a + 0.14, y - 0.02, z]], () => 0.022, 6, { solid: false, soup: false, crease: 0.3 }); } bit(g, "zinc", a + 0.14, y + 0.03, z1 - 1.5, 0.08, 0.025, 0.44, 0xd8dcdc);
  for (let i = 0; i < 16; i++) { const s = l(0, TAU), p: V3 = [mix(a + 0.4, b - 0.4, l() ** 0.6), y + 0.012 + i * 0.0004, mix(c + 0.3, d - 0.3, l())]; card(g, { cell: "broad", at: p, dir: [Math.cos(s), 0, Math.sin(s)], side: [-Math.sin(s), 0, Math.cos(s)], long: l(0.16, 0.26), wide: 0.16, tint: [3, 1.5, 0.4], up: 2 }); }
}
/** A round stone tub with a lip and earth in it. */
export function tub(g: Kit, x: number, y: number, z: number) { const l = luck([x, y, z], 331); sized(g, "limewash", 1, 1 / 11, () => lathe(g, "limewash", [x, y, z], [[0.66, -0.04], [0.72, 0.06], [0.68, 0.1], [0.79, 0.42], [0.86, 0.44], [0.86, 0.56], [0.72, 0.56], [0.7, 0.48]], { seg: 16, dent: uneven(l, 0.006), tint: (u, j) => { const f = (j < 3 ? 0.72 : 0.95) * (0.9 + 0.2 * noise(u * 14 + x, j)); return [0.8 * f, 0.71 * f, 0.6 * f]; } })); lathe(g, "soil", [x, y, z], [[0.71, 0.49], [0.3, 0.53], [0, 0.54]], { seg: 12, tint: 0xb89878 }); }
/** A plinth with a foot, a cap and something carved on its front, which looks along -z. */
export function plinth(g: Kit, x: number, y: number, z: number, w: number, h: number, text: string) {
  const l = luck([x, y, z], 341), o = { bevel: 0.02, tint: STONE }; pare(g, () => { g.box("limewash", x, y - 0.02, z, w, 0.12, w, o); g.box("limewash", x, y + 0.1, z, w - 0.16, h - 0.19, w - 0.16, { bevel: 0, tint: shade(STONE, 0.93) }); g.box("limewash", x, y + h - 0.1, z, w, 0.1, w, o); }, under); write(g, text, [x, y + h * 0.5, z - w / 2 + 0.076], [-1, 0, 0], [0, 1, 0], 0.11, 0x5a4c40, { l, middle: true, thick: 0.014 });
}
/** The end of an arch that fell: bricks still hanging on where the next ones went. They keep under the edge people jump from. */
export function broken(g: Kit, x: number, half: number, y: number, z: number, way: 1 | -1) { const l = luck([x, y, z], 351); for (let i = 0; i < 11; i++) { const d = l(0.1, 0.34), h = l(0.16, 0.3), v = i / 11, back = v * 0.62; g.box("oldBrick", x + ((i * 0.618) % 1 - 0.5) * 2 * (half - 0.16), y - 0.12 - v * 1.25 - h, z + way * (back - d * 0.3), l(0.26, 0.5), h, d + 0.3, { bevel: 0, yaw: l(-0.16, 0.16), roll: l(-0.08, 0.08), tint: near(l, 0xf0d4bc, 0.14) }); } }
/** Coloured glass seen from indoors, leaded in a pattern of its own. */
export function stained(f: Face, u: number, y: number, w: number, h: number, n: number) {
  const g = f.k, X = f.side[0] === "x", s = f.side[1] === "+" ? 1 : -1, sets = [[0xe8b83c, 0xc84a34, 0x3a78b0, 0xf0e4b8], [0x3a8a6a, 0xe8b83c, 0x7a4a9a, 0xe8e0c0], [0xc84a34, 0x3a78b0, 0xf0d070, 0x4a9a80]], set = sets[n % 3]!, C = 4, R = 9, a = w / C, b = h / R; on(f, "rubber", u, y, 0.01, w + 0.06, h + 0.06, 0.02, { tint: 0x4a4440 });
  const quad = (pts: V2[], tint: number, o = 0.024) => { const area = pts.reduce((t, p, i) => { const q = pts[(i + 1) % pts.length]!; return t + p[0] * q[1] - q[0] * p[1]; }, 0), want = X ? -s : s, q = Math.sign(area) === want ? pts : [...pts].reverse(); g.poly("paint", q.map(([p, v]) => spot(f, p, v, o)), X ? [s, 0, 0] : [0, 0, s], q.map((): V2 => [0, 0]), tint, false, false); };
  // pale panes in a coloured border, with a bunch of grapes or a sun in the middle of them
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) { const cx = u - w / 2 + a * (i + 0.5), cy = y + b * (j + 0.5), edge = i === 0 || i === C - 1 || j === 0 || j === R - 1; quad([[cx - a * 0.44, cy - b * 0.44], [cx + a * 0.44, cy - b * 0.44], [cx + a * 0.44, cy + b * 0.44], [cx - a * 0.44, cy + b * 0.44]], edge ? shade(set[(i + j) % 3]!, 1.1) : [0xf4e8c0, 0xe4ecd0, 0xf0dca0][(i * 2 + j) % 3]!); }
  const m: V2 = [u, n % 2 ? y + b * 6 : y + h * 0.62], r = w * 0.3; if (n % 2) for (let i = 0; i < 4; i++) quad([0, ...[0, 1, 2, 3]].map((j, e): V2 => { const a = (i + j / 3) * 1.5708, mid = (i + 0.5) * 1.5708, q = e ? r : 0; return [m[0] + Math.cos(a) * q + Math.cos(mid) * 0.012, m[1] + Math.sin(a) * q + Math.sin(mid) * 0.012]; }), i % 2 ? 0xe89a34 : 0xf0c040, 0.03); else for (const [c, d] of [[-1, 0], [0, 0], [1, 0], [-0.5, -0.85], [0.5, -0.85], [0, -1.7]] as V2[]) quad(Array.from({ length: 6 }, (_, i): V2 => [m[0] + c * r * 0.62 + Math.cos(i * 1.047) * r * 0.3, m[1] + d * r * 0.62 + Math.sin(i * 1.047) * r * 0.3]), 0x9a5aa8, 0.03);
  // no frame but stone
  for (const e of [-1, 1]) { on(f, "blocks", u + e * (w / 2 + 0.1), y - 0.06, 0.03, 0.14, h + 0.12, 0.06, { tint: STONE }); on(f, "blocks", u, y + (e > 0 ? h + 0.04 : -0.16), 0.035, w + 0.36, 0.13, e > 0 ? 0.07 : 0.14, { tint: STONE }); }
}
/** Pegs along a line, and what the pickers wore on their feet. */
export function pegs(g: Kit, a: V3, b: V3, sag: number, at: readonly number[], socks: readonly number[]) { const p = (t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * sag * t * (1 - t), mix(a[2], b[2], t)], l = luck(a, 361); for (const t of at) { const q = p(t); bit(g, "woodLight", q[0], q[1] - 0.07, q[2], 0.018, 0.1, 0.05, 0xe8d0a8); } for (const [i, t] of socks.entries()) { const q = p(t), c = i % 2 ? 0x8a5a7c : 0x7a3a66, s = l.pick([-1, 1]), y = q[1] - 0.02; bit(g, "woodLight", q[0], y - 0.05, q[2], 0.018, 0.1, 0.05, 0xe8d0a8); const w = rgb(0xf0e8d8), m = rgb(c); limb(g, "cloth", [[q[0], y, q[2]], [q[0], y - 0.17, q[2]], [q[0] + s * 0.012, y - 0.27, q[2]], [q[0] + s * 0.07, y - 0.33, q[2] + 0.01], [q[0] + s * 0.17, y - 0.335, q[2] + 0.02]], (t) => (t > 0.95 ? 0.022 : 0.045), 5, { solid: false, soup: false, cap: true, crease: 0.2, tint: (_i, j) => (j > 1 ? m : w) }); } }
/** Hoops waiting for a cask, on a nail. */
export function hoops(f: Face, u: number, y: number) { const g = f.k; for (const [i, r] of [0.52, 0.44, 0.38].entries()) { const p = spot(f, u, y - r, 0.05 + i * 0.03), X = f.side[0] === "x"; lathe(g, "plating", p, [[r - 0.004, -0.03], [r, -0.03], [r, 0.03], [r - 0.004, 0.03], [r - 0.004, -0.03]], { seg: 20, pitch: X ? 0 : Math.PI / 2, roll: X ? -Math.PI / 2 : 0, tint: shade(0x6a5a50, 1 + i * 0.15) }); } on(f, "plating", u, y - 0.02, 0.07, 0.025, 0.025, 0.14, { tint: IRON }); }
/** A wicker-covered jar you could fall into. */
export function demijohn(g: Kit, x: number, y: number, z: number, s = 1) { const l = luck([x, y, z], 371); lathe(g, "thatch", [x, y, z], [[0.17 * s, 0], [0.24 * s, 0.12 * s], [0.23 * s, 0.3 * s], [0.13 * s, 0.42 * s], [0.08 * s, 0.44 * s]], { seg: 11, tint: (u, j) => { const f = (Math.round(u * 11) + j) % 2 ? 1.1 : 0.72; return [0.72 * f, 0.5 * f, 0.26 * f]; } }); lathe(g, "paint", [x, y, z], [[0.08 * s, 0.43 * s], [0.035 * s, 0.5 * s], [0.035 * s, 0.58 * s], [0.042 * s, 0.59 * s], [0, 0.6 * s]], { seg: 8, tint: (_u, j) => (j > 3 ? [0.5, 0.35, 0.2] : l.one(2) ? [0.12, 0.3, 0.16] : [0.1, 0.26, 0.14]) }); }
/** A stone ball on its neck, for the top of a gatepost. */
export function finial(g: Kit, x: number, y: number, z: number) { const l = luck([x, y, z], 381); sized(g, "limewash", 1 / 3, 1 / 11, () => lathe(g, "limewash", [x, y, z], [[0.3, 0], [0.3, 0.05], [0.16, 0.1], [0.13, 0.17], [0.24, 0.27], [0.28, 0.4], [0.24, 0.54], [0.12, 0.64], [0, 0.66]], { seg: 12, dent: uneven(l, 0.012), tint: (u, j) => { const f = 0.82 + 0.26 * noise(u * 6 + x, j * 0.8); return [0.8 * f, 0.72 * f, 0.6 * f]; } })); }
/** The chapel's altar: a stone table with arches on its front, a cloth over it, candles, a cross on the wall and the numbers of today's hymns. */
export function altar(g: Kit, x: number, y: number, z: number) {
  const l = luck([x, y, z], 391), f: Face = { k: g, side: "z+", at: z + 0.44 }, o = { bevel: 0.02, tint: STONE }; pare(g, () => { g.box("limewash", x, y, z, 2.72, 0.14, 1.12, o); g.box("limewash", x, y + 0.14, z, 2.4, 0.72, 0.88, { bevel: 0, tint: shade(STONE, 0.94) }); g.box("limewash", x, y + 0.86, z, 2.7, 0.14, 1.06, o); }, under);
  for (const u of [-0.8, 0, 0.8]) { const p: V2[] = [[-0.26, 0.2], [0.26, 0.2], ...Array.from({ length: 9 }, (_, i): V2 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.26, 0.5 + Math.sin(a) * 0.24]; })]; g.poly("cloth", p.map(([a, b]) => spot(f, x + u + a, y + b, 0.006)), [0, 0, 1], p, u ? 0x7a3a3a : 0x8a5c40, false, false); } write(g, "+", spot(f, x, y + 0.48, 0.012), [1, 0, 0], [0, 1, 0], 0.34, 0xd8b050, { middle: true, thick: 0.035 });
  g.box("cloth", x, y + 1.0, z, 2.74, 0.012, 0.74, { bevel: 0, tint: 0xf4ece0 }); for (const e of [-1, 1]) g.box("cloth", x + e * 1.366, y + 0.62, z, 0.012, 0.39, 0.74, { bevel: 0, tint: 0xf0e4d4 }); g.box("cloth", x, y + 1.004, z, 0.6, 0.014, 0.9, { bevel: 0, tint: 0x8a3438 }); g.box("cloth", x, y + 0.84, z + 0.545, 0.6, 0.175, 0.012, { bevel: 0, tint: 0x8a3438 });
  for (const e of [-1, 1]) for (const [i, h] of [0.34, 0.24].entries()) { const p: V3 = [x + e * (0.42 + i * 0.16), y + 1.02, z - 0.1 + i * 0.1]; lathe(g, "plating", p, [[0.06, 0], [0.02, 0.03], [0.018, 0.1], [0.045, 0.12], [0, 0.12]], { seg: 7, tint: 0xd8b050 }); lathe(g, "paint", [p[0], p[1] + 0.12, p[2]], [[0.018, 0], [0.016, h], [0, h + 0.01]], { seg: 6, tint: 0xf4ecd8 }); lathe(g, "lampWarm", [p[0], p[1] + 0.13 + h, p[2]], [[0, 0], [0.012, 0.02], [0, 0.055]], { seg: 5, tint: 0xffffff }); }
  // on the end wall
  const b: Face = { k: g, side: "z+", at: -24.51 }; on(b, "wood", x, y + 2.75, 0.05, 0.13, 1.7, 0.08, { tint: 0x7a4e34 }); on(b, "wood", x, y + 3.75, 0.055, 0.95, 0.13, 0.08, { tint: 0x7a4e34 }); const u = x + 3.75; on(b, "wood", u, y + 1.5, 0.03, 0.52, 0.86, 0.04, { tint: 0x6a4630 }); on(b, "wood", u, y + 2.36, 0.045, 0.6, 0.06, 0.08, { tint: 0x8a5c40 }); for (const [i, n] of ["HYMNS", "12", "305", "12 AGAIN"].entries()) write(g, n, spot(b, u, y + 2.2 - i * 0.19, 0.056), [1, 0, 0], [0, 1, 0], i === 3 ? 0.08 : 0.115, 0xf0e8d0, { l, middle: true, thick: 0.013 });
}
