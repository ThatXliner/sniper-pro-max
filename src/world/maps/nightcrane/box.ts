import type { Kit } from "../../kit";
import { CAN_H, CAN_W, shade, unseen } from "../../steelwork";
import { Pen, chance, hue, pressed, tone, wide, words, type Ink, type Marking, type Sheet } from "./draw";
import type { V2, V3 } from "../../parts/mesh";

/**
 * The containers, which are most of this map. All of them are the same real box: folded sides, a door end with its bars, castings at the corners, a name that follows the folds.
 * What a neighbour stands against is one plain plate, and that pays for the rest. So stacked boxes are only noted down by `stack`, and drawn all together by `Stacks.draw`, when it's known who stands next to whom.
 */
export interface Look { tint: number; brand?: string; ink?: number }
export interface Box { x: number; y: number; z: number; L: number; axis: "x" | "z"; look: Look; /** its own shade of the paint */ tint: number; no: number; /** which end has the doors: 1 is toward +x or +z */ doors: 1 | -1; /** doors folded back at both ends, to run through */ open?: boolean; /** it stands on something that isn't a box */ sat?: boolean; /** small print, for boxes people get close to */ near?: boolean; /** which way nobody can ever look at it from */ blind?: "z+" | "z-"; /** a cooling unit on the end without doors */ cold?: boolean }

const W = CAN_W / 2, H = CAN_H, EDGE = 0.15, SILL = 0.16, PITCH = 0.4;
/** A sign for each line, in a square 1 high, that goes before its name. */
const LOGO: Record<string, V2[][]> = {
  TARN: [[[0, 0.3], [0.42, 0.3], [0.3, 0.95], [0.22, 0.8]], [[0.46, 0.3], [1, 0.3], [0.7, 0.75]], [[0, 0.02], [1, 0.02], [0.86, 0.18], [0.14, 0.18]]],
  GANNET: [[[0, 0.75], [0.5, 0.35], [0.55, 0.55], [0.1, 0.95]], [[0.5, 0.35], [1, 0.75], [0.9, 0.95], [0.45, 0.55]], [[0.42, 0.42], [0.5, 0.02], [0.58, 0.42]]],
  ORSKA: [[[0, 0.5], [0.5, 0], [0.5, 0.24], [0.24, 0.5]], [[0.5, 0], [1, 0.5], [0.76, 0.5], [0.5, 0.24]], [[1, 0.5], [0.5, 1], [0.5, 0.76], [0.76, 0.5]], [[0.5, 1], [0, 0.5], [0.24, 0.5], [0.5, 0.76]]],
  SMELT: [[[0.5, 1], [0.2, 0.45], [0.2, 0.2], [0.5, 0], [0.8, 0.2], [0.8, 0.45]]],
  FEN: [[[0.1, 0], [0.22, 0], [0.22, 0.7], [0.1, 0.7]], [[0.44, 0], [0.56, 0], [0.56, 1], [0.44, 1]], [[0.78, 0], [0.9, 0], [0.9, 0.6], [0.78, 0.6]]],
  VOLE: [[[0, 0.1], [0.75, 0.1], [0.75, 0.5], [0.45, 0.75], [0.15, 0.6]], [[0.75, 0.1], [1.05, 0.1], [0.75, 0.42]]],
  HERON: [[[0.1, 0.95], [0.5, 0.82], [0.5, 1], [0.35, 1.02]], [[0.42, 0.9], [0.4, 0.4], [0.52, 0.4], [0.54, 0.9]], [[0.4, 0.42], [0.5, 0.2], [1, 0.22], [0.7, 0.5]], [[0.58, 0.24], [0.6, 0], [0.66, 0], [0.66, 0.24]]],
  MADDER: [[[0.5, 0.5], [0.3, 0.8], [0.5, 1], [0.7, 0.8]], [[0.5, 0.5], [0.8, 0.7], [1, 0.5], [0.8, 0.3]], [[0.5, 0.5], [0.7, 0.2], [0.5, 0], [0.3, 0.2]], [[0.5, 0.5], [0.2, 0.3], [0, 0.5], [0.2, 0.7]]],
  FALLOW: [0, 0.27, 0.54, 0.81].map((y): V2[] => [[0, y], [0.9, y], [1, y + 0.16], [0.1, y + 0.16]]),
};

const area = (q: readonly V2[]) => q.reduce((s, [u, v], i) => { const [a, b] = q[(i + 1) % q.length]!; return s + u * b - a * v; }, 0);
for (const name in LOGO) LOGO[name] = LOGO[name]!.map((q) => (area(q) < 0 ? [...q].reverse() : q));

type Local = (a: number, b: number, l: number) => V3;
const span = (b: Box) => ({ x: b.axis === "x" ? b.L / 2 : W, z: b.axis === "x" ? W : b.L / 2 });
/** What's left of a stretch once these are taken out of it. */
const left = (from: number, to: number, out: V2[]) => { let r: V2[] = [[from, to]]; for (const [a, b] of out) r = r.flatMap(([p, q]): V2[] => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]])); return r.filter(([p, q]) => q - p > 0.12); };

/** Draws one box. `all` are those that may stand against it. */
export function drawBox(k: Kit, b: Box, all: readonly Box[] = []) {
  const p = new Pen(k, "shipPaint"), turn = b.axis === "x", hl = b.L / 2, w = b.L - EDGE * 2, A: V3 = turn ? [0, 0, -1] : [1, 0, 0], E: V3 = turn ? [1, 0, 0] : [0, 0, 1], Y: V3 = [0, 1, 0], neg = (v: V3): V3 => [-v[0], -v[1], -v[2]], way = (v: V3, s: number) => (s > 0 ? v : neg(v));
  const at: Local = (a, h, l) => [b.x + A[0] * a + E[0] * l, b.y + h, b.z + A[2] * a + E[2] * l], roll = (i: number) => chance(b.x + b.y * 7.3 + (b.no % 97), b.z, i), su = roll(1) * 9, sv = roll(2) * 9;
  // ---- who stands against it. Along the box, as stretches of `l`
  const shut = { 1: [] as V2[], [-1]: [] as V2[] }, end = { 1: false, [-1]: false }, roof: V2[] = [], floor: V2[] = [], along = turn ? "x" : "z", over = turn ? "z" : "x";
  for (const o of all) {
    if (o === b) continue; const he = span(o), dl = o[along] - b[along], da = (o[over] - b[over]) * (turn ? -1 : 1), reach: V2 = [dl - he[along], dl + he[along]]; if (reach[0] >= hl + 0.3 || reach[1] <= -hl - 0.3) continue;
    if (Math.abs(o.y - b.y) < 0.06) { const gap = Math.abs(da) - W - he[over]; if (gap > -0.05 && gap < 0.2) shut[da > 0 ? 1 : -1].push(reach); if (Math.abs(da) < 0.3 && !o.open) { if (Math.abs(reach[0] - hl) < 0.4) end[1] = true; if (Math.abs(reach[1] + hl) < 0.4) end[-1] = true; } }
    else if (he[over] >= W - 0.01 && Math.abs(da) < 0.1) { if (Math.abs(o.y - b.y - H) < 0.06) roof.push(reach); if (Math.abs(b.y - o.y - H) < 0.06) floor.push(reach); }
  }
  if (b.blind) { const away = b.blind === "z+" ? 1 : -1; if (turn) shut[away === 1 ? -1 : 1].push([-hl - 1, hl + 1]); else end[away as 1 | -1] = true; }
  // ---- its colours: greyer where the sun gets at it, and road dirt and rust along the foot. No two folds are as dirty
  const base = hue(b.tint), pale = tone(base, 1.02 + roll(3) * 0.12), age = 0.35 + roll(4) * 0.5, frame = hue(shade(b.tint, 0.82)), dark = tone(frame, 0.55), soot: Ink = [0.012, 0.012, 0.013], ink = hue(b.look.ink ?? 0xe8e6dc, 0.9 + roll(5) * 0.12), steel: Ink = [0.42, 0.45, 0.46];
  const dirt = Array.from({ length: 24 }, (_, i) => { const m = age * (0.4 + 0.9 * roll(40 + i)); return [base[0] * (1 - 0.42 * m), base[1] * (1 - 0.55 * m), base[2] * (1 - 0.62 * m)] as V3; }), foot = (i: number) => dirt[(i >> 2) % 24]!, sun = [0.94, 1, 1.05, 0.98, 1.02].map((f) => tone(pale, f)), head = (i: number) => sun[(i >> 2) % 5]!;
  const brand = b.look.brand, code = `${(brand ?? "KELP").slice(0, 3)}U ${b.no}`;

  // ---- the long sides
  for (const s of [1, -1] as const) {
    const full: Sheet = { o: at(s * W, 0, s * hl), u: way(E, -s), v: Y, n: way(A, s), su, sv }, flip = (r: V2): V2 => (s > 0 ? [hl - r[1], hl - r[0]] : [hl + r[0], hl + r[1]]), hid = shut[s].map(flip), show = left(0, b.L, hid);
    for (const [u0, u1] of hid) p.plate(full, Math.max(0, u0), Math.min(b.L, u1), 0, H, -0.02, dark); if (!show.length) continue;
    const f: Sheet = { ...full, o: at(s * (W - 0.012), SILL, s * (w / 2)) }, marks: Marking[] = [];
    if (brand) {
      const style = roll(6), small = style < 0.22, high = (b.L > 8 ? 1.4 : 1.1) * (small ? 0.62 : 1), logo = style > 0.6 || small ? LOGO[brand] : undefined, lw = logo ? high * 1.25 : 0, tw = wide(brand, high) + lw, u0 = small ? 0.5 : (w - tw) / 2, v0 = small ? H - 0.6 - high : (H - 0.28 - high) / 2;
      if (logo) marks.push({ ink, shapes: logo.map((q) => q.map(([u, v]): V2 => [u0 + u * high, v0 + v * high])) }); marks.push({ ink, shapes: words(brand, u0 + lw, v0, high) });
      if (style > 0.42 && style < 0.6) marks.push({ ink, shapes: [[[0, 0.12], [w, 0.12], [w, 0.24], [0, 0.24]]] });
    }
    if (b.near) marks.push({ ink, shapes: words(code, w - wide(code, 0.13) - 0.25, 2.06, 0.13, 0.17) });
    pressed(p, f, w, H - 0.25, PITCH, 0.036, foot, head, show.map(([a, c]): V2 => [a - EDGE, c - EDGE]), marks);
    for (const [u0, u1] of show) { // the rails, and the ledge each one makes
      const a = Math.max(u0, EDGE), c = Math.min(u1, b.L - EDGE); p.plate(full, a, c, 0, SILL, 0, tone(frame, 0.72), frame); p.plate(full, a, c, H - 0.09, H, 0, frame); p.plate({ ...full, o: at(s * W, SILL, s * hl), v: way(A, -s), n: Y }, a, c, 0, 0.05, 0, dark); p.plate({ ...full, o: at(s * W, H - 0.09, s * hl), v: way(A, s), n: [0, -1, 0] }, a, c, -0.055, 0, 0, dark);
    }
    const clear = (u: number) => show.some(([a, c]) => u > a && u < c);
    if (b.L < 8) for (const u of [hl - 1.05, hl + 1.05]) if (clear(u)) p.plate(full, u - 0.18, u + 0.18, 0.02, 0.13, 0.003, soot); // where a fork goes
    for (const u of [0.42, b.L - 0.62]) if (b.near && clear(u)) p.boss(full, u, u + 0.2, H - 0.27, H - 0.17, -0.02, 0.012, frame); // vents
    for (const u of [0, b.L - EDGE]) if (clear(u + 0.07)) {
      p.plate(full, u, u + EDGE, 0.1, H - 0.1, 0, tone(frame, 0.8), frame); const out = u ? -1 : 1; p.plate({ ...full, o: at(s * W, 0, s * (hl - (u ? b.L - EDGE : EDGE))), u: way(A, -s * out), n: way(E, -s * out) }, out > 0 ? 0 : -0.05, out > 0 ? 0.05 : 0, SILL, H - 0.09, 0, dark);
      for (const v of [0, H - 0.118]) { p.plate(full, u ? u - 0.03 : 0, u ? b.L : 0.18, v, v + 0.118, 0.004, dark); hole(p, full, u + 0.075, v + 0.06, 0.055, 0.03); }
    }
  }

  // ---- the ends
  for (const e of [1, -1] as const) {
    const f: Sheet = { o: at(-e * W, 0, e * hl), u: way(A, e), v: Y, n: way(E, e), su: su + 3, sv }, plain = frame; if (end[e]) { p.plate(f, 0, CAN_W, 0, H, -0.02, dark); continue; }
    for (const u of [0, CAN_W - EDGE]) { p.plate(f, u, u + EDGE, 0.1, H - 0.1, 0, tone(plain, 0.8), plain); const out = u ? -1 : 1; p.plate({ ...f, o: at(e * ((u ? CAN_W - EDGE : EDGE) - W), 0, e * hl), u: way(E, -e * out), n: way(A, e * out) }, out > 0 ? 0 : -0.06, out > 0 ? 0.06 : 0, 0.1, H - 0.1, 0, dark); for (const v of [0, H - 0.118]) { p.plate(f, u ? u - 0.03 : 0, u ? CAN_W : 0.18, v, v + 0.118, 0.004, dark); hole(p, f, u + 0.075, v + 0.06, 0.05, 0.03); } }
    p.plate(f, EDGE, CAN_W - EDGE, 0, b.open ? 0.12 : SILL, 0, tone(plain, 0.7), plain); p.plate(f, EDGE, CAN_W - EDGE, H - 0.11, H, 0, plain);
    if (b.open) { p.plate({ ...f, o: at(-e * W, H - 0.11, e * hl), v: way(E, e), n: [0, -1, 0] }, EDGE, CAN_W - EDGE, -0.1, 0, 0, dark); continue; }
    if (e === b.doors) doors(p, f, { base: pale, foot: dirt[3]!, dark, steel, soot, ink }, b.near ? code : "", roll); else if (b.cold) chiller(p, f, soot, steel); else { p.plate({ ...f, o: at(-e * W, SILL, e * hl), v: way(E, -e), n: Y }, EDGE, CAN_W - EDGE, 0, 0.05, 0, dark); p.plate({ ...f, o: at(-e * W, H - 0.11, e * hl), v: way(E, e), n: [0, -1, 0] }, EDGE, CAN_W - EDGE, -0.055, 0, 0, dark); pressed(p, { ...f, o: at(-e * (W - EDGE), SILL, e * (hl - 0.012)) }, CAN_W - EDGE * 2, H - 0.27, PITCH, 0.036, foot, head); }
  }

  // ---- roof and underside
  const lid: Sheet = { o: at(W, H, hl), u: neg(E), v: neg(A), n: Y, su: su + 5, sv: sv + 2 }, tops = left(0, b.L, roof.map(([a, c]): V2 => [hl - c, hl - a]));
  if (tops.length) { const worn = (i: number) => tone(base, 0.8 + 0.14 * roll(70 + (i >> 2) % 7), 0.03); for (const v of [0, CAN_W - 0.06]) for (const [a, c] of tops) p.plate(lid, a, c, v, v + 0.06, 0, frame); pressed(p, { ...lid, o: at(W - 0.06, H - 0.002, hl) }, b.L, CAN_W - 0.12, 0.61, 0.016, worn, worn, tops); }
  const low = b.sat ? [] : left(-hl, hl, floor); if (low.length) pressed(p, { o: at(W, 0.01, -hl), u: E, v: neg(A), n: [0, -1, 0], su, sv }, b.L, CAN_W, 0.8, 0.1, () => dark, () => dark, low.map(([a, c]): V2 => [a + hl, c + hl]));

  if (b.open) {
    const cool = (i: number) => tone(dirt[(i >> 2) % 24]!, 0.8), up = tone(base, 0.86), inner = (i: number) => sun[(i >> 2) % 5] && up; for (const s of [1, -1] as const) pressed(p, { o: at(s * (W - 0.055), 0.12, -s * (w / 2)), u: way(E, s), v: Y, n: way(A, -s), su: su + 1, sv }, w, H - 0.15, PITCH, 0.03, cool, inner);
    pressed(p, { o: at(-W + 0.02, H - 0.05, hl - 0.1), u: neg(E), v: A, n: [0, -1, 0], su, sv }, b.L - 0.2, CAN_W - 0.04, 0.61, 0.016, () => tone(base, 0.8), () => tone(base, 0.8));
    const wood = new Pen(k, "wood"), deck: Sheet = { o: at(W, 0.121, hl), u: neg(E), v: neg(A), n: Y, su: su * 3, sv }; wood.plate(deck, 0.02, b.L - 0.02, 0.06, CAN_W - 0.06, 0, hue(0xb8a48c)); const plate = tone(steel, 0.45); for (const u of [0.02, b.L - 0.32]) p.plate(deck, u, u + 0.3, 0.06, CAN_W - 0.06, 0.003, plate);
    // the doors, folded right back, show their insides
    for (const e of [1, -1] as const) for (const s of [1, -1] as const) if (!shut[s].some(([a, c]) => a < e * (hl - 0.6) && c > e * (hl - 0.6))) { const f: Sheet = { o: at(s * W, 0, e * (hl - 0.62)), u: way(E, -s), v: Y, n: way(A, s), su: su + 6, sv }; p.boss(f, -0.55, 0.55, 0.14, H - 0.16, 0.02, 0.07, tone(base, 0.9), dark); for (const [u0, u1, v0, v1] of [[-0.53, 0.53, 0.16, 0.2], [-0.53, 0.53, H - 0.22, H - 0.18], [-0.53, -0.49, 0.2, H - 0.22], [0.49, 0.53, 0.2, H - 0.22]] as const) p.plate(f, u0, u1, v0, v1, 0.073, soot); for (const u of [-0.17, 0.17]) p.plate(f, u - 0.02, u + 0.02, 0.24, H - 0.26, 0.074, tone(base, 0.62)); }
  }
}
/** The slot in a corner casting. */
const hole = (p: Pen, f: Sheet, u: number, v: number, a: number, h: number) => p.shape(f, [[u - a, v], [u - a * 0.6, v - h], [u + a * 0.6, v - h], [u + a, v], [u + a * 0.6, v + h], [u - a * 0.6, v + h]], 0.006, [0.006, 0.006, 0.007]);

/** Two leaves with four locking bars, on the end `f` whose lower left corner is `u` 0. */
function doors(p: Pen, f: Sheet, c: { base: Ink; foot: Ink; dark: Ink; steel: Ink; soot: Ink; ink: Ink }, code: string, roll: (i: number) => number) {
  const M = CAN_W / 2, side: V3 = [-f.u[0], -f.u[1], -f.u[2]], high = H - 0.31, by = (u: number, v: number, d: number): V3 => [0, 1, 2].map((i) => f.o[i]! + f.u[i]! * u + f.v[i]! * v + f.n[i]! * d) as V3; p.plate(f, EDGE, CAN_W - EDGE, SILL - 0.04, H - 0.04, -0.05, c.soot);
  for (const s of [1, -1]) {
    const lo = s > 0 ? M + 0.012 : EDGE + 0.02, hi = s > 0 ? CAN_W - EDGE - 0.02 : M - 0.012; pressed(p, { o: by(hi, SILL + 0.02, -0.012), u: f.v, v: side, n: f.n, su: f.su! + s, sv: f.sv! }, high, hi - lo, high / 5, 0.022, (i) => (i < 5 ? c.foot : c.base), (i) => (i < 5 ? c.foot : c.base));
    for (const t of [0.24, 0.8]) {
      const u = M + s * t; p.bar(f, u, 0.06, H - 0.05, 0.022, 0.017, c.steel); for (const v of [0.03, H - 0.1]) p.boss(f, u - 0.05, u + 0.05, v, v + 0.07, 0, 0.03, c.dark); for (const v of [0.62, 1.8]) p.plate(f, u - 0.055, u + 0.055, v, v + 0.05, 0.041, c.dark);
      const y = 1.02 + (t > 0.5 ? 0.12 : 0) + (roll(8 + t * 10 + s) > 0.85 ? 0.05 : 0), a = u + (s > 0 ? 0 : -0.32); p.boss(f, a, a + 0.32, y, y + 0.035, 0.03, 0.055, c.steel); p.boss(f, s > 0 ? a + 0.26 : a, s > 0 ? a + 0.33 : a + 0.07, y - 0.04, y + 0.06, 0, 0.032, c.dark);
    }
    for (const v of [0.3, 0.9, 1.5, 2.1]) p.boss(f, M + s * (M - 0.13) - 0.06, M + s * (M - 0.13) + 0.06, v, v + 0.08, 0, 0.022, c.dark);
  }
  if (!code) return; const u = M + 0.3, lift = 0.012; for (const q of [...words(code.slice(0, 4), u, 2.16, 0.085, 0.17), ...words(code.slice(5), u, 2.03, 0.085, 0.17), ...words("MAX 30480", u, 1.93, 0.05, 0.17), ...words("TARE 2250", u, 1.85, 0.05, 0.17)]) p.shape(f, q, lift, c.ink);
  p.plate(f, M - 0.62, M - 0.36, 1.32, 1.5, lift, [0.5, 0.51, 0.5]); p.plate(f, M - 0.6, M - 0.38, 1.44, 1.48, lift + 0.002, [0.02, 0.06, 0.2]); // the maker's plate, and now and then a warning nobody reads
  if (roll(9) > 0.6) { const q = 0.15, m: V2 = [M + 0.52, 1.35], tint: Ink = roll(10) > 0.5 ? [0.75, 0.32, 0.02] : [0.6, 0.03, 0.02]; p.shape(f, [[m[0] - q, m[1]], [m[0], m[1] - q], [m[0] + q, m[1]], [m[0], m[1] + q]], lift, [0.75, 0.73, 0.68]); const r = q - 0.018; p.shape(f, [[m[0] - r, m[1]], [m[0], m[1] - r], [m[0] + r, m[1]], [m[0], m[1] + r]], lift + 0.002, tint); }
}
/** The machine on the end of a box that keeps fish cold: a fan behind a guard, a grille, a panel with its dial, and the plug wound up beside it. */
function chiller(p: Pen, f: Sheet, soot: Ink, steel: Ink) {
  const pale: Ink = [0.55, 0.56, 0.54], M = CAN_W / 2; p.plate(f, EDGE, CAN_W - EDGE, SILL, H - 0.11, -0.03, tone(pale, 0.6), pale); p.plate(f, 0.3, CAN_W - 0.3, 1.28, 2.34, -0.026, tone(pale, 0.7)); p.disc(f, M, 1.8, 0.47, -0.02, soot, 20); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, q = (r: number, t: number): V2 => [M + Math.cos(a + t) * r, 1.8 + Math.sin(a + t) * r]; p.shape(f, [q(0.09, 0), q(0.42, 0.05), q(0.42, 0.62), q(0.12, 0.8)], -0.012, tone(steel, 0.4)); }
  p.disc(f, M, 1.8, 0.1, 0, tone(steel, 0.6), 10); for (const r of [0.24, 0.36, 0.48]) p.disc(f, M, 1.8, r, 0.004, steel, 20, r - 0.012); for (const [w, h] of [[0.48, 0.012], [0.012, 0.48]] as const) p.plate(f, M - w, M + w, 1.8 - h, 1.8 + h, 0.006, steel);
  p.plate(f, 0.3, 1.3, 0.3, 1.14, -0.026, soot); for (let i = 0; i < 9; i++) p.boss(f, 0.3, 1.3, 0.32 + i * 0.092, 0.36 + i * 0.092, -0.026, -0.004, tone(pale, 0.75)); p.boss(f, 1.44, 2.1, 0.62, 1.14, -0.03, 0.01, tone(pale, 0.85)); p.plate(f, 1.5, 1.8, 0.92, 1.08, 0.013, soot); p.plate(f, 1.52, 1.62, 0.96, 1.04, 0.015, [0.06, 0.5, 0.12]); for (const u of [1.9, 2.0]) p.stud(f, u, 1.0, 0.025, 0.01, 0.03, u < 1.95 ? [0.5, 0.03, 0.02] : [0.05, 0.3, 0.08], 6);
  for (const r of [0.13, 0.16, 0.19]) p.disc(f, 1.78, 0.4, r, 0.006, [0.02, 0.02, 0.022], 14, r - 0.02); p.boss(f, 1.72, 1.84, 0.52, 0.6, -0.03, 0.03, [0.6, 0.2, 0.02]);
}

/** What stops feet and bullets: the same plain blocks as ever. It booms when it's shot, or thuds if it was loaded. */
export function solidBox(k: Kit, b: Box) {
  const turn = b.axis === "x", block = (a: number, y: number, w: number, h: number) => k.box("shipPaint", turn ? b.x : b.x + a, b.y + y, turn ? b.z - a : b.z, turn ? b.L : w, h, turn ? w : b.L, { tint: b.tint, bevel: 0 });
  k.hollows.push({ at: [b.x, b.y + H / 2, b.z], half: [turn ? b.L / 2 : W, H / 2, turn ? W : b.L / 2], full: !b.open && (!!b.cold || chance(b.x + b.y * 3.1, b.z, 78) > 0.4) });
  unseen(k, () => { if (!b.open) return block(0, 0, CAN_W, H); for (const s of [1, -1]) block(s * (W - 0.05), 0, 0.1, H); block(0, H - 0.1, CAN_W, 0.1); block(0, 0, CAN_W, 0.12); });
}

/** Every box put down so far, drawn in one go once they all stand. Takes as many throws of the kit's dice as the shared ones did, so nothing after them moves. */
export class Stacks {
  readonly all: Box[] = [];
  put(k: Kit, b: Omit<Box, "tint" | "no">) { const box = note(k, b); this.all.push(box); solidBox(k, box); }
  /** The last one put down, for a crane to hang on to. It's drawn with that, and not with the rest. */
  take() { return this.all.pop()!; }
  draw(k: Kit) { for (const b of this.all) drawBox(k, b, this.all); this.all.length = 0; }
}
const note = (k: Kit, b: Omit<Box, "tint" | "no">): Box => { const dear = b.open || b.near; return { ...b, tint: shade(b.look.tint, k.rand(dear ? 0.88 : 0.86, 1.08)), no: dear ? Math.floor(k.rand(100000, 999999)) : 100000 + Math.floor(chance(b.x + b.y, b.z, 77) * 899999) }; };
/** One on its own, on a lorry say. */
export function loose(k: Kit, b: Omit<Box, "tint" | "no">) { const box = note(k, b); solidBox(k, box); drawBox(k, box); }

/** An open-topped container with both ends off: a trench in the air to run along, hidden from the sides and open to anybody above. */
export function openTop(k: Kit, x: number, y: number, z: number, L: number, tint: number, name: string) {
  k.hollows.push({ at: [x, y + H / 2, z], half: [W, H / 2 + 0.14, L / 2], full: false }); k.box("wood", x, y, z, CAN_W, 0.12, L, { tint: 0xb8a48c, bevel: 0 }); unseen(k, () => { for (const e of [-1, 1]) k.box("shipPaint", x + e * (W - 0.06), y, z, 0.08, CAN_H, L, { tint, bevel: 0 }); });
  const p = new Pen(k, "shipPaint"), c = hue(tint), low = tone(c, 0.66), frame = tone(c, 0.6), dark = tone(c, 0.35), roll = (i: number) => chance(x, z, i), foot = (i: number) => tone(low, 0.8 + roll(i) * 0.4), head = (i: number) => tone(c, 0.94 + roll(i + 30) * 0.12), w = L - EDGE * 2;
  for (const s of [1, -1]) {
    const f: Sheet = { o: [x + s * W, y, z + (s * L) / 2], u: [0, 0, -s], v: [0, 1, 0], n: [s, 0, 0], su: s, sv: 2 }, g: Sheet = { o: [x + s * (W - 0.1), y, z - (s * L) / 2], u: [0, 0, s], v: [0, 1, 0], n: [-s, 0, 0], su: s * 3, sv: 1 }, high = 1.4; pressed(p, { ...f, o: [x + s * (W - 0.012), y, z + (s * w) / 2] }, w, H - 0.1, PITCH, 0.036, foot, head, [[0, w]], [{ ink: hue(0x2a3338), shapes: words(name, (w - wide(name, high)) / 2, 0.55, high) }]); pressed(p, { ...g, o: [x + s * (W - 0.1), y + 0.12, z - (s * w) / 2] }, w, H - 0.22, PITCH, 0.03, foot, head);
    for (const [q, d] of [[f, 0.012], [g, 0.02]] as const) { p.boss(q, 0, L, H - 0.12, H + 0.02, -0.05, d, frame, dark); for (const u of [0, L - EDGE]) p.boss(q, u, u + EDGE, 0, H - 0.12, -0.05, d, frame, dark); } p.boss(f, 0, L, -0.14, 0.14, -0.05, 0.012, frame, dark); for (const e of [1, -1]) p.plate({ o: [x + s * (W - 0.06), y, z + (e * L) / 2], u: [e, 0, 0], v: [0, 1, 0], n: [0, 0, e] }, -0.07, 0.07, 0, H + 0.02, 0.001, frame); for (let i = 0; i < 6; i++) p.boss(g, 1 + i * 2, 1.12 + i * 2, H - 0.24, H - 0.16, -0.02, 0.07, dark); // hooks for the sheet that used to cover it
  }
  p.plate({ o: [x, y - 0.14, z], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0] }, -W, W, -L / 2, L / 2, 0, dark); for (const e of [1, -1]) p.plate({ o: [x, y, z + (e * L) / 2], u: [e, 0, 0], v: [0, 1, 0], n: [0, 0, e] }, -W, W, -0.14, 0, 0.001, frame);
}
