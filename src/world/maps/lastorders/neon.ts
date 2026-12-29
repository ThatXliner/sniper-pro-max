/** Signs, tubes, awnings and machines: everything on the street that's switched on. */
import type { Kit } from "../../kit";
import { beam, GLOW, on, paint, prism, sign, spot, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { machine } from "../../parts/drinks";
import { blend, luck, near, piecemeal } from "../../parts/hand";
import { dot, sub, unit } from "../../parts/mesh";
import { letters, textWidth, write } from "../../steelwork";
import { crates } from "./street";
import { instead } from "./pare";
import { at as stand, bend, block, brush, cuts, face, glow, hose, tube, woven } from "./small";

export type Hue = "rose" | "teal" | "amber" | "blue";
const TUBE = { rose: "neonRose", teal: "lampTeal", amber: "lampAmber", blue: "winBlue" } as const, LIGHT: Record<Hue, number> = { rose: 0xff9aa4, teal: 0x48e0d4, amber: 0xffa04a, blue: 0x7fa4ff };
const DARK = 0x1c1e24;

/** The gas at the edge of a tube, and down the middle of it where it's hottest. */
const GAS: Record<Hue, readonly [number, number]> = { rose: [0xff2a5c, 0xffb0b8], teal: [0x16cfc4, 0xb8fff2], amber: [0xff7a1c, 0xffdc98], blue: [0x3a70ff, 0xc4d8ff] };

interface Stroke { line: V2[]; closed: boolean; /** whether each end is a loose one, and not up against another stroke */ tips: [boolean, boolean] }
/** Each stroke of a letter as one line, from the pieces `letters` cuts it in. */
const strokes = (ch: string): Stroke[] => {
  const runs: V2[][] = [], same = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6; for (const [a, b] of letters(ch, 0, 0, 0.3, 1e-9)) { const last = runs[runs.length - 1]; if (last && same(last[last.length - 1]!, a!)) last.push(b!); else runs.push([a!, b!]); }
  const touches = (p: V2, r: V2[]) => r.some((q, i) => { const e = r[i + 1]; if (!e) return false; const l = (e[0] - q[0]) ** 2 + (e[1] - q[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - q[0]) * (e[0] - q[0]) + (p[1] - q[1]) * (e[1] - q[1])) / l)); return Math.hypot(q[0] + (e[0] - q[0]) * t - p[0], q[1] + (e[1] - q[1]) * t - p[1]) < 1e-4; });
  return runs.map((r) => { const closed = r.length > 3 && same(r[0]!, r[r.length - 1]!), loose = (p: V2) => !runs.some((o) => o !== r && touches(p, o)); return { line: closed ? r.slice(0, -1) : r, closed, tips: [loose(r[0]!), loose(r[r.length - 1]!)] }; });
};
const known = new Map<string, Stroke[]>(), strokesOf = (ch: string) => { let s = known.get(ch); if (!s) known.set(ch, (s = strokes(ch))); return s; };
type Hand = "big" | "tube" | "small" | "chalk" | "sheet";
const TUBE_R = 0.056, CHALK_R = 0.05, SHEET_R = 0.088, written = new Map<string, ReturnType<typeof cuts>[]>();
/** A letter one metre high, ready to be laid down in tube, chalk or cut sheet. Worked out once for each. */
const drawnAs = (ch: string, hand: Hand) => { let s = written.get(hand + ch); if (!s) { const r = hand === "chalk" ? CHALK_R : hand === "sheet" ? SHEET_R : TUBE_R, flat = hand === "chalk" || hand === "sheet"; written.set(hand + ch, (s = strokesOf(ch).map(({ line, closed, tips }) => cuts(bend(line.map(([a, b]): V2 => [a / 0.3, b / 0.3]), hand === "sheet" ? 0.15 : 0.13, hand === "chalk" ? 0 : hand === "big" ? 2 : 1, closed, r), closed, r, flat || hand === "small" ? undefined : tips, flat)))); } return s; };
/** Words in tube, bent round their corners. `put` takes a point of the board and how far off it, and `u` is where they start. Every letter is drawn through `each`. */
function tubed(g: Kit, text: string, u: number, v: number, size: number, hue: Hue, put: (u: number, v: number, o: number) => V3, each: (i: number, draw: () => void) => void) {
  const [edge, core] = GAS[hue], e = g.mirrored ? -1 : 1, at = (a: number, b: number, o: number) => put(a * e, b, o);
  // small ones are too thin for their caps to show
  [...text].forEach((ch, i) => each(i, () => { for (const line of drawnAs(ch, size > 0.4 ? "big" : size < 0.3 ? "small" : "tube")) tube(g, line, [u + (i * 5.6 * size) / 6, v, size, size * TUBE_R], edge, core, at); }));
}
/** Words in bent tube on a dark board, with the light they throw. `u` is the middle. A sign you can get round behind has a `back`, and one that hangs has straps `hung` that long. `drawn` is where it's shown when something stands in front of the place the light and bullets know it by: along, up, out, and its letters' size. */
export function neon(f: Face, text: string, u: number, y: number, size: number, hue: Hue, o: { board?: number | false; power?: number; second?: Hue; back?: boolean; hung?: number; drawn?: readonly [number, number, number, number] } = {}) {
  const { k } = f, w = textWidth(text, size), wide = w + size * 1.1, hi = size * 1.8, yaw = yawOf(f.side), r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], c = spot(f, u, y + size * 0.4, o.board === false ? 0.09 : 0.165);
  const inset: V3 = f.side[0] === "x" ? [0.014, 0, 0] : [0, 0, 0.014], draw = sign(f.side) < 0 ? { min: inset } : { max: inset.map((v) => -v) as V3 };
  const board = (g: Kit, u: number, y: number, out: number, wide: number, hi: number) => { if (o.board !== false) on({ ...f, k: g }, "enamel", u, y, 0.07 + out, wide, hi, 0.14, { tint: o.board ?? DARK, bevel: 0.02, draw }); }; if (!o.drawn) board(k, u, y, 0, wide, hi);
  const [du, dy, out, S] = o.drawn ?? [0, 0, 0, size];
  instead(k, () => { if (o.drawn) board(k, u, y, 0, wide, hi); if (o.board !== false) for (const q of [0.05, hi - 0.09]) on(f, TUBE[o.second ?? hue], u, y + q, 0.155, wide - 0.1, 0.035, 0.03); write(k, TUBE[hue], letters(text, -w / 2, 0, size, 0.12), 0, (a, b) => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a], n, 0xffffff, true); }, (g) => {
    const size = S, w = textWidth(text, size), wide = w + size * 1.1, hi = size * 1.8; if (o.drawn) board(g, u + du, y + dy, out, wide, hi);
    const m = spot(f, u + du, y + dy, out), put = (a: number, b: number, d: number): V3 => [m[0] + r[0] * a + n[0] * d, m[1] + b, m[2] + r[2] * a + n[2] * d], face0 = o.board === false ? 0.09 : 0.146, second = o.second ?? hue, piece = piecemeal();
    if (o.board !== false) {
      // the board catches the light of its own tubes, and each letter's stretch of it goes dark with the letter
      const W = wide / 2 - 0.022, rows = [0.022, hi * 0.2, hi * 0.5, hi * 0.8, hi - 0.022], wash = blend(o.board ?? DARK, GAS[hue][0], 0.13), edge = blend(o.board ?? DARK, GAS[second][0], 0.2);
      const T = (j: number) => (j === 0 || j === 4 ? edge : wash), L = (j: number) => (j === 0 || j === 4 ? 1.3 : j === 2 ? 1.22 : 1.05), e = g.mirrored ? -1 : 1, on = [...text].flatMap((ch, i) => (ch === " " ? [] : [i])), cut = on.map((i, q) => (q ? -w / 2 + ((((on[q - 1]! + i) * 5.6 + 4) / 2) * size) / 6 : -W)).concat(W);
      on.forEach((at, q) => piece(g, at + 1, () => { const [a, b] = [cut[q]! * e, cut[q + 1]! * e]; for (let i = 0; i + 1 < rows.length; i++) face(g, [put(a, rows[i]!, 0.1415), put(b, rows[i]!, 0.1415), put(b, rows[i + 1]!, 0.1415), put(a, rows[i + 1]!, 0.1415)], n, [T(i), T(i), T(i + 1), T(i + 1)], [L(i), L(i), L(i + 1), L(i + 1)], "matt"); }));
      for (const q of [0.066, hi - 0.072]) { piece(g, text.length + (q > 0.07 ? 2 : 1), () => glow(g, [[-W + 0.07, q], [W - 0.07, q]], false, 0.016, ...GAS[second], (a, b, d) => put(a, b, face0 + 0.012 + d))); const s = stand([m[0], m[1], m[2]], yaw); for (const e of [-1, 1]) block(g, s, e * (W - 0.045), q - 0.02, face0 + 0.012, 0.035, 0.04, 0.034, 0x3a3c42, { skip: "y-z-" }); }
    }
    tubed(g, text, -w / 2, size * 0.4, size, hue, (a, b, d) => put(a, b, face0 + 0.014 + d), (i, draw) => piece(g, i + 1, draw));
    if (o.hung) { const s = stand([m[0], m[1], m[2]], yaw); for (const e of [-0.38, 0, 0.38]) { block(g, s, e * wide, hi - 0.1, -0.012, 0.05, o.hung + 0.1, 0.02, 0x565c64, { part: "metal" }); block(g, s, e * wide, hi + o.hung - 0.02, -0.14, 0.05, 0.02, 0.28, 0x565c64, { part: "metal", skip: "" }); } }
    // what holds it together, for whoever stands behind it
    if (o.back) { const s = stand([m[0], m[1], m[2]], yaw); for (const q of [0.1, hi - 0.16]) block(g, s, 0, q, -0.02, wide - 0.1, 0.05, 0.04, 0x565c64, { part: "metal", skip: "z+" }); const cuts = Math.max(2, Math.round(wide / 0.9)); for (let i = 0; i <= cuts; i++) block(g, s, (i / cuts - 0.5) * (wide - 0.16), 0.03, -0.012, 0.04, hi - 0.06, 0.024, 0x4a4f56, { part: "metal", skip: "z+y-y+" });
      const x = wide * 0.22; block(g, s, x, hi * 0.3, -0.06, 0.34, 0.2, 0.12, 0x8a9094, { skip: "z+" }); block(g, s, x, hi * 0.3 + 0.04, -0.1215, 0.2, 0.09, 0.004, 0xe8c040, { skip: "z+x+x-" }); for (const [a, b] of [[x - 0.17, -wide * 0.3], [x + 0.17, wide * 0.42]] as const) hose(g, "matt", [0, 0.25, 0.5, 0.75, 1].map((t) => s.put([a + (b - a) * t, hi * 0.4 - Math.sin(t * Math.PI) * 0.09 + t * 0.05, -0.05])), 0.009, 4, 0x17181b); }
  });
  if (o.power !== 0) k.lamp(spot(f, u, y + hi / 2, GLOW), LIGHT[hue], o.power ?? 12, 9);
}
/** A sign standing out from a wall with its letters one over the other, lit from inside or in tube. It's a real box: you can get up on it. */
export function blade(f: Face, u: number, y: number, text: string, hue: Hue, o: { size?: number; lit?: boolean; deep?: number } = {}) {
  const { k } = f, size = o.size ?? 0.42, deep = o.deep ?? 0.85, pitch = size * 1.32, high = pitch * text.length + size * 0.5, T = 0.26, s = sign(f.side), X = f.side[0] === "x", m = 0.12 + deep / 2;
  const draw = { min: X ? [0, 0, 0.014] : [0.014, 0, 0], max: X ? [0, 0, -0.014] : [-0.014, 0, 0] } satisfies { min: V3; max: V3 };
  on(f, "enamel", u, y, m, T, high, deep, { solid: true, tint: o.lit ? 0xe8e0d4 : DARK, bevel: 0.03, draw }); for (const q of [0.3, high - 0.4]) on(f, "enamel", u, y + q, 0.08, 0.06, 0.06, 0.2, { tint: 0x5a6066 });
  // both its faces go together, a letter at a time
  const piece = piecemeal(); for (const e of [-1, 1]) {
    const n: V3 = X ? [0, 0, e] : [e, 0, 0], side = u + e * (T / 2 + 0.012), mid = f.at + s * m, dir = X ? e : -e, P = (a: number, b: number, off: number): V3 => (X ? [mid + dir * a, b, side + e * off] : [side + e * off, b, mid + dir * a]), W = deep / 2 - 0.05, ink = hue === "rose" ? 0xa82434 : 0x24304a;
    instead(k, () => {
      if (o.lit) k.poly(hue === "blue" || hue === "teal" ? "winBlue" : "winWarm", [P(-W, y + 0.06, 0), P(W, y + 0.06, 0), P(W, y + high - 0.06, 0), P(-W, y + high - 0.06, 0)], n, [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff, false); else for (const a of [-W, W]) k.box(TUBE[hue], ...P(a, y + 0.1, 0.01), 0.03, high - 0.2, 0.03, { solid: false, bevel: 0 });
      [...text].forEach((ch, i) => { const b = y + high - pitch * (i + 1); write(k, o.lit ? "enamel" : TUBE[hue], letters(ch, -size / 3, 0, size, o.lit ? 0.17 : 0.13), 0, (a, c) => P(a, b + c, 0.02), n, o.lit ? ink : 0xffffff, true); });
    }, (g) => {
      const l = luck(P(0, y, 0), e), H = high - 0.12, y0 = y + 0.06, put = (a: number, b: number, d: number) => P(a, b, d - 0.008);
      if (o.lit) {
        // plastic with tubes behind it, brightest over them, and one of the tubes on its way out
        const cool = hue === "blue" || hue === "teal", glare = cool ? 0xbcd0ff : 0xffdca0, dull = cool ? 0x7f98dc : 0xe89a50, cols = [-W, -W * 0.5, 0, W * 0.5, W], N = text.length + 1, tired = Math.floor(l(0, N)), L = (i: number, j: number) => { const v = [1.35, 2.3, 1.75, 2.3, 1.35][i]!; return j === 0 || j === N ? v * 0.72 : Math.abs(j - tired) < 1.5 && i < 2 ? v * 0.7 : v * (j % 2 ? 1 : 0.9); }, C = (i: number, j: number) => (i % 4 && j % N ? glare : dull);
        for (let j = 0; j < N; j++) piece(g, j + 1, () => { for (let i = 0; i < 4; i++) face(g, ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const).map(([a, b]) => put(cols[a]!, y0 + (H * b) / N, 0)), n, ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const).map(([a, b]) => C(a, b)), ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const).map(([a, b]) => L(a, b))); });
        const q = stand(P(0, y0, 0), Math.atan2(n[0], n[2])); for (const v of [-1, 1]) block(g, q, v * (W + 0.008), -0.02, 0, 0.03, H + 0.04, 0.045, 0x3c4148, { skip: "z-", part: "metal" }); for (const v of [-0.02, H - 0.01]) block(g, q, 0, v, 0, W * 2, 0.03, 0.045, 0x3c4148, { skip: "z-x+x-", part: "metal" });
        // letters cut from sheet
        const turn = (a: number) => a * (g.mirrored ? -1 : 1); [...text].forEach((ch, i) => { const b = y + high - pitch * (i + 1); for (const line of drawnAs(ch, "sheet")) brush(g, line, [-size / 3, 0, size, size * SHEET_R], ink, (a, c) => P(turn(a), b + c, 0.004), n); });
      } else {
        for (const a of [-W, W]) piece(g, text.length + (a < 0 ? 1 : 2), () => glow(g, [[a, y + 0.12], [a, y + high - 0.12]], false, 0.017, ...GAS[hue], put)); [...text].forEach((ch, i) => tubed(g, ch, -size / 3, 0, size, hue, (a, c, d) => P(a, y + high - pitch * (i + 1) + c, d), (_, draw) => piece(g, i + 1, draw)));
        for (let i = 0; i < text.length; i++) { const b = y + high - pitch * (i + 0.62), wash = blend(DARK, GAS[hue][0], 0.16); piece(g, i + 1, () => { for (const v of [-1, 1]) face(g, [P(0, b - pitch * 0.5, -0.0105), P(v * W, b - pitch * 0.5, -0.0105), P(v * W, b + pitch * 0.5, -0.0105), P(0, b + pitch * 0.5, -0.0105)], n, [wash, DARK, DARK, wash], [1.25, 1, 1, 1.25], "matt"); }); }
      }
    });
  }
  k.lamp(X ? [f.at + s * (deep + 1), y + high / 2, u] : [u, y + high / 2, f.at + s * (deep + 1)], LIGHT[hue], 11, 8);
}
/** Words written by hand on something flat, `u` their middle. */
export function chalk(g: Kit, text: string, u: number, v: number, size: number, put: (u: number, v: number) => V3, n: V3, tint: number) { const w = textWidth(text, size), e = g.mirrored ? -1 : 1, l = luck(put(u, v), text.length); [...text].forEach((ch, i) => { const o = u - w / 2 + (i * 5.6 * size) / 6, up = v + l(-0.05, 0.05) * size, q = size * l(0.92, 1.06); for (const line of drawnAs(ch, "chalk")) brush(g, line, [o, up, q, size * CHALK_R], tint, (a, b) => put(a * e, b), n); }); }
/** A canvas awning you can land on. It hangs from `y` on the wall and comes down 0.45, over a bent steel frame, with a scalloped edge. */
export function awning(f: Face, u: number, w: number, y: number, tints: number[], deep = 1.15) {
  const { k } = f, P = (a: number, h: number, d: number) => spot(f, a, h, d), L = u - w / 2, R = u + w / 2, lo = y - 0.45, stripes = Math.max(4, Math.round(w / 0.4)), steel = 0x4a5056;
  const a = f.at, b = f.at + sign(f.side) * deep, line: V2[] = [[a, y - 0.03], [b, lo - 0.03], [b, lo - 0.1], [a, y - 0.1]];
  instead(k, () => { k.drape(P(L, y, 0.02), P(R, y, 0.02), P(R, lo, deep), P(L, lo, deep), 0.02, tints, stripes); k.drape(P(L, lo, deep), P(R, lo, deep), P(R, lo - 0.24, deep + 0.01), P(L, lo - 0.24, deep + 0.01), 0.01, tints, stripes); prism(k, paint("cloth"), f.side[0] === "x" ? "z" : "x", L, R, line); for (const c of [L + 0.03, R - 0.03]) { beam(k, paint("enamel", steel), P(c, y - 0.06, 0.02), P(c, lo - 0.06, deep), 0.035); beam(k, paint("enamel", steel), P(c, lo - 0.7, 0.02), P(c, lo - 0.08, deep * 0.9), 0.03); } }, (g) => {
    const l = luck(P(u, y, 0), 41), s = stand(P(u, 0, 0), yawOf(f.side)), W = w / 2, wide = w / stripes, rows = 2, H = (x: number, t: number) => y - 0.45 * t - 0.035 * Math.sin(t * Math.PI) * Math.abs(Math.sin(((x + W) / w) * Math.PI * 2)) - 0.004, up = s.way([0, 0.93, 0.36]), out = s.way([0, 0, 1]), rain = l(0, 9);
    for (let i = 0; i < stripes; i++) {
      const x0 = -W + i * wide, x1 = x0 + wide, t = near(l, tints[i % tints.length]!, 0.05), wet = (x: number, v: number) => blend(t, 0x2c2420, 0.1 + 0.32 * v * v + 0.1 * Math.sin(x * 9 + rain)), drop = 0.2 + l(-0.012, 0.012);
      for (let j = 0; j < rows; j++) for (const [xa, xb] of [[x0, (x0 + x1) / 2], [(x0 + x1) / 2, x1]] as const) { const v0 = j / rows, v1 = (j + 1) / rows, q = [s.put([xa, H(xa, v1), 0.02 + v1 * (deep - 0.02)]), s.put([xb, H(xb, v1), 0.02 + v1 * (deep - 0.02)]), s.put([xb, H(xb, v0), 0.02 + v0 * (deep - 0.02)]), s.put([xa, H(xa, v0), 0.02 + v0 * (deep - 0.02)])], c = [wet(xa, v1), wet(xb, v1), wet(xb, v0), wet(xa, v0)]; woven(g, q, up, c); }
      // the scallop, bound along its edge
      const N = 5, zf = deep + 0.008, edge = Array.from({ length: N + 1 }, (_, e): V2 => [x0 + (wide * e) / N, lo - drop * (0.62 + 0.38 * Math.sin((e / N) * Math.PI)) + 0.015]); { const z = zf + 0.002, n = out; woven(g, [s.put([x1, lo, z]), s.put([x0, lo, z]), ...edge.map(([x, h]) => s.put([x, h, z]))], n, [t, t, ...edge.map(() => blend(t, 0x2c2420, 0.28))]); for (let e = 0; e < N; e++) { const [p, q] = [edge[e]!, edge[e + 1]!]; face(g, [s.put([p[0], p[1] - 0.004, z + 0.002]), s.put([q[0], q[1] - 0.004, z + 0.002]), s.put([q[0], q[1] + 0.012, z + 0.002]), s.put([p[0], p[1] + 0.012, z + 0.002])], n, blend(t, 0xf0e4d0, 0.55), 1, "matt"); } }
    }
    // the frame it's laced to, and the two arms that swing it out
    hose(g, "metal", [[-W + 0.02, y - 0.03, 0.03], [-W + 0.02, lo - 0.02, deep - 0.05], [-W + 0.06, lo - 0.025, deep - 0.012], [W - 0.06, lo - 0.025, deep - 0.012], [W - 0.02, lo - 0.02, deep - 0.05], [W - 0.02, y - 0.03, 0.03]].map((p) => s.put(p as V3)), 0.014, 5, 0x7a8086); block(g, s, 0, y - 0.03, 0.03, w + 0.04, 0.07, 0.06, steel, { part: "metal", skip: "z-" });
    for (const e of [-1, 1]) { const x = e * (W - 0.05); hose(g, "metal", [s.put([x, lo - 0.7, 0.03]), s.put([x, lo - 0.05, deep * 0.9])], 0.012, 4, 0x7a8086); block(g, s, x, lo - 0.77, 0.012, 0.06, 0.14, 0.024, steel, { part: "metal", skip: "z-" }); block(g, s, x, lo - 0.725, 0.03, 0.03, 0.05, 0.04, 0x9aa0a6, { part: "metal", skip: "z-" }); }
  });
}
/** Drinks machine with its front lit, back against `f`. Its top is 1.85 up. The baked light and the map's dice still have the plain one it used to be. */
export function vending(f: Face, u: number, y: number, tint: number) {
  instead(f.k, () => {
    on(f, "enamel", u, y, 0.4, 1, 1.85, 0.78, { solid: true, tint, bevel: 0.03 }); on(f, "winBlue", u - 0.08, y + 0.85, 0.795, 0.74, 0.86, 0.02); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) on(f, "enamel", u - 0.37 + i * 0.116, y + 0.88 + r * 0.29, 0.815, 0.07, 0.17, 0.03, { tint: f.k.pick([0xd04438, 0xe8b040, 0x3f8f5a, 0xf0ece0, 0x4a7ac0]) }); on(f, "rubber", u - 0.08, y + 0.3, 0.795, 0.7, 0.24, 0.02); on(f, "lampTeal", u + 0.39, y + 1.2, 0.8, 0.07, 0.16, 0.02); f.k.lamp(spot(f, u, y + 1.4, GLOW + 0.5), 0xb8ccff, 7, 6);
  }, (k) => machine({ ...f, k }, u, y, tint));
}
/** A stack of brewery crates, the top one with its necks showing. */
export function empties(k: Kit, x: number, y: number, z: number, yaw = 0, n = 3) {
  instead(k, () => { for (let i = 0; i < n; i++) { const t = i % 2 ? 0xd8483a : 0xe8b838; k.box("enamel", x, y + i * 0.3, z, 0.46, 0.29, 0.36, { yaw: yaw + i * 0.06, tint: t, bevel: 0.02 }); for (let e = 0; e < 2; e++) k.box("rubber", x, y + i * 0.3 + 0.16, z, 0.16, 0.05, 0.37, { yaw: yaw + i * 0.06, solid: false, bevel: 0 }); } }, (g) => crates(g, x, y, z, yaw, n));
}

/** The big glass over the crossing: five metres of beer, tipped, with the foam running over. It's square, so there's a glass to see from every side. */
export function glass(k: Kit, x: number, y: number, z: number, yaw: number) {
  const lean = 0.2, D = 0.85, c = Math.cos(yaw), s = -Math.sin(yaw), at = ([u, v]: V2, d: number): V3 => { const p = u * Math.cos(lean) - v * Math.sin(lean), q = u * Math.sin(lean) + v * Math.cos(lean); return [x + c * p - s * d, y + 2.4 + q, z + s * p + c * d]; };
  type Run = readonly (readonly [V2, number])[]; type Gas = "lampTeal" | "lampAmber" | "lampWarm"; const sides = [-1, 1], flat = (p: readonly V2[], d: number): Run => p.map((q) => [q, d] as const);
  const foam: V2[] = [[-1.3, 1.5], [-1.2, 2.1], [-0.75, 2.45], [-0.3, 2.3], [0.1, 2.6], [0.6, 2.35], [1.05, 2.4], [1.35, 1.95], [1.2, 1.5], [0.8, 1.3], [0.4, 1.5], [0, 1.25], [-0.4, 1.45], [-0.8, 1.2], [-1.3, 1.5]], back = paint("enamel", 0x23262e);
  const frame = (g: Kit) => { for (const d of [-D, D]) for (const [p, q] of [[[-1.15, 2], [-0.95, -2]], [[1.15, 2], [0.95, -2]], [[-0.95, -2], [0.95, -2]], [[-1.1, 0], [1.1, 0]]] as [V2, V2][]) { const m = d * 0.88; beam(g, back, at(p, m), at(q, m), 0.12, 0.12, true); } };
  instead(k, () => {
    const run = (p: Run, surf: Gas, w = 0.1) => { for (let i = 0; i + 1 < p.length; i++) beam(k, paint(surf), at(...p[i]!), at(...p[i + 1]!), w); };
    for (const d of [-D, D]) {
      run(flat([[-1.15, 2], [-0.95, -2], [0.95, -2], [1.15, 2]], d), "lampTeal", 0.11); run(flat([[-1.02, 0.95], [1.02, 0.95]], d), "lampAmber"); for (const u of [-0.6, -0.2, 0.2, 0.6]) run(flat([[u, 0.75], [u * 0.92, -1.75]], d), "lampAmber", 0.12);
      run(flat(foam, d), "lampWarm");
    }
    for (const e of sides) {
      run([[[e * 0.95, -2], -D], [[e * 0.95, -2], D]], "lampTeal", 0.11); run([[[e * 1.02, 0.95], -D], [[e * 1.02, 0.95], D]], "lampAmber"); for (const d of [-0.42, 0, 0.42]) run([[[e * 1.02, 0.75], d], [[e * 0.92, -1.75], d]], "lampAmber", 0.12);
      run([[-D, 1.95], [-0.5, 2.4], [0, 2.2], [0.5, 2.5], [D, 1.95]].map(([d, v]) => [[e * 1.28, v!], d!] as const), "lampWarm"); run([[-D, 1.5], [-0.45, 1.2], [0, 1.45], [0.4, 0.8], [D, 1.5]].map(([d, v]) => [[e * 1.22, v!], d!] as const), "lampWarm");
    }
    run(flat([[1.1, 1.3], [1.75, 1.25], [1.95, 0.9], [1.9, -0.7], [1.65, -1.05], [1, -1.1]], 0), "lampTeal", 0.14); frame(k);
  }, (g) => {
    // it goes out a tube at a time, away from where it was hit, like a glass running dry
    frame(g); const piece = piecemeal(); let pipes = 0; const heart = at([0, 0], 0), pipe = (p: readonly V3[], r: number, hue: Hue | "foam", seg = 5, closed = false) => { const [edge, core] = hue === "foam" ? [0xffa850, 0xffecc4] as const : GAS[hue]; piece(g, ++pipes, () => hose(g, "plain", closed ? p.slice(0, -1) : p, r, seg, hue === "foam" ? blend(edge, core, 0.6) : blend(edge, core, 0.42), { closed, ends: !closed, lit: (q, n) => 5 + 2.6 * dot(n, unit(sub(q, heart))) })); };
    /** a smooth line through some points, all the way round if it's `closed` */
    const curve = (p: Run, steps: number, closed = false) => { const n = p.length, P = (i: number) => p[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]!, out: V3[] = [], cr = (a: number, b: number, d: number, e: number, t: number) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < steps; j++) { const t = j / steps, [a, b, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; out.push(at([cr(a[0][0], b[0][0], d[0][0], e[0][0], t), cr(a[0][1], b[0][1], d[0][1], e[0][1], t)], cr(a[1], b[1], d[1], e[1], t))); } out.push(closed ? out[0]! : at(...p[n - 1]!)); return out; };
    const line = (p: readonly V2[], d: number, r = 0.16) => bend(p, r, 3).map((q) => at(q, d));
    for (const d of [-D, D]) {
      pipe(line([[-1.15, 2], [-0.95, -2], [0.95, -2], [1.15, 2]], d), 0.055, "teal"); pipe(line([[-1, 0.95], [1, 0.95]], d), 0.045, "amber"); const l = luck([x, y, z + d], 5);
      // the beer stops at a different height in every tube
      for (const u of [-0.72, -0.36, 0, 0.36, 0.72]) { const top = 0.74 - l(0, 0.12), low = -1.8 + l(0, 0.1); pipe(line([[u, top], [u * 0.9, low]], d), 0.05, "amber"); }
      pipe(curve(flat(foam.slice(0, -1), d), 4, true), 0.06, "foam", 6, true); for (const [u, v, r] of [[-0.55, 1.9, 0.13], [0.15, 1.95, 0.17], [0.75, 1.85, 0.1]] as const) pipe([...Array(13)].map((_, i) => at([u + Math.cos((i / 12) * 6.283) * r, v + Math.sin((i / 12) * 6.283) * r], d)), 0.03, "foam", 5, true);
    }
    for (const e of sides) {
      for (const [u, v, r, h] of [[0.95, -2, 0.055, "teal"], [1.02, 0.95, 0.045, "amber"]] as const) pipe([at([e * u, v], -D), at([e * u, v], D)], r, h); for (const d of [-0.56, -0.19, 0.19, 0.56]) pipe(line([[e * 1.02, 0.72 - Math.abs(d) * 0.1], [e * 0.92, -1.75]], d), 0.05, "amber");
      pipe(curve([[-D, 1.95], [-0.5, 2.4], [0, 2.2], [0.5, 2.5], [D, 1.95]].map(([d, v]) => [[e * 1.28, v!], d!] as const), 3), 0.06, "foam"); pipe(curve([[-D, 1.5], [-0.45, 1.2], [0, 1.45], [0.4, 0.8], [D, 1.5]].map(([d, v]) => [[e * 1.22, v!], d!] as const), 3), 0.06, "foam");
    }
    pipe(line([[1.08, 1.3], [1.92, 1.25], [1.86, -1.05], [0.98, -1.1]], 0, 0.55), 0.07, "teal", 6);
  });
  for (const e of sides) { k.lamp([x + Math.sin(yaw) * e * 2, y + 1.8, z + Math.cos(yaw) * e * 2], 0xffa850, 11, 13); k.lamp([x + Math.sin(yaw) * e * 2, y + 4.4, z + Math.cos(yaw) * e * 2], 0x60e8dc, 8, 12); }
}
