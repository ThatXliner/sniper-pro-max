/** What grows and what's been cut: drawn only. */
import type { Kit } from "../../kit";
import { flat } from "../../shapes";
import { bar, tube } from "./bits";
import type { V2, V3 } from "../../parts/forms";
import type { Land } from "../../parts/ground";
import { lathe, luck, lump, pare } from "../../parts/hand";
import { card, noise, rgb } from "../../parts/mesh";
import { write } from "../../parts/odds";

/** Maize in rows: blades up a stem, some that arch over, a cob and a tassel on top. No more triangles than the reeds that stood in for it. */
export function maize(g: Kit, land: Land, x: V2, z: V2, gap: number, ok: (x: number, z: number) => boolean) {
  const long = z[1] - z[0] > x[1] - x[0], [ra, rb] = long ? [x, z] : [z, x];
  for (let r = ra[0]; r <= ra[1]; r += gap) for (let q = rb[0]; q <= rb[1]; q += 0.65) {
    const l = luck([long ? r : q, 0, long ? q : r], 40), u = (long ? r : q) + l(-0.1, 0.1), v = (long ? q : r) + l(-0.1, 0.1); if (!ok(u, v) || land.clear(u, v) < 0.2) continue;
    const p = land.at(u, v), H = l(1.8, 2.3), f = l(0.8, 1.08), c: V3 = [f * l(1.05, 1.25), f * 1.1, f * 0.6], turn = l(0, 3.14), R = (a: number, up: number): V3 => [Math.cos(a), up, Math.sin(a)];
    // two sprays crossed for the plant, and leaves long enough to arch over the row
    for (const a of [turn, turn + 1.57]) card(g, { cell: "palm", at: [p[0], p[1] - 0.12, p[2]], dir: [l(-0.05, 0.05), 1, l(-0.05, 0.05)], side: R(a, 0), long: H, wide: 0.86, tint: c, up: 1.4, deep: 0.62 });
    for (let i = 0; i < 3; i++) { const a = turn + 0.8 + i * 2.2 + l(-0.4, 0.4), t = 0.2 + i * 0.22; card(g, { cell: "big", at: [p[0], p[1] + H * t, p[2]], dir: R(a, 0.95), side: R(a + 1.57, 0), long: l(0.85, 1.1), wide: 0.3, droop: l(0.5, 0.8), parts: 2, tint: [c[0] * 1.5, c[1] * 1.4, c[2] * 1.3], up: 1.2, deep: 0.8 }); }
    card(g, { cell: "wheat", at: [p[0], p[1] + H - 0.52, p[2]], dir: [0, 1, 0], side: R(turn, 0), long: 0.6, wide: 0.2, tint: [0.42, 0.42, 0.22], up: 2 }); if (!l.one(3)) { const a = turn + 1.2, y = p[1] + H * 0.46; lathe(g, "paint", [p[0] + Math.cos(a) * 0.05, y, p[2] + Math.sin(a) * 0.05], [[0.04, 0], [0, 0.24]], { seg: 4, yaw: a, roll: -0.3, tint: l.one(4) ? 0xe8b830 : 0xa8c060 }); }
  }
}
/** Big bales from outside: the sides you can see, two strings round each. */
export function strawStack(g: Kit, w: number, h: number) {
  g.box("thatch", 0.06, 0, 0, w * 2.2 - 0.3, h * 0.92 - 0.07, 2.36, { bevel: 0, tint: 0x6a5434 }); // the dark between them
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (const d of [-1, 1]) {
    const x = (i - (w - 1) / 2) * 2.2 + (j % 2) * 0.12, y = j * 0.92, z = d * 0.62, l = luck([x, y, z], 7), top = j === h - 1, tint = l.pick([0xffffff, 0xf0e2c4, 0xfff0d0, 0xe6d8b4]);
    pare(g, () => g.box("thatch", x, y, z, 2.2, 0.92, 1.24, { tint, bevel: 0.045 }), (nx, ny, nz) => ny < -0.9 || (ny > 0.9 && !top && i > 0 && i < w - 1) || (nx < -0.9 && i > 0) || (nx > 0.9 && i < w - 1) || nz * d < -0.9);
    for (const e of [-0.62, 0, 0.62]) { const X = x + e, Z = d * 1.242, s = d; flat(g, "cloth", [[X - s * 0.012, y + 0.03, Z], [X + s * 0.012, y + 0.03, Z], [X + s * 0.012, y + 0.9, Z], [X - s * 0.012, y + 0.9, Z]], 0x4a6a8a); if (top) flat(g, "cloth", [[X - 0.012, y + 0.928, z + 0.58], [X + 0.012, y + 0.928, z + 0.58], [X + 0.012, y + 0.928, z - 0.58], [X - 0.012, y + 0.928, z - 0.58]], 0x4a6a8a); }
  }
}
/** Two strands of a wire fence from post to post: thin flat strips, one to be seen from the side and one from above. */
export function wires(g: Kit, land: Land, a: V2, b: V2) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), P = (t: number, up: number): V3 => land.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, up); for (let i = 0; i < n; i++) for (const y of [0.35, 0.7, 1.05]) bar(g, "rubber", P(i / n, y), P((i + 1) / n, y), 0.011, 0.011, 0xb0b8bc); }
/** A stone trough with a hollow in it, a pipe with a tap over one end, and weed on the water. 3 by 1 m, 0.75 high. */
export function trough(g: Kit, x: number, y: number, z: number) {
  const o = { bevel: 0.025, tint: 0xc8c4b8 }, l = luck([x, y, z], 8); for (const e of [-1, 1]) { g.box("concrete", x, y - 0.1, z + e * 0.43, 3, 0.85, 0.14, o); g.box("concrete", x + e * 1.42, y - 0.1, z, 0.16, 0.85, 0.72, { ...o, bevel: 0 }); }
  flat(g, "river", [[x - 1.34, y + 0.62, z + 0.36], [x + 1.34, y + 0.62, z + 0.36], [x + 1.34, y + 0.62, z - 0.36], [x - 1.34, y + 0.62, z - 0.36]], 0xffffff); tube(g, "plating", [x - 1.6, y, z], [x - 1.6, y + 1.08, z], 0.03, 0x9aa4a6, 6); tube(g, "plating", [x - 1.6, y + 1.05, z], [x - 1.2, y + 1.05, z], 0.026, 0x9aa4a6, 6); g.box("plating", x - 1.38, y + 1.08, z, 0.14, 0.03, 0.03, { bevel: 0, tint: 0xb84030 });
  for (let i = 0; i < 5; i++) { const X = x + l(-0.9, 1.2), Z = z + l(-0.26, 0.26), r = l(0.05, 0.12); flat(g, "paint", Array.from({ length: 6 }, (_, j): V3 => { const a = -j * 1.047; return [X + Math.cos(a) * r, y + 0.626, Z + Math.sin(a) * r]; }), 0x6a8a3a); }
}
/** Raised beds with cabbages, leeks and beans on canes, and a spade left standing with a hat on it. */
export function kitchenGarden(g: Kit, x0: number, x1: number, z0: number, y: number) {
  const l = luck([x0, y, z0], 9); for (let r = 0; r < 4; r++) {
    const z = z0 + r * 1.35, n = Math.round((x1 - x0) / 0.62); for (const e of [-1, 1]) flat(g, "soil", e > 0 ? [[x0, y + 0.012, z + 0.42], [x1, y + 0.012, z + 0.42], [x1, y + 0.17, z + 0.12], [x0, y + 0.17, z + 0.12]] : [[x0, y + 0.17, z - 0.12], [x1, y + 0.17, z - 0.12], [x1, y + 0.012, z - 0.42], [x0, y + 0.012, z - 0.42]], 0xb09880); flat(g, "soil", [[x0, y + 0.17, z + 0.12], [x1, y + 0.17, z + 0.12], [x1, y + 0.17, z - 0.12], [x0, y + 0.17, z - 0.12]], 0xb09880);
    for (let i = 0; i < n; i++) { const x = x0 + 0.3 + (i / n) * (x1 - x0), p: V3 = [x, y + 0.16, z], a0 = l(0, 6); if (l.one(9)) continue;
      if (r % 2 === 0) { const c: V3 = r ? [0.75, 0.6, 1.1] : [0.95, 1.25, 0.9]; for (let j = 0; j < 5; j++) { const a = a0 + j * 1.257; card(g, { cell: "big", at: p, dir: [Math.cos(a), j % 2 ? 0.55 : 1.1, Math.sin(a)], side: [-Math.sin(a), 0, Math.cos(a)], long: 0.34, wide: 0.42, tint: c, deep: 0.8, up: 1 }); } const t = rgb(r ? 0x7a5a80 : 0xa8c880); lump(g, "paint", [x, y + 0.24, z], [0.1, 0.09, 0.1], () => t, { seg: 6, rows: 2, yaw: a0 }); }
      else if (r === 1) card(g, { cell: "grass", at: p, dir: [0, 1, 0], side: [Math.cos(a0), 0, Math.sin(a0)], long: 0.42, wide: 0.4, tint: [0.7, 1, 0.8], up: 2 });
      else { const top: V3 = [x + 0.3, y + 1.75, z]; if (i % 2) continue; for (const [ex, ez] of [[-0.12, -0.3], [0.72, 0.3]] as const) bar(g, "wood", [x + ex, y, z + ez], [top[0], top[1] + 0.12, top[2]], 0.022, 0.022, 0xd8c090); for (let j = 0; j < 3; j++) card(g, { cell: "birch", at: [x + j * 0.14, y + 0.12 + j * 0.48, z + (j - 1) * 0.12], dir: [0.1, 1, 0.1 * (j - 1)], side: [Math.cos(a0 + j), 0, Math.sin(a0 + j)], long: 0.85, wide: 0.5, tint: [0.9, 1.15, 0.7], up: 1 }); }
    }
  }
  const s: V3 = [x1 + 0.4, y, z0 + 1.2]; bar(g, "wood", s, [s[0] + 0.05, y + 0.98, s[2]], 0.035, 0.035, 0xc8a47c); lathe(g, "thatch", [s[0] + 0.05, y + 0.96, s[2]], [[0.24, 0], [0.12, 0.035], [0.1, 0.13], [0, 0.15]], { seg: 11, roll: 0.15, tint: 0xf0d8a0 }); flat(g, "plating", [[s[0] - 0.1, y - 0.05, s[2] + 0.02], [s[0] + 0.1, y - 0.05, s[2] + 0.02], [s[0] + 0.1, y + 0.2, s[2] + 0.02], [s[0] - 0.1, y + 0.2, s[2] + 0.02]], 0xa8b0b2); bar(g, "wood", [x0 - 0.4, y - 0.1, z0 + 0.1], [x0 - 0.4, y + 0.6, z0 + 0.1], 0.04, 0.04, 0x9a7450); g.box("wood", x0 - 0.4, y + 0.42, z0 + 0.13, 0.62, 0.24, 0.025, { bevel: 0, tint: 0xe8dcc0 }); write(g, "KEEP OUT", [x0 - 0.4, y + 0.6, z0 + 0.146], [1, 0, 0], [0, 1, 0], 0.075, 0x3a2a20, { middle: true }); write(g, "HENS", [x0 - 0.4, y + 0.49, z0 + 0.146], [1, 0, 0], [0, 1, 0], 0.075, 0x3a2a20, { middle: true });
}
/** The big blocks up the corners of a stone house, `at` its four corners. Alternate long and short, set a little proud. */
export function quoins(g: Kit, b: { x0: number; x1: number; z0: number; z1: number }, y0: number, top: number, tint: number) {
  for (const [X, sx] of [[b.x0, -1], [b.x1, 1]] as const) for (const [Z, sz] of [[b.z0, -1], [b.z1, 1]] as const) for (let y = y0, i = 0; y < top; y += 0.42, i++) { const [w, d] = i % 2 ? [0.52, 0.32] : [0.32, 0.52], f = 0.94 + 0.1 * noise(i * 1.7, X + Z), c = Math.round(((tint >> 16) & 255) * Math.min(1, f)) << 16 | Math.round(((tint >> 8) & 255) * Math.min(1, f)) << 8 | Math.round((tint & 255) * Math.min(1, f)); g.box("blocks", X - sx * (w / 2 - 0.045), y, Z - sz * (d / 2 - 0.045), w, 0.395, d, { bevel: 0, tint: c }); }
}
/** Sprays over the end of a hedge, which is a flat dark board without them. `yaw` is the way it points. */
export function hedgeEnd(g: Kit, p: V3, yaw: number, h: number) { const l = luck(p, 21), d: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], e: V3 = [d[2], 0, -d[0]]; for (let i = 0, n = Math.round(h * 3.2); i < n; i++) { const u = (i % 2 ? 1 : -1) * l(0.02, 0.3), y = ((i + 0.3) / n) * h * 0.86, f = l(0.55, 0.85), q = l(-0.5, 0.5); card(g, { cell: "birch", at: [p[0] + e[0] * u - d[0] * 0.08, p[1] + y, p[2] + e[2] * u - d[2] * 0.08], dir: [d[0] * 0.45 + e[0] * q, 0.8, d[2] * 0.45 + e[2] * q], side: e, long: 0.75, wide: 0.85, round: [p[0] - d[0], p[1] + h * 0.3, p[2] - d[2]], tint: [f * 0.8, f, f * 0.6], deep: 0.6, up: 0.5 }); } }
