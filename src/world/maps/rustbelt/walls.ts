/** What people who work here hang on the walls. All of it is only drawn, and none of it stands out far enough to miss with your shoulder. `at` is a point on the wall and `yaw` the way it faces. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { shade } from "../../steelwork";
import { luck, turned } from "../../parts/hand";
import { limb, rgb, type V2, type V3 } from "../../parts/mesh";
import { football, write } from "../../parts/odds";
import { notice } from "../../parts/street";
import { block, N, twin } from "./copies";
import { disc, sheet, spin } from "./made";

const UP: V3 = [0, 1, 0], bits = (g: Kit, at: V3, yaw: number) => { const f = turned(at, yaw); return { f, b: (m: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) => block(g, m, ...f.put([x, y, z]), w, h, d, tint, N, yaw) }; };
/** Yaw for things on a wall that faces this way. */
export const FACES = { "z+": 0, "x+": Math.PI / 2, "z-": Math.PI, "x-": -Math.PI / 2 } as const;

/** Coats and hard hats on a rail. A few pegs are somebody's day off. */
export const pegs = (k: Kit, at: V3, yaw: number, n: number) => twin(k, "pegs", at, (g) => pegged(g, at, yaw, n));
function pegged(g: Kit, at: V3, yaw: number, n: number) {
  const { f, b } = bits(g, at, yaw), l = luck(at), long = n * 0.42; b("wood", 0, 0, 0.02, long, 0.12, 0.04, 0xa87c58);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.42; b("paint", x, 0.03, 0.075, 0.025, 0.025, 0.08, 0x3a3634); if (l.one(4)) continue;
    if (l.one(3)) { const c = l.pick([0xe0b030, 0xd8d4c8, 0xb8402c]), h = turned(f.put([x, -0.06, 0.13]), yaw, 1.15); spin(g, "paint", h.put, [[0.155, 0], [0.16, 0.015], [0.125, 0.02], [0.115, 0.09], [0.07, 0.14], [0, 0.155]], 9, { tint: c }); continue; }
    // a coat: shoulders, two sleeves, a collar and buttons down the front
    const hex = l.pick([0x3a4a62, 0x6a4a34, 0x4a5240, 0x7a5a3c, 0x54504c]), c = rgb(hex), h = l(0.8, 1.0), folds = l(0, 6), lean = l(-0.03, 0.03), dark: V3 = [c[0] * 0.45, c[1] * 0.45, c[2] * 0.45], P = (a: number, y: number, o: number): V3 => f.put([x + a + lean * y, 0.02 + y * h, o]);
    spin(g, "cloth", ([p, q, r]) => P(p, q - 1, 0.08 + r * 0.36), [[0.17, 0.02], [0.2, 0], [0.17, 0.3], [0.165, 0.62], [0.2, 0.8], [0.14, 0.9], [0.06, 0.94], [0.05, 1]], 9, { crease: 0, tint: (a, j) => { const t = (j ? 1 : 0.4) * (0.76 + 0.3 * Math.sin(a * 44 + folds + j * 0.3)); return [c[0] * t, c[1] * t, c[2] * t]; } });
    for (const e of [-1, 1]) { const end = l(0.03, 0.07); limb(g, "cloth", [P(e * 0.15, -0.17, 0.08), P(e * 0.22, -0.3, 0.09), P(e * (0.22 + end), -0.76, 0.1)], (t) => 0.056 - t * 0.008, 4, { solid: false, soup: false, crease: -0.5, cap: true, tint: (i) => (i === 2 ? dark : [c[0] * 0.82, c[1] * 0.82, c[2] * 0.82]) }); limb(g, "cloth", [P(e * 0.005, -0.22, 0.155), P(e * 0.07, -0.08, 0.125), P(e * 0.055, -0.03, 0.07)], () => 0.017, 3, { solid: false, soup: false, tint: shade(hex, 0.7) }); }
    b("cloth", x + 0.004, 0.04 - h, 0.146, 0.012, h * 0.74, 0.008, shade(hex, 0.45)); for (let q = 0; q < 3; q++) b("paint", x + 0.03, -0.1 - (0.2 + q * 0.17) * h, 0.146, 0.018, 0.018, 0.01, 0xb8a070);
  }
}
/** The clock you punch, and everybody's cards beside it. It has said ten to ten for a while now. */
export const clock = (k: Kit, at: V3, yaw: number) => twin(k, "clock", at, (g) => clocked(g, at, yaw), (g) => { const f = turned(at, yaw), l = luck(at); notice(g, l, f.put([-0.62, 0.52, 0]), yaw, "IN", 0.3); notice(g, l, f.put([0.62, 0.52, 0]), yaw, "OUT", 0.34); });
function clocked(g: Kit, at: V3, yaw: number) {
  const { f, b } = bits(g, at, yaw), l = luck(at); b("wood", 0, -0.3, 0.07, 0.4, 0.62, 0.14, 0x8a5c40); b("wood", 0, 0.32, 0.075, 0.46, 0.04, 0.17, 0x6a4430); b("paint", 0, -0.26, 0.15, 0.3, 0.12, 0.04, 0x3a3634); b("rubber", 0, -0.2, 0.172, 0.16, 0.012, 0.004, 0x101010);
  const d = turned(f.put([0, 0.1, 0]), yaw, Math.PI / 2); disc(g, "paint", d, 0.155, 0.143, 20, 0x3a3230); disc(g, "limewash", d, 0.14, 0.146, 20, 0xf0ead8); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b("paint", Math.sin(a) * 0.118, 0.1 + Math.cos(a) * 0.118 - 0.008, 0.148, 0.01, 0.016, 0.003, 0x2a2826); }
  for (const [a, r, w] of [[Math.PI * 5 / 3, 0.11, 0.006], [Math.PI * 0.805 * 2, 0.07, 0.009]] as const) limb(g, "paint", [f.put([0, 0.1, 0.151]), f.put([Math.sin(a) * r, 0.1 + Math.cos(a) * r, 0.151])], () => w, 3, { solid: false, soup: false, tint: 0x1a1818 });
  for (const e of [-0.62, 0.62]) { b("wood", e, -0.34, 0.02, 0.56, 0.72, 0.03, 0x7a5238); for (let j = 0; j < 4; j++) { b("paint", e, -0.32 + j * 0.17, 0.045, 0.54, 0.05, 0.03, 0x4a5452); for (let i = 0; i < 6; i++) if (!l.one(e < 0 ? 5 : 2)) b("limewash", e - 0.215 + i * 0.086, -0.27 + j * 0.17, 0.04, 0.07, l(0.05, 0.08), 0.006, l.pick([0xe8dcb8, 0xe8dcb8, 0xd8b888])); } }
}
/** Red buckets for when it gets too warm. */
export const buckets = (k: Kit, at: V3, yaw: number, n = 3) => twin(k, "buckets", at, (g) => pails(g, at, yaw, n), (g) => notice(g, luck(at), turned(at, yaw).put([0, 0.62, 0]), yaw, "NOT ASHTRAYS", n * 0.38));
function pails(g: Kit, at: V3, yaw: number, n: number) {
  const { f, b } = bits(g, at, yaw), l = luck(at); b("wood", 0, 0.34, 0.02, n * 0.4, 0.09, 0.04, 0x8a5c40); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.4, t = turned(f.put([x, 0, 0.17]), yaw, l(0.02, 0.1)); spin(g, "paint", t.put, [[0.1, 0], [0.145, 0.25], [0.152, 0.255], [0.14, 0.258], [0.13, 0.2]], 12, { crease: 0.4, tint: 0xb8342a }); disc(g, "soil", t, 0.133, 0.2, 10, i === 1 ? 0x3a2c24 : 0xb09878); limb(g, "paint", [[-0.145, 0.25, 0], [-0.09, 0.36, -0.06], [0, 0.4, -0.1], [0.09, 0.36, -0.06], [0.145, 0.25, 0]].map((p) => t.put(p as V3)), () => 0.007, 3, { solid: false, soup: false, tint: 0x5a5a58 }); }
}
/** The big switch, with its pipes going up the wall. */
export const switchgear = (k: Kit, at: V3, yaw: number, up: number) => twin(k, "switch", at, (g) => switches(g, at, yaw, up), (g) => { const f = turned(at, yaw); write(g, "LEAVE IT", f.put([0, 0.3, 0.198]), f.way([1, 0, 0]), UP, 0.09, 0xf0e8d8, { middle: true }); });
function switches(g: Kit, at: V3, yaw: number, up: number) {
  const { f, b } = bits(g, at, yaw), c = 0x5a706c; b("paint", 0, 0, 0.09, 0.7, 0.9, 0.18, c); b("paint", 0, 0.03, 0.185, 0.64, 0.84, 0.02, shade(c, 1.15)); b("paint", 0.39, 0.4, 0.09, 0.05, 0.12, 0.08, 0x2c2e30); b("paint", 0.42, 0.42, 0.12, 0.03, 0.28, 0.03, 0xb8342a); for (const y of [0.12, 0.68]) b("paint", -0.33, y, 0.19, 0.03, 0.1, 0.03, 0x3a4442);
  for (const [x, t] of [[-0.18, 0xd8c040], [0.0, 0xb8342a], [0.18, 0x3a7a4a]] as const) { disc(g, "paint", turned(f.put([x, 0.66, 0]), yaw, Math.PI / 2), 0.035, 0.199, 9, t); b("limewash", x, 0.55, 0.196, 0.12, 0.04, 0.004, 0xe0d8c4); } for (const x of [-0.2, 0.02]) b("paint", x, 0.9, 0.05, 0.045, up, 0.045, 0x6a706e);
}
/** A blackboard and what's chalked on it. */
export function slate(g: Kit, at: V3, yaw: number, lines: readonly string[], w = 1.6, h = 1) {
  const { f, b } = bits(g, at, yaw), l = luck(at); b("rubber", 0, -h / 2, 0.02, w, h, 0.03, 0x50605a); for (const e of [-1, 1]) { b("wood", 0, e * (h / 2) - 0.03, 0.03, w + 0.12, 0.06, 0.05, 0x9a6a48); b("wood", e * (w / 2 + 0.03), -h / 2, 0.03, 0.06, h, 0.05, 0x9a6a48); } const step = (h - 0.16) / lines.length; lines.forEach((t, i) => write(g, t, f.put([0, h / 2 - 0.08 - step * (i + 0.5), 0.039]), f.way([1, 0, 0]), UP, Math.min(step * 0.6, (w * 1.25) / t.length), 0xe0dcd0, { middle: true, l, thick: 0.014 }));
}
/** Spanners, each in its own painted shadow. One of them is only the shadow. */
export const spanners = (k: Kit, at: V3, yaw: number) => twin(k, "spanners", at, (g) => tools(g, at, yaw));
function tools(g: Kit, at: V3, yaw: number) {
  const { f, b } = bits(g, at, yaw); b("wood", 0, -0.42, 0.015, 1.7, 0.9, 0.03, 0xc09870); for (let i = 0; i < 7; i++) { const x = -0.7 + i * 0.225, h = 0.28 + i * 0.06, w = 0.035 + i * 0.006, one = (z: number, d: number, e: number, tint: number, flat = false) => { const b = (X: number, Y: number, Z: number, W: number, H: number, D: number, t: number) => (flat ? sheet(g, "paint", [[X - W / 2, Y, Z + D], [X + W / 2, Y, Z + D], [X + W / 2, Y + H, Z + D], [X - W / 2, Y + H, Z + D]].map((p) => f.put(p as V3)), t) : block(g, "paint", ...f.put([X, Y, Z]), W, H, D, t, N, yaw)); b(x, -h / 2, z, w + e, h, d, tint); for (const q of [-1, 1]) for (const o of [-1, 1]) b(x + o * w * 0.75, q * (h / 2 + w * 0.5) - w * 0.8, z, w * 0.8 + e, w * 1.7, d, tint); }; one(0.031, 0.004, 0.02, 0x8a4a34, true); if (i !== 4) one(0.045, 0.02, 0, 0x7c8488); }
}
/** Goalposts in chalk, and the ball. */
export function goal(g: Kit, at: V3, yaw: number, w: number, h: number) {
  const { f } = bits(g, at, yaw), l = luck(at), line = (a: V2, b: V2) => { const n = 6, P = (t: number, o: number): V3 => { const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], X = b[0] === a[0]; return f.put([q[0]! + (X ? o : 0), q[1]! + (X ? 0 : o), 0.02]); }; for (let i = 0; i < n; i++) { const p = i / n + 0.01, q = (i + 1) / n - l(0, 0.03), e = l(0.026, 0.04); const s = b[0] === a[0] ? 1 : -1, c = [P(p, -e * s), P(p, e * s), P(q, e * s), P(q, -e * s)]; g.poly("limewash", c, f.way([0, 0, 1]), [[0, 0], [0.06, 0], [0.06, 0.4], [0, 0.4]], l.pick([0xe0d8cc, 0xc8b8a8, 0xd8ccbe]), false, false); } };
  line([w / 2, 0], [w / 2, h]); line([-w / 2, 0], [-w / 2, h]); line([-w / 2, h], [w / 2, h]); football(g, f.put([w * 0.72, -at[1], 0.5]), l); write(g, "9-9", f.put([-w / 2 - 0.55, h * 0.72, 0.02]), f.way([1, 0, 0]), UP, 0.3, 0xd8ccbe, { middle: true, l, thick: 0.035 });
}
