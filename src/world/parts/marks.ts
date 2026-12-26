/** What driving, parking and neglect leave on a vehicle, and what people leave in it. Only looked at, all in the vehicle's own coordinates. Hand these the kit that `seen` gives you. */
import type { Kit } from "../kit";
import { flat } from "../shapes";
import type { SurfaceId } from "../surfaces";
import { blend, lathe, near, turned, type Luck } from "./hand";
import { mix, rgb, type V3 } from "./mesh";
import { bird, bottle, cat, cup, glove, gull, hen, scrap, write } from "./odds";

/** Upright, facing a side of the thing: `x` out, middle at `z`, and the way the words run. */
const sideways = (x: number): { right: V3; n: number } => ({ right: [0, 0, x > 0 ? -1 : 1], n: Math.sign(x) });
const UP: V3 = [0, 1, 0];
/** Words on the side at `x`, their middle at `y` and `z`. They read forwards from either side. */
export const label = (g: Kit, text: string, x: number, y: number, z: number, high: number, tint: number, l?: Luck, thick?: number) => write(g, text, [x, y, z], sideways(x).right, UP, high, tint, { middle: true, l, thick });
/** The same on the front, or on the back with `way` -1. */
export const sign = (g: Kit, text: string, x: number, y: number, z: number, way: 1 | -1, high: number, tint: number, l?: Luck) => write(g, text, [x, y, z], [way, 0, 0], UP, high, tint, { middle: true, l });
const patch = (g: Kit, s: SurfaceId, x: number, z0: number, z1: number, y0: number, y1: number, tint: number, lean = 0) => flat(g, s, x > 0 ? [[x, y0, z1], [x, y0, z0], [x - lean, y1, z0], [x - lean, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x + lean, y1, z1], [x + lean, y1, z0]], tint, false);

/** Paint for a hull made of hoops: dust thrown up from the road along the lower half, and never quite the shade it left the factory in. No triangles. */
export function coat(l: Luck, tint: number, corners = 16): (i: number, j: number) => V3 {
  const base = rgb(near(l, tint, 0.05)), dirt = l.one(4) ? l(0.6, 0.85) : l(0.15, 0.5), mud = rgb(l.pick([0x8a7a62, 0x7a6248, 0x9a9080])), s = l(0, 9); return (i, j) => { const t = i >= corners / 2 ? dirt * (0.75 + 0.35 * Math.sin(j * 1.9 + s)) : dirt * 0.12 * (1 + Math.sin(j * 2.7 + s + i)); return [mix(base[0], mud[0], t), mix(base[1], mud[1], t), mix(base[2], mud[2], t)]; };
}
const LETTERS = "ABCDEFGHKLMNPRSTUVWXY", DAFT = ["B4 TEA", "OOPS 1", "2 SLOW", "HONK 2", "W4SH ME", "NOT 4 U"];
/** A number plate's worth of letters. One in twenty five was paid for. */
export const plate = (l: Luck) => { const L = () => LETTERS[Math.floor(l(0, LETTERS.length))]!, D = () => "0123456789"[Math.floor(l(0, 10))]!; return l.one(25) ? l.pick(DAFT) : `${L()}${L()}${D()}${D()} ${L()}${L()}`; };

export interface CarShape { L: number; rear: number; tint: number; s: SurfaceId; paints: readonly number[]; pickup: boolean }
/** A car that belongs to somebody. 100 to 200 triangles, half of them the number plates. */
export function carMarks(g: Kit, l: Luck, c: CarShape) {
  const text = plate(l), { L } = c; if (!l.one(12)) sign(g, text, 0, 0.37, L + 0.059, 1, 0.072, 0x1a1a1c); sign(g, text, 0, 0.41, -L - 0.059, -1, 0.072, 0x1a1a1c);
  if (l.one(4)) { const e = l.pick([-1, 1]), hex = l.one(2) ? l.pick([0x8a8c8a, 0x6a4038, 0x9a9688]) : l.pick(c.paints); patch(g, c.s, e * 0.8985, -0.285, 0.705, 0.34, 0.765, near(l, hex, 0.08)); }
  if (l.one(3)) { const e = l.pick([-1, 1]), z = l(-0.7, 0.3), y = l(0.45, 0.7); for (let i = 0; i < 2; i++) scrap(g, [[e * 0.905, y + i * 0.045, z], [e * 0.905, y + 0.012 + i * 0.045, z], [e * 0.905, y + 0.03 + i * 0.04, z + 0.42 - i * 0.1]], 0xb8b4ac); }
  // on the windscreen, which leans from the bonnet up to the roof
  const glass = (u: number, t: number, o = 0.016): V3 => [u * mix(0.84, 0.7, t), mix(0.95, 1.45, t) + o * 0.86, mix(1.12, 0.28, t) + o * 0.51]; for (const u of [-0.62, 0.08]) scrap(g, [glass(u, 0.06, 0.03), glass(u + 0.02, 0.03, 0.03), glass(u + 0.52, 0.2, 0.03), glass(u + 0.51, 0.23, 0.03)], 0x18191a); const kind = l() * 24;
  if (kind < 3) { const u = l(-0.5, 0.2), hex = l.one(3) ? 0xf0ece0 : 0xe8c42a; for (let i = 0, n = l.one(5) ? 3 : 1; i < n; i++) { const a = u + i * 0.07, b = 0.12 + i * 0.05; scrap(g, [glass(a, b, 0.044 + i * 0.012), glass(a + 0.17, b + 0.02, 0.044 + i * 0.012), glass(a + 0.16, b + 0.2, 0.044 + i * 0.012), glass(a - 0.01, b + 0.18, 0.044 + i * 0.012)], hex); } }
  else if (kind < 6) { const hex = l.pick([0xc8ccd0, 0xc8ccd0, 0xd8b888, 0x8ab0b8]); for (let i = 0; i < 6; i++) { const a = -0.86 + i * 0.287; scrap(g, [glass(a, 0.05), glass(a + 0.287, 0.05), glass(a + 0.287, 0.86), glass(a, 0.86)], i % 2 ? hex : blend(hex, 0, 0.2)); } }
  else if (kind < 7) { scrap(g, [glass(0.35, 0.55), glass(0.8, 0.55), glass(0.8, 0.86), glass(0.35, 0.86)], 0xf0ece0); write(g, l.pick(["50", "300", "OFFERS", "FREE"]), glass(0.575, 0.705, 0.03), [1, 0, 0], [0, 0.51, -0.86], 0.085, 0xa82a20, { middle: true, l }); }
  // on top of it
  if (l.one(2)) lathe(g, "rubber", [0.7, 0.93, 0.92], [[0.006, 0], [0.004, l(0.4, 0.75)]], { seg: 3, pitch: -0.3, tint: 0x2a2a2a }); if (l.one(4)) for (let i = 0; i < 3; i++) { const x = l(-0.45, 0.45), z = l(-0.55, 0), r = l(0.015, 0.035); scrap(g, [[x - r, 1.499, z], [x, 1.499, z - r * 1.4], [x + r, 1.499, z], [x, 1.499, z + r]], 0xe8e6dc); }
  const top = l() * 60; if (top < 4) cup(g, [l.pick([-0.5, 0.5]), 1.475, -0.1], l); else if (top < 7) cat(g, [l(-0.3, 0.3), 0.945, 1.3], l(0, 6), l); else if (top < 10) bird(g, [l(-0.4, 0.4), 1.48, -0.3], l(0, 6), 1.5, 0x6a7078, 0x8a8f98); else if (top < 11) glove(g, [0.62, 1.52, 0], l);
  if (l.one(14)) { flat(g, "paint", [[0.56, 0.5, -L - 0.02], [0.4, 0.5, -L - 0.02], [0.4, 0.66, -L - 0.02], [0.56, 0.66, -L - 0.02]], 0xf4f4f0, false); sign(g, "L", 0.48, 0.58, -L - 0.034, -1, 0.12, 0xc02a20); }
}
const TRADES = ["BREAD", "FISH", "PIANO MOVERS", "24 HOUR CAKE", "MOSTLY EGGS", "HONEST PIPES", "ODD SOCKS LTD", "GLASS (CAREFUL)", "TWO MEN + VAN", "HATS", "SOUP", "CHEESE AT SPEED"], FIRMS = ["NORTH + SON", "NORTH + SONS", "SLOW FREIGHT", "HEAVY THINGS", "FRESH FISH", "FRAGILE", "DAVE", "EMPTY", "THE OTHER WAY UP", "COLD PEAS", "PROBABLY FURNITURE"];
/** A van's name, its plate, and what somebody wrote in the dirt on the back. 60 to 200 triangles. */
export function vanMarks(g: Kit, l: Luck, c: { tint: number; camper: boolean; s: SurfaceId }) {
  const text = plate(l), pale = ((c.tint >> 8) & 255) > 130, ink = pale ? l.pick([0x2f5a4a, 0x8a2f2a, 0x2f4a7a]) : 0xf0ead8; sign(g, text, 0, 0.41, 2.559, 1, 0.075, 0x1a1a1c); flat(g, "limewash", [[0.26, 0.46, -2.52], [-0.26, 0.46, -2.52], [-0.26, 0.56, -2.52], [0.26, 0.56, -2.52]], 0xf2d24a, false); sign(g, text, 0, 0.51, -2.534, -1, 0.075, 0x1a1a1c);
  if (!c.camper) { if (l.one(5)) { const e = l.pick([-1, 1]); patch(g, c.s, e * 0.968, -0.85, 0.4, 0.5, 1.95, near(l, l.pick([0x8a8c8a, 0xd8d4c8, 0x6a4038]), 0.06), 0.035); } if (l.one(2)) { const name = l.pick(TRADES), high = Math.min(0.3, 3.4 / name.length); for (const e of [-1, 1]) label(g, name, e * 0.968, 1.62, -0.98, high, ink); } }
  if (l.one(3)) { const grime = blend(c.tint, pale ? 0x5a4a38 : 0xf0e8d8, 0.45); sign(g, l.pick(["WASH ME", "ALSO AVAILABLE IN WHITE", "HI MUM", "☺"]), 0, 1.18, -2.485, -1, l(0.08, 0.1), grime, l); }
  if (l.one(9)) cup(g, [0.55, 2.29, 1.1], l); if (l.one(9)) gull(g, [l(-0.5, 0.5), 2.29, l(-2, 0.4)], l(0, 6)); if (c.camper && l.one(2)) { const [x, z] = [l(-0.3, 0.3), l(-1.4, -0.6)]; lathe(g, "paint", [x, 2.375, z], [[0, -1.05], [0.26, -0.55], [0.3, 0.1], [0.2, 0.7], [0, 1.05]], { seg: 6, pitch: Math.PI / 2, tint: 0xe8e0c8 }); }
}
/** Whose truck it is, on both sides of the box, and a plate. 100 to 220 triangles. */
export function truckMarks(g: Kit, l: Luck) {
  const name = l.pick(FIRMS), high = Math.min(0.5, 6.4 / name.length), ink = 0xf4eedc, text = plate(l), bar = l.one(2) ? ink : 0; for (const e of [-1, 1]) { if (!l.one(9)) label(g, name, e * 1.136, 2.35, -1.15, high, ink); if (bar) patch(g, "paint", e * 1.136, -3.8, 1.45, 1.5, 1.62, bar); }
  flat(g, "limewash", [[-0.26, 0.5, 3.572], [0.26, 0.5, 3.572], [0.26, 0.6, 3.572], [-0.26, 0.6, 3.572]], 0xf4f4f0, false); sign(g, text, 0, 0.55, 3.586, 1, 0.075, 0x1a1a1c); if (l.one(6)) gull(g, [l(-0.8, 0.8), 3.355, l(-3, 1)], l(0, 6)); if (l.one(4)) cup(g, [l(-0.6, 0.6), 0.665, 3.47], l);
}
const ROUTES = ["42 TOWN", "17 MARKET", "3 STATION", "29 PARK", "5 HARBOUR", "60 LONG WAY", "NOT THIS ONE", "SORRY", "7 AND BACK"], ADS: [string, number, number][] = [["SOUP IS GOOD", 0xc8402c, 0xf8ecd0], ["EAT A PEAR", 0x7a9a3a, 0xf8f4e0], ["YOUR AD HERE", 0xf0ead8, 0x3a3a3a], ["LOST CAT", 0xe8c43a, 0x2a2622], ["BUY SHOES", 0x2f5a8a, 0xf0ead8], ["TRY WALKING", 0x3f7a6a, 0xf8f4e0]];
/** Where a bus says it goes, and what it has pasted on its side. 60 to 240 triangles. */
export function busMarks(g: Kit, l: Luck, c: { z0: number; z1: number; school: boolean }) {
  if (!c.school) { sign(g, l.pick(ROUTES), 0, 2.69, c.z1 + 0.027, 1, 0.15, 0xf0a828); const [text, bg, ink] = l.pick(ADS); patch(g, "paint", -1.268, -2.6, 0.9, 0.74, 1.14, bg); label(g, text, -1.282, 0.94, -0.85, 0.27, ink); } else for (const e of [-1, 1]) label(g, "SCHOOL BUS", e * 1.268, 2.66, 0, 0.17, 0x1a1a1a);
  const text = plate(l); flat(g, "limewash", [[0.27, 0.72, c.z0 - 0.02], [-0.27, 0.72, c.z0 - 0.02], [-0.27, 0.83, c.z0 - 0.02], [0.27, 0.83, c.z0 - 0.02]], 0xf2d24a, false); sign(g, text, 0, 0.775, c.z0 - 0.034, -1, 0.08, 0x1a1a1c);
}
/** Left on a seat by somebody who'll be cross about it later. `p` is the top of the cushion. 0 to 45 triangles. */
export function forgotten(g: Kit, p: V3, l: Luck) {
  const kind = l() * 5; if (kind < 1) { lathe(g, "cloth", p, [[0.17, 0], [0.1, 0.02], [0.095, 0.11], [0, 0.12]], { seg: 9, tint: l.pick([0x3a322c, 0xb89868, 0x5a6470]) }); } else if (kind < 2) scrap(g, [[p[0] - 0.15, p[1] + 0.014, p[2] - 0.12], [p[0] + 0.14, p[1] + 0.014, p[2] - 0.08], [p[0] + 0.12, p[1] + 0.014, p[2] + 0.13], [p[0] - 0.17, p[1] + 0.014, p[2] + 0.09]], 0xe4e0d4); else if (kind < 3) cup(g, p, l, l.one(2)); else if (kind < 4) { const f = turned(p, l(-0.6, 0.6)).put; g.box("paint", p[0], p[1], p[2], 0.34, 0.2, 0.12, { solid: false, bevel: 0, yaw: 0.2, tint: l.pick([0x6a4028, 0x2f3a4a, 0x8a3a34]) }); scrap(g, [f([-0.06, 0.2, 0]), f([0.06, 0.2, 0]), f([0.045, 0.25, 0]), f([-0.045, 0.25, 0])], 0x2a2420); } else lathe(g, "cloth", [p[0], p[1] + 0.03, p[2]], [[0.006, -0.36], [0.03, -0.2], [0.035, 0.2], [0.008, 0.3], [0.008, 0.42]], { seg: 6, roll: Math.PI / 2, tint: l.pick([0x2a2a32, 0x7a2f3a]) });
}
/** Numbers painted on a goods wagon, boards that were replaced, and what the yard crew chalked up. `x` is how far out its side is. 60 to 130 triangles. */
export function wagonMarks(g: Kit, l: Luck, c: { x: number; L: number; top: number; tint: number; boards: boolean }) {
  const no = String(Math.floor(l(1000, 9999))); for (const e of [-1, 1]) { const z = e * (c.boards ? -c.L * 0.62 - 0.25 : -(c.L * 2 - 0.6) * (2 / 7)) /* between two ribs */; label(g, no, e * c.x, c.top - 0.42, z, 0.24, 0xe8e0cc); if (c.boards) for (let i = 0, n = Math.floor(l(0, 4)); i < n; i++) { const y = 1.3 + Math.floor(l(0, 9)) * 0.2, a = l.pick([-1, 1]) > 0 ? [c.L * 0.62, c.L - 0.12] : [-c.L + 0.12, -c.L * 0.62]; patch(g, "siding", e * (c.x - 0.002), a[0]!, a[1]!, y, y + 0.19, l.one(3) ? 0xc8b090 : near(l, c.tint, 0.22)); } if (l.one(3)) label(g, l.pick(["NOT THIS ONE", "COAL?", "EMPTY", "MIND THE GOAT", "☺", "TUES", "X"]), e * (c.x + 0.004), 1.75, -z * l(0.95, 1.05), 0.17, 0xdcd8cc, l, 0.014); }
}
const BOATS = ["OH WELL", "DAMP", "SECOND CHANCE", "GOOD ENOUGH", "PRUDENCE", "NOT SINKING", "MARY", "TWO KNOTS", "COD WILLING"];
/** A boat's name on each side of its wheelhouse. */
export const named = (g: Kit, l: Luck, x: number, y: number, z: number, wide: number, tint: number) => { const t = l.pick(BOATS); for (const e of [-1, 1]) label(g, t, e * x, y, z, Math.min(0.24, wide / (t.length * 0.72)), tint); };
/** What sits on a machine nobody has started for a while. `p` is somewhere flat on it. */
export function perched(g: Kit, l: Luck, p: V3, n = 5) { if (!l.one(n)) return; const a = l(0, 6), kind = l(); if (kind < 0.35) hen(g, p, a, l); else if (kind < 0.6) cat(g, p, a, l); else if (kind < 0.8) bird(g, p, a, 1.5, 0x2a2a2e, 0x34343a); else bottle(g, p, l); }
