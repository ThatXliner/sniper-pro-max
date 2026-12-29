import type { Batch, Kit } from "../../kit";
import type { V2, V3 } from "../../parts/forms";
import { blend, luck, near, type Luck } from "../../parts/hand";
import { hung } from "../../parts/hung";
import { button, drops, machine, turns } from "../../parts/machine";
import { forgotten } from "../../parts/marks";
import { rgb } from "../../parts/mesh";
import { bottle, cup, mug, write } from "../../parts/odds";
import type { SurfaceId } from "../../surfaces";
import { DEG, ROUND, TAU, crate, cutCorners, drawn, face, isDoor, sheet, times, turned, type Hull } from "./skin";

/** Inside a cabin, from z -9 to 9: the lining, the windows as you see them from your seat, lockers and whatever is left. */
export interface Inside { F: number; /** cut open at the back, and at the front */ ends: [boolean, boolean]; lit: boolean; inside: "seats" | "bare" | "home" | "masks"; stripe: number; old: boolean }
const FOAM = 0xc8a85c, GREEN = 0xa0a65e;
export function cabin(g: Kit, h: Hull, l: Luck, o: Inside) {
  const { F } = o, /** what a round has to go into to shake the masks down */ over = new Map<SurfaceId, Batch>(), above = (draw: () => void) => (o.inside === "masks" ? draw() : g.apart(over, draw, true)), cream = rgb(o.old ? 0xb8b09c : 0xe0dccf), low = rgb(o.old ? 0x8a8474 : 0xa8a698), raw = rgb(GREEN), A = [-25.5 * DEG, ...ROUND.slice(5, 26), 205.5 * DEG], Y = h.cy;
  const lining = (from: number, to: number) => h.lay(g, "paint", A.slice(from, to + 1), [-9, -8, -7, 7, 8, 9], -0.09, (n, a, z) => { const i = n + from; const end = (z < -7.9 && o.ends[0]) || (z > 7.9 && o.ends[1]), s = Math.sin(a); return times(end ? raw : i < 3 || i > 18 ? low : cream, 0.86 + 0.14 * s); }, { flip: true, skip: (n, j) => isDoor(n + from + 4) && (j === 1 || j === 3) }); lining(0, 7); above(() => lining(7, 15)); lining(15, A.length - 1);
  crate(g, "tyre", -1.66, 1.66, F - 0.1, F, -9, 9, 0x7c7e7e, "y-x+x-z+z-"); face(g, "cloth", [[-0.36, F + 0.004, 6.6], [0.36, F + 0.004, 6.6], [0.36, F + 0.004, -6.6], [-0.36, F + 0.004, -6.6]], blend(o.stripe, 0x4a463e, 0.72));
  // two ribs with nothing over them at each end that was cut
  for (const [e, open] of [[-1, o.ends[0]], [1, o.ends[1]]] as const) if (open) h.lay(g, "plating", A.filter((_, i) => i > 5 && i < 17), [e * 8.44, e * 8.52].sort((a, b) => a - b), -0.14, rgb(0xb8bc84), { flip: true });
  const wall = (e: number, d: number) => (e > 0 ? d : 180 - d) * DEG, gone = [l(), l()].map((v) => (o.inside === "seats" && v > 0.35 ? -1 : Math.floor(v * 40) % 8)), BIN = 13 / 8;
  for (const e of [-1, 1] as const) {
    for (let z = -6.6, i = 0; z < 6.6; z += 0.75, i++) { h.sticker(g, "paint", wall(e, 9.4), z, cutCorners(0.27, 0.2, 0.1), -0.124, 0xf4f0e6, true); h.sticker(g, "glass", wall(e, 9.4), z, [[-0.19, -0.125], [0.19, -0.125], [0.19, 0.125], [-0.19, 0.125]], -0.131, 0xffffff, true); }
    // lockers, a few of them left open, one or two gone for good
    const x = (v: number) => e * v, prof: V2[] = [[1.6, F + 1.7], [0.93, F + 1.665], [0.81, F + 1.75], [0.79, F + 1.94], [0.7, F + 2.38]]; const strip = (a: V2, b: V2, z0: number, z1: number, tint: number) => { const q: V3[] = [[x(a[0]), a[1], z0], [x(a[0]), a[1], z1], [x(b[0]), b[1], z1], [x(b[0]), b[1], z0]]; above(() => face(g, "paint", e > 0 ? q : q.reverse(), tint)); };
    for (let i = 0; i < 8; i++) {
      const z0 = -6.5 + i * BIN, z1 = z0 + BIN, open = l.one(4), c = near(l, o.old ? 0xb4ac98 : 0xe4e0d4, 0.04); if (gone[e > 0 ? 1 : 0] === i) { h.lay(g, "cloth", (e > 0 ? [38, 50, 64] : [116, 130, 142]).map((d) => d * DEG), [z0, z1], -0.1, rgb(FOAM), { flip: true }); for (let j = 0; j < 2; j++) { const w = z0 + l(0.3, 1.3), d = l(-0.2, 0.2); sheet(g, "cloth", [[x(1.0), F + 2.2, w], [x(1.0), F + 2.2, w + 0.025], [x(1.0) + d, F + 1.5, w + 0.025], [x(1.0) + d, F + 1.5, w]], j ? 0x2a2a2a : 0xb83a2c); } continue; }
      strip(prof[0]!, prof[1]!, z0, z1, blend(c, 0x8a8678, 0.25)); strip(prof[3]!, prof[4]!, z0, z1, c);
      if (!open) { strip(prof[1]!, prof[2]!, z0 + 0.012, z1 - 0.012, c); strip(prof[2]!, prof[3]!, z0 + 0.012, z1 - 0.012, c); strip([0.8, F + 1.8], [0.795, F + 1.86], z0 + BIN / 2 - 0.1, z0 + BIN / 2 + 0.1, 0x7a7c78); }
      else { strip([1.2, F + 1.68], [1.2, F + 1.96], z0, z1, 0x4a4840); strip([0.92, F + 1.67], [1.2, F + 1.69], z0, z1, 0x8a8678); const q: V3[] = [[x(0.79), F + 1.94, z0 + 0.03], [x(0.79), F + 1.94, z1 - 0.03], [x(0.55), F + 2.06, z1 - 0.03], [x(0.55), F + 2.06, z0 + 0.03]]; sheet(g, "paint", e > 0 ? q.reverse() : q, 0xd8d4c8, c); if (l.one(2)) { const m = l(z0 + 0.35, z1 - 0.35), t = l.pick([0xb03a34, 0x2f5f8f, 0x5a4636, 0xd8a83a]); crate(g, "cloth", Math.min(x(0.9), x(1.18)), Math.max(x(0.9), x(1.18)), F + 1.68, F + 1.87, m - 0.24, m + 0.24, t, e > 0 ? "y-x+" : "y-x-"); } }
    }
    for (const z of [-6.5, 6.5]) { const q = prof.map(([a, y]): V3 => [x(a), y, z]); face(g, "paint", z * e > 0 ? turned(q) : q, 0xc8c4b8); }
    if (e > 0) for (const z of [-7.5, 7.5]) { const p = h.at(wall(e, 46), z, -0.12), t: V3 = [Math.sin(46 * DEG), -Math.cos(46 * DEG), 0]; face(g, "paint", [[-0.24, 0.075], [0.24, 0.075], [0.24, -0.075], [-0.24, -0.075]].map(([u, v]): V3 => [p[0] + t[0] * -v!, p[1] - t[1] * v!, z + u!]).reverse(), 0x2f7a4a); }
  }
  for (const z of [-6, 0, 6]) { const y = Y + 1.72, s = o.lit ? ("lampWarm" as const) : ("paint" as const); face(g, s, [[-0.13, y, z - 1.2], [0.13, y, z - 1.2], [0.13, y, z + 1.2], [-0.13, y, z + 1.2]], 0xc8c4b8); for (const e of [-1, 1]) face(g, s, (e > 0 ? [[0.13, y, z - 1.2], [0.2, y + 0.06, z - 1.2], [0.2, y + 0.06, z + 1.2], [0.13, y, z + 1.2]] : [[-0.2, y + 0.06, z - 1.2], [-0.13, y, z - 1.2], [-0.13, y, z + 1.2], [-0.2, y + 0.06, z + 1.2]]) as V3[], 0xc8c4b8); }
  if (o.inside === "seats") seats(g, F, l, o.stripe); else left(g, F, l, o.stripe); if (o.inside === "home") home(g, F, l); if (o.inside === "masks") masks(g, F, l); else packed(g, F, over, gone, BIN);
}
/** Two seats, facing z+. The back one of a pair may have been let down, or had its cushion walk off. */
function pair(g: Kit, x: number, y: number, z: number, l: Luck, hex: number) {
  const c = near(l, hex, 0.12), dark = blend(c, 0x1a1c20, 0.35);
  for (const u of [-1, 1] as const) {
    const m = x + u * 0.25, down = l.one(14), bald = !down && l.one(12), t = l.one(16) ? 0x8a4a3a : c, P: V2[] = down ? [[0.45, -0.12], [0.55, -0.2], [0.6, 0.2], [0.66, 0.24], [0.68, -0.28], [0.28, -0.22], [0.28, 0.2], [0.42, 0.21]] : [[bald ? 0.33 : 0.44, -0.14], [0.94, -0.225], [1.04, -0.25], [1.03, -0.31], [0.4, -0.29], [0.28, -0.24], [0.28, 0.2], [bald ? 0.32 : 0.42, 0.21]];
    drawn(g, "cloth", m - 0.232, m + 0.232, P.map(([a, b]): V2 => [y + a, z + b]), (i) => (i === 3 ? dark : i === 7 || i === 6 ? (bald ? 0x6a665c : t) : i === 0 ? blend(t, 0xffffff, 0.06) : t), { caps: u > 0 ? "x+" : "x-" });
    if (down) continue; face(g, "cloth", [[m - 0.15, y + 0.8, z - 0.193], [m + 0.15, y + 0.8, z - 0.193], [m + 0.15, y + 1.045, z - 0.243], [m - 0.15, y + 1.045, z - 0.243]], l.one(7) ? c : 0xe4dcc8); face(g, "plating", [[m + 0.19, y + 0.58, z - 0.312], [m - 0.19, y + 0.58, z - 0.312], [m - 0.19, y + 0.83, z - 0.322], [m + 0.19, y + 0.83, z - 0.322]], 0xb8b8b0);
  }
  for (const u of [x > 0 ? -0.49 : 0.49]) crate(g, "enamel", x + u - 0.025, x + u + 0.025, y + 0.56, y + 0.61, z - 0.24, z + 0.16, 0x4a4e52, "z-"); for (const u of [x > 0 ? -0.3 : 0.3]) crate(g, "plating", x + u - 0.02, x + u + 0.02, y, y + 0.28, z - 0.2, z + 0.12, 0x7a7e82, "y-y+");
}
function seats(g: Kit, F: number, l: Luck, stripe: number) { const hex = blend(stripe, 0x3a5a8a, 0.55); for (let z = -6.2; z < 6; z += 1.05) for (const e of [-1, 1]) { const x = e * 1.12; pair(g, x, F, z, l, hex); if (l.one(11)) forgotten(g, [x + l(-0.2, 0.2), F + 0.45, z + 0.04], l); } }
/** What's there once the seats have been sold: the rails they stood on, foam where a panel was, and litter. */
function left(g: Kit, F: number, l: Luck, stripe: number) {
  for (const x of [-1.42, -0.82, 0.82, 1.42]) face(g, "plating", [[x - 0.025, F + 0.005, 6.8], [x + 0.025, F + 0.005, 6.8], [x + 0.025, F + 0.005, -6.8], [x - 0.025, F + 0.005, -6.8]], 0x9a9c98);
  for (let i = 0; i < 6; i++) { const x = l(-1.4, 1.4), z = l(-8, 8), a = l(0, TAU), c = Math.cos(a), s = Math.sin(a), w = l(0.07, 0.1), d = w * 1.4, y = F + 0.008 + i * 0.0006; face(g, "cloth", [[-w, d], [w, d], [w, -d], [-w, -d]].map(([u, v]): V3 => [x + u! * c + v! * s, y, z - u! * s + v! * c]), l.pick([0xe8e4d8, 0xe8e4d8, 0xd8c890, 0xa8b8c4])); }
  const e = l.one(2) ? 1 : -1, z = l(-1.6, -1); if (l.one(2)) pair(g, e * 1.16, F, z, l, blend(stripe, 0x3a5a8a, 0.55)); if (l.one(2)) (l.one(2) ? cup : bottle)(g, [e * -1.2, F, l(-6, 6)], l, true);
}
/** Somebody lives here. A bed along the wall, washing, a rug and a mug. */
function home(g: Kit, F: number, l: Luck) {
  crate(g, "wood", 0.72, 1.5, F, F + 0.12, 2.6, 4.6, 0xb09878); crate(g, "cloth", 0.74, 1.48, F + 0.12, F + 0.27, 2.62, 4.58, 0xe4dcc8, "y-"); crate(g, "cloth", 0.72, 1.5, F + 0.2, F + 0.3, 2.6, 3.8, 0xb8482c, "y-"); face(g, "cloth", [[0.72, F + 0.304, 3.5], [1.5, F + 0.304, 3.5], [1.5, F + 0.304, 3.3], [0.72, F + 0.304, 3.3]], 0xf0c048); crate(g, "cloth", 0.86, 1.38, F + 0.27, F + 0.37, 4.15, 4.5, 0xf4f0e6, "y-");
  for (let i = 0; i < 5; i++) face(g, "cloth", [[-0.62, F + 0.009, 2.2 - i * 0.36], [0.62, F + 0.009, 2.2 - i * 0.36], [0.62, F + 0.009, 1.84 - i * 0.36], [-0.62, F + 0.009, 1.84 - i * 0.36]], [0xb03a34, 0xf0dcb0, 0x2f7f8f, 0xf0dcb0, 0xb03a34][i]!);
  const y = F + 1.62, x = -1.18; sheet(g, "cloth", [[x, y, -2.4], [x, y, 3.4], [x, y - 0.014, 3.4], [x, y - 0.014, -2.4]], 0x4a4a44); const hang = (z: number, w: number, d: number, tint: number, shirt = false) => { sheet(g, "cloth", [[x + 0.01, y, z - w], [x + 0.01, y, z + w], [x + 0.05, y - d, z + w * 1.05], [x + 0.05, y - d, z - w * 0.95]], tint); if (shirt) for (const v of [-1, 1]) sheet(g, "cloth", [[x + 0.012, y, z + v * w], [x + 0.02, y - 0.03, z + v * (w + 0.2)], [x + 0.03, y - 0.16, z + v * (w + 0.17)], [x + 0.012, y - 0.17, z + v * w]], tint); }; hang(-1.9, 0.2, 0.55, 0xd8a83a, true); hang(-1.0, 0.21, 0.58, 0xe8e4da, true); hang(-0.3, 0.07, 0.3, 0xb03a34); hang(-0.1, 0.07, 0.31, 0x2f5f8f); hang(0.7, 0.34, 0.72, 0x2f7f8f); hang(1.75, 0.2, 0.56, 0xb8482c, true); hang(2.5, 0.16, 0.4, 0xe8e4da); mug(g, [1.0, F + 0.31, 1.1], l); write(g, "HOME", [-1.62, F + 1.36, 5.2], [0, 0, -1], [0.22, 0.97, 0], 0.22, 0xb03a34, { middle: true, l });
}
/** One mask: a yellow cup on two thin tubes from `top`, `y` high at its rim, with its bag under it. */
function mask(g: Kit, x: number, y: number, z: number, top: number, turn: number) {
  const n = 5, c = Math.cos(turn), s = Math.sin(turn), P = (q: number, r: number, h: number): V3 => [x + Math.cos((q / n) * TAU + turn) * r, y + h, z - Math.sin((q / n) * TAU + turn) * r];
  for (const d of [-0.03, 0.03]) sheet(g, "cloth", [[x + d * c - 0.005 * s, top, z + d * s + 0.005 * c], [x + d * c + 0.005 * s, top, z + d * s - 0.005 * c], [x + d * c + 0.005 * s, y + 0.1, z + d * s - 0.005 * c], [x + d * c - 0.005 * s, y + 0.1, z + d * s + 0.005 * c]], 0xe8e8e0);
  for (let q = 0; q < n; q++) face(g, "cloth", [P(q, 0.052, 0), P(q + 1, 0.052, 0), P(q + 1, 0.032, 0.1), P(q, 0.032, 0.1)], 0xf0b820); face(g, "cloth", Array.from({ length: n }, (_, q) => P(q, 0.032, 0.1)), 0xd89c18);
  sheet(g, "cloth", [[x - 0.03 * c, y + 0.01, z - 0.03 * s], [x + 0.03 * c, y + 0.01, z + 0.03 * s], [x + 0.036 * c, y - 0.1, z + 0.036 * s], [x - 0.036 * c, y - 0.1, z - 0.036 * s]], 0xe4e4d4);
}
const LIMP = { light: true, soft: true, weight: 0.45, most: 0.9, dies: 0.3, twist: 2 } as const;
/** Every mask came down and stayed down. */
function masks(g: Kit, F: number, l: Luck) { for (let i = 0; i < 14; i++) { const e = i % 2 ? 1 : -1, x = e * l(0.95, 1.2), z = -6 + Math.floor(i / 2) * 1.9 + l(-0.2, 0.2), y = F + l(1.12, 1.4), top = F + 1.67; hung(g, [x, top, z], () => mask(g, x, y, z, top, l(0, TAU)), LIMP); } }
/** And here they're still up there, two behind each little door over the seats. Hit anything overhead and they come down, from there to both ends of the cabin. */
function packed(g: Kit, F: number, over: Map<SurfaceId, Batch>, gone: readonly number[], BIN: number) {
  const l = luck([0, 0, 0], 77), top = F + 1.66, parts: Parameters<typeof machine>[2] = [button([0, 1, 0], () => { for (const [s, b] of over) g.batches.set(s, b); }, 0)];
  for (const e of [-1, 1] as const) for (let i = 0; i < 8; i++) {
    if (gone[e > 0 ? 1 : 0] === i) continue; const z = -6.5 + (i + 0.5) * BIN, q = (x: number, y: number, w: number, d: number): V3[] => { const p: V3[] = [[e * x, y - 0.004, z - d], [e * x, y - 0.004, z + d], [e * (x - w), y - 0.015, z + d], [e * (x - w), y - 0.015, z - d]]; return e > 0 ? p : p.reverse(); }, y = F + 1.683;
    face(g, "paint", q(1.27, y, 0.25, 0.16), 0x24262a); parts.push(turns([e * 1.28, y - 0.01, z], [0, 0, 1], e * 0.27, () => sheet(g, "paint", q(1.28, y - 0.007, 0.27, 0.17), 0xc4c0b2, 0x9a9688), { secs: 0.22 }));
    for (const v of [-1, 1]) { const x = e * l(1.06, 1.2), w = z + v * 0.1 + l(-0.02, 0.02), far = l(0.36, 0.52), a = l(0, TAU), t = l(0, TAU); parts.push(drops([x, top, w], [Math.cos(a), 0, Math.sin(a)], far, () => mask(g, x, top - far, w, top, t), LIMP, { wait: 0.09 + l(0, 0.08), secs: 5 })); }
  }
  machine(g, 8, parts, { once: true, cue: "can_clank", spread: { speed: 8, dust: 0xd8c09a } });
}
