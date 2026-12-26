/** What use and weather leave on ways up, on steel, on stone and on trees. Only looked at. Hand these the kit that `seen` gives you. */
import type { Kit } from "../kit";
import { flat } from "../shapes";
import { lathe, lump, turned, type Luck } from "./hand";
import { add, limb, noise, rgb, stick, type V3 } from "./mesh";
import { bird, blade, bottle, duck, football, glove, gull, scrap, star, write } from "./odds";
import { notice } from "./street";

const UP: V3 = [0, 1, 0], TAU = Math.PI * 2;
/** Rust where the paint has let go, as a wash for `stain`. */
export const rusty = (l: Luck, much = 0.8) => { const s = l(0, 90), f = l(0.86, 1.08); return (p: V3): V3 => { const t = Math.max(0, noise(p[0] * 0.9 + s, p[2] * 0.9 + p[1] * 0.7) - 0.52) * 2 * much; return [f * (1 + 0.15 * t), f * (1 - 0.45 * t), f * (1 - 0.7 * t)]; }; };
/** Two or three straws and an egg or so. 50 triangles. */
export function nest(g: Kit, l: Luck, p: V3, s = 1) { lathe(g, "thatch", p, [[0.09 * s, 0], [0.16 * s, 0.07 * s], [0.12 * s, 0.09 * s], [0, 0.03 * s]], { seg: 8, tint: 0x8a7458 }); for (let i = 0, n = Math.floor(l(0, 4)); i < n; i++) lump(g, "paint", add(p, [Math.cos(i * 2.1) * 0.045 * s, 0.055 * s, Math.sin(i * 2.1) * 0.045 * s]), [0.022 * s, 0.03 * s, 0.022 * s], () => rgb(0xb8d4d0), { seg: 5, rows: 2 }); }
/** Words round something round: each letter turned to lie against it. */
export function around(g: Kit, l: Luck, text: string, c: V3, r: number, turn: number, high: number, tint: number) { const step = (high * 0.71) / r; [...text].forEach((ch, i) => { const a = turn + (g.mirrored ? -1 : 1) * (i - (text.length - 1) / 2) * step; write(g, ch, [c[0] + Math.sin(a) * r, c[1], c[2] + Math.cos(a) * r], [Math.cos(a), 0, -Math.sin(a)], UP, high * l(0.95, 1.05), tint, { middle: true }); }); }
/** On a handrail between two posts: a lock nobody has the key to, a rag, a glove or a bird. `at(t, up)` is a spot along it. */
export function railMarks(g: Kit, l: Luck, at: (t: number, up: number) => V3, kind: "iron" | "wood" | "rope" | "bars", high: number) {
  const n = l() * 100; if (n < 5) glove(g, at(0, high + (kind === "wood" ? 0.02 : 0)), l); else if (n < 9) bird(g, at(l(0.2, 0.8), high + 0.022), l(0, TAU), 1.2, 0x4a4038, 0xa89880);
  else if (n < 15 && kind !== "wood") { const t = l(0.15, 0.85), m = l.one(4) ? 5 : 1; for (let i = 0; i < m; i++) { const p = at(t + i * 0.03, high * (kind === "rope" ? 0.9 : 0.94) - 0.03), hex = l.pick([0xc8a040, 0xa8acb0, 0xc83a3a]); lathe(g, "paint", add(p, [0, -0.09, 0]), [[0.036, 0], [0.036, 0.055], [0, 0.06]], { seg: 4, yaw: l(0, 1), tint: hex }); for (const e of [-1, 1]) stick(g, "zinc", add(p, [e * 0.02, -0.035, 0]), add(p, [e * 0.02, 0.05, 0]), 0.008, 0.008, 0xb8bcc0); } }
  else if (n < 20) { const p = at(l(0.1, 0.9), high - 0.03), hex = l.pick([0xc83a2e, 0xe8e0d0, 0x3a6a8a, 0xd8a83a]); for (const e of [-1, 1]) scrap(g, [add(p, [e * 0.04, 0.02, e * 0.04]), add(p, [e * 0.05, -l(0.12, 0.3), e * 0.06]), add(p, [-e * 0.03, -0.1, e * 0.05])], hex); }
}
const ECHOES = ["THIS WAY", "NOT THAT WAY", "ECHO", "RATS 4 CATS 2", "OUT", "NEARLY", "HELLO", "I WAS LOST"];
/** On a tunnel wall at -`side`, in a bay round `z`, and what runs along the foot of it. */
export function tunnelMarks(g: Kit, l: Luck, side: number, z: number, timber: boolean) {
  if (!timber) { const t = l.pick(ECHOES); write(g, t, [-side + 0.016, 1.25, z], [0, 0, -1], UP, Math.min(0.24, 2.4 / (t.length * 0.71)), l.pick([0xe8e0cc, 0x9a3a30, 0x2a2622]), { middle: true, l }); } else mushrooms(g, l, [-side + 0.2, 0, z], 4);
  const p: V3 = [side - 0.24, 0, z + 0.7], c = rgb(0x4a3f38); lump(g, "cloth", add(p, [0, 0.035, 0]), [0.04, 0.045, 0.09], () => c, { seg: 7, rows: 2 }); lathe(g, "cloth", add(p, [0, 0.045, 0.07]), [[0.03, 0], [0.008, 0.075]], { seg: 5, pitch: Math.PI / 2, tint: 0x4a3f38 }); limb(g, "cloth", [add(p, [0, 0.02, -0.08]), add(p, [0.03, 0.012, -0.17]), add(p, [-0.01, 0.012, -0.27])], (t) => 0.007 * (1 - t * 0.6), 3, { solid: false, soup: false, tint: 0x9a7a70 });
}
/** A few caps in a huddle, one in six lots the sort you leave alone. 27 triangles each. */
export function mushrooms(g: Kit, l: Luck, p: V3, n: number) { const red = l.one(6); for (let i = 0; i < n; i++) { const a = i * 2.4 + l(0, 1), q = 0.05 + i * 0.03, h = l(0.05, 0.11), r = h * l(0.5, 0.8); lathe(g, "paint", add(p, [Math.cos(a) * q, 0, Math.sin(a) * q]), [[r * 0.28, -0.03], [r * 0.24, h * 0.75], [r, h * 0.72], [r * 0.7, h * 1.05], [0, h * 1.2]], { seg: 6, tint: (_, j) => (j < 2 ? [0.7, 0.64, 0.5] : rgb(red ? 0xb82a1e : 0xb08a5c)) }); } }
/** A taped joint, or a valve with its wheel, on a pipe of radius `r` that runs through `p` toward `d`. 30 to 80 triangles. */
export function pipeMarks(g: Kit, l: Luck, p: V3, d: V3, r: number) {
  const end = (t: number) => add(p, d, t); if (l.one(2)) { for (let i = 0; i < 3; i++) limb(g, "cloth", [end(i * 0.07 - 0.11), end(i * 0.07 - 0.03)], () => r * (1.1 + (i % 2) * 0.05), 8, { solid: false, soup: false, crease: 0, tint: l.pick([0xb8bcc0, 0xb8bcc0, 0xd8a83a]) }); return; }
  if (Math.abs(d[1]) > 0.3) return; const y = r + 0.16, R = Math.max(0.1, r * 0.9), c = add(p, [0, y, 0]); stick(g, "paint", add(p, [0, r * 0.8, 0]), add(c, [0.001, 0, 0]), 0.03, 0.03, 0x5a5e62); limb(g, "paint", Array.from({ length: 11 }, (_, i): V3 => add(c, [Math.cos((i / 10) * TAU) * R, 0, Math.sin((i / 10) * TAU) * R])), () => 0.014, 4, { solid: false, soup: false, crease: 0, tint: 0xb8342a }); for (const a of [0, 1.05, 2.09]) stick(g, "paint", add(c, [Math.cos(a) * R, 0.006, Math.sin(a) * R]), add(c, [-Math.cos(a) * R, 0.006, -Math.sin(a) * R]), 0.018, 0.012, 0xb8342a);
}
/** Tufts that found a crack. */
export function weeds(g: Kit, l: Luck, p: V3, n = 4, tint = 0x7a9040) { for (let i = 0; i < n; i++) blade(g, add(p, [l(-0.08, 0.08), -0.02, l(-0.08, 0.08)]), l(0, TAU), l(0.1, 0.26), 0.08, 0.01, tint); if (l.one(3)) star(g, add(p, [0, 0.16, 0]), 5, 0.035, 0.01, 0.012, l.pick([0xf0c830, 0xf0ece0, 0xb86ac0])); }
/** Bottles somebody lined up to throw stones at, along `d`. One is down. */
export function shy(g: Kit, l: Luck, p: V3, d: V3) { const n = 5, hit = Math.floor(l(0, 7)); for (let i = 0; i < n; i++) if (i !== hit - 1) bottle(g, add(p, d, i * 0.19 + l(-0.02, 0.02)), l, i === hit); }
const LOVE = ["A + B", "J + M", "T + T", "ME + ?", "BOB", "BOB + BOB"];
/** On and under a tree: `r` is the trunk at chest height and `c` its middle there. 0 to 90 triangles. */
export function treeMarks(g: Kit, l: Luck, p: V3, c: V3, r: number, h: number) {
  const n = l() * 100, a = l(0, TAU), { put, way } = turned(c, a), z = r + 0.03; if (n < 6) { write(g, l.pick(LOVE), put([0, 0, z]), way([1, 0, 0]), UP, 0.09, 0xd8c098, { middle: true, l }); }
  else if (n < 12) { const q = put([0, 0.7, z + 0.07]); g.box("wood", q[0], q[1], q[2], 0.17, 0.24, 0.16, { yaw: a, bevel: 0, tint: l.pick([0xc8a880, 0x7aa0b0, 0xb85a48]) }); flat(g, "paint", [[-0.13, 0.96, z + 0.2], [0.13, 0.96, z + 0.2], [0.13, 1.01, z - 0.04], [-0.13, 1.01, z - 0.04]].map((v) => put(v as V3)), 0x4a3a30, false); lathe(g, "paint", put([0, 0.85, z + 0.155]), [[0.026, 0], [0, 0.002]], { seg: 7, yaw: a, pitch: Math.PI / 2, tint: 0x0c0a08 }); }
  else if (n < 26) mushrooms(g, l, [p[0] + Math.cos(a) * r * 2, p[1], p[2] + Math.sin(a) * r * 2], 5); else if (n < 28) football(g, [p[0] + Math.cos(a) * (r + 0.4), p[1], p[2] + Math.sin(a) * (r + 0.4)], l);
  else if (n < 30.5 && h > 6) { const q = add(p, [Math.cos(a) * h * 0.24, h * 0.58, Math.sin(a) * h * 0.24]), hex = l.pick([0xd83a30, 0x3a7ac0, 0xf0b830]); const k = turned(q, a, 0.5, 0.6).put; scrap(g, [k([0, -0.55, 0]), k([0.32, 0.1, 0]), k([0, 0.4, 0]), k([-0.32, 0.1, 0])], hex); let t = k([0, -0.55, 0]); for (let i = 0; i < 5; i++) { const u = add(t, [l(-0.1, 0.1), -0.22, l(-0.1, 0.1)]); scrap(g, [t, add(u, [0.05, 0.06, 0]), add(u, [-0.04, 0, 0.02])], i % 2 ? 0xf0ece0 : hex); t = u; } }
}
/** Berries, blossom or somebody's ball in something leafy, `r` across and `h` high. */
export function leafMarks(g: Kit, l: Luck, p: V3, r: number, h: number) { const n = l() * 60; if (n < 6) { const hex = l.pick([0xc82a24, 0xf0ece0, 0xe87a9a, 0x5a3a7a]); for (let i = 0; i < 7; i++) { const a = l(0, TAU), u = l(0.35, 0.9), q = Math.sqrt(1 - u * u) * r * 0.85; star(g, add(p, [Math.cos(a) * q, h * u, Math.sin(a) * q]), 3, 0.035, 0.012, 0.025, hex, a); } } else if (n < 7) football(g, add(p, [r * 0.7, 0, 0.1]), l); else if (n < 8.5) nest(g, l, add(p, [0, h * 0.92, 0])); }
/** A frog, on a pad, minding its own business. 40 triangles. */
export function frog(g: Kit, l: Luck, p: V3) { const a = l(0, TAU), f = turned(p, a).put, c = rgb(0x5a8a34); lump(g, "paint", f([0, 0.025, 0]), [0.035, 0.035, 0.05], (_, j) => (j ? c : [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]), { seg: 7, rows: 2, yaw: a }); for (const e of [-1, 1]) lathe(g, "paint", f([e * 0.018, 0.05, 0.026]), [[0.01, 0], [0.009, 0.012], [0, 0.016]], { seg: 5, tint: (_, j) => (j ? [0.02, 0.02, 0.02] : c) }); }
const TANKS = ["WATER", "NOT WATER", "RAIN", "SOUP", "TANK 2", "TANK 4", "FULL", "EMPTY", "ASK DAVE"], SILOS = ["GRAIN", "CORN", "MORE CORN", "SILO", "OTHER SILO", "OATS"];
export const tankName = (l: Luck) => l.pick(TANKS), siloName = (l: Luck) => l.pick(SILOS);
/** Something on a conveyor that oughtn't to be. */
export function passenger(g: Kit, l: Luck, p: V3) { const n = l(); if (n < 0.45) duck(g, p, l(0, TAU), 1.8); else if (n < 0.75) football(g, p, l); else lathe(g, "cloth", p, [[0.17, 0], [0.1, 0.02], [0.095, 0.11], [0, 0.12]], { seg: 9, tint: 0x3a322c }); }
export { gull, notice };
