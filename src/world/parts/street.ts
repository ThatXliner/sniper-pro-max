/** What gets written on, stuck to and left on the things that stand about outdoors. Only looked at, in each thing's own coordinates. Hand these the kit that `seen` gives you. */
import type { Kit } from "../kit";
import { flat } from "../shapes";
import { lathe, lump, turned, type Luck, type Turn } from "./hand";
import { forgotten } from "./marks";
import { add, limb, noise, rgb, stick, type V3 } from "./mesh";
import { bird, bottle, cat, cone, cup, duck, glove, gull, hen, mug, posy, scrap, write } from "./odds";

const INK = 0x33291f, PAPER = 0xe8e0cc, UP: V3 = [0, 1, 0];
/** A flat patch facing the way `f` turns +z, from its lower left corner. */
const panel = (g: Kit, f: Turn, x: number, y: number, z: number, w: number, h: number, tint: number, both = false) => { const q = [f([x, y, z]), f([x + w, y, z]), f([x + w, y + h, z]), f([x, y + h, z])]; if (both) scrap(g, q, tint); else flat(g, "paint", q, tint, false); };
/** A painted board with words on it, its middle at `p` and facing +z of `yaw`. 20 to 90 triangles. */
export function notice(g: Kit, l: Luck, p: V3, yaw: number, words: string, wide: number, tint = PAPER, ink = INK) {
  const { put, way } = turned(p, yaw, 0, l(-0.07, 0.07)), high = Math.min(0.16, (wide * 0.88) / (words.length * 0.71)), h = high * 1.9; stick(g, "wood", put([-wide / 2, 0, -0.012]), put([wide / 2, 0, -0.012]), 0.016, h, 0xb8a890); panel(g, put, -wide / 2, -h / 2, 0.012, wide, h, tint); write(g, words, put([0, 0, 0.026]), way([1, 0, 0]), way(UP), high, ink, { middle: true, l });
}
/** Something small on a ledge, a barrel or a wall, once in `n`. */
export function leftOn(g: Kit, l: Luck, p: V3, n: number, wild = true) {
  if (!l.one(n)) return; const a = l(0, 6), kind = l(); if (kind < 0.24) mug(g, p, l); else if (kind < 0.46) bottle(g, p, l, l.one(4)); else if (kind < 0.62) cup(g, p, l, l.one(3)); else if (!wild || kind < 0.68) posy(g, p, l, 4); else if (kind < 0.86) bird(g, p, a, 1.5, 0x6a7078, 0x8a8f98); else if (kind < 0.94) cat(g, p, a, l); else duck(g, p, a);
}

const LADEN = ["THIS WAY UP", "THIS WAY UP", "FRAGILE", "TEA", "EGGS", "NAILS", "SPOONS", "HEAVY", "EMPTY", "1 OF 2", "3 OF 2", "NOT EGGS", "OLD PARTS", "PEARS"];
/** Stencils, a delivery note and the straw that works its way out. A brace runs from low left to high right on these two sides, so the words go over it and the note under it. 0 to 110 triangles. */
export function crateMarks(g: Kit, l: Luck, s: number) {
  const q = s / 2, side = l.one(2) ? 0 : -Math.PI / 2, { put, way } = turned([0, 0, 0], side), z = q - 0.012, d = q - 0.12, kind = l();
  if (kind < 0.45) { const t = l.pick(LADEN), wrong = l.one(14), high = Math.min(0.12 * s, (0.5 * s) / (t.length * 0.71)), w = t.length * high * 0.71, y = s * 0.8, r = way(wrong ? [-1, 0, 0] : [1, 0, 0]), up: V3 = wrong ? [0, -1, 0] : UP; write(g, t, put([-d + w / 2 + 0.01, y, z]), r, up, high, INK, { middle: true });
    if (t.length > 4) for (const x of [0.08, 0.2]) { const X = -d + x * s, a = wrong ? -1 : 1, m = s * 0.64, P = (u: number, v: number) => put([X + u * s, m + v * a * s, z]); scrap(g, [P(-0.04, 0.02), P(0.04, 0.02), P(0, 0.08)], INK); scrap(g, [P(-0.014, -0.06), P(0.014, -0.06), P(0.014, 0.02), P(-0.014, 0.02)], INK); } }
  if (kind > 0.78) { const w = 0.24 * s, x = d - w - 0.03, y = 0.2 * s; panel(g, put, x, y, z, w, w * 0.7, PAPER); for (let i = 0; i < 3; i++) panel(g, put, x + 0.02, y + w * (0.14 + i * 0.17), z + 0.012, w * l(0.4, 0.8), 0.01, 0x5a5248); }
  if (l.one(5)) for (let i = 0; i < 4; i++) { const x = l(-d, d) * 0.8, y = s - 0.11; scrap(g, [put([x, y, q - 0.02]), put([x + 0.012, y, q - 0.02]), put([x + l(-0.05, 0.05), y - l(0.03, 0.12), q + 0.05])], 0xd8b868); }
}
const BOXES = ["BOOKS", "MORE BOOKS", "MISC", "KITCHEN", "XMAS", "CABLES", "LIDS", "HIS", "SPARE BOX", "BOXES"];
/** On a loaded pallet, `y` its top board. 0 to 70 triangles. */
export function palletMarks(g: Kit, l: Luck, y: number, load?: "sacks" | "boxes" | "bricks") {
  if (load === "boxes") for (const e of [1, -1]) for (const x of [-0.29, 0.29]) if (l.one(3)) { const t = l.pick(BOXES); write(g, t, [x, y + 0.21, e * 0.487], [e, 0, 0], UP, Math.min(0.1, 0.42 / (t.length * 0.71)), INK, { middle: true, l }); }
  if (load === "bricks") leftOn(g, l, [l(-0.35, 0.35), y + 0.75, l(-0.25, 0.25)], 4); if (!load && l.one(9)) leftOn(g, l, [l(-0.35, 0.35), y, l(-0.3, 0.3)], 1);
  if (load === "sacks" && l.one(6)) { const e = l.pick([-1, 1]); lathe(g, "clay", [e * 0.63, 0, l(-0.2, 0.2)], [[0.17, 0], [0.1, 0.045], [0, 0.075]], { seg: 8, tint: 0xe4d8b4 }); scrap(g, [[e * 0.585, y + 0.1, -0.03], [e * 0.585, y + 0.1, 0.03], [e * 0.63, 0.05, 0.05], [e * 0.63, 0.05, -0.05]], 0xe4d8b4); }
}
const SHOUTS = ["KEEP LEFT", "KEEP RIGHT", "SORRY", "WHY", "HI MUM", "MIND YOUR TOES", "☺", "NOT HERE"], SHUT = ["SHUT", "GO AROUND", "BACK AT 2", "NO", "ALSO NO", "MAYBE LATER"];
/** On a 2 m barrier. 0 to 90 triangles. */
export function barrierMarks(g: Kit, l: Luck, kind: "concrete" | "plastic" | "striped", L: number) {
  if (kind === "striped") { if (l.one(3)) notice(g, l, [0.048, 0.7, l(-0.2, 0.2)], Math.PI / 2, l.pick(SHUT), Math.min(0.8, L * 0.45)); if (l.one(3)) { const z = l.pick([-1, 1]) * (L / 2 - 0.1); lathe(g, "paint", [0, 1.02, z], [[0.03, 0], [0.03, 0.04], [0.07, 0.05], [0.07, 0.13], [0, 0.17]], { seg: 7, tint: (_, j) => (j > 1 ? [0.85, 0.32, 0.02] : [0.05, 0.05, 0.05]) }); } return; }
  const e = l.pick([-1, 1]), text = l.one(3) ? l.pick(SHOUTS) : l.one(2) ? `0${Math.floor(l(1, 9))}` : ""; if (text && kind === "concrete") write(g, text, [e * 0.139, 0.6, l(-0.1, 0.1) * L], [0, 0, -e], [-e * 0.1, 0.995, 0], Math.min(0.24, (L * 0.8) / (text.length * 0.71)), l.pick([0x3a3632, 0x9a3a30, 0x2f5a7a]), { middle: true, l });
  const top = l() * 60; if (top < 3) cone(g, [0, 0.852, l(-0.3, 0.3) * L], l(0, 6), { s: 0.8 }); else if (top < 11) leftOn(g, l, [0, 0.855, l(-0.3, 0.3) * L], 1);
}
/** What sits along a wire from `at(0)` to `at(1)`, and one pair of shoes in eight. */
export function onWire(g: Kit, l: Luck, at: (t: number) => V3) {
  if (l.one(8)) { const p = at(l(0.35, 0.65)); for (const e of [-1, 1]) { const q = add(p, [e * 0.05, -0.42 - (e > 0 ? 0.09 : 0), e * 0.03]); stick(g, "cloth", p, q, 0.008, 0.008, 0xd8d4c8); lump(g, "cloth", add(q, [0, -0.02, 0.03]), [0.045, 0.05, 0.13], (_, j) => (j ? rgb(0xa83028) : rgb(0xe8e4d8)), { seg: 6, rows: 2, whole: true, yaw: e * 0.6, pitch: 0.7 }); } return; }
  if (!l.one(2)) return; const n = Math.floor(l(1, 7)), t0 = l(0.2, 0.6), alone = n > 3 && l.one(2); for (let i = 0; i < n; i++) { const t = t0 + (alone && i === n - 1 ? 0.2 : i * l(0.012, 0.02)), a = at(t), b = at(t + 0.01), face = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2 + (l.one(5) ? Math.PI : 0); bird(g, a, face, 1.4, 0x2e2e34, 0x3a3a40); }
}
/** Brass, paint and lost property on a bench. 0 to 90 triangles. */
export function benchMarks(g: Kit, l: Luck) {
  const kind = l() * 20, f = turned([0, 0.805, -0.278], 0, -0.11).put; if (kind < 4) { const t = l.pick(["PLEASE SIT", "DAD SAT HERE", "MY SPOT", "GOOD VIEW ONCE", "FOR A WHILE"]); panel(g, f, -0.17, -0.035, 0, 0.34, 0.07, 0xc8a048); write(g, t, f([0, 0, 0.013]), [1, 0, 0], UP, 0.27 / (t.length * 0.71), 0x3a2c14, { middle: true }); } else if (kind < 5) { panel(g, f, -0.2, -0.1, 0.004, 0.4, 0.16, PAPER); write(g, "WET PAINT", f([0, -0.02, 0.017]), [1, 0, 0], UP, 0.055, 0xa82a20, { middle: true, l }); }
  const p: V3 = [l(-0.6, 0.6), 0.464, 0]; if (l.one(4)) forgotten(g, p, l); else if (l.one(16)) cat(g, p, l(0, 6), l); else if (l.one(12)) gull(g, [l(-0.6, 0.6), 0.872, -0.31], l(0, 6));
}
/** Patches, boots at the door, and something drying. The roof of a tent runs from `lo` to `hi` on its +x side, seen square on. */
export function campMarks(g: Kit, l: Luck, kind: "ridge" | "army", W: number, L: number, H: number, E: number, tint: number) {
  const roof = (e: number, t: number, z: number, o = 0.03): V3 => [e * (W * (1.04 - 0.54 * t) + o), E - 0.05 + ((H + E) / 2 - E) * t + o, z]; for (let i = 0, n = Math.floor(l(0, 3)); i < n; i++) { const e = l.pick([-1, 1]), t = l(0.25, 0.6), z = l(-0.7, 0.5) * L, w = l(0.12, 0.24), d = 0.2 / W + 0.08, q = [roof(e, t, z), roof(e, t, z + w), roof(e, t + d, z + w * 0.9), roof(e, t + d, z + 0.02)]; scrap(g, q, l.pick([0xb86a4a, 0x5a7a9a, 0xc8b070, tint])); }
  if (l.one(2)) for (const e of [-1, 1]) { const x = (kind === "army" ? 1.25 : 0.5) + e * 0.07, z = L + 0.55; lathe(g, "cloth", [x, 0, z], [[0.05, 0], [0.052, 0.12], [0.06, 0.25], [0.045, 0.24], [0, 0.1]], { seg: 6, yaw: e, pitch: e > 0 && l.one(3) ? 1.45 : 0, tint: 0x4a3626 }); lump(g, "cloth", [x, 0.03, z + 0.08], [0.045, 0.05, 0.1], () => rgb(0x4a3626), { seg: 6, rows: 2 }); }
  if (l.one(3)) { const e = l.pick([-1, 1]), a: V3 = [e * W, E + 0.05, L], b: V3 = [e * (W + 0.9), 0, L * 1.12]; for (const t of [0.18, 0.34]) { const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] * (1 - t), a[2] + (b[2] - a[2]) * t]; if (p[1] < 0.35) continue; scrap(g, [p, add(p, [e * 0.09, -0.08, 0.01]), add(p, [e * 0.09, -0.3, 0]), add(p, [0, -0.24, 0])], l.pick([0xc83a2e, 0xe8e4d8, 0x3a5a7a])); } }
  if (kind === "army" && l.one(2)) notice(g, l, [1.72, 1.45, L + 0.09], 0, l.pick(["MESS", "STORES", "NO SALUTING", "SICK BAY", "LOST PROPERTY", "QUIET"]), 0.72); else if (l.one(3)) mug(g, [-0.55, 0, L + 0.6], l);
}
const LAST = ["RIP", "GONE", "BACK SOON", "TOLD YOU", "AT LAST", "NOT NOW", "MUM", "UNCLE TED", "WELL", "GOOD DOG"];
/** Carving and flowers for a grave. The ground is at 0.12 and it faces +z. 0 to 120 triangles. */
export function graveMarks(g: Kit, l: Luck, kind: "round" | "cross" | "slab" | "obelisk") {
  const t = l.pick(LAST), year = String(Math.floor(l(1790, 1968))); if (kind === "round") { write(g, t, [0, 0.72, 0.088], [1, 0, 0], UP, Math.min(0.1, 0.42 / (t.length * 0.71)), 0x4a4a46, { middle: true }); write(g, year, [0, 0.55, 0.088], [1, 0, 0], UP, 0.065, 0x4a4a46, { middle: true }); }
  if (kind === "slab") write(g, t, [0, 0.914, -0.35], [1, 0, 0], [0, 0, -1], Math.min(0.17, 0.85 / (t.length * 0.71)), 0x55554f, { middle: true }); if (kind === "obelisk") write(g, year, [0, 0.25, 0.414], [1, 0, 0], UP, 0.14, 0x4a4a46, { middle: true });
  if (l.one(4)) posy(g, [l(-0.12, 0.12), 0.12, kind === "slab" ? 1.15 : kind === "obelisk" ? 0.5 : 0.34], l, l.one(4) ? 1 : 6); else if (l.one(20)) (kind === "slab" ? cat : hen)(g, kind === "slab" ? [0, 0.9, 0.5] : [0.3, 0.12, 0.45], l(0, 6), l);
}
/** Supper, more or less, by a fire at `p`. */
export function supper(g: Kit, l: Luck, p: V3) {
  const a = l(0, 6), at = (b: number, r: number, y = 0): V3 => add(p, [Math.cos(b) * r, y, Math.sin(b) * r]); if (l.one(2)) { const tip = at(a + 0.2, 0.12, 0.52), butt = at(a, 1.05, 0.03); stick(g, "bark", butt, tip, 0.016, 0.016, 0x8a6a48); for (const [t, hex] of [[0.94, 0xf4ece0], [1.0, l.one(2) ? 0x1c1614 : 0xd8b888]] as const) lump(g, "paint", [butt[0] + (tip[0] - butt[0]) * t, butt[1] + (tip[1] - butt[1]) * t, butt[2] + (tip[2] - butt[2]) * t], [0.032, 0.03, 0.032], () => rgb(hex), { seg: 6, rows: 2, whole: true }); }
  if (l.one(2)) mug(g, at(a + 1.3, 0.85), l); if (l.one(3)) { const q = at(a + 2.4, 0.9); lathe(g, "paint", q, [[0.11, 0], [0.13, 0.05], [0.118, 0.05], [0, 0.018]], { seg: 9, tint: 0x2a2a2c }); stick(g, "paint", add(q, [0.12, 0.05, 0]), add(q, [0.34, 0.09, 0]), 0.024, 0.012, 0x2a2a2c); for (let i = 0; i < 3; i++) lump(g, "paint", add(q, [-0.04 + i * 0.04, 0.03, -0.02 + (i % 2) * 0.03]), [0.013, 0.014, 0.05], () => rgb(0x8a3a24), { seg: 5, rows: 2, yaw: 0.3 }); }
}
/** On a jetty `w` wide and `L` long whose deck climbs `dy`: gulls on the piles, a bucket and somebody's rod. */
export function jettyMarks(g: Kit, l: Luck, w: number, L: number, dy: number, rail: boolean) {
  const n = Math.ceil(L / 2.6), y = (z: number) => (dy * z) / L; for (const e of [-1, 1]) for (let i = 0; i <= n; i++) if (l.one(7)) gull(g, [e * (w / 2 - 0.02), y((L * i) / n) + (rail ? 1 : 0.25), (L * i) / n], l(0, 6)); else if (l.one(9)) for (let j = 0; j < 3; j++) lathe(g, "cloth", [e * (w / 2 - 0.02), y((L * i) / n) + 0.02 + j * 0.05, (L * i) / n], [[0.098, 0], [0.125, 0.022], [0.098, 0.046]], { seg: 8, tint: 0xc8b890 });
  const z = L * l(0.6, 0.85), x = l.pick([-1, 1]) * w * 0.28; lathe(g, "zinc", [x, y(z), z], [[0.1, 0], [0.14, 0.26], [0.13, 0.26], [0, 0.17]], { seg: 9, tint: (_, j) => (j === 3 ? [0.08, 0.14, 0.16] : rgb(0xa8b0b4)) }); if (l.one(2)) { scrap(g, [[x - 0.02, y(z) + 0.17, z], [x + 0.03, y(z) + 0.17, z], [x + 0.07, y(z) + 0.36, z + 0.01], [x + 0.01, y(z) + 0.36, z]], 0x9ab0b8); scrap(g, [[x + 0.04, y(z) + 0.36, z], [x + 0.0, y(z) + 0.43, z], [x + 0.1, y(z) + 0.42, z]], 0x8aa0a8); }
}
/** Tied to something: a balloon that didn't get away. */
export function balloon(g: Kit, l: Luck, p: V3) { const q = add(p, [l(-0.15, 0.15), l(0.9, 1.2), l(-0.15, 0.15)]), hex = l.pick([0xd83a30, 0xf0c030, 0x3a7ac0]); limb(g, "cloth", [p, add(p, [0.03, 0.4, 0.02]), q], () => 0.004, 3, { solid: false, soup: false, tint: 0xf0ece0 }); lathe(g, "paint", q, [[0.012, 0], [0.1, 0.12], [0.13, 0.24], [0.09, 0.35], [0, 0.39]], { seg: 9, tint: hex }); }
/** Damp and lichen in blotches, as a wash for `stain`. */
export const blotched = (l: Luck, by = 0.3, size = 1) => { const s = l(0, 90); return (p: V3): number => 1 - by * 0.5 + by * noise(p[0] / size + s, p[2] / size + p[1] / size); };
const WARN = ["KEEP OUT", "PLEASE KEEP OUT", "NICE TRY", "MIND THE DOG", "MIND THE HEN", "NO BALL GAMES", "WET PAINT", "NO ENTRY", "PRIVATE ISH"];
/** On a stretch of fence, `h` high, whose good side faces +x and lies `out` from its middle. */
export function fenceMarks(g: Kit, l: Luck, kind: "rail" | "picket" | "board" | "wire" | "iron", h: number, L: number, out: number) {
  if (kind !== "wire" && kind !== "rail" && L > 1.4 && l.one(kind === "board" ? 9 : 14)) notice(g, l, [out + 0.03, h * (kind === "board" ? 0.72 : 0.62), 0], Math.PI / 2, l.pick(WARN), Math.min(0.75, L * 0.4));
  if (kind === "wire") for (let i = 0, n = Math.floor(l(0, 4)); i < n; i++) { const z = l(-0.4, 0.4) * L, y = l.pick([0.7, 1.05]) * (h / 1.2) - 0.012; scrap(g, [[0, y + 0.03, z], [0.02, y - l(0.05, 0.1), z + 0.03], [-0.015, y - 0.03, z + 0.08]], 0xe8e2d4); }
  if (l.one(kind === "wire" ? 8 : 22)) { const p: V3 = [0, h + (kind === "board" ? 0 : 0.1), -L / 2]; if (kind === "iron") return; if (l.one(2)) glove(g, p, l); else bird(g, p, l(0, 6), 1.2, 0x4a4038, 0xb0603a); }
}
