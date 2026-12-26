/** Signs, tubes, awnings and machines: everything on the street that's switched on. */
import type { Kit } from "../../kit";
import { beam, GLOW, on, paint, prism, sign, spot, unseen, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { machine, necks, standing } from "../../parts/drinks";
import { instead, luck, seen } from "../../parts/hand";
import { letters, textWidth, write } from "../../steelwork";

export type Hue = "rose" | "teal" | "amber" | "blue";
const TUBE = { rose: "neonRose", teal: "lampTeal", amber: "lampAmber", blue: "winBlue" } as const, LIGHT: Record<Hue, number> = { rose: 0xff9aa4, teal: 0x48e0d4, amber: 0xffa04a, blue: 0x7fa4ff };
const DARK = 0x1c1e24;

/** Words in bent tube on a dark board, with the light they throw. `u` is the middle. */
export function neon(f: Face, text: string, u: number, y: number, size: number, hue: Hue, o: { board?: number | false; power?: number; second?: Hue } = {}) {
  const { k } = f, w = textWidth(text, size), wide = w + size * 1.1, hi = size * 1.8, yaw = yawOf(f.side), r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  if (o.board !== false) { on(f, "enamel", u, y, 0.07, wide, hi, 0.14, { tint: o.board ?? DARK, bevel: 0.02 }); for (const q of [0.05, hi - 0.09]) on(f, TUBE[o.second ?? hue], u, y + q, 0.155, wide - 0.1, 0.035, 0.03); }
  const c = spot(f, u, y + size * 0.4, o.board === false ? 0.09 : 0.165); write(k, TUBE[hue], letters(text, -w / 2, 0, size, 0.12), 0, (a, b) => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a], n, 0xffffff, true);
  if (o.power !== 0) k.lamp(spot(f, u, y + hi / 2, GLOW), LIGHT[hue], o.power ?? 12, 9);
}
/** A sign standing out from a wall with its letters one over the other, lit from inside or in tube. It's a real box: you can get up on it. */
export function blade(f: Face, u: number, y: number, text: string, hue: Hue, o: { size?: number; lit?: boolean; deep?: number } = {}) {
  const { k } = f, size = o.size ?? 0.42, deep = o.deep ?? 0.85, pitch = size * 1.32, high = pitch * text.length + size * 0.5, T = 0.26, s = sign(f.side), X = f.side[0] === "x", m = 0.12 + deep / 2;
  on(f, "enamel", u, y, m, T, high, deep, { solid: true, tint: o.lit ? 0xe8e0d4 : DARK, bevel: 0.03 }); for (const q of [0.3, high - 0.4]) on(f, "enamel", u, y + q, 0.08, 0.06, 0.06, 0.2, { tint: 0x5a6066 });
  for (const e of [-1, 1]) {
    const n: V3 = X ? [0, 0, e] : [e, 0, 0], face = u + e * (T / 2 + 0.012), mid = f.at + s * m, dir = X ? e : -e, P = (a: number, b: number, off: number): V3 => (X ? [mid + dir * a, b, face + e * off] : [face + e * off, b, mid + dir * a]), W = deep / 2 - 0.05;
    if (o.lit) k.poly(hue === "blue" || hue === "teal" ? "winBlue" : "winWarm", [P(-W, y + 0.06, 0), P(W, y + 0.06, 0), P(W, y + high - 0.06, 0), P(-W, y + high - 0.06, 0)], n, [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff, false); else for (const a of [-W, W]) k.box(TUBE[hue], ...P(a, y + 0.1, 0.01), 0.03, high - 0.2, 0.03, { solid: false, bevel: 0 });
    [...text].forEach((ch, i) => { const b = y + high - pitch * (i + 1); write(k, o.lit ? "enamel" : TUBE[hue], letters(ch, -size / 3, 0, size, o.lit ? 0.17 : 0.13), 0, (a, c) => P(a, b + c, 0.02), n, o.lit ? (hue === "rose" ? 0xa82434 : 0x24304a) : 0xffffff, true); });
  }
  k.lamp(X ? [f.at + s * (deep + 1), y + high / 2, u] : [u, y + high / 2, f.at + s * (deep + 1)], LIGHT[hue], 11, 8);
}
/** A canvas awning you can land on. It hangs from `y` on the wall and comes down 0.45. */
export function awning(f: Face, u: number, w: number, y: number, tints: number[], deep = 1.15) {
  const { k } = f, P = (a: number, h: number, d: number) => spot(f, a, h, d), l = u - w / 2, r = u + w / 2, lo = y - 0.45, stripes = Math.max(4, Math.round(w / 0.4)); k.drape(P(l, y, 0.02), P(r, y, 0.02), P(r, lo, deep), P(l, lo, deep), 0.02, tints, stripes); k.drape(P(l, lo, deep), P(r, lo, deep), P(r, lo - 0.24, deep + 0.01), P(l, lo - 0.24, deep + 0.01), 0.01, tints, stripes);
  const a = f.at, b = f.at + sign(f.side) * deep, line: V2[] = [[a, y - 0.03], [b, lo - 0.03], [b, lo - 0.1], [a, y - 0.1]]; unseen(k, () => prism(k, paint("cloth"), f.side[0] === "x" ? "z" : "x", l, r, line)); for (const c of [l + 0.03, r - 0.03]) { beam(k, paint("enamel", 0x4a5056), P(c, y - 0.06, 0.02), P(c, lo - 0.06, deep), 0.035); beam(k, paint("enamel", 0x4a5056), P(c, lo - 0.7, 0.02), P(c, lo - 0.08, deep * 0.9), 0.03); }
}
/** Drinks machine with its front lit, back against `f`. Its top is 1.85 up. The baked light and the map's dice still have the plain one it used to be. */
export function vending(f: Face, u: number, y: number, tint: number) {
  instead(f.k, () => {
    on(f, "enamel", u, y, 0.4, 1, 1.85, 0.78, { solid: true, tint, bevel: 0.03 }); on(f, "winBlue", u - 0.08, y + 0.85, 0.795, 0.74, 0.86, 0.02); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) on(f, "enamel", u - 0.37 + i * 0.116, y + 0.88 + r * 0.29, 0.815, 0.07, 0.17, 0.03, { tint: f.k.pick([0xd04438, 0xe8b040, 0x3f8f5a, 0xf0ece0, 0x4a7ac0]) }); on(f, "rubber", u - 0.08, y + 0.3, 0.795, 0.7, 0.24, 0.02); on(f, "lampTeal", u + 0.39, y + 1.2, 0.8, 0.07, 0.16, 0.02); f.k.lamp(spot(f, u, y + 1.4, GLOW + 0.5), 0xb8ccff, 7, 6);
  }, (k) => machine({ ...f, k }, u, y, tint));
}
/** A stool at a bar. */
export const stool = (k: Kit, x: number, y: number, z: number, tint = 0xa83c34) => { k.cyl("enamel", x, y, z, 0.17, 0.14, 0.04, 10, { solid: false, tint: 0x8a9096 }); k.cyl("enamel", x, y, z, 0.03, 0.03, 0.62, 8, { solid: false, tint: 0x8a9096 }); k.cyl("cloth", x, y + 0.62, z, 0.18, 0.17, 0.09, 12, { solid: false, tint }); };
/** Yellow crates of empties, the top one with its necks showing. */
export function empties(k: Kit, x: number, y: number, z: number, yaw = 0, n = 3) {
  for (let i = 0; i < n; i++) { const t = i % 2 ? 0xd8483a : 0xe8b838; k.box("enamel", x, y + i * 0.3, z, 0.46, 0.29, 0.36, { yaw: yaw + i * 0.06, tint: t, bevel: 0.02 }); for (const e of [-1, 1]) k.box("rubber", x, y + i * 0.3 + 0.16, z, 0.16, 0.05, 0.37, { yaw: yaw + i * 0.06, solid: false, bevel: 0 }), void e; }
  seen(k, (g) => necks(standing(g, [x, y + (n - 1) * 0.3 + 0.29, z], yaw + (n - 1) * 0.06), 0.46, 0.36, luck([x, y, z], 7)));
}

/** The big glass over the crossing: five metres of beer, tipped, with the foam running over. It's square, so there's a glass to see from every side. */
export function glass(k: Kit, x: number, y: number, z: number, yaw: number) {
  const lean = 0.2, D = 0.85, c = Math.cos(yaw), s = -Math.sin(yaw), at = ([u, v]: V2, d: number): V3 => { const p = u * Math.cos(lean) - v * Math.sin(lean), q = u * Math.sin(lean) + v * Math.cos(lean); return [x + c * p - s * d, y + 2.4 + q, z + s * p + c * d]; };
  const run = (p: [V2, number][], surf: "lampTeal" | "lampAmber" | "lampWarm", w = 0.1) => { for (let i = 0; i + 1 < p.length; i++) beam(k, paint(surf), at(...p[i]!), at(...p[i + 1]!), w); }, back = paint("enamel", 0x23262e);
  const foam: V2[] = [[-1.3, 1.5], [-1.2, 2.1], [-0.75, 2.45], [-0.3, 2.3], [0.1, 2.6], [0.6, 2.35], [1.05, 2.4], [1.35, 1.95], [1.2, 1.5], [0.8, 1.3], [0.4, 1.5], [0, 1.25], [-0.4, 1.45], [-0.8, 1.2], [-1.3, 1.5]];
  for (const d of [-D, D]) {
    const flat = (p: V2[]): [V2, number][] => p.map((q) => [q, d]); run(flat([[-1.15, 2], [-0.95, -2], [0.95, -2], [1.15, 2]]), "lampTeal", 0.11); run(flat([[-1.02, 0.95], [1.02, 0.95]]), "lampAmber"); for (const u of [-0.6, -0.2, 0.2, 0.6]) run(flat([[u, 0.75], [u * 0.92, -1.75]]), "lampAmber", 0.12);
    run(flat(foam), "lampWarm"); for (const [p, q] of [[[-1.15, 2], [-0.95, -2]], [[1.15, 2], [0.95, -2]], [[-0.95, -2], [0.95, -2]], [[-1.1, 0], [1.1, 0]]] as [V2, V2][]) { const m = d * 0.88; beam(k, back, at(p, m), at(q, m), 0.12, 0.12, true); }
  }
  for (const e of [-1, 1]) {
    run([[[e * 0.95, -2], -D], [[e * 0.95, -2], D]], "lampTeal", 0.11); run([[[e * 1.02, 0.95], -D], [[e * 1.02, 0.95], D]], "lampAmber"); for (const d of [-0.42, 0, 0.42]) run([[[e * 1.02, 0.75], d], [[e * 0.92, -1.75], d]], "lampAmber", 0.12);
    run([[-D, 1.95], [-0.5, 2.4], [0, 2.2], [0.5, 2.5], [D, 1.95]].map(([d, v]): [V2, number] => [[e * 1.28, v!], d!]), "lampWarm"); run([[-D, 1.5], [-0.45, 1.2], [0, 1.45], [0.4, 0.8], [D, 1.5]].map(([d, v]): [V2, number] => [[e * 1.22, v!], d!]), "lampWarm");
    k.lamp([x + Math.sin(yaw) * e * 2, y + 1.8, z + Math.cos(yaw) * e * 2], 0xffa850, 11, 13); k.lamp([x + Math.sin(yaw) * e * 2, y + 4.4, z + Math.cos(yaw) * e * 2], 0x60e8dc, 8, 12);
  }
  run(([[1.1, 1.3], [1.75, 1.25], [1.95, 0.9], [1.9, -0.7], [1.65, -1.05], [1, -1.1]] as V2[]).map((q) => [q, 0]), "lampTeal", 0.14);
}
