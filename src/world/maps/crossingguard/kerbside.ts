/** The small things along the road in Crossing Guard: her crossing, the tram stop, the front of the picture house and the way under. Drawn only, over the plain shapes the map keeps for feet and bullets. */
import type { Kit } from "../../kit";
import { IRON, paint, pole, spot, step, type Dir, type Face, type V2, type V3 } from "../../parts/forms";
import { lathe, luck, near, turned, type Luck } from "../../parts/hand";
import { poster } from "../../parts/inside";
import { hung } from "../../parts/hung";
import { limb, mix, noise, rgb, skin } from "../../parts/mesh";
import { bird, cup, mug, scrap, write } from "../../parts/odds";
import { mark, strip } from "../../parts/wear";
import { flat } from "../../shapes";
import type { SurfaceId } from "../../surfaces";
import type { Height } from "./rubble";
import { satchel } from "./trams";

const BRASS = 0xb89048, CREAM = 0xf0e4c8, RED = 0x9a3f3a, UP: V3 = [0, 1, 0];
const way = (d: Dir): V3 => (d === "x+" ? [0, 0, -1] : d === "x-" ? [0, 0, 1] : d === "z+" ? [1, 0, 0] : [-1, 0, 0]);
/** Words on a wall, their middle at `u, y`. */
export const words = (f: Face, text: string, u: number, y: number, high: number, tint: number, out = 0.012, s: SurfaceId = "paint") => write(f.k, text, spot(f, u, y, out), way(f.side), UP, high, tint, { middle: true, s });
/** A block on a wall: middle `u`, bottom `y`, standing `out` from it, without the side against the wall. There are hundreds, so it looks for that side only in what it just drew, which `pare` can't. */
export const put = (f: Face, s: SurfaceId, u: number, y: number, w: number, h: number, out: number, tint: number, from = 0) => {
  const [dx, dz] = step(f.side), p = spot(f, u, y, from + out / 2), at = f.k.batches.get(s)?.idx.length ?? 0; f.k.box(s, ...p, dx ? out : w, h, dz ? out : w, { solid: false, bevel: 0, tint });
  const { idx: I, nor: N } = f.k.batches.get(s)!; let n = at; for (let i = at; i < I.length; i += 3) { const v = I[i]! * 3; if (N[v]! * dx + N[v + 2]! * dz < -0.9) continue; I[n] = I[i]!; I[n + 1] = I[i + 1]!; I[n + 2] = I[i + 2]!; n += 3; } I.length = n;
};
/** A poster in a frame behind glass that somebody's put a stone through, or just the frame. */
export function framed(f: Face, l: Luck, u: number, y: number, w: number, h: number, id: Parameters<typeof poster>[1] | null, tint = BRASS) {
  put(f, "paint", u, y, w, h, 0.03, 0x2a2624); if (id) poster(f, id, u, y + h / 2, (w * 0.86) / { tejados: 0.6, slipper: 0.42, nobody: 0.6, pigeons: 0.44, dancing: 0.44, orbit: 5.6, moth: 5.2, sardine: 6.4, soap: 6.4, wash: 4.2, bread: 4.2, cafe: 4.2, keys: 4.2, street: 0.95 }[id], 0.034);
  for (const e of [-1, 1]) put(f, "paint", u + e * (w / 2), y - 0.03, 0.05, h + 0.06, 0.055, near(l, tint)); for (const q of [y - 0.03, y + h - 0.02]) put(f, "paint", u, q, w, 0.05, 0.055, near(l, tint));
}

/** White paint on the setts, worn through where the wheels go. */
export function stripes(g: Kit, x0: number, x1: number, rows: readonly V2[], y: Height) {
  const e = 0.2, n = Math.round((x1 - x0) / e); for (const [a, b] of rows) { const m = Math.round((b - a) / e), P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j): V3 => { const x = mix(x0, x1, j / n), z = mix(a, b, i / m); return [x, y(x, z) + 0.006, z]; }));
    skin(g, "cobble", P, { solid: false, soup: false, uv: (i, j) => [P[i]![j]![0], P[i]![j]![2]], skip: (i, j) => noise(j * 0.55 + a * 7, i * 0.8 + a * 3) > 0.7, tint: (i, j) => { const v = 2.1 + 1.3 * noise(j * 0.5, a * 9 + i * 0.6); return [v * 1.02, v * 1.03, v * 1.08]; } }); }
}
/** Hopscotch in chalk, up the hill, and what they drew when they got bored with it. */
export function hopscotch(g: Kit, x: number, z: number, y: Height) {
  const l = luck([x, 0, z], 3), C = [0xf4f0e4, 0xf0c8c0, 0xc4dcec], at = (u: number, v: number): V3 => [x + u, y(x + u, z + v) + 0.022, z + v], line = (a: V2, b: V2, t: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = ((b[1] - a[1]) / L) * 0.016, ez = (-(b[0] - a[0]) / L) * 0.016; scrap(g, [at(a[0] - ex, a[1] - ez), at(b[0] - ex, b[1] - ez), at(b[0] + ex, b[1] + ez), at(a[0] + ex, a[1] + ez)], t); };
  const box = (u: number, v: number, n: string) => { const s = 0.21, t = l.pick(C), j = () => l(-0.03, 0.03), q: V2[] = [[u - s + j(), v - s + j()], [u + s + j(), v - s + j()], [u + s + j(), v + s + j()], [u - s + j(), v + s + j()]]; q.forEach((p, i) => line(p, q[(i + 1) % 4]!, t)); write(g, n, at(u, v), [0, 0, 1], [1, 0, 0], 0.2, t, { middle: true, l, s: "cloth" }); };
  [[0, 0, "1"], [0.44, 0, "2"], [0.88, -0.22, "3"], [0.88, 0.22, "4"], [1.32, 0, "5"], [1.76, -0.22, "10"], [1.76, 0.22, "7"], [2.2, 0, "0"]].forEach(([u, v, n]) => box(u as number, v as number, n as string)); write(g, "HOME", at(2.7, 0), [0, 0, 1], [1, 0, 0], 0.18, C[1]!, { middle: true, l, s: "cloth" });
  // somebody with a very big hat
  const c: V2 = [0.6, 0.85]; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283; line([c[0] + Math.cos(a) * 0.16, c[1] + Math.sin(a) * 0.16], [c[0] + Math.cos(b) * 0.16, c[1] + Math.sin(b) * 0.16], C[0]!); } line([c[0] + 0.14, c[1] - 0.3], [c[0] + 0.14, c[1] + 0.3], C[2]!); line([c[0] + 0.14, c[1] - 0.14], [c[0] + 0.42, c[1] - 0.1], C[2]!); line([c[0] + 0.42, c[1] - 0.1], [c[0] + 0.42, c[1] + 0.12], C[2]!); line([c[0] + 0.42, c[1] + 0.12], [c[0] + 0.14, c[1] + 0.14], C[2]!);
  for (let i = 0; i < 3; i++) { const q = at(l(-0.4, -0.2), l(-0.3, 0.5)); g.box("limewash", q[0], q[1], q[2], 0.014, 0.014, 0.07, { solid: false, bevel: 0, tint: C[i]!, yaw: l(0, 6) }); }
}

/** Her sign, her chair, and what she had with her. Nobody's had the heart to move any of it. */
export function lollipop(g: Kit, p: V3, chair: V3, turn: number) {
  const l = luck(p, 4), r = 0.4, top = p[1] + 2.46;
  for (let i = 0; i < 7; i++) pole(g, paint("paint", i % 2 ? 0x24262a : 0xf4efe2), [p[0], p[1] + i * 0.3, p[2]], [p[0], p[1] + (i + 1) * 0.3, p[2]], 0.021, false, 8);
  // a round anywhere on it sends the disc round and round on its pole
  hung(g, [p[0], p[1] + 1.95, p[2]], () => {
    for (const s of [-1, 1]) { const lay = (q: number, out: number, t: number, seg = 26) => { const c: V3 = [p[0] + s * out, top, p[2]], ring = Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2 * s; return [c[0], c[1] + Math.cos(a) * q, c[2] + Math.sin(a) * q]; }); g.poly("paint", ring, [s, 0, 0], ring.map((v): V2 => [v[2], v[1]]), t, false, false); }; lay(r, 0.013, 0x24262a); lay(r - 0.025, 0.0145, 0xf0c838); lay(r - 0.075, 0.016, 0xf8f4ea); const f: Face = { k: g, side: s > 0 ? "x+" : "x-", at: p[0] }; words(f, "STOP", p[2], top + 0.12, 0.2, 0xb8302a, 0.018); put(f, "paint", p[2], top - 0.035, 0.52, 0.045, 0.004, 0x24262a, 0.014); words(f, "CHILDREN", p[2], top - 0.14, 0.095, 0x24262a, 0.018); }
    lathe(g, "paint", [p[0] - 0.013, top, p[2]], [[r, 0], [r, 0.026]], { seg: 26, roll: -Math.PI / 2, tint: 0x24262a });
  }, { toll: "cracked", pitch: 1.5, weight: 0.3, most: 0.05, beat: 8, twist: 7 });
  for (const y of [0.35, 0.36]) g.box("paint", p[0], p[1] + y * 6.2, p[2], 0.05, 0.02, 0.09, { solid: false, bevel: 0, tint: 0x8a8c90 }); lathe(g, "blocks", p, [[0.17, 0], [0.16, 0.05], [0.03, 0.07]], { seg: 9, tint: 0xd8d0c4 });
  // the coat over the back of the chair, her cap on the seat, tea, and a bag somebody never came back for
  const { put: at } = turned(chair, turn), coat = (hex: number, a: V2, b: V2, y0: number, y1: number, out: number) => { const c = rgb(hex), n = 6, P = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: 5 }, (_, j): V3 => { const u = mix(a[0], b[0], i / n), t = j / 4; return at([u * (1 + 0.12 * t), mix(y1, y0, t), out * (1 + 0.5 * t) + 0.02 * Math.sin(i * 2.1 + t * 2) * t]); })); skin(g, "cloth", P, { solid: false, soup: false, tint: (i, j) => { const v = 0.8 + 0.35 * noise(i * 1.3, j * 0.9); return [c[0] * v, c[1] * v, c[2] * v]; } }); };
  coat(0xe8d848, [-0.27, 0], [0.27, 0], 0.24, 0.84, -0.3); coat(0xe8d848, [0.25, 0], [-0.25, 0], 0.5, 0.84, -0.16); for (const y of [0.42, 0.56]) { const q = [[0.29, y], [-0.29, y], [-0.29, y + 0.05], [0.29, y + 0.05]].map(([u, v]) => at([u!, v!, -0.43 + (v! - 0.24) * 0.12])); scrap(g, q, 0xe8e8e0); }
  lathe(g, "cloth", at([0.03, 0.445, 0.02]), [[0.13, 0], [0.125, 0.05], [0.15, 0.07], [0.13, 0.095], [0, 0.1]], { seg: 11, tint: 0x24303c }); const peak = at([0.03, 0.455, 0.14]); g.box("rubber", ...peak, 0.17, 0.012, 0.09, { solid: false, bevel: 0, tint: 0x3a3a3c, yaw: turn, pitch: 0.18 });
  const tea = at([0.46, 0, 0.16]); lathe(g, "paint", tea, [[0.045, 0], [0.045, 0.2], [0.03, 0.235], [0.036, 0.24], [0.034, 0.3], [0, 0.305]], { seg: 9, tint: (_u, j) => rgb(j > 2 ? 0xd8d0c0 : 0x2f5a48) }); mug(g, at([0.52, 0, 0.34]), l, 0xf0ece0); satchel(g, at([-0.42, 0, 0.12]), 1, turn + 0.4); const cone = at([-0.5, 0, -0.5]); lathe(g, "paint", cone, [[0.2, 0], [0.2, 0.03], [0.12, 0.035], [0.075, 0.26], [0.055, 0.36], [0.02, 0.5], [0, 0.5]], { seg: 10, tint: (_u, j) => rgb(j === 3 || j === 4 ? 0xf0ece0 : 0xd85a28) });
}

/** The tram stop: a frame round its glass, where the trams went, and who was waiting. `x` and `z` are the middle of the glass, `y` the ground. */
export function stop(g: Kit, x: number, y: number, z: number, south: boolean) {
  const l = luck([x, y, z], 6), GREEN = 0x3a5a50, W = 1.62;
  for (const side of ["z-", "z+"] as const) { const f: Face = { k: g, side, at: z + (side === "z+" ? 0.025 : -0.025) }; for (const u of [-W, -0.54, 0.54, W]) put(f, "paint", x + u, y + 0.36, 0.06, 1.98, 0.03, GREEN); for (const q of [0.36, 0.86, 2.27]) put(f, "paint", x, y + q, 2 * W, 0.06, 0.035, GREEN); put(f, "paint", x, y + 0.4, 2 * W, 0.48, 0.012, 0x4a7064); strip(f, "grime", x - W, x + W, y + 0.38, 0.4, { tint: 0x2a241c, strength: 0.6, out: 0.02 });
    // a star where a stone went in, and tape to hold it
    const c: V2 = [x + 1.05, y + 1.5]; for (let i = 0; i < 9; i++) { const a = i * 0.7 + l(-0.2, 0.2), L = l(0.16, 0.42), p = spot(f, c[0] + Math.cos(a) * L, c[1] + Math.sin(a) * L, 0.006), q = spot(f, c[0], c[1], 0.006), d = 0.006; flat(g, "paint", side === "z-" ? [[q[0], q[1] - d, q[2]], [p[0], p[1], p[2]], [q[0], q[1] + d, q[2]]] : [[q[0], q[1] + d, q[2]], [p[0], p[1], p[2]], [q[0], q[1] - d, q[2]]], 0xc8d4d8, false); } }
  const f: Face = { k: g, side: "z-", at: z - 0.03 }; framed(f, l, x, y + 1.02, 0.9, 1.18, "tejados", GREEN);
  // times and places
  put(f, "paint", x - 1.08, y + 1.05, 0.82, 1.12, 0.03, CREAM); put(f, "paint", x - 1.08, y + 1.98, 0.82, 0.2, 0.034, 0x9a3a30); words(f, "TRAMS", x - 1.08, y + 2.08, 0.12, CREAM, 0.038); (south ? ["7 CHURCH", "12 DEPOT", "ORPHEUM"] : ["12 DEPOT", "7 CHURCH", "NO TRAMS"]).forEach((t, i) => words(f, t, x - 1.08, y + 1.84 - i * 0.14, 0.085, 0x2a2a2a, 0.034)); for (let i = 0; i < 5; i++) for (const u of [-0.24, 0.02, 0.26]) if (!l.one(9)) put(f, "paint", x - 1.08 + u, y + 1.12 + i * 0.065, l(0.1, 0.17), 0.02, 0.003, 0x6a645c, 0.03);
  // a flag on the near post, gutters, and gum under everything
  const flag: Face = { k: g, side: "z-", at: 10 }; put(flag, "paint", x, y + 2.52, 4.2, 0.24, 0.03, GREEN, 0.0); words(flag, "ORPHEUM  -  HIGH STREET  -  CHURCH", x, y + 2.64, 0.13, CREAM, 0.036); for (const e of [-1, 1]) for (const zz of [10.4, 12.8]) lathe(g, "paint", [x + e * 1.7, y - 0.02, zz], [[0.12, 0], [0.12, 0.05], [0.075, 0.09], [0.075, 0.3], [0.06, 0.32]], { seg: 8, tint: GREEN });
  g.box("woodLight", x + 0.95, y + 0.47, z - 0.5, 0.3, 0.02, 0.22, { solid: false, bevel: 0, tint: 0xe8e0d0, yaw: 0.3 }); cup(g, [x - 0.7, y + 0.47, z - 0.42], l); bird(g, [x - 1.4, y + 2.76, z - 1.6], 1, 1.5, 0x6a7078, 0x8a8f98); for (let i = 0; i < 9; i++) { const u = x + l(-1.7, 1.7), v = z - l(0.2, 2.2); lathe(g, "paint", [u, y + 0.012, v], [[0.018, 0], [0, 0.004]], { seg: 5, tint: 0xc8bcb0 }); }
  scrap(g, [[x + 0.3, y + 0.03, z - 1.3], [x + 0.62, y + 0.045, z - 1.2], [x + 0.54, y + 0.03, z - 0.95], [x + 0.22, y + 0.035, z - 1.05]], 0xe8e0cc);
}

/** The front of the picture house, `at` the wall with its canopy sticking out to `lip`. */
export function orpheum(g: Kit, at: number, lip: number) {
  const f: Face = { k: g, side: "x+", at }, l = luck([at, 0, 0], 9);
  for (const z of [-4.4, 0, 4.4]) {
    put(f, "paint", z, 0.05, 3.16, 0.1, 0.16, 0x6a5a4c); put(f, "paint", z, 2.62, 3.16, 0.14, 0.18, BRASS); put(f, "paint", z, 2.76, 3.16, 0.52, 0.1, 0x7a2a28); for (let i = 0; i < 9; i++) put(f, "paint", z - 1.4 + i * 0.35, 2.84, 0.05, 0.36, 0.13, BRASS);
    // two leaves: a kick plate, glass with paper across it, and a bar to push
    for (const s of [-1, 1]) { const u = z + s * 0.75, open = 0.1; put(f, "wood", u, 0.14, 1.36, 0.92, open, 0xa85a40); put(f, "paint", u, 0.15, 1.3, 0.26, open + 0.012, near(l, BRASS)); for (const e of [-0.64, 0.64]) put(f, "wood", u + e, 1.0, 0.11, 1.62, open, 0xa85a40); put(f, "wood", u, 2.5, 1.36, 0.13, open, 0xa85a40); for (const q of [1.02, 1.62]) put(f, "wood", u, q, 1.2, 0.05, open - 0.01, 0xa85a40); for (const e of [-0.5, 0.5]) put(f, "paint", u + e, 1.12, 0.03, 0.05, 0.1, BRASS, 0.09); const a = spot(f, u - 0.52, 1.145, 0.19), b = spot(f, u + 0.52, 1.145, 0.19); pole(g, paint("paint", BRASS), a, b, 0.022, false, 7);
      for (const [p, q] of [[[-0.55, 1.72], [0.55, 2.44]], [[0.55, 1.72], [-0.55, 2.44]]] as [V2, V2][]) { const d = 0.022; flat(g, "paint", (p[0] < q[0] ? [[p[0], p[1] - d], [p[0], p[1] + d], [q[0], q[1] + d], [q[0], q[1] - d]] : [[p[0], p[1] + d], [p[0], p[1] - d], [q[0], q[1] - d], [q[0], q[1] + d]]).map(([c, y]) => spot(f, u + c!, y!, 0.088)), 0xd8c8a0, false); } }
  }
  // chained up in the middle, with a card to say why
  limb(g, "plating", [[at + 0.2, 1.14, -0.35], [at + 0.24, 0.98, -0.1], [at + 0.24, 0.96, 0.12], [at + 0.2, 1.14, 0.35]], () => 0.018, 5, { solid: false, soup: false, tint: 0x8a8480 }); g.box("paint", at + 0.25, 0.84, 0, 0.05, 0.13, 0.1, { solid: false, bevel: 0, tint: BRASS }); put(f, "limewash", -0.75, 1.72, 0.62, 0.36, 0.01, 0xf4ecd8, 0.09); words(f, "BACK SOON", -0.75, 1.96, 0.085, 0x3a2a24, 0.104); words(f, "SORRY", -0.75, 1.82, 0.075, 0xa83a30, 0.104);
  // what was on, and what was coming, in frames either side
  ([["tejados", -2.2], ["dancing", 2.2], ["nobody", -6.6], ["slipper", 6.6]] as const).forEach(([id, z]) => { framed(f, l, z, 1.0, id === "nobody" || id === "slipper" ? 0.9 : 1.04, 1.56, id); put(f, "paint", z, 2.62, 1.04, 0.2, 0.05, RED); words(f, Math.abs(z) < 3 ? "TONIGHT" : "NEXT", z, 2.72, 0.12, CREAM, 0.056); });
  // under the canopy: panels, and bulbs round the edge of it. Most have gone
  for (let i = 1; i < 10; i++) g.box("paint", (at + lip) / 2, 3.475, mix(-7, 7, i / 10), lip - at - 0.1, 0.025, 0.07, { solid: false, bevel: 0, tint: BRASS }); for (let i = 0; i < 24; i++) { const z = mix(-6.8, 6.8, i / 23); if (l.one(6)) continue; lathe(g, "paint", [lip - 0.12, 3.5, z], [[0.03, 0], [0.05, 0.05], [0.035, 0.09], [0, 0.1]], { seg: 6, pitch: Math.PI, tint: l.pick([0xf4e8c8, 0xe8c890, 0xa89c84]) }); }
  const edge: Face = { k: g, side: "x+", at: lip }; for (const y of [3.5, 4.06]) put(edge, "paint", 0, y, 14, 0.04, 0.03, BRASS); for (const s of [-1, 1] as const) { const e: Face = { k: g, side: s > 0 ? "z+" : "z-", at: s * 7 }; for (const y of [3.5, 4.06]) put(e, "paint", (at + lip) / 2, y, lip - at, 0.04, 0.03, BRASS); }
  // its name up the fin, one letter at a time, with ribs down both edges
  [..."ORPHEUM"].forEach((c, i) => { const y = 9.85 - i * 0.86, tilt = c === "H" ? 0.12 : 0; for (const [side, p, wide] of [["x+", [at + 0.86, y, 0], [0, 0, -1]], ["z+", [at + 0.5, y, 0.76], [1, 0, 0]], ["z-", [at + 0.5, y, -0.76], [-1, 0, 0]]] as [Dir, V3, V3][]) write(g, c, p, [wide[0], tilt, wide[2]], [-tilt * wide[0], 1, -tilt * wide[2]], side === "x+" ? 0.62 : 0.44, 0xf4e0a8, { middle: true, thick: side === "x+" ? 0.1 : 0.07 }); });
  for (const e of [-0.7, 0.7]) g.box("paint", at + 0.87, 4.1, e, 0.05, 6.4, 0.07, { solid: false, bevel: 0, tint: BRASS }); for (const e of [-1, 1] as const) strip({ k: g, side: e > 0 ? "z+" : "z-", at: e * 0.75 }, "runoff", at + 0.17, at + 0.83, 8.8, 1.7, { tint: 0x20180f, strength: 0.6 });
  // rope for a queue there isn't
  const posts: [V3, boolean][] = [[[at + 1.6, 0.05, 1.9], false], [[at + 1.6, 0.05, 3.5], false], [[at + 1.7, 0.1, 5.0], true]]; for (const [p, down] of posts) lathe(g, "paint", p, [[0.15, 0], [0.14, 0.03], [0.025, 0.05], [0.025, 0.9], [0.05, 0.94], [0, 0.99]], { seg: 9, tint: near(l, BRASS), yaw: down ? 0.7 : 0, pitch: down ? 1.45 : 0 });
  limb(g, "cloth", [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [at + 1.6, 0.9 - 0.28 * (1 - (2 * t - 1) ** 2), mix(1.9, 3.5, t)]), () => 0.024, 5, { solid: false, soup: false, tint: 0x8a2a30 }); limb(g, "cloth", [[at + 1.6, 0.9, 3.5], [at + 1.63, 0.35, 3.62], [at + 1.8, 0.075, 3.9], [at + 2.1, 0.075, 4.3]], () => 0.024, 5, { solid: false, soup: false, tint: 0x8a2a30 });
  for (let i = 0; i < 26; i++) { const p: V3 = [at + l(0.5, 4), 0.06, l(-6, 6)], a = l(0, 6), s = l.one(4) ? 0.07 : 0.025, c = Math.cos(a) * s, d = Math.sin(a) * s; scrap(g, [[p[0] - c, p[1], p[2] - d], [p[0] + d * 0.6, p[1], p[2] - c * 0.6], [p[0] + c, p[1] + 0.01, p[2] + d], [p[0] - d * 0.6, p[1], p[2] + c * 0.6]], l.pick([0xe8a8a0, 0xf0e4c8, 0xc8d4b0])); }
}

/** The subway: tiles as high as people lean, a band to follow, posters, and signs for whichever way you've got turned round. The walls stand at `x` plus and minus `w`, and it runs `long` either side of the road. */
export function under(g: Kit, x: number, y: number, w: number, long: number) {
  const l = luck([x, y, 0], 12); for (const s of [-1, 1] as const) {
    const f: Face = { k: g, side: s > 0 ? "x-" : "x+", at: x + s * w }, quad = (id: SurfaceId, a: number, b: number, lo: number, hi: number, out: number, tint: number) => flat(g, id, (s < 0 ? [[b, lo], [a, lo], [a, hi], [b, hi]] : [[a, lo], [b, lo], [b, hi], [a, hi]]).map(([z, v]) => spot(f, z!, v!, out)), tint, false);
    quad("whiteTile", -long, long, y, y + 1.3, 0.012, 0xf0f0e4); quad("paint", -long, long, y + 1.3, y + 1.4, 0.016, 0x2f5a8a); quad("paint", -long, long, y, y + 0.1, 0.02, 0x3a4a48); strip(f, "grime", -long, long, y, 0.55, { tint: 0x2a261c, strength: 0.75, out: 0.02 }); strip(f, "runoff", -long, long, y + 1.55, 0.8, { tint: 0x3a3424, strength: 0.5, slide: l(0, 5) });
    for (const [z, id] of s > 0 ? ([[-7, "nobody"], [5.6, "slipper"]] as const) : ([[-5.4, "pigeons"], [7.2, "tejados"]] as const)) framed(f, l, z, y + 0.92, 0.66, 1.0, id, 0x8a8c88);
    mark(f, s > 0 ? "snorp" : "wobble", s > 0 ? 0 : -3.8, y + 1.0, { wide: 1.7, out: 0.022 }); mark(f, s > 0 ? "face" : "crown", s > 0 ? 3.6 : 0.5, y + 1.62, { wide: 0.7, tint: 0x2f3a5a });
  }
  for (const s of [-1, 1] as const) { const f: Face = { k: g, side: s > 0 ? "z-" : "z+", at: s * 7.4 }; g.box("paint", x, y + 1.99, s * 7.44, 1.5, 0.3, 0.06, { solid: false, bevel: 0, tint: 0x2f5a8a }); for (const e of [-0.6, 0.6]) g.box("paint", x + e, y + 2.28, s * 7.44, 0.025, 0.09, 0.025, { solid: false, bevel: 0, tint: IRON }); words(f, s > 0 ? "HOTEL SIDE" : "SCHOOL SIDE", x, y + 2.14, 0.13, 0xf8f4ea); words({ k: g, side: s > 0 ? "z+" : "z-", at: s * 7.48 }, "MIND YOUR HEAD", x, y + 2.14, 0.13, 0xf8f4ea); }
  // a gutter down the middle, with everything in it that people drop
  for (let i = 0; i < 16; i++) { const p: V3 = [x + l(-0.85, 0.85), y + 0.006, l(-long, long)], a = l(0, 6), c = Math.cos(a) * 0.09, d = Math.sin(a) * 0.09; if (l.one(5)) cup(g, p, l, true); else scrap(g, [[p[0] - c, p[1], p[2] - d], [p[0] + d, p[1], p[2] - c], [p[0] + c, p[1] + 0.012, p[2] + d], [p[0] - d, p[1], p[2] + c]], l.pick([0xe0d8c0, 0xb8b0a0, 0xc89888])); }
}
