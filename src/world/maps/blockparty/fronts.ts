import type { Kit } from "../../kit";
import { bell } from "../../parts/bells";
import { gableRoof } from "../../parts/buildings";
import { beam, CREAM, on, paint, prism, solid, spot, STONE, type Face, type Paint, type V3 } from "../../parts/forms";
import { rail, stairs } from "../../parts/ways";
import { rod, shade } from "../../steelwork";
import { KERB as G, lancet, name, plan, sheet, tower } from "./kit";
import { glazed, plainGlass } from "./glass";
import { ghost, later } from "./layers";

/*
 * What stops six blocks being boxes: things that stick out of the fronts, things that stand on the roofs, and the few buildings there's one of on each side.
 * Anything you could stand on, you can.
 */
const flat = { solid: false, bevel: 0 } as const;

/** A front that goes on past the roof: Dutch steps, a gable, or a round shoulder. Cover from behind, and a different outline from below. */
export function falseFront(f: Face, a: number, b: number, y: number, kind: "steps" | "gable" | "round", wall: Paint, trim: Paint, high = 2.8) {
  const { k } = f, X = f.side[0] === "x", mid = (a + b) / 2, W = b - a, out = f.side[1] === "+" ? 1 : -1, lo = Math.min(f.at + out * 0.06, f.at - out * 0.34), hi = lo + 0.4;
  if (kind === "steps") { const n = 4; for (let i = 0; i < n; i++) { const w = W * (1 - i / (n + 0.4)), h = (high / n) * (i + 1); on(f, wall.surf, mid, y + (high / n) * i - (i ? 0.02 : 0), -0.14, w, high / n + 0.02, 0.4, { solid: true, tint: wall.tint }); for (const e of [-1, 1]) on(f, trim.surf, mid + e * (w / 2 - W / (n + 0.4) / 4), y + h, -0.14, W / (n + 0.4) / 2 + 0.12, 0.13, 0.52, { solid: true, tint: trim.tint }); } on(f, trim.surf, mid, y + high, -0.14, W * 0.34, 0.13, 0.52, { solid: true, tint: trim.tint }); }
  else { const n = 10, ring: [number, number][] = kind === "gable" ? [[a, y], [b, y], [b, y + 0.7], [mid, y + high], [a, y + 0.7]] : [[a, y], [b, y], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = (i / n) * Math.PI; return [mid + (Math.cos(t) * W) / 2, y + 0.7 + Math.sin(t) * (high - 0.7)]; })]; prism(k, wall, X ? "x" : "z", lo, hi, ring); for (let i = 2; i < ring.length - (kind === "gable" ? 0 : 1); i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!; if (q[1] <= y) continue; const P = ([u, h]: [number, number]): V3 => spot(f, u, h + 0.05, -0.14); beam(k, trim, P(p), P(q), 0.54, 0.14); } }
  // a round light in the middle of it
  const d = Math.min(0.75, high * 0.24), c = spot(f, mid, y + high * 0.42, 0.07); k.cyl(trim.surf, ...c, d + 0.16, d + 0.16, 0.03, 18, { ...flat, tint: trim.tint, ...(X ? { roll: -out * Math.PI / 2 } : { pitch: out * Math.PI / 2 }) }); const e = spot(f, mid, y + high * 0.42, 0.13); k.cyl("pane", ...e, d, d, 0.02, 18, { ...flat, ...(X ? { roll: -out * Math.PI / 2 } : { pitch: out * Math.PI / 2 }) });
}
/** A bay window up the front of a house, with a little roof at the top to land on. */
export function bay(f: Face, u: number, y0: number, floors: number, storey: number, wall: Paint, trim: Paint, w = 2.3, deep = 0.8) {
  const { k } = f, top = y0 + floors * storey, X = f.side[0] === "x", ends = (X ? ["z-", "z+"] : ["x-", "x+"]) as Face["side"][], out = f.side[1] === "+" ? 1 : -1;
  on(f, wall.surf, u, y0, deep / 2, w, floors * storey, deep, { solid: true, tint: wall.tint }); on(f, trim.surf, u, top, deep / 2 + 0.05, w + 0.3, 0.2, deep + 0.2, { solid: true, tint: trim.tint }); on(f, trim.surf, u, y0 - 0.2, deep / 2 + 0.03, w + 0.1, 0.22, deep + 0.06, { tint: trim.tint });
  const front: Face = { k, side: f.side, at: f.at + out * deep }; for (let i = 0; i < floors; i++) { const y = y0 + storey * i + 0.75, h = storey - 1.25; ghost(k, () => { sheet(front, k.rand() < 0.12 ? "winDim" : "pane", u, y, 0.02, w - 0.4, h); for (const e of [-1, 0, 1]) sheet(front, "enamel", u + e * (w / 2 - 0.24), y, 0.05, 0.1, h, CREAM); sheet(front, "enamel", u, y + h * 0.62, 0.05, w - 0.4, 0.08, CREAM); }); later(k, () => glazed(front, "sash", u, y, 0.03, w - 0.4, h)); on(front, trim.surf, u, y - 0.16, 0.06, w + 0.12, 0.16, 0.14, { tint: trim.tint }); for (const [side, e] of [[ends[0]!, -1], [ends[1]!, 1]] as const) { const s: Face = { k, side, at: u + (e * w) / 2 }; const m = f.at + (out * deep) / 2, W = (deep - 0.3) / 2; ghost(k, () => sheet(s, "pane", m, y, 0.02, deep - 0.3, h)); later(k, () => plainGlass(s, [[m - W, y], [m + W, y], [m + W, y + h], [m - W, y + h]], 0.02)); } }
}
/** Iron balconies down a front, one a floor, with ladders between. Somewhere to swing to, drop from, and climb out of a window onto. */
export function fireEscape(f: Face, u: number, ys: number[], tint = 0x2f3438, w = 3.4, deep = 1.25) {
  const { k } = f; ys.forEach((y, i) => {
    on(f, "tread", u, y - 0.09, deep / 2, w, 0.09, deep, { solid: true, tint }); on(f, "enamel", u, y - 0.2, deep - 0.05, w, 0.14, 0.06, { tint }); for (const e of [-1, 1]) beam(k, paint("enamel", tint), spot(f, u + e * (w / 2 - 0.2), y - 0.1, deep - 0.1), spot(f, u + e * (w / 2 - 0.2), y - 1, 0.04), 0.05);
    const P = (a: number, d: number) => spot(f, a, y, d), l = u - w / 2 + 0.05, r = u + w / 2 - 0.05; rail(k, P(l, deep - 0.06), P(r, deep - 0.06), "iron", tint, 0.95); for (const a of [l, r]) rail(k, P(a, 0.08), P(a, deep - 0.06), "iron", tint, 0.95);
    // the ladder leans the other way on every floor
    const s = i % 2 ? 1 : -1, down = i ? ys[i - 1]! : y - 2.2, A = (d: number) => [spot(f, u + s * 1.2, y, d), spot(f, u - s * (i ? 0.9 : -0.9), down, d)] as const; for (const d of [0.35, 0.8]) { const [p, q] = A(d); rod(k, p, q, 0.025, tint); } const [p, q] = A(0.35), [p2, q2] = A(0.8), n = 7; for (let j = 1; j < n; j++) { const t = j / n, m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; rod(k, m(p, q), m(p2, q2), 0.016, tint); }
  });
}
/** Glass that looks north, on slopes you can run up and slide down. */
export function sawtooth(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, m: Paint, n = 5) {
  const w = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + w * i; prism(k, m, "x", x0 - 0.15, x1 + 0.15, [[a, y], [a + w, y], [a + w, y + 0.12], [a, y + 2.35]]); const f: Face = { k, side: "z-", at: a }; sheet(f, "pane", (x0 + x1) / 2, y + 0.35, 0.03, x1 - x0 - 0.6, 1.6); for (let x = x0 + 0.4; x < x1; x += 1.5) sheet(f, "enamel", x, y + 0.3, 0.05, 0.1, 1.7, 0x3a4448); on(f, "zinc", (x0 + x1) / 2, y + 2.28, 0.04, x1 - x0 + 0.4, 0.14, 0.2, { tint: 0xa8b0ac }); }
}
/** A round hall with a copper dome, on the ledge of the bank. */
export function rotunda(k: Kit, x: number, y: number, z: number, r: number) {
  const stone = paint("limewash", plan.by(0xf4e8d4, 0xe0e4e0)); k.cyl(stone.surf, x, y, z, r, r, 4.9, 28, { tint: stone.tint }); k.cyl(stone.surf, x, y, z, r + 0.5, r + 0.5, 0.45, 28, { tint: stone.tint }); k.cyl(stone.surf, x, y + 4.8, z, r + 0.7, r + 0.7, 0.55, 28, { tint: stone.tint });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), b = ((i + 0.5) / 14) * Math.PI * 2; k.cyl(stone.surf, x + c * (r + 0.32), y + 0.45, z + s * (r + 0.32), 0.24, 0.2, 4.4, 8, { solid: false, caps: false, tint: stone.tint }); k.box("pane", x + Math.cos(b) * (r - 0.02), y + 1.1, z + Math.sin(b) * (r - 0.02), 0.12, 2.8, 1.25, { ...flat, yaw: -b }); }
  const top = y + 5.35; k.dome("zinc", x, top, z, r + 0.1, 0.72, plan.by(0x7fc4aa, 0xd8a078)); k.cyl(stone.surf, x, top + (r + 0.1) * 0.7, z, 1.1, 1, 1.5, 12, { tint: stone.tint }); k.dome("zinc", x, top + (r + 0.1) * 0.7 + 1.5, z, 1.15, 0.9, plan.by(0x7fc4aa, 0xd8a078)); rod(k, [x, top + r * 0.7 + 2.4, z], [x, top + r * 0.7 + 4.6, z], 0.05, 0xe8c050);
}
/** Where the back door of the church is, and how high the way through its tower. */
export const VESTRY = 109.4, PORCH = 3.4;
/** The church on the corner of the back street, the only thing here older than the railway. You can stand in its belfry. */
export function church(k: Kit) {
  const wall = paint("rubbleWall", plan.by(0xe8dccc, 0xd8d8d4)), trim = paint("limewash", 0xf0e8d8), slate = paint("slate", plan.by(0x9aa8b0, 0xb09a90)), x0 = -32, x1 = -18.4, z0 = 101.6, z1 = 111.8, y = 6.2, mid = (z0 + z1) / 2;
  const T = 0.5; for (const z of [z0 + T / 2, z1 - T / 2]) { k.slab(wall.surf, x0, x1, 0, y, z - T / 2, z + T / 2, { bevel: 0, tint: wall.tint }); } k.wall(wall.surf, "z", x0 + T / 2, z0 + T, z1 - T, 0, y, T, [{ at: VESTRY, w: 1.6, h: 2.6 }], { tint: wall.tint }); k.wall(wall.surf, "z", x1 - T / 2, z0 + T, z1 - T, 0, y, T, [{ at: mid, w: 2.2, h: 3.4 }], { tint: wall.tint });
  k.slab("slab", x0 + 0.02, x1 - 0.02, -0.2, G + 0.012, z0 + 0.02, z1 - 0.02, { bevel: 0, tint: 0xe8dcc8 }); gableRoof(k, { x0, x1, z0, z1, y, m: slate, wall, pitch: 0.76, over: 0.4, ridge: "x", trim, open: true });
  for (const [side, at] of [["z-", z0], ["z+", z1]] as const) { const f: Face = { k, side, at }; for (let i = 0; i < 4; i++) { const u = x0 + 2.2 + i * 3.1; lancet(f, "limewash", u, 1.5, 0.03, 1.5, 3.9, 0xf0e8d8, true); lancet(f, "pane", u, 1.7, 0.06, 1.1, 3.5, [0xd86a50, 0x5a98c0, 0xe0b850, 0x68a878][i]!, true); sheet(f, "rubber", u, 1.7, 0.08, 0.07, 3.2, 0x505058); sheet(f, "rubber", u, 3.2, 0.08, 1.1, 0.07, 0x505058); if (i) on(f, wall.surf, u - 1.55, 0, 0.35, 0.6, 4.4, 0.7, { solid: true, tint: wall.tint }); } }
  // the tower at the avenue end
  const X0 = -18.6, X1 = -13.8, Z0 = mid - 2.4, Z1 = mid + 2.4, H = 12.4, cx = (X0 + X1) / 2; for (const [a, b] of [[Z0, mid - 1.1], [mid + 1.1, Z1]] as const) k.slab(wall.surf, X0, X1, 0, PORCH, a, b, { bevel: 0, tint: wall.tint }); k.slab("slab", X0, X1 - 0.02, -0.2, G + 0.012, mid - 1.1, mid + 1.1, { bevel: 0, tint: 0xe8dcc8 }); k.slab(wall.surf, X0, X1, PORCH, H, Z0, Z1, { bevel: 0, tint: wall.tint, draw: { max: [0, -0.035, 0] } }); for (const h of [6.4, H - 0.3]) k.slab(trim.surf, X0 - 0.15, X1 + 0.15, h, h + 0.3, Z0 - 0.15, Z1 + 0.15, { tint: trim.tint });
  const f: Face = { k, side: "x+", at: X1 }; lancet(f, "limewash", mid, PORCH, 0.04, 2.8, 2.55, 0xf0e8d8, true); lancet(f, "winWarm", mid, PORCH + 0.16, 0.06, 2.2, 1.95, 0xffffff, true); for (const e of [-1, 1]) { on(f, "limewash", mid + e * 1.24, G, 0.04, 0.28, PORCH - G, 0.14, { solid: false, tint: 0xf0e8d8 }); k.box("wood", X1 - 0.62, G + 0.02, mid + e * 1.05, 1.06, 3.2, 0.07, { solid: false, tint: 0x9a6a48 }); } for (const q of [-0.7, 0, 0.7]) sheet(f, "limewash", mid + q, PORCH, 0.07, 0.07, 1.4, 0xf0e8d8); for (const e of [-1, 1]) lancet({ k, side: e > 0 ? "z+" : "z-", at: e > 0 ? Z1 : Z0 }, "pane", cx, 7.6, 0.04, 1.1, 3.2, 0x708090, true); k.cyl("paint", X1 + 0.02, 9.6, mid, 1.15, 1.15, 0.06, 20, { solid: false, roll: -Math.PI / 2, tint: 0xf8f2e0 }); for (const [a, b] of [[0.7, 0], [0, 0.85]] as const) rod(k, [X1 + 0.12, 9.6, mid], [X1 + 0.12, 9.6 + b, mid - a], 0.04, 0x2a2e32);
  // belfry: four corners, a bell, and a spire over it
  for (const a of [X0 + 0.45, X1 - 0.45]) for (const b of [Z0 + 0.45, Z1 - 0.45]) k.box(wall.surf, a, H, b, 0.9, 3, 0.9, { tint: wall.tint }); k.slab(trim.surf, X0 - 0.2, X1 + 0.2, H + 2.9, H + 3.25, Z0 - 0.2, Z1 + 0.2, { tint: trim.tint }); for (const [side, at] of [["x-", X0], ["x+", X1], ["z-", Z0], ["z+", Z1]] as const) on({ k, side, at }, wall.surf, side[0] === "x" ? mid : cx, H, -0.15, 3.1, 0.55, 0.3, { solid: true, tint: wall.tint });
  bell(k, { at: [cx, H + 1.75, mid], outline: [[0.62, 0], [0.3, 0.8]], m: paint("plating", 0xd8b060), seg: 14, pivot: H + 2.95, toll: "church", weight: 0.7 }).hang(() => rod(k, [cx, H + 2.5, mid], [cx, H + 2.95, mid], 0.05, 0x2a2e32)); const t = H + 3.25, c: V3[] = [[X0, t, Z0], [X1, t, Z0], [X1, t, Z1], [X0, t, Z1]], tip: V3 = [cx, t + 7.4, mid]; solid(k, slate, [[c[0]!, c[1]!, tip], [c[1]!, c[2]!, tip], [c[2]!, c[3]!, tip], [c[3]!, c[0]!, tip], c]); rod(k, tip, [cx, t + 9, mid], 0.05, 0xe8c050); rod(k, [cx, t + 8.4, mid - 0.4], [cx, t + 8.4, mid + 0.4], 0.05, 0xe8c050);
}
/** Somebody's block of flats, two floors up and out of money: bare columns, open floors, a stair with no walls. */
export function halfBuilt(k: Kit, x0: number, x1: number, z0: number, z1: number) {
  const c = paint("limewash", 0xd8d4cc), H = 3.3, cx = [x0 + 0.5, x0 + 6.4, x1 - 6.4, x1 - 0.5], cz = [z0 + 0.5, z0 + 7.4, z1 - 7.4, z1 - 0.5], S = 4.69, well = [x0 + 1.2, x0 + 3, z0 + 8.4, z0 + 8.4 + S + 0.5] as const;
  for (let i = 1; i <= 2; i++) { const y = G + H * i, w = i === 1 ? well : [well[1] + 0.1, well[1] + 1.9, well[2], well[3]] as const, end = i === 2 ? z1 - 7 : z1; for (const [a, b, p, q] of [[x0, x1, z0, w[2]], [x0, w[0], w[2], w[3]], [w[1], x1, w[2], w[3]], [x0, x1, w[3], end]] as const) k.slab("concrete", a, b, y - 0.3, y, p, q, { bevel: 0, tint: 0xe0dcd4 }); rail(k, [w[0], y, i === 1 ? w[2] : w[3]], [w[1], y, i === 1 ? w[2] : w[3]], "wood", 0xd8b080); rail(k, [w[1], y, w[2]], [w[1], y, w[3]], "wood", 0xd8b080); if (i === 2) rail(k, [w[0], y, w[2]], [w[0], y, w[3]], "wood", 0xd8b080); }
  for (const x of cx) for (const z of cz) { const n = z > z1 - 7 ? 2 : 3; k.box(c.surf, x, G, z, 0.5, H * n - (n > 2 ? 0.6 : 0), 0.5, { bevel: 0, tint: c.tint }); for (const [a, b] of [[-0.15, -0.15], [0.15, 0.15], [0.15, -0.15]] as const) rod(k, [x + a, G + H * n - 0.7, z + b], [x + a, G + H * n + 0.7, z + b], 0.014, 0xb06a48); }
  stairs(k, (well[0] + well[1]) / 2, G, well[2] + 0.1, "z+", 1.7, H, { kind: "open", rails: [-1] }); stairs(k, (well[1] + well[1] + 2) / 2, G + H, well[3] - 0.1, "z-", 1.7, H, { kind: "open", rails: [1] });
  // a string of work lamps on each floor
  for (const y of [G, G + H]) for (const z of [z0 + 4, z0 + 11, z0 + 18]) for (const x of [x0 + 6.6, x1 - 5]) { if (y > G && z > z1 - 7) continue; k.cyl("rubber", x, y + H - 0.62, z, 0.1, 0.05, 0.34, 8, { solid: false }); k.box("lampWarm", x, y + H - 0.68, z, 0.1, 0.08, 0.1, flat); k.lamp([x, y + H - 0.9, z], 0xffd0a0, 18, 7); }
  // block walls somebody started: cover up here, and a reason to go round
  const W = (a: number, b: number, y: number, h: number, z: number) => k.slab("blocks", a, b, y, y + h, z - 0.15, z + 0.15, { bevel: 0, tint: 0xe4d8c8 }), V = (x: number, y: number, h: number, a: number, b: number) => k.slab("blocks", x - 0.15, x + 0.15, y, y + h, a, b, { bevel: 0, tint: 0xe4d8c8 });
  W(x0 + 6.7, x1 - 6.7, G, 3, z0 + 0.3); W(x1 - 6, x1 - 0.8, G, 1.1, z0 + 0.3); V(x1 - 0.3, G, 3, z0 + 7.7, z0 + 14); W(x0 + 6.7, x0 + 10, G + H, 0.95, z0 + 0.3); W(x1 - 6.1, x1 - 0.8, G + H, 2, z0 + 0.3); V(x0 + 0.3, G + H, 0.95, z0 + 0.8, z0 + 7); V(x1 - 0.3, G + H, 0.95, z0 + 7.7, z1 - 0.8); W(x0 + 0.8, x0 + 6, G + H, 0.95, z1 - 0.3); W(x1 - 6, x1 - 0.8, G + H, 0.95, z1 - 0.3); W(x0 + 0.8, x0 + 6, G + H * 2, 0.95, z0 + 0.3); W(x1 - 6, x1 - 0.8, G + H * 2, 0.95, z0 + 0.3); V(x1 - 0.3, G + H * 2, 0.95, z0 + 8, z1 - 14); W(x0 + 7, x1 - 7, G + H, 1.7, z0 + 12);
  for (const [x, y, z] of [[x1 - 3.4, G + H, z0 + 9], [x0 + 9, G + H * 2, z0 + 4], [x0 + 10, G, z1 - 4]] as const) { k.box("blocks", x, y, z, 1.6, 1.05, 1.1, { tint: 0xd8c8b8 }); k.box("wood", x, y + 1.05, z, 1.7, 0.08, 1.2, { ...flat, tint: 0xd8b080 }); } for (let i = 0; i < 5; i++) k.box("wood", x1 - 8 + i * 0.05, G + i * 0.09, z1 - 9 + i * 0.12, 0.24, 0.08, 4.2, { yaw: i * 0.05, bevel: 0, tint: 0xe0b888 });
}
/** The front of the picture house: a canopy to land on and a sign as tall as the roof. */
export function marquee(k: Kit, z: number) {
  const red = plan.by(0xb0342e, 0x2a6478), x = -14, f: Face = { k, side: "x+", at: x + 3 }; k.slab("paint", x, x + 3, 3.55, 4.55, z - 5, z + 5, { bevel: 0.03, tint: red }); k.slab("limewash", x, x + 2.86, 4.55, 4.6, z - 4.86, z + 4.86, { bevel: 0, tint: 0xd8d0c4 }); sheet(f, "limewash", z, 3.72, 0.02, 9.4, 0.64, 0xf8f0dc); name(f, plan.by("PENNY ARCADE", "THE GRAND"), z, 3.84, 0.4, 0x2a2420, 0.04);
  for (const [side, at] of [["z-", z - 5], ["z+", z + 5]] as const) { sheet({ k, side, at }, "limewash", x + 1.5, 3.72, 0.02, 2.5, 0.64, 0xf8f0dc); name({ k, side, at }, plan.by("PLAY", "SHOW"), x + 1.5, 3.84, 0.4, 0x2a2420, 0.04); } for (let i = 0; i <= 12; i++) for (const y of [3.6, 4.46]) on(f, "lampWarm", z - 4.8 + i * 0.8, y, 0.04, 0.09, 0.06, 0.06, flat); for (const d of [-3, 0, 3]) k.lamp([x + 1.6, 3.1, z + d], 0xffd090, 22, 8);
  // the blade
  const t = plan.by("ARCADE", "GRAND"), h = t.length * 0.98 + 0.5, y = 5.2, Z = z + 6.4; k.box("paint", x + 1.15, y, Z, 1.5, h, 0.42, { tint: red }); k.box("enamel", x + 1.15, y + h, Z, 1.7, 0.16, 0.6, { tint: 0xe8c050 }); for (const [side, at] of [["z-", Z - 0.21], ["z+", Z + 0.21]] as const) [...t].forEach((c, i) => name({ k, side, at }, c, x + 1.15, y + h - 0.95 - i * 0.98, 0.72, 0xffeec8, 0.012)); for (const q of [y + 0.6, y + h - 0.6]) k.box("enamel", x + 0.2, q, Z, 0.5, 0.1, 0.1, { solid: false, tint: 0x3a3430 });
}
/** Offices that step back twice on their way up. */
export function deco(k: Kit, x0: number, x1: number, z0: number, z1: number, wall: Paint, glass: number) {
  const trim = paint("limewash", STONE); tower(k, { x0, x1, z0, z1, high: 10.4, skin: "piers", wall, trim, shops: ["z+"], glass, plant: false }); tower(k, { x0: x0 + 2.2, x1: x1 - 2.2, z0: z0 + 3, z1: z1 - 3, y0: 10.4, high: 4, skin: "piers", wall, trim, glass, plant: false }); tower(k, { x0: x0 + 4.4, x1: x1 - 4.4, z0: z0 + 6, z1: z1 - 6, y0: 14.4, high: 3.4, skin: "piers", wall, trim, glass, plant: false });
  for (const e of [-1, 1]) falseFront({ k, side: e > 0 ? "z+" : "z-", at: e > 0 ? z1 - 6 : z0 + 6 }, x0 + 5.6, x1 - 5.6, 17.8, "steps", wall, trim, 2.6);
}
/** Moulding round the top of a house and stones up its corners, with square edges, because nobody gets close enough to see them. */
export function dressing(k: Kit, b: { x0: number; x1: number; z0: number; z1: number }, y: number, m: Paint, quoins = false) {
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", f: Face = { k, side, at: { "x-": b.x0, "x+": b.x1, "z-": b.z0, "z+": b.z1 }[side] }, [a, c] = X ? [b.z0, b.z1] : [b.x0, b.x1], mid = (a + c) / 2; on(f, m.surf, mid, y - 0.16, 0.14, c - a + 0.5, 0.16, 0.28, { ...flat, tint: m.tint }); on(f, m.surf, mid, y - 0.3, 0.07, c - a + 0.2, 0.14, 0.14, { ...flat, tint: m.tint }); for (let u = a + 0.3, i = 0; u < c - 0.1; u += 0.62, i++) { const block = () => on(f, m.surf, u, y - 0.32, 0.1, 0.14, 0.16, 0.2, { ...flat, tint: m.tint }); /* the light knows of twice as many as there are */ if (i % 2) ghost(k, block); else block(); }
    if (quoins) for (const e of [a, c]) for (let h = G + 0.6, i = 0; h < y - 0.7; h += 0.42, i++) { const w = i % 2 ? 0.52 : 0.32; sheet(f, m.surf, e + (e === a ? 1 : -1) * (w / 2), h, 0.045, w, 0.37, shade(m.tint, i % 3 ? 1 : 0.94)); } }
}
