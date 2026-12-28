import type { Kit } from "../../kit";
import { rod, shade } from "../../steelwork";
import { bell } from "../../parts/bells";
import { hipRoof, mass } from "../../parts/buildings";
import { beam, on, paint, prism, solid, spot, type Face, type Paint, type V2 } from "../../parts/forms";
import { instead } from "../../parts/hand";
import { rail, stairs, takeoff } from "../../parts/ways";
import { pallet } from "../../parts/yard";
import { BRICK, HOLLOW, house } from "./look";
import { breeze, oculus, starter, tin } from "./town";

const flat = { bevel: 0 } as const, SLAB = 0xd8ccc0;

/** Half a round window over a door, with a ring of dressed stone. */
function fanlight(f: Face, u: number, y: number, r: number, m: Paint) {
  const N = 9, P = (a: number, q: number, o: number) => spot(f, u + Math.cos(a) * q, y + Math.sin(a) * q, o), half = Array.from({ length: N + 1 }, (_, i) => (Math.PI * i) / N); f.k.poly("pane", half.map((a) => P(a, r, 0.03)), [-1, 0, 0], half.map((a): V2 => [Math.cos(a) * r, Math.sin(a) * r]), 0xffffff, false, false);
  for (let i = 0; i < N; i++) { const a = half[i]!, b = half[i + 1]!; solid(f.k, m, [0, 0.12].map((o) => [P(a, r, o), P(b, r, o), P(b, r + 0.24, o), P(a, r + 0.24, o)]).concat([[P(a, r, 0), P(b, r, 0), P(b, r, 0.12), P(a, r, 0.12)], [P(a, r + 0.24, 0), P(b, r + 0.24, 0), P(b, r + 0.24, 0.12), P(a, r + 0.24, 0.12)]]), false); } for (const a of [0.9, 1.571, 2.24]) beam(f.k, paint("enamel", 0xf4ece0), P(a, 0, 0.05), P(a, r, 0.05), 0.05, 0.05);
}

/**
 * What you climb the painted stairs toward: a chapel on the warm side, the dance hall on the other. Same walls, so it's the same climb: the nave's roof, then the belfry.
 * The front faces -x at x = 25. The nave runs z 36.4 to 42 and the tower stands beside it to 44.6.
 */
export function chapel(k: Kit, y: number, o: { wall: number; trim: number; door: number; church: boolean }) {
  const x0 = 25, [z0, z1, z2] = [36.4, 42, 44.6], mid = (z0 + z1) / 2, trim = paint("limewash", o.trim), wall = paint("limewash", o.wall), st = { ...house(o.wall, { win: "sash", foot: o.trim, high: 0.7, door: o.door, kind: "panel", quoins: true, roof: { kind: "gable", m: paint("roof", 0xfff0e0), pitch: 0.5, over: 0.02 } }), trim, storey: 4.6 }, f: Face = { k, side: "x-", at: x0 - 0.12 }, e = y + 4.6;
  mass(k, { x0, x1: 32, z0, z1, y, floors: 1, style: st, faces: ["x-", "z-"], ridge: "x", doors: [["x-", mid, 0, { w: 1.7, h: 2.5 }]] }); for (const [i, w] of [[0, 3.2], [1, 2.5]] as const) k.slab("concrete", x0 - 0.9 + i * 0.4, x0, y - 0.05, y + 0.15 * (i + 1), mid - w / 2, mid + w / 2, { tint: 0xe8dcd0, bevel: 0.02 });
 fanlight({ k, side: "x-", at: x0 }, mid, y + 2.66, 0.85, trim);
  // the front, taller than what's behind it
  const top: V2[] = [[z0 - 0.05, e - 0.25], [z1 + 0.05, e - 0.25], [z1 - 0.25, e + 0.75], [mid + 0.75, e + 2.4], [mid - 0.75, e + 2.4], [z0 + 0.25, e + 0.75]]; const front = (g: Kit, back: number) => prism(g, wall, "x", x0 - 0.12, x0 + back, top); instead(k, () => front(k, 0.24), (g) => front(g, 0.275)); for (let i = 2; i < 5; i++) { const a = top[i]!, b = top[i + 1]!; beam(k, trim, [x0 + 0.04, a[1] + 0.12, a[0]], [x0 + 0.04, b[1] + 0.12, b[0]], 0.5, 0.18); }
  on(f, "limewash", mid, e - 0.3, 0.07, z1 - z0 + 0.3, 0.2, 0.24, { tint: o.trim, bevel: 0.03 }); oculus(f, mid, e + 0.85, 0.62, o.trim, !o.church); for (const s of [-1, 1]) k.box("limewash", x0 + 0.05, e + 0.8, mid + s * (z1 - z0) * 0.44, 0.4, 0.9, 0.4, { tint: o.trim });
  const Y = e + 2.5; if (o.church) { k.box("limewash", x0 + 0.05, Y, mid, 0.14, 1.2, 0.14, { ...flat, solid: false, tint: 0xf4ece0 }); k.box("limewash", x0 + 0.05, Y + 0.72, mid, 0.14, 0.14, 0.7, { ...flat, solid: false, tint: 0xf4ece0 }); } else { rod(k, [x0 + 0.05, Y - 0.1, mid], [x0 + 0.05, Y + 1.7, mid], 0.03, 0xe8e4dc); k.drape([x0 + 0.05, Y + 1.65, mid], [x0 + 0.05, Y + 1.6, mid + 1.2], [x0 + 0.05, Y + 0.95, mid + 1.2], [x0 + 0.05, Y + 1, mid], 0.05, [0x4a8ab8, 0xf4d060], 4); }
  // the tower: a floor to stand on behind a low wall, a bell, and arches to look out of
  const X = x0 + 2.6, F = y + 6.6, H = 2.35, W = 0.42; k.slab("limewash", x0, X, y, F, z1, z2, { ...flat, tint: o.wall }); const t: Face = { k, side: "x-", at: x0 }; on(t, "limewash", (z1 + z2) / 2, y, 0.04, 2.7, 0.7, 0.08, { tint: o.trim }); breeze(t, (z1 + z2) / 2, y + 3.4, 0.8, 1.6, o.trim); for (const q of [y + 2.7, F - 0.2]) k.slab("limewash", x0 - 0.1, X + 0.1, q, q + 0.2, z1 - 0.1, z2 + 0.1, { ...flat, solid: q > y + 4, tint: o.trim });
  for (const [a, b] of [[x0, z1], [X - W, z1], [x0, z2 - W], [X - W, z2 - W]] as const) k.slab("limewash", a, a + W, F, F + H, b, b + W, { ...flat, tint: o.wall }); const cz = (z1 + z2) / 2, cx = (x0 + X) / 2, span = 2.6 - 2 * W;
  for (const [axis, at, c] of [["z", x0 + 0.15, cz], ["z", X - 0.15, cz], ["x", z1 + 0.15, cx], ["x", z2 - 0.15, cx]] as const) { k.arch("limewash", axis, at, c, span, F + H - 0.6, F + H, 0.3, 0, o.wall); const l = c - span / 2, r = c + span / 2; if (axis === "z") k.slab("limewash", at - 0.12, at + 0.12, F, F + 0.55, l, r, { ...flat, tint: o.trim }); else k.slab("limewash", l, r, F, F + 0.55, at - 0.12, at + 0.12, { ...flat, tint: o.trim }); }
  hipRoof(k, { x0, x1: X, z0: z1, z1: z2, y: F + H, m: paint("roof", 0xfff0e0), wall, pitch: 0.7, over: 0.15 }); bell(k, { at: [cx, F + 1.72, cz], outline: [[0.3, 0], [0.13, 0.42]], m: paint("paint", 0xd8a84a), seg: 14, solid: false, pivot: F + H, toll: "chapel", weight: 0.5 }).hang(() => rod(k, [cx, F + 2.1, cz], [cx, F + H + 0.1, cz], 0.04, 0x4a3a34));
}

/**
 * A house that's still going up: finished downstairs, a floor of columns over that, and a third nobody has started on.
 * Off the high alley you can run right through the open floor, x -4 to 6 and z 33 to 38.5, and up its stair to the slab.
 */
export function unfinished(k: Kit, low: number, m: Paint, foot: number) {
  const H = 3, a = low + H, b = a + H, [x0, x1, z0, z1] = [-4, 6, 33, 38.5], col = { ...flat, tint: SLAB }, brick = (p: number, q: number, y0: number, y1: number, r: number, s: number, c = BRICK) => k.slab(c.surf, p, q, y0, y1, r, s, { ...flat, tint: c.tint });
  const ground = mass(k, { x0, x1, z0, z1, y: low, floors: 1, style: house(m, { foot, win: "sliding", kind: "roller", door: 0xb8c8c4 }), faces: ["x-", "z+"], bare: ["x-", "x+", "z-", "z+"], doors: [["x-", 35.8, 0, { w: 2.4, h: 2.3 }]] });
  // columns and the slab they carry, out past them over the alley and the stairs
  for (const x of [-3.8, 0.4, 5.8]) for (const z of [33.2, 38.3]) k.box("concrete", x, a, z, 0.32, H - 0.24, 0.32, col); k.box("concrete", 0.4, a, 35.6, 0.32, H - 0.24, 0.32, col);
  const hole = { x0: 0.75, x1: 4.3, z0: 36.75, z1: 38.12 }; for (const [p, q, r, s] of [[-4.7, hole.x0, 32.9, 39.2], [hole.x1, 6, 32.9, 39.2], [hole.x0, hole.x1, 32.9, hole.z0], [hole.x0, hole.x1, hole.z1, 39.2]] as const) k.slab("concrete", p, q, b - 0.24, b, r, s, col);
  for (const x of [-3.8, 0.4, 5.8]) k.slab("concrete", x - 0.14, x + 0.14, b - 0.46, b - 0.23, 33.2, x === 0.4 ? 36.7 : 38.3, col);
  stairs(k, 5, a, 37.43, "x-", 1.34, H, { m: paint("concrete", 0xd8d0c4), rails: [1], rail: "wood" }); rail(k, [hole.x0, b, hole.z0], [hole.x1, b, hole.z0], "wood"); rail(k, [hole.x1, b, hole.z0], [hole.x1, b, hole.z1], "wood");
  // walls as far as the bricks went
  brick(-4, -3.8, a, a + 0.95, 33.4, 34.4); brick(-4, -3.8, a, a + 2.1, 37, 38.14); brick(-4, -3.8, a, a + 1.4, 36.6, 37); brick(-3.6, 0.24, a, a + 0.95, 38.2, 38.4); brick(-3.6, -2.5, a + 0.95, b - 0.24, 38.2, 38.4); brick(0.56, 5.64, a, b - 0.24, 38.2, 38.4, HOLLOW); brick(-1, 0.24, a + 0.95, a + 1.5, 38.2, 38.4); brick(5.7, 5.9, a, a + 0.95, 33.4, 34.7); brick(-3.6, -1.4, a, a + 0.95, 33.1, 33.3);
  // props still holding up the slab, and what they're building it with
  for (const [x, z] of [[-2.4, 34], [-2.2, 37.4], [3, 33.6], [2.9, 35.9]] as const) { rod(k, [x, a, z], [x, b - 0.3, z], 0.035, 0xc85a40); k.box("wood", x, b - 0.3, z, 0.9, 0.08, 0.12, { ...flat, solid: false, tint: 0xd8b088 }); }
  pallet(k, [-1.2, a, 37.2], 0.3, { load: "bricks" }); pallet(k, [4.2, a, 34], 1.4, { load: "sacks" }); k.cyl("sand", 2, a - 0.02, 34.1, 0.85, 0.12, 0.5, 12, { tint: 0xf4e0c0 });
  // the storey after next
  for (const [x, z, h] of [[-3.8, 33.4, 2.1], [0.4, 33.4, 0.7], [5.6, 33.4, 1.6], [-3.8, 38.5, 1.2], [5.6, 38.5, 2.3], [0.2, 38.6, 0.6]] as const) starter(k, x, b, z, h); brick(5.5, 5.7, b, b + 0.95, 37.6, 38.35); brick(3.6, 5.44, b, b + 1.5, 38.4, 38.6, HOLLOW); brick(1.4, 3.6, b, b + 0.95, 38.4, 38.6, HOLLOW); brick(-3.9, -3.7, b, b + 0.95, 35.4, 38.35); brick(-3.6, -1.6, b, b + 0.5, 38.4, 38.6);
  for (let i = 0; i < 6; i++) rod(k, [-2.6 + i * 0.07, b + 0.03 + (i % 2) * 0.03, 34], [-2.3 + i * 0.05, b + 0.03, 37], 0.014, 0x8a5a44, "shipPaint", 4);
  takeoff(k, [-3.95, 34.7], [-3.95, 36.4], a); return ground;
}
/** One room over a lane, from the roof on this side to the one on that. You run through it, and under it. `y` is its floor. */
export function skyRoom(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, m: Paint, frame: number) {
  k.slab("concrete", x0 - 0.05, x1 + 0.05, y - 0.24, y + 0.004, z0 - 0.06, z1 + 0.06, { ...flat, tint: SLAB }); const mid = (x0 + x1) / 2;
  for (const z of [z0 + 0.09, z1 - 0.09]) { k.wall(m.surf, "x", z, x0 - 0.35, x1 + 0.35, y, y + 2.3, 0.18, [{ at: mid, w: 1.3, h: 1.15, sill: 0.95 }], { tint: m.tint }); const f: Face = { k, side: z > (z0 + z1) / 2 ? "z+" : "z-", at: z > (z0 + z1) / 2 ? z1 : z0 }; for (const e of [-1, 1]) on(f, "wood", mid + e * 0.71, y + 0.95, 0.01, 0.12, 1.15, 0.06, { tint: frame }); on(f, "wood", mid, y + 2.1, 0.01, 1.54, 0.12, 0.06, { tint: frame }); on(f, "concrete", mid, y + 0.86, 0.03, 1.6, 0.09, 0.16, { tint: SLAB }); }
  tin(k, { x0: x0 - 0.6, x1: x1 + 0.6, z0: z0 - 0.3, z1: z1 + 0.3, y: y + 2.72, fall: 0.35, down: "z-", tint: shade(0xf0e4d4, 1) }); for (const e of [x0 + 0.5, x1 - 0.5]) for (const s of [z0, z1]) beam(k, paint("wood", 0xa88868), [e === x0 + 0.5 ? x0 : x1, y - 0.8, s], [e, y - 0.24, s], 0.12, 0.12);
}
