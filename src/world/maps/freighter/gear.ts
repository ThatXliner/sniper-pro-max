import type { Kit, Opening } from "../../kit";
import { instead, lathe, luck, near, seen } from "../../parts/hand";
import { limb, placed, rgb, skin, type V2, type V3 } from "../../parts/mesh";
import { letters, paint, rod, shade, textWidth } from "../../steelwork";
import { BLACK, BRASS, BUFF, DARK, GREY, RED, SEA_GREEN, STEEL, WHITE, YELLOW, bolts, fit, gauge, handwheel, louvres, ring, steelDoor, trim } from "./fittings";

const P = "shipPaint" as const, ORANGE = 0xb8452a, HOLE = 0x0a0c0d, TAU = Math.PI * 2;
const each = (n: number, f: (t: number, i: number) => void) => { for (let i = 0; i < n; i++) f(n > 1 ? i / (n - 1) : 0, i); };

/** Floodlight head on a bracket, tipped toward `yaw`. `up` is what its stem is bolted to, or `back` how far behind it the pole is. */
export function flood(k: Kit, x: number, y: number, z: number, yaw: number, power: number, warm = true, hung: { up?: number; back?: number } = {}) {
  const lit = warm ? "lampWarm" as const : "lampCool" as const, s = Math.sin(yaw), c = Math.cos(yaw);
  instead(k, () => { k.box(P, x, y, z, 0.62, 0.4, 0.2, { yaw, pitch: 0.55, solid: false, tint: 0x3a4146 }); k.box(lit, x + s * 0.07, y + 0.045, z + c * 0.07, 0.52, 0.29, 0.1, { yaw, pitch: 0.55, solid: false, bevel: 0.01 }); }, (g) => {
    g.box(P, x, y, z, 0.62, 0.4, 0.2, { yaw, pitch: 0.55, solid: false, tint: 0x3a4146 }); g.box(lit, x + s * 0.07, y + 0.045, z + c * 0.07, 0.52, 0.29, 0.1, { yaw, pitch: 0.55, solid: false, bevel: 0 });
    const f = fit(g, [x, y + 0.2, z], yaw), top = hung.up === undefined ? 0.3 : hung.up - y - 0.2; for (const e of [-1, 1]) { f.box(e * 0.335, -0.06, -0.03, 0.018, 0.34, 0.06, GREY); f.knob(e * 0.33, 0, 0.03, [[0.03, 0], [0, 0.012]], DARK, 6); } f.box(0, 0.27, -0.03, 0.69, 0.02, 0.06, GREY);
    if (hung.back) f.bar([0, 0.28, 0], [0, 0.28, -hung.back], 0.03, GREY, 6); else if (hung.up !== undefined && top > 0.3) f.bar([0, 0.28, 0], [0, top, 0], 0.028, GREY, 6);
    // a hood over the glass, and fins behind to lose the heat
    for (const e of [-0.2, -0.07, 0.07, 0.2]) f.bar([e, 0.1, -0.14], [e, -0.1, -0.02], 0.016, DARK, 4);
  });
  k.lamp([x + s * 1.8, y - 0.9, z + c * 1.8], warm ? 0xffd3a0 : 0xd6e8ff, power, 20);
}
/** Bulkhead lamp: a foot, a glass and two hoops of wire over it. */
export function bulkhead(k: Kit, x: number, y: number, z: number, nx: number, nz: number, power = 9, warm = true) {
  const yaw = Math.atan2(nx, nz), lit = warm ? "lampWarm" as const : "lampCool" as const;
  instead(k, () => { k.cyl(P, x, y, z, 0.11, 0.1, 0.07, 12, { yaw, pitch: Math.PI / 2, solid: false, tint: 0x4a5156 }); k.cyl(lit, x + nx * 0.06, y, z + nz * 0.06, 0.075, 0.05, 0.08, 12, { yaw, pitch: Math.PI / 2, solid: false }); }, (g) => {
    const f = fit(g, [x, y, z], yaw); f.knob(0, 0, 0, [[0.13, 0], [0.13, 0.025], [0.105, 0.035], [0.1, 0.07], [0.08, 0.075]], 0x4a5156, 14); f.knob(0, 0, 0, [[0.078, 0.07], [0.076, 0.11], [0.055, 0.15], [0, 0.165]], 0xffffff, 12, lit);
    for (const [a, b] of [[1, 0], [0, 1]] as const) limb(g, "paint", [[-0.1, 0.05], [-0.095, 0.13], [-0.05, 0.18], [0.05, 0.18], [0.095, 0.13], [0.1, 0.05]].map(([q, d]) => f.at(q! * a, q! * b, d!)), () => 0.007, 3, { solid: false, soup: false, crease: -0.5, tint: DARK });
    f.bar([0, 0.12, 0.02], [0, 0.3, 0.02], 0.014, 0x4a5156, 5);
  });
  k.lamp([x + nx * 0.5, y, z + nz * 0.5], warm ? 0xffd09a : 0xd6e8ff, power, 8);
}
/** A mushroom vent on the deck. */
export function vent(k: Kit, x: number, y: number, z: number, h = 1.1, r = 0.26) {
  instead(k, () => { k.cyl(P, x, y, z, r + 0.05, r + 0.05, 0.06, 16, { tint: GREY }); k.cyl(P, x, y, z, r, r, h, 16, { tint: WHITE }); k.cyl(P, x, y + h - 0.12, z, r + 0.17, r + 0.17, 0.2, 18, { tint: WHITE }); k.cyl(P, x, y + h + 0.08, z, r + 0.17, r * 0.4, 0.14, 18, { solid: false, tint: WHITE }); }, (g) => {
    const l = luck([x, y, z]), T = near(l, WHITE, 0.04), R = r + 0.17; lathe(g, P, [x, y, z], [[r + 0.075, 0], [r + 0.075, 0.035], [r, 0.04], [r, h * 0.62], [r + 0.025, h * 0.62 + 0.01], [r + 0.025, h * 0.62 + 0.05], [r, h * 0.62 + 0.06], [r, h - 0.1]], { seg: 20, tint: T });
    lathe(g, P, [x, y, z], [[r, h - 0.1], [R - 0.02, h - 0.12], [R, h - 0.1], [R, h - 0.01], [R * 0.9, h + 0.09], [R * 0.6, h + 0.18], [0, h + 0.22]], { seg: 20, tint: (_, j) => rgb(j ? T : BLACK) }); bolts(g, [x, y + 0.036, z], r + 0.045, 8, 0.016, GREY);
    // the wheel that shuts it, on whichever side it was fitted
    handwheel(fit(g, [x, y, z], l(0, TAU)), 0, h * 0.36, r + 0.052, 0.09, l.one(3) ? YELLOW : RED);
  });
}
/** A pair of posts to make ropes fast to. */
export function bollards(k: Kit, x: number, y: number, z: number, yaw = 0) {
  const at = (e: number): V3 => [x + Math.sin(yaw) * e * 0.38, y + 0.07, z + Math.cos(yaw) * e * 0.38];
  instead(k, () => { k.box(P, x, y, z, 0.5, 0.07, 1.25, { yaw, tint: 0x2c3236 }); for (const e of [1, -1]) { const [bx, , bz] = at(e); k.cyl(P, bx, y + 0.07, bz, 0.15, 0.15, 0.5, 14, { tint: 0x2c3236 }); k.cyl(P, bx, y + 0.55, bz, 0.2, 0.18, 0.09, 14, { tint: 0x2c3236 }); } }, (g) => {
    const l = luck([x, y, z]); g.box(P, x, y, z, 0.5, 0.07, 1.25, { yaw, solid: false, bevel: 0.015, tint: DARK });
    for (const e of [1, -1]) lathe(g, P, at(e), [[0.185, 0], [0.152, 0.03], [0.146, 0.44], [0.196, 0.475], [0.202, 0.53], [0.18, 0.565], [0, 0.575]], { seg: 18, tint: (_, j) => (j > 1 && j < 4 ? [0.03, 0.03, 0.032] : j > 3 ? [0.085, 0.085, 0.08] : rgb(DARK)) });
    // a few turns of rope left on one of them
    if (l.one(2)) { const [bx, by, bz] = at(l.one(2) ? 1 : -1), T = 0xa89876; lathe(g, "cloth", [bx, by, bz], [[0.15, 0.1], [0.19, 0.12], [0.16, 0.145], [0.193, 0.17], [0.16, 0.195], [0.19, 0.22], [0.15, 0.24]], { seg: 14, tint: (_, j) => rgb(T, j % 2 ? 1 : 0.35) }); }
  });
}
/** Rope laid down in a coil, round and round, with its end left lying. `was` is the plain stack of discs. */
export function coil(k: Kit, x: number, y: number, z: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, y, z]), T = near(l, l.pick([0xb8a988, 0xa89876, 0x6f8a92]), 0.06), line: V2[] = [[0.43, 0], [0.485, 0.035], [0.405, 0.072], [0.48, 0.108], [0.4, 0.145], [0.475, 0.18], [0.43, 0.226], [0.375, 0.175], [0.33, 0.228], [0.285, 0.175], [0.24, 0.222], [0.2, 0.17], [0.19, 0.02], [0, 0.02]];
    lathe(g, "paint", [x, y, z], line, { seg: 22, tint: (u, j) => rgb(j > 10 ? 0x101214 : T, (j % 2 === (j > 5 ? 0 : 1) ? 1.05 : 0.3) * (Math.round(u * 22) % 2 ? 1 : 0.72)), dent: (u) => 1 + 0.025 * Math.sin(u * TAU * 2 + x) });
    const a = l(0, TAU), at = (r: number, b: number, h: number): V3 => [x + Math.cos(a + b) * r, y + h, z + Math.sin(a + b) * r]; limb(g, "paint", [at(0.45, -0.5, 0.2), at(0.49, -0.2, 0.14), at(0.52, 0.08, 0.04), at(0.57, 0.36, 0.03), at(0.68, 0.58, 0.03), at(0.83, 0.7, 0.03)], () => 0.028, 6, { solid: false, soup: false, crease: -0.5, tint: (_, j) => rgb(T, j % 2 ? 1 : 0.75) });
  });
}

/** One shackle after another along a line, every other one turned on its side, with a bar across. */
function chain(g: Kit, line: V3[], side: V3, size: number) {
  let left = 0, n = 0; for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), t: V3 = [d[0] / L, d[1] / L, d[2] / L], up: V3 = [t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0]];
    for (; left < L; left += size * 1.48, n++) {
      const c: V3 = [a[0] + t[0] * left, a[1] + t[1] * left, a[2] + t[2] * left], w = n % 2 ? side : up, q = size * 0.3, r = size * 0.105, at = (u: number, v: number): V3 => [c[0] + t[0] * u + w[0] * v, c[1] + t[1] * u + w[1] * v, c[2] + t[2] * u + w[2] * v], T = n % 5 ? 0x5a5552 : 0x74523c;
      limb(g, "plating", [[-0.35, 1], [0.35, 1], [0.85, 0.62], [0.85, -0.62], [0.35, -1], [-0.35, -1], [-0.85, -0.62], [-0.85, 0.62], [-0.35, 1]].map(([u, v]) => at(u! * size, v! * q)), () => r, 4, { solid: false, soup: false, crease: -0.5, tint: T }); rod(g, at(0, q), at(0, -q), r * 0.75, T, "plating", 4);
    }
    left -= L;
  }
}
/** One of the two anchor windlasses: drums, brake, gearbox, and the chain over its wheel and down the pipe. `y` is the deck and `s` the side of the ship. */
export function windlass(k: Kit, s: 1 | -1, y: number) {
  const X = s * 3.4, Z = -46.4, A = 0x3f5b52, y0 = y + 0.75;
  instead(k, () => {
    k.box(P, X, y, Z, 1.5, 0.2, 1.9, { tint: GREY }); k.cyl(P, X - 0.55, y0, Z, 0.62, 0.62, 1.1, 20, { roll: -Math.PI / 2, tint: A }); for (const e of [-0.62, 0.62]) k.cyl(P, X + e - 0.05, y0, Z, 0.78, 0.78, 0.1, 22, { roll: -Math.PI / 2, solid: false, tint: A });
    for (let i = 0; i < 18; i++) { const h = y + 0.07 + Math.max(0, 0.62 - i * 0.16), z = -47.05 - i * 0.245, f = i % 2 ? 0 : 1, c = (a: number, b: number): V3 => [X + a * 0.085 * f, h + a * 0.085 * (1 - f), z + b * 0.14]; for (const e of [1, -1]) { rod(k, c(e, 1), c(e, -1), 0.032, 0x5a5552, "plating", 7); rod(k, c(-1, e), c(1, e), 0.032, 0x5a5552, "plating", 7); } } k.cyl(P, X, y, -51.4, 0.36, 0.3, 0.24, 16, { tint: GREY });
    k.box(P, s * 4.75, y + 0.2, Z, 0.8, 0.95, 1.3, { tint: A }); k.box(P, s * 4.75, y + 0.4, -45.72, 0.5, 0.5, 0.1, { solid: false, tint: GREY }); k.cyl(P, s * 5.1, y + 1.15, -46.8, 0.06, 0.06, 0.45, 8, { solid: false, tint: RED });
  }, (g) => {
    g.box(P, X, y, Z, 1.5, 0.2, 1.9, { solid: false, tint: GREY }); each(4, (_, i) => bolts(g, [X + (i % 2 ? 0.66 : -0.66), y + 0.2, Z + (i > 1 ? 0.82 : -0.82)], 0.001, 1, 0.035, DARK));
    // everything on the one shaft: rims, a brake drum each side, and the chain wheel in the waist between them
    const D: [number, number, number][] = [[0, 0, STEEL], [0.1, 0, STEEL], [0.1, 0.09, A], [0.3, 0.1, A], [0.66, 0.05, A], [0.755, 0.05, A], [0.78, 0.075, A], [0.78, 0.13, A], [0.74, 0.155, A], [0.6, 0.16, 0x4a4038], [0.6, 0.46, A], [0.7, 0.48, A], [0.72, 0.52, A], [0.5, 0.58, 0x4c4846], [0.42, 0.72, 0x4c4846], [0.5, 0.86, A], [0.72, 0.92, A], [0.7, 0.96, A], [0.6, 0.98, 0x4a4038], [0.6, 1.28, A], [0.74, 1.285, A], [0.78, 1.31, A], [0.78, 1.365, A], [0.755, 1.39, A], [0.66, 1.39, A], [0.3, 1.34, A], [0.1, 1.35, STEEL], [0.1, 1.44, STEEL], [0, 1.44, STEEL]];
    lathe(g, P, [X - 0.72, y0, Z], D.map((q): V2 => [q[0], q[1]]), { seg: 24, roll: -Math.PI / 2, tint: (_, j) => rgb(D[j]![2]) });
    for (const e of [-1, 1]) { const f = fit(g, [X + e * 0.69, y0, Z], (e * Math.PI) / 2); each(6, (_, i) => { const a = (i / 6) * TAU + 0.3; f.knob(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.0, [[0.1, 0], [0.1, 0.006], [0, 0.006]], HOLE, 10); }); }
    // bearings, and the band that holds the lot when the sea pulls
    for (const e of [-0.62, 0.62]) g.box(P, X + e * 1.13, y + 0.2, Z, 0.07, 0.48, 0.5, { solid: false, bevel: 0.01, tint: GREY }); const b = fit(g, [X - s * 0.41, y, Z], 0); ring(g, b.at(0, 0.75, 0), [0, 0, 1], [0, 1, 0], 0.625, 0.03, RED, 20, 4, P); b.bar([0, 0.3, -0.62], [0, 1.18, -0.86], 0.03, DARK, 6); handwheel(fit(g, [X - s * 0.41, y + 1.18, Z - 0.86], Math.PI), 0, 0, 0.03, 0.17, RED);
    // the gearbox, its motor, a sight glass and the lever
    const f = fit(g, [s * 4.75, y, Z], 0); g.box(P, s * 4.75, y + 0.2, Z, 0.8, 0.95, 1.3, { solid: false, bevel: 0.05, tint: A }); g.box(P, s * 4.75, y, Z, 0.7, 0.21, 1.15, { solid: false, bevel: 0, tint: GREY });
    f.box(0, 0.34, 0.65, 0.56, 0.62, 0.05, shade(A, 0.86)); each(8, (_, i) => f.knob([-0.23, 0, 0.23, -0.23, 0.23, -0.23, 0, 0.23][i]!, [0.38, 0.38, 0.38, 0.65, 0.65, 0.92, 0.92, 0.92][i]!, 0.7, [[0.022, 0], [0.02, 0.014], [0, 0.016]], STEEL, 6)); f.knob(0, 0.65, 0.7, [[0.07, 0], [0.07, 0.02], [0.05, 0.022]], BRASS, 10); f.knob(0, 0.65, 0.7, [[0.052, 0.018], [0, 0.02]], 0x6a5a20, 10);
    f.box(0, 1.15, -0.45, 0.6, 0.05, 0.75, shade(A, 0.8)); lathe(g, P, [s * 4.75, y + 1.02, Z - 0.65], [[0, 0], [0.22, 0], [0.24, 0.02], [0.24, 0.3], [0.2, 0.33], [0.2, 0.42], [0, 0.42]].map((q): V2 => [q[0]!, -q[1]!]).reverse(), { seg: 14, pitch: Math.PI / 2, tint: 0x55656a }); for (const u of [-0.2, 0, 0.2]) f.pot(u, 1.2, -0.02, [[0.025, 0], [0.022, 0.015], [0, 0.017]], STEEL, 6);
    f.box(s * 0.35, 1.14, -0.5, 0.12, 0.03, 0.26, DARK); f.bar([s * 0.35, 1.15, -0.4], [s * 0.35, 1.52, -0.52], 0.018, STEEL, 6); f.pot(s * 0.35, 1.51, -0.52, [[0.018, 0], [0.042, 0.025], [0.04, 0.06], [0, 0.08]], RED, 9); fit(g, [s * 5.15, y, Z], (s * Math.PI) / 2).word("PULL", s * -0.05, 0.9, 0.11, WHITE);
    // over the wheel, down to the deck and forward into its pipe
    const arc = Array.from({ length: 8 }, (_, i): V3 => { const a = 2.1 - i * 0.27; return [X, y0 + Math.sin(a) * 0.55, Z - Math.cos(a) * 0.55]; }); chain(g, [...arc, [X, y + 0.42, -47.25], [X, y + 0.16, -47.7], [X, y + 0.075, -48.1], [X, y + 0.075, -50.7], [X, y + 0.24, -51.05], [X, y + 0.22, -51.3]], [1, 0, 0], 0.15);
    lathe(g, P, [X, y, -51.4], [[0.46, 0], [0.4, 0.04], [0.37, 0.2], [0.33, 0.24], [0.27, 0.22], [0.24, 0.1], [0.24, 0.015], [0, 0.015]], { seg: 18, tint: (_, j) => (j > 4 ? rgb(HOLE) : rgb(GREY)) });
  });
}
/** A winch for the stern lines, wound with rope. */
export function winch(k: Kit, x: number, y: number, z: number) {
  const A = 0x3f5b52, y0 = y + 0.72;
  instead(k, () => { k.box(P, x, y, z, 1.9, 0.18, 1.2, { tint: GREY }); k.cyl(P, x - 0.75, y0, z, 0.32, 0.32, 1.5, 16, { roll: -Math.PI / 2, tint: 0x8d8063 }); for (const e of [-0.78, 0.78]) k.cyl(P, x + e - 0.04, y0, z, 0.6, 0.6, 0.07, 20, { roll: -Math.PI / 2, tint: A }); }, (g) => {
    const l = luck([x, y, z]), T = near(l, 0xa89876, 0.08), rim = (e: number): [number, number, number][] => { const q: [number, number, number][] = [[0.09, 0, STEEL], [0.09, 0.05, A], [0.5, 0.03, A], [0.58, 0.025, A], [0.6, 0.045, A], [0.6, 0.085, A], [0.58, 0.105, A], [0.34, 0.1, 0x3a3228]]; return e < 0 ? q : q.map(([r, h, t]): [number, number, number] => [r, 1.72 - h, t]).reverse(); };
    const turns: [number, number, number][] = Array.from({ length: 21 }, (_, i) => [(i % 2 ? 0.365 : 0.335) + (i > 13 ? 0.045 : 0), 0.11 + i * 0.075, i % 2 ? T : shade(T, 0.45)]), D: [number, number, number][] = [[0, 0, STEEL], ...rim(-1), ...turns, ...rim(1), [0, 1.72, STEEL]];
    g.box(P, x, y, z, 1.9, 0.18, 1.2, { solid: false, tint: GREY }); lathe(g, P, [x - 0.86, y0, z], D.map((q): V2 => [q[0], q[1]]), { seg: 20, roll: -Math.PI / 2, tint: (_, j) => rgb(D[j]![2]) }); each(4, (_, i) => bolts(g, [x + (i % 2 ? 0.86 : -0.86), y + 0.18, z + (i > 1 ? 0.5 : -0.5)], 0.001, 1, 0.03, DARK));
    for (const e of [-1, 1]) { const f = fit(g, [x + e * 0.88, y, z], (e * Math.PI) / 2); f.face([[-0.34, 0.18, 0.02], [0.34, 0.18, 0.02], [0.13, 0.86, 0.02], [-0.13, 0.86, 0.02]], [0, 0, 1], GREY); f.box(0, 0.58, 0, 0.3, 0.28, 0.09, shade(A, 0.8)); f.knob(0, 0.72, 0.09, [[0.075, 0], [0.07, 0.04], [0, 0.045]], STEEL, 10); if (e < 0) { f.box(0.42, 0.18, -0.12, 0.3, 0.42, 0.2, A); louvres(f, 0.42, 0.26, 0.082, 0.22, 0.24, 4, A); } else handwheel(f, 0.32, 0.72, 0.12, 0.17, RED); }
    // the end nobody made fast
    limb(g, "cloth", [[0.1, 1.08, 0.12], [0.12, 0.9, 0.38], [0.14, 0.55, 0.47], [0.13, 0.24, 0.62], [0.2, 0.03, 0.78], [0.42, 0.03, 0.92], [0.7, 0.03, 0.86]].map(([a, b, c]): V3 => [x + a!, y + b!, z + c!]), () => 0.026, 6, { solid: false, soup: false, crease: -0.5, tint: T });
  });
}

/** The lifeboat, nose down on its ramp. */
export function lifeboat(k: Kit, y: number) {
  const X = 8.6, tilt = 0.42;
  instead(k, () => {
    const lb = (w: number, h: number, L: number, v: number, z: number, tint: number, bevel: number) => k.box(P, X, v, z - 1, w, h, L, { pitch: tilt, tint, bevel, solid: false });
    lb(2.3, 1.3, 6.2, 5.0, 52.4, ORANGE, 0.5); lb(1.9, 0.9, 4.2, 6.1, 51.9, ORANGE, 0.42); lb(1.94, 0.3, 1.4, 6.95, 51.3, 0x1d2529, 0.1); for (const e of [1, -1]) { k.box(P, X + e * 0.8, 4.55, 51.4, 0.16, 0.24, 8.4, { pitch: tilt, solid: false, tint: GREY }); for (const [z, h] of [[48.4, 3.55], [51.4, 2.3], [54, 1.15]] as const) k.box(P, X + e * 0.95, y, z, 0.16, h, 0.16, { tint: GREY }); }
  }, (g) => {
    // one side of the hull from the keel to the roof; the ends pull it in and down
    const half: V2[] = [[0.55, -0.72], [0.98, -0.42], [1.13, 0], [1.13, 0.16], [1.0, 0.62], [0.62, 0.98]], stations = [[-3.1, 0.7, 0.62, 0.72], [-2.95, 0.86, 0.85, 0.9], [-2.2, 1, 1, 1], [-0.6, 1.02, 1, 1], [0.9, 0.98, 1, 0.97], [1.9, 0.84, 0.93, 0.74], [2.6, 0.62, 0.8, 0.5], [3, 0.36, 0.6, 0.34], [3.15, 0.12, 0.35, 0.22]] as const;
    const row = (z: number, w: number, lo: number, hi: number): V3[] => { const p = ([a, b]: V2): V2 => [a * w, b < 0 ? b * lo : b > 0.16 ? 0.16 + (b - 0.16) * hi : b]; const right = half.map(p); return [...right, p([0, 1.06]), ...[...right].reverse().map(([a, b]): V2 => [-a, b]), p([0, -0.79])].map(([a, b]): V3 => [a, b, z]); };
    placed(g, [X, 5.65, 51.4], 0, () => {
      const rings = stations.map(([z, w, lo, hi]) => row(z, w, lo, hi)), n = rings[0]!.length, stripe = (i: number) => i === 2 || i === 10; skin(g, P, Array.from({ length: n }, (_, i) => rings.map((r) => r[i]!)), { closed: true, solid: false, soup: false, sharp: true, crease: 0.72, tint: (i) => rgb(stripe(i) ? WHITE : i < 2 || i > 10 ? shade(ORANGE, 0.72) : ORANGE) });
      const back = rings[0]!, f = fit(g, [0, 0, -3.1], Math.PI); f.face(back.map((p): V3 => [-p[0], p[1], 0]).reverse(), [0, 0, 1], ORANGE); f.box(0, -0.12, 0, 0.5, 0.62, 0.03, shade(ORANGE, 0.85)); f.knob(0.16, 0.2, 0.03, [[0.03, 0], [0.03, 0.04], [0, 0.045]], DARK, 7); for (const v of [-0.02, 0.4]) f.box(-0.24, v, 0.02, 0.1, 0.05, 0.03, DARK); f.knob(0, 0.36, 0.03, [[0.09, 0], [0.09, 0.02], [0.07, 0.022], [0, 0.015]], (_, j) => rgb(j > 1 ? BLACK : DARK), 10);
      // propeller in its ring, and a rudder
      ring(g, [0, -0.48, -3.32], [1, 0, 0], [0, 1, 0], 0.24, 0.022, DARK, 14, 4); f.knob(0, -0.48, 0, [[0.045, 0], [0.045, 0.2], [0.03, 0.26], [0, 0.28]], STEEL, 7); each(3, (_, i) => { const a = (i / 3) * TAU; f.face([[0, -0.48, 0.2], [Math.cos(a - 0.4) * 0.2, -0.48 + Math.sin(a - 0.4) * 0.2, 0.17], [Math.cos(a + 0.4) * 0.2, -0.48 + Math.sin(a + 0.4) * 0.2, 0.23]], [0, 0, 1], BRASS); });
      // slits for windows, the dome the helmsman looks out of, rails to hang on by, and her name
      for (const e of [-1, 1]) { const m = fit(g, [e * 0.83, 0.82, 0], (e * Math.PI) / 2), up = (z: number) => -e * z; const pane = (z: number, w: number) => { const a = 0.13, tip = 0.137; m.face([[up(z) - w / 2, -a, tip], [up(z) + w / 2, -a, tip], [up(z) + w / 2, a, -tip], [up(z) - w / 2, a, -tip]].map(([u, v, d]): V3 => [u!, v!, d! + 0.008]), [0, 0.69, 0.72], BLACK, "rubber"); }; for (const z of [-1.9, -1.1, -0.3]) pane(z, 0.42);
        paint(g, { o: [e * 1.1, 0.24, e * (textWidth("TIN PETREL", 0.24) / 2) - 0.5], u: [0, 0, -e], v: [-e * 0.27, 0.963, 0], n: [e * 0.963, 0.27, 0] }, { tint: WHITE, shapes: letters("TIN PETREL", 0, 0, 0.24, 0.18) }, 0.022); rod(g, [e * 1.17, -0.02, -2.6], [e * 1.17, -0.02, 1.2], 0.018, WHITE, P, 5); for (let z = -2.6; z < 1.3; z += 0.95) rod(g, [e * 1.1, -0.02, z], [e * 1.17, -0.02, z], 0.014, WHITE, P, 4); }
      lathe(g, P, [0, 0.98, -1.6], [[0.44, 0], [0.42, 0.06], [0.36, 0.24], [0.2, 0.32], [0, 0.34]], { seg: 14, tint: (_, j) => rgb(j === 1 || j === 2 ? BLACK : ORANGE) }); for (const z of [-2.5, 0.4]) { g.box(P, 0, 1.02, z, 0.1, 0.08, 0.26, { solid: false, bevel: 0, tint: DARK }); ring(g, [0, 1.13, z], [0, 0, 1], [0, 1, 0], 0.065, 0.02, STEEL, 8, 4); }
    }, { pitch: tilt });
    // the ramp: two beams with rollers between them, legs with feet, and the hook that lets go
    for (const e of [1, -1]) { g.box(P, X + e * 0.8, 4.55, 51.4, 0.16, 0.24, 8.4, { pitch: tilt, solid: false, bevel: 0.015, tint: GREY }); for (const [z, h] of [[48.4, 3.55], [51.4, 2.3], [54, 1.15]] as const) { g.box(P, X + e * 0.95, y, z, 0.16, h, 0.16, { solid: false, bevel: 0.015, tint: GREY }); g.box(P, X + e * 0.95, y, z, 0.38, 0.03, 0.38, { solid: false, bevel: 0, tint: shade(GREY, 0.85) }); bolts(g, [X + e * 0.95, y + 0.03, z], 0.18, 4, 0.02, DARK, TAU / 8); } rod(g, [X + e * 0.95, y + 3.2, 48.45], [X + e * 0.95, y + 0.25, 51.35], 0.03, GREY); }
    for (const d of [-3.6, -1.8, 0, 1.8, 3.4]) { const v = 4.67 - Math.sin(tilt) * d, z = 51.4 + Math.cos(tilt) * d; rod(g, [X - 0.75, v, z], [X + 0.75, v, z], 0.055, d === -3.6 ? RED : STEEL, P, 9); }
    rod(g, [X, 6.75, 48.35], [X, 6.32, 47.98], 0.03, DARK); rod(g, [X - 0.8, 6.3, 47.7], [X + 0.8, 6.3, 47.7], 0.06, GREY);
  });
}

/** The casing at the stern: doors with clips, louvres in frames, seams and a foot of darker paint. `y` is the deck. */
export function casing(k: Kit, y: number) {
  for (const s of [1, -1]) instead(k, () => { for (let i = 0; i < 7; i++) k.slab(P, s * 2.6, s * 2.66, y + 2.6 + i * 0.2, y + 2.7 + i * 0.2, 49, 50.8, { solid: false, bevel: 0, tint: GREY }); k.box(P, s * 2.62, y, 49.9, 0.08, 2, 0.9, { solid: false, tint: 0x4a6a6c }); }, (g) => {
    const f = fit(g, [s * 2.6, y, 49.9], (s * Math.PI) / 2), l = luck([s * 2.6, y, 49.9]); louvres(f, 0, 2.6, 0.006, 1.8, 1.3, 8, GREY); trim(f, 0, 2.6, 0, 1.8, 1.3, 0.08, 0.05, shade(WHITE, 0.85)); f.box(0, 0, 0, 0.9, 2, 0.06, 0x4a6a6c); steelDoor(f, 0, 0, 0.06, 0.9, 2, 0x4a6a6c, l);
    for (const [a, b] of [[-1.24, -0.54], [0.54, 1.24]] as const) f.flat((a + b) / 2, 0, 0.006, b - a, 0.3, 0x4a6a6c); f.flat(0, 2.38, 0.006, 2.46, 0.025, shade(WHITE, 0.8)); f.flat(0, 4.3, 0.006, 2.46, 0.025, shade(WHITE, 0.8)); f.word(s > 0 ? "FUNNEL" : "ENGINES", 0, 2.14, 0.13, RED, 0.008);
  });
  seen(k, (g) => {
    for (const [z, yaw] of [[48.6, Math.PI], [51.2, 0]] as const) { const f = fit(g, [0, y, z], yaw); f.flat(0, 0, 0.006, 5.04, 0.3, 0x4a6a6c); for (const v of [2.38, 4.3]) f.flat(0, v, 0.006, 5.04, 0.025, shade(WHITE, 0.8)); for (const u of [-1.3, 0, 1.3]) f.flat(u, 0.3, 0.006, 0.025, 6.6, shade(WHITE, 0.84)); if (yaw) { f.box(-1.7, 1.2, 0, 0.5, 0.7, 0.16, GREY); f.box(-1.7, 1.23, 0.16, 0.44, 0.64, 0.012, shade(GREY, 1.15)); f.box(-1.54, 1.5, 0.17, 0.03, 0.12, 0.03, DARK); f.face([[-1.8, 1.62, 0.176], [-1.68, 1.62, 0.176], [-1.74, 1.74, 0.176]], [0, 0, 1], YELLOW); f.bar([-1.7, 1.9, 0.07], [-1.7, 6.6, 0.07], 0.022, GREY, 6); } }
  });
}
/** The three pipes in the stack, hollow, with a lip. `y` is what they stand on. */
export function pipes(k: Kit, y: number) {
  instead(k, () => { for (const x of [-1, 0, 1]) k.cyl(P, x, y, 50.3, 0.26, 0.26, 1.15, 12, { tint: 0x22272a }); }, (g) => {
    for (const x of [-1, 0, 1]) { const h = 1.15, l = luck([x, y, 50.3]); lathe(g, P, [x, y, 50.3], [[0.36, 0], [0.36, 0.03], [0.265, 0.045], [0.26, h * 0.6], [0.285, h * 0.6 + 0.02], [0.285, h * 0.6 + 0.07], [0.26, h * 0.6 + 0.09], [0.26, h - 0.1], [0.29, h - 0.08], [0.29, h], [0.225, h], [0.22, h - 0.35], [0, h - 0.35]], { seg: 18, tint: (_, j) => (j > 10 ? [0.008, 0.008, 0.008] : j > 7 ? [0.05, 0.04, 0.035] : rgb(0x3a4246, 1 - j * 0.08)) }); bolts(g, [x, y + 0.03, 50.3], 0.315, 8, 0.016, STEEL, l(0, 1)); }
  });
  // the company's mark on the band: a small bird over a wave
  seen(k, (g) => { for (const s of [1, -1]) for (const [p, yaw] of [[[s * 1.93, 11.3, 49.9], (s * Math.PI) / 2], [[0, 11.3, s > 0 ? 51.03 : 48.77], s > 0 ? 0 : Math.PI]] as [V3, number][]) { const f = fit(g, p, yaw), T = 0x24384a; f.face([[-0.55, 0.3, 0.01], [-0.06, 0.02, 0.01], [0.02, 0.16, 0.01]], [0, 0, 1], T); f.face([[0.55, 0.3, 0.01], [-0.02, 0.16, 0.01], [0.06, 0.02, 0.01]], [0, 0, 1], T); f.face([[-0.12, 0.02, 0.01], [0, -0.1, 0.01], [0.12, 0.02, 0.01], [0, 0.2, 0.01]], [0, 0, 1], T); for (let i = 0; i < 5; i++) f.face([[-0.6 + i * 0.24, -0.34, 0.01], [-0.36 + i * 0.24, -0.34, 0.01], [-0.44 + i * 0.24, -0.2, 0.01]], [0, 0, 1], RED); } });
}
/** The steel lockers along the back wall, stood on feet. */
export function boxes(k: Kit, y: number, z: number) {
  for (const [x, w, h, t, word] of [[-5.6, 0.8, 1.7, RED, "FOAM"], [4, 1.1, 1.25, GREY, "TOOLS"], [9.6, 0.9, 1.6, 0x4a6a6c, "LINES"]] as const) instead(k, () => { k.box(P, x, y + 0.12, z + 0.24, w, h, 0.46, { tint: t }); k.box(P, x + w * 0.32, y + 0.12 + h * 0.5, z + 0.49, 0.05, 0.16, 0.04, { solid: false, tint: 0x23282b }); }, (g) => {
    const f = fit(g, [x, y, z + 0.47], 0), wide = w > 1; g.box(P, x, y + 0.12, z + 0.24, w, h, 0.46, { solid: false, bevel: 0.015, tint: t }); f.box(0, 0.12 + h, -0.46, w + 0.05, 0.03, 0.5, shade(t, 0.8)); for (const u of [-w / 2 + 0.06, w / 2 - 0.06]) for (const d of [-0.42, -0.07]) f.box(u, 0, d, 0.06, 0.12, 0.05, DARK);
    for (const u of wide ? [-w / 4, w / 4] : [0]) { const q = (wide ? w / 2 : w) - 0.07, e = wide && u < 0 ? 1 : wide ? -1 : 1; f.flat(u, 0.17, 0.005, q + 0.02, h - 0.1, BLACK); f.box(u, 0.18, 0, q, h - 0.12, 0.022, t); louvres(f, u, 0.26, 0.026, q * 0.6, 0.14, 3, shade(t, 0.9)); f.box(u + e * q * 0.38, 0.12 + h * 0.5, 0.022, 0.035, 0.16, 0.035, DARK); for (const v of [0.32, h - 0.12]) f.pot(u - e * (q / 2 + 0.005), v, 0.03, [[0.014, 0], [0.014, 0.1], [0, 0.102]], DARK, 5); }
    f.word(word, 0, h * 0.78, wide ? 0.15 : 0.13, WHITE, 0.03);
  });
}

/** The hydrant and the hose box on the rail. `p` is the deck under each. */
export function hydrant(k: Kit, p: V3, box: V3, s: 1 | -1) {
  const was = () => { k.cyl(P, p[0], p[1], p[2], 0.06, 0.06, 0.8, 10, { solid: false, tint: RED }); k.cyl(P, p[0], p[1] + 0.8, p[2], 0.14, 0.14, 0.03, 14, { solid: false, tint: RED }); };
  instead(k, was, (g) => {
    const f = fit(g, p, (s * Math.PI) / 2), l = luck(p); f.pot(0, 0, 0, [[0.13, 0], [0.13, 0.025], [0.062, 0.035], [0.06, 0.52], [0.085, 0.55], [0.095, 0.64], [0.075, 0.72], [0.09, 0.73], [0.09, 0.755], [0.03, 0.77], [0.022, 0.84]], RED, 12, P); bolts(g, [p[0], p[1] + 0.025, p[2]], 0.1, 6, 0.013, STEEL);
    ring(g, f.at(0, 0.84, 0), [1, 0, 0], [0, 0, 1], 0.12, 0.014, YELLOW, 12, 4); for (const a of [0.2, 1.77]) f.bar([Math.cos(a) * 0.12, 0.84, Math.sin(a) * 0.12], [-Math.cos(a) * 0.12, 0.84, -Math.sin(a) * 0.12], 0.01, YELLOW, 4);
    f.knob(0, 0.62, 0.06, [[0.05, 0], [0.05, 0.08], [0.068, 0.085], [0.068, 0.12], [0.055, 0.125], [0.05, 0.16], [0, 0.17]], (_, j) => rgb(j > 1 ? BRASS : RED), 10); for (let i = 0; i < 4; i++) f.bar([0.05, 0.6 - i * 0.05, 0.1], [0.05 + l(-0.01, 0.01), 0.55 - i * 0.05, 0.1 + (i % 2) * 0.015], 0.008, STEEL, 3); f.bar([0, 0.16, 0], [0, 0.16, -0.14], 0.05, RED, 9);
  });
  instead(k, () => k.slab(P, s * 12.36, s * 12.6, box[1] + 0.9, box[1] + 1.5, s * 6, s * 6.6, { solid: false, tint: RED }), (g) => {
    const f = fit(g, box, (s * Math.PI) / 2); g.slab(P, s * 12.34, s * 12.55, box[1] + 0.86, box[1] + 1.5, s * 5.95, s * 6.65, { solid: false, bevel: 0.012, tint: RED }); f.box(0, 1.5, 0.12, 0.74, 0.02, 0.25, shade(RED, 0.8)); f.flat(0, 0.89, 0.354, 0.65, 0.57, BLACK); f.box(0, 0.9, 0.35, 0.62, 0.55, 0.016, RED); f.box(0.25, 1.12, 0.366, 0.03, 0.12, 0.03, STEEL); for (const v of [0.96, 1.32]) f.pot(-0.32, v, 0.36, [[0.014, 0], [0.014, 0.08], [0, 0.082]], DARK, 5);
    f.word("HOSE", -0.04, 1.27, 0.12, WHITE, 0.37); f.knob(-0.05, 1.08, 0.366, [[0.12, 0], [0.12, 0.006], [0.085, 0.006]], WHITE, 14); f.knob(-0.05, 1.08, 0.366, [[0.05, 0], [0.05, 0.006], [0, 0.006]], WHITE, 10); for (const u of [-0.25, 0.25]) f.bar([u, 0, 0.24], [u, 0.87, 0.24], 0.025, GREY, 6);
  });
}

/** Everything that keeps the crane's pillar from being a pipe: a flange, seams, a hatch, and a collar where the walk goes round it. `y` is the deck and `top` the walk. */
export function pedestal(k: Kit, y: number, top: number) {
  const B = BUFF, r = (v: number) => 0.85 - (0.05 * v) / 8.6;
  seen(k, (g) => {
    lathe(g, P, [0, y, 0], [[1.02, 0.17], [1.02, 0.215], [0.93, 0.22], [0.86, 0.34]], { seg: 28, tint: B }); bolts(g, [0, y + 0.2, 0], 0.97, 16, 0.035, DARK); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, f = fit(g, [Math.sin(a) * 0.84, y + 0.2, Math.cos(a) * 0.84], a); for (const n of [1, -1]) f.face(n > 0 ? [[0.012, 0, 0.15], [0.012, 0, 0], [0.012, 0.32, 0]] : [[-0.012, 0, 0], [-0.012, 0, 0.15], [-0.012, 0.32, 0]], [n, 0, 0], B); f.face([[-0.012, 0, 0.15], [0.012, 0, 0.15], [0.012, 0.32, 0], [-0.012, 0.32, 0]], [0, 0.42, 0.9], B); }
    for (const v of [1.9, 4.6, 6.6]) lathe(g, P, [0, y + v, 0], [[r(v), 0], [r(v) + 0.012, 0.01], [r(v) + 0.012, 0.035], [r(v), 0.045]], { seg: 28, tint: shade(B, 0.82) });
    lathe(g, P, [0, top, 0], [[1.12, 0.002], [1.12, 0.03], [0.9, 0.034], [0.87, 0.12], [0.82, 0.13]], { seg: 28, tint: GREY }); lathe(g, P, [0, top - 0.1, 0], [[0.83, 0], [1.12, 0.001], [1.12, 0.102]], { seg: 28, tint: GREY });
    // a hatch into it, bolted up, and the plate with its name
    const a = Math.PI * 0.25, f = fit(g, [Math.sin(a) * 0.835, y, Math.cos(a) * 0.835], a); f.box(0, 0.55, -0.1, 0.62, 1.1, 0.13, shade(B, 0.9)); f.box(0, 0.6, 0.03, 0.52, 1, 0.025, B); for (const u of [-0.21, 0.21]) for (const v of [0.66, 1.1, 1.54]) f.knob(u, v, 0.055, [[0.022, 0], [0.02, 0.014], [0, 0.016]], STEEL, 6); f.word("CRANE 1", 0, 1.36, 0.085, DARK, 0.06); f.face([[-0.12, 0.95, 0.06], [0.12, 0.95, 0.06], [0, 1.17, 0.06]], [0, 0, 1], YELLOW); f.box(0, 0.985, 0.058, 0.02, 0.1, 0.006, BLACK);
    const b = fit(g, [-Math.sin(a) * 0.835, y, -Math.cos(a) * 0.835], a + Math.PI); b.bar([-0.1, 0.2, 0.06], [-0.1, 2.5, 0.06], 0.03, DARK, 6); b.bar([0, 0.2, 0.06], [0, 2.5, 0.06], 0.03, DARK, 6); for (const v of [0.6, 1.4, 2.2]) b.box(-0.05, v, -0.02, 0.24, 0.05, 0.12, GREY); b.box(0.3, 1, -0.06, 0.34, 0.46, 0.16, GREY); b.box(0.3, 1.02, 0.1, 0.3, 0.42, 0.014, shade(GREY, 1.15)); b.knob(0.38, 1.24, 0.114, [[0.03, 0], [0.03, 0.03], [0, 0.035]], RED, 8); b.knob(0.24, 1.24, 0.114, [[0.03, 0], [0.03, 0.03], [0, 0.035]], 0x3a6a4a, 8);
  });
}
/** The crane driver's window with its bars, a door, a ladder rail and the hoist on the roof. */
export function cab(k: Kit) {
  seen(k, (g) => {
    const f = fit(g, [0, 0, 1.92], 0), T = shade(WHITE, 0.72); trim(f, 0, 12.1, -0.01, 2.4, 0.9, 0.09, 0.06, T); for (const u of [-0.4, 0.4]) f.box(u, 12.1, 0, 0.05, 0.9, 0.04, T); f.bar([0.1, 12.14, 0.04], [0.3, 12.62, 0.04], 0.012, BLACK, 4); f.box(0, 13.08, 0, 2.7, 0.03, 0.2, T);
    for (const s of [1, -1]) { const e = fit(g, [s * 1.5, 0, 0.2], (s * Math.PI) / 2); e.flat(0, 11.24, 0.006, 3.3, 0.16, BUFF); if (s < 0) { e.box(-0.8, 11.35, 0, 0.75, 1.75, 0.03, shade(WHITE, 0.92)); trim(e, -0.8, 11.35, 0, 0.75, 1.75, 0.05, 0.05, T); e.box(-0.8, 12.25, 0.03, 0.5, 0.6, 0.012, BLACK, "rubber"); e.box(-0.52, 12, 0.03, 0.04, 0.14, 0.04, DARK); } else louvres(e, 0.9, 12.2, 0.006, 0.8, 0.7, 5, T); }
    g.box(P, 0, 13.4, 0, 3.1, 0.05, 3.5, { solid: false, bevel: 0.01, tint: T, draw: { min: [0, -0.018, 0] } }); const h = fit(g, [0, 13.4, -0.05], 0); h.box(0, 0.15, 0, 1.3, 0.7, 0.03, shade(BUFF, 0.9)); louvres(h, -0.3, 0.3, 0.032, 0.5, 0.45, 4, BUFF); h.word("HOIST", 0.33, 0.62, 0.12, DARK, 0.036); lathe(g, P, [-0.95, 13.72, -0.45], [[0, 0], [0.2, 0], [0.22, 0.03], [0.22, 0.28], [0.3, 0.3], [0.3, 0.34], [0, 0.34]].map((q): V2 => [q[0]!, q[1]! - 0.15]), { seg: 14, roll: -Math.PI / 2, tint: DARK });
  });
}

/** A coaming's worth of fittings: clips along it, and wheels under the cover that was left on. `at` turns it round for the other end of the ship. */
export function coaming(k: Kit, at: (p: V3) => V3, s: 1 | -1, y: number, h: number) {
  seen(k, (g) => {
    for (const e of [1, -1]) { const f = fit(g, at([e * 7.2, y, 10]), (e * s * Math.PI) / 2); for (const z of [-5.2, -3.4, -1.6, 1.5, 3.3, 5.1]) { f.box(z, h - 0.24, 0, 0.09, 0.14, 0.06, DARK); f.knob(z, h - 0.17, 0.06, [[0.03, 0], [0.03, 0.03], [0, 0.035]], STEEL, 6); } f.word(s > 0 ? "HATCH 2" : "HATCH 1", e * 0.43, 0.52, 0.2, WHITE, 0.012); const c = fit(g, at([e * 7.3, y, 5.65]), (e * s * Math.PI) / 2); for (const z of [-1.4, 1.4]) c.knob(z, h + 0.07, 0, [[0.11, 0], [0.11, 0.05], [0.13, 0.055], [0.13, 0.075], [0.03, 0.08], [0.03, 0.1], [0, 0.1]], STEEL, 12); c.box(0, h + 0.1, 0, 0.5, 0.12, 0.02, YELLOW); }
    const c = fit(g, at([0, y + h + 0.3, 5.65]), s > 0 ? 0 : Math.PI); for (const u of [-6.3, 6.3]) for (const d of [-1.3, 1.3]) { ring(g, c.at(u, 0.05, d), [1, 0, 0], [0, 1, 0], 0.06, 0.018, DARK, 8, 4); }
  });
}

/** What stands on the bridge wing: a repeater with levers under a hood, and a compass on a post. `y` is the wing's deck, `s` its side. */
export function wingGear(k: Kit, s: 1 | -1, y: number) {
  instead(k, () => { k.box(P, s * 11.6, y, 38.3, 1.3, 1.05, 0.7, { tint: SEA_GREEN, bevel: 0.05 }); k.box("lampTeal", s * 11.6, y + 1.05, 38.3, 0.7, 0.03, 0.3, { solid: false, bevel: 0.01 }); k.cyl(P, s * 13.9, y, 38.7, 0.16, 0.12, 1.15, 12, { tint: BUFF }); k.dome(P, s * 13.9, y + 1.15, 38.7, 0.2, 1, BUFF, false); }, (g) => {
    const f = fit(g, [s * 11.6, y, 38.65], 0), T = SEA_GREEN, l = luck([s * 11.6, y, 38.3]); f.box(0, 0, -0.66, 1.2, 0.08, 0.62, DARK); f.box(0, 0.08, -0.7, 1.3, 0.87, 0.68, T); f.back(0, 0.08, -0.7, 1.3, 0.87, T); f.box(0, 0.95, -0.7, 1.34, 0.035, 0.72, shade(T, 0.75)); f.back(0, 0.95, -0.7, 1.34, 0.12, shade(T, 0.75)); f.box(0, 0.985, -0.7, 1.34, 0.09, 0.06, shade(T, 0.75));
    for (const u of [-0.32, 0.32]) { f.flat(u, 0.13, -0.014, 0.6, 0.76, BLACK); f.box(u, 0.14, -0.02, 0.58, 0.74, 0.022, near(l, T, 0.05)); f.box(u + (u < 0 ? 0.22 : -0.22), 0.5, 0.002, 0.03, 0.14, 0.03, DARK); } louvres(f, 0.32, 0.2, 0.004, 0.36, 0.16, 4, T);
    f.box(0, 0.985, -0.42, 0.72, 0.045, 0.32, DARK); f.face([[-0.32, 1.033, -0.13], [0.32, 1.033, -0.13], [0.32, 1.033, -0.39], [-0.32, 1.033, -0.39]], [0, 1, 0], 0x0d1c1c, "paint"); for (let i = 0; i < 4; i++) { const w = l(0.12, 0.4), z = -0.17 - i * 0.055; f.face([[-0.28, 1.036, z], [-0.28 + w, 1.036, z], [-0.28 + w, 1.036, z - 0.02], [-0.28, 1.036, z - 0.02]], [0, 1, 0], 0xffffff, "lampTeal"); }
    for (const u of [-0.52, 0.52]) { f.box(u, 0.985, -0.36, 0.14, 0.04, 0.22, BLACK, "paint"); f.bar([u, 1.02, -0.25], [u, 1.15, -0.25 - u * 0.12], 0.011, STEEL, 5); f.pot(u, 1.14, -0.25 - u * 0.12, [[0.012, 0], [0.028, 0.015], [0.026, 0.045], [0, 0.055]], RED, 8); } f.bar([-0.6, 0.9, 0.05], [0.6, 0.9, 0.05], 0.018, STEEL, 6); for (const u of [-0.55, 0.55]) f.box(u, 0.885, -0.02, 0.03, 0.03, 0.07, STEEL);
    const q = fit(g, [s * 13.9, y, 38.7], 0); q.pot(0, 0, 0, [[0.24, 0], [0.24, 0.03], [0.13, 0.05], [0.1, 0.12], [0.09, 0.92], [0.13, 0.98], [0.2, 1.06], [0.215, 1.12], [0.215, 1.18], [0.19, 1.19], [0.185, 1.16]], BUFF, 18, P); q.pot(0, 0, 0, [[0.186, 1.162], [0, 1.166]], 0xe8e4d4, 18); bolts(g, [s * 13.9, y + 0.03, 38.7], 0.19, 6, 0.018, DARK);
    each(12, (_, i) => { const a = (i / 12) * TAU, c = Math.cos(a), n = Math.sin(a), w = i % 3 ? 0.005 : 0.011; q.face([[c * 0.12 + n * w, 1.17, -n * 0.12 + c * w], [c * 0.17 + n * w, 1.17, -n * 0.17 + c * w], [c * 0.17 - n * w, 1.17, -n * 0.17 - c * w], [c * 0.12 - n * w, 1.17, -n * 0.12 - c * w]], [0, 1, 0], BLACK, "paint"); }); q.bar([-0.17, 1.2, 0.03], [0.17, 1.2, -0.03], 0.011, BRASS, 5); for (const e of [-1, 1]) q.bar([e * 0.16, 1.2, e * -0.028], [e * 0.16, 1.27, e * -0.028], 0.009, BRASS, 4); gauge(q, 0, 0.72, 0.095, 0.065, 2, BRASS);
  });
}
/** Doors, a gutter and the foot of the cabins, seen from the balcony. `y` is the balcony's floor and `z` the wall. */
export function cabinBack(k: Kit, y: number, z: number) {
  seen(k, (g) => {
    const f = fit(g, [0, y, z], 0); for (const e of [-3.2, 3.2]) { steelDoor(f, e, 0, 0.05, 0.9, 2, SEA_GREEN, luck([e, y, z]), e > 0); f.word(e < 0 ? "CREW" : "MASTER", e, 2.12, 0.11, DARK, 0.008); }
    for (const u of [-5.4, -1.6, 0, 1.6, 5.4]) f.flat(u, 0.3, 0.006, 0.025, 2.4, shade(WHITE, 0.84)); f.flat(0, 2.28, 0.007, 13.2, 0.025, shade(WHITE, 0.84)); for (const [u, r, t] of [[-6.1, 0.05, RED], [5.95, 0.07, WHITE], [6.2, 0.03, DARK]] as const) { f.bar([u, 0, 0.1], [u, 2.7, 0.1], r, t, 9); for (const v of [0.5, 2]) f.box(u, v, 0, r * 2 + 0.08, 0.04, 0.17, GREY); }
    // a vent and a hose reel between the doors
    louvres(f, -0.8, 1.35, 0.008, 0.7, 0.5, 5, shade(WHITE, 0.9)); trim(f, -0.8, 1.35, 0, 0.7, 0.5, 0.05, 0.04, GREY); f.knob(0.8, 1.2, 0, [[0.3, 0], [0.31, 0.02], [0.31, 0.04], [0.22, 0.05], [0.235, 0.09], [0.22, 0.13], [0.31, 0.14], [0.31, 0.16], [0.1, 0.17], [0.09, 0.2], [0, 0.2]], (_, j) => rgb(j > 2 && j < 7 ? 0x1c1e20 : RED), 18, P); f.bar([0.72, 0.92, 0.1], [0.62, 0.7, 0.12], 0.022, 0x1c1e20, 6); f.bar([0.62, 0.7, 0.12], [0.6, 0.55, 0.1], 0.03, BRASS, 7);
  });
}
/** What's on the roof of the wheelhouse: the foot of the mast, the dome on its drum, and two lockers with lids. */
export function roof(k: Kit, y: number) {
  instead(k, () => { k.cyl(P, 0, y, 41, 0.3, 0.18, 6, 12, { tint: WHITE }); k.cyl(P, 3.8, y, 42, 0.5, 0.5, 0.5, 16, { tint: GREY }); k.dome(P, 3.8, y + 0.5, 42, 0.8, 1, WHITE); }, (g) => {
    lathe(g, P, [0, y, 41], [[0.52, 0], [0.52, 0.035], [0.34, 0.045], [0.3, 0.2], [0.262, 2], [0.28, 2.01], [0.28, 2.06], [0.26, 2.07], [0.18, 6], [0, 6.02]], { seg: 18, tint: WHITE }); bolts(g, [0, y + 0.035, 41], 0.43, 8, 0.026, DARK); for (let i = 0; i < 4; i++) { const f = fit(g, [Math.sin(i * 1.571 + 0.4) * 0.29, y, 41 + Math.cos(i * 1.571 + 0.4) * 0.29], i * 1.571 + 0.4); f.box(0, 0.03, 0, 0.025, 0.24, 0.13, WHITE); }
    for (let i = 0; i < 12; i++) { const v = y + 0.6 + i * 0.4, q = 0.3 - (0.12 * (v - y)) / 6; rod(g, [-q - 0.13, v, 41.02], [q + 0.13, v, 41.02], 0.013, YELLOW, P, 5); }
    lathe(g, P, [3.8, y, 42], [[0.6, 0], [0.6, 0.03], [0.5, 0.04], [0.5, 0.42], [0.56, 0.46], [0.82, 0.5], [0.84, 0.56]], { seg: 24, tint: GREY }); lathe(g, "paint", [3.8, y, 42], [[0.82, 0.56], [0.79, 0.76], [0.68, 0.98], [0.5, 1.15], [0.27, 1.26], [0, 1.3]], { seg: 24, tint: 0xe6e6de }); bolts(g, [3.8, y + 0.56, 42], 0.8, 12, 0.02, DARK); const f = fit(g, [3.8, y, 42.5], 0); f.box(0, 0.1, -0.03, 0.34, 0.28, 0.045, shade(GREY, 1.15)); f.box(0.11, 0.2, 0.015, 0.025, 0.08, 0.025, DARK); f.bar([-0.25, 0.02, 0.02], [-0.25, 0.4, 0.0], 0.02, BLACK, 5);
  });
  seen(k, (g) => {
    for (const s of [1, -1]) for (const [yaw, z] of [[0, 38.575], [Math.PI, 37.825]] as const) { const f = fit(g, [s * 3.7, y, z], yaw), T = s > 0 ? ORANGE : WHITE; f.flat(0, 0.9, 0.006, 1.96, 0.02, BLACK); for (const u of [-0.66, 0.66]) { if (yaw) { f.pot(u, 0.86, 0.02, [[0.02, 0], [0.02, 0.1], [0, 0.102]], DARK, 6); } else { f.box(u, 0.76, 0, 0.09, 0.2, 0.03, STEEL); f.box(u, 0.79, 0.03, 0.05, 0.06, 0.02, DARK); } } for (const u of [-0.5, 0, 0.5]) f.box(u, 0.08, 0, 0.04, 0.76, 0.02, shade(T, 0.85)); if (!yaw) f.word(s > 0 ? "FLARES" : "SIGNALS", 0, 0.44, 0.17, s > 0 ? WHITE : 0x24384a, 0.024); }
    for (const [yaw, z] of [[0, 42.4], [Math.PI, 41.6]] as const) { const f = fit(g, [-3.8, y, z], yaw), T = SEA_GREEN; for (const u of [-0.37, 0.37]) { f.flat(u, 0.08, 0.005, 0.7, 0.94, BLACK); f.box(u, 0.09, 0, 0.68, 0.92, 0.018, shade(T, u < 0 ? 1.04 : 0.96)); louvres(f, u, 0.62, 0.02, 0.44, 0.26, 4, T); f.box(u < 0 ? -0.09 : 0.09, 0.42, 0.018, 0.03, 0.13, 0.03, DARK); } if (!yaw) f.word("BATTERY", 0, 0.24, 0.12, WHITE, 0.022); }
  });
}
/** The breakwater on the bow, held up from behind by brackets. */
export function breakwater(k: Kit, s: 1 | -1, y: number) {
  const yaw = s * 0.32;
  instead(k, () => { k.box(P, s * 4.9, y, -45.0 + 0.28, 7.6, 1.2, 0.08, { yaw, tint: WHITE, bevel: 0.01 }); for (let i = 0; i < 6; i++) { const t = -3.3 + i * 1.3; k.box(P, s * 4.9 + Math.cos(yaw) * t - Math.sin(yaw) * 0.2, y, -44.72 - Math.sin(yaw) * t - Math.cos(yaw) * 0.2, 0.03, 1.1, 0.4, { yaw, solid: false, bevel: 0, tint: WHITE }); } }, (g) => {
    g.box(P, s * 4.9, y, -44.72, 7.6, 1.2, 0.08, { yaw, solid: false, tint: WHITE, bevel: 0.01 }); const f = fit(g, [s * 4.9, y, -44.72], yaw + Math.PI); f.box(0, 1.18, -0.08, 7.64, 0.05, 0.16, GREY); f.back(0, 1.18, -0.08, 7.64, 0.05, GREY); f.flat(0, 0, 0.046, 7.56, 0.12, SEA_GREEN); f.back(0, 0, -0.046, 7.56, 0.12, SEA_GREEN);
    each(6, (_, i) => { const u = -3.3 + i * 1.3, w = 0.014; for (const n of [1, -1]) f.face(n > 0 ? [[u + w, 0, 0.46], [u + w, 0, 0.04], [u + w, 1.12, 0.04], [u + w, 1.12, 0.1]] : [[u - w, 0, 0.04], [u - w, 0, 0.46], [u - w, 1.12, 0.1], [u - w, 1.12, 0.04]], [n, 0, 0], WHITE); f.face([[u - w - 0.03, 0, 0.46], [u + w + 0.03, 0, 0.46], [u + w + 0.03, 1.12, 0.1], [u - w - 0.03, 1.12, 0.1]], [0, 0.31, 0.95], shade(WHITE, 0.9)); });
  });
}
/** The foot of the foremast and of the four legs round it, and the hinges and clips on the hatch beside it. */
export function foredeck(k: Kit, y: number) {
  seen(k, (g) => {
    lathe(g, P, [0, y, -48.6], [[0.62, 0], [0.62, 0.035], [0.4, 0.045], [0.345, 0.2]], { seg: 20, tint: BUFF }); bolts(g, [0, y + 0.035, -48.6], 0.52, 8, 0.03, DARK); for (const v of [1.7, 3.4]) lathe(g, P, [0, y + v, -48.6], [[0.33 - v * 0.012, 0], [0.348 - v * 0.012, 0.01], [0.348 - v * 0.012, 0.04], [0.33 - v * 0.012, 0.05]], { seg: 16, tint: shade(BUFF, 0.8) });
    for (const x of [-2.01, 2.01]) for (const z of [-50.45, -47.05]) { g.box(P, x, y, z, 0.36, 0.03, 0.36, { solid: false, bevel: 0, tint: shade(BUFF, 0.8) }); bolts(g, [x, y + 0.03, z], 0.19, 4, 0.02, DARK, TAU / 8); }
    const f = fit(g, [4.6, y, -40.45], 0), b = fit(g, [4.6, y, -42.35], Math.PI); for (const u of [-0.6, 0.6]) { f.box(u, 0.28, 0, 0.08, 0.26, 0.05, DARK); f.bar([u, 0.36, 0.05], [u, 0.6, 0.11], 0.016, STEEL, 5); f.knob(u, 0.36, 0.05, [[0.03, 0], [0, 0.02]], STEEL, 6); b.box(u, 0.42, 0, 0.22, 0.16, 0.1, DARK); f.pot(u, 0.6, -0.2, [[0.075, 0], [0.07, 0.03], [0.03, 0.035], [0.03, 0.09], [0.06, 0.1], [0, 0.11]], DARK, 9); } f.flat(0, 0.14, 0.006, 1.86, 0.02, shade(GREY, 0.8)); f.word("STORE", 0, 0.2, 0.17, WHITE, 0.008); f.bar([-0.25, 0.63, -0.5], [0.25, 0.63, -0.5], 0.018, STEEL, 5); for (const u of [-0.25, 0.25]) f.bar([u, 0.6, -0.5], [u, 0.635, -0.5], 0.018, STEEL, 5);
  });
}

/** The hold's sides: painted steel, a rusty strip along the bottom where the bilge gets at it, no two panels between frames alike. */
export function holdSides(k: Kit, X: number, Z: number, y0: number, y1: number, tint: number) {
  instead(k, () => { for (const s of [1, -1]) { k.slab("stained", s * X, s * (X + 0.2), y0, y1, -Z, Z, { bevel: 0, tint }); k.slab("stained", -X, X, y0, y1, s * Z, s * (Z + 0.2), { bevel: 0, tint }); } }, (g) => {
    for (const [p, yaw, half] of [[[X, y0, 0], -Math.PI / 2, Z], [[-X, y0, 0], Math.PI / 2, Z], [[0, y0, Z], Math.PI, X], [[0, y0, -Z], 0, X]] as [V3, number, number][]) {
      const f = fit(g, p, yaw), n = Math.round((half * 2) / 2.5), w = (half * 2) / n; for (let i = 0; i < n; i++) { const u = -half + (i + 0.5) * w, l = luck(f.at(u, 0, 0)), low = l.pick([0.72, 0.8, 0.8, 0.95]); f.flat(u, 0, 0, w, low, near(l, tint, 0.14), "stained"); f.flat(u, low, 0, w, y1 - y0 - low, near(l, l.one(7) ? 0x8c7f70 : shade(tint, 0.92), 0.07)); f.box(u, low - 0.03, 0, w - 0.02, 0.06, 0.03, shade(tint, 0.72)); }
    }
  });
}
/** A bulkhead made the same way, for where both faces show. */
export function split(k: Kit, axis: "x" | "z", fixed: number, a: number, b: number, y0: number, y1: number, t: number, gaps: Opening[], tint: number) {
  instead(k, () => k.wall("stained", axis, fixed, a, b, y0, y1, t, gaps, { tint }), (g) => { const low = 0.8; g.wall("stained", axis, fixed, a, b, y0, y0 + low, t, gaps, { tint }); g.wall(P, axis, fixed, a, b, y0 + low, y1, t, gaps.map((o) => ({ ...o, h: o.h - low })), { tint: shade(tint, 0.92) }); g.wall(P, axis, fixed, a, b, y0 + low - 0.03, y0 + low + 0.03, t + 0.03, gaps, { tint: shade(tint, 0.72) }); });
}
/** Two pipes down each side of the hold, run through the frames and not through the cargo, with joints and stop valves. */
export function mains(k: Kit, X: number, Z: number, y0: number) {
  for (const s of [1, -1]) for (const [y, r, t] of [[1.5, 0.08, 0x3f6f52], [1.28, 0.05, 0x9a4a35]] as const) instead(k, () => rod(k, [s * (X - 0.45), y, -Z], [s * (X - 0.45), y, Z], r, t, P, 10), (g) => {
    const x = s * (X - 0.15), f = fit(g, [x, y, 0], (-s * Math.PI) / 2); rod(g, [x, y, -Z], [x, y, Z], r, t, P, 10); for (const z of [-16.2, -8.7, 3.7, 11.2, 18.7]) { const c = z + (r > 0.06 ? 0 : 0.35); rod(g, [x, y, c - 0.03], [x, y, c + 0.03], r + 0.04, shade(t, 0.8), P, 12); }
    const v = r > 0.06 ? 6.1 : -13.8; f.knob(s * v, 0, 0, [[r + 0.02, 0], [r * 0.9, 0.1], [0.025, 0.11], [0.02, 0.17]], t, 9); handwheel(f, s * v, 0, 0.17, 0.1, r > 0.06 ? RED : YELLOW);
  });
  // what the welder was seeing by: a hand lamp hooked on a frame, its lead trailing off across the floor
  instead(k, () => k.box("lampCool", -9.62, 0.35, -19.3, 0.03, 0.05, 0.5, { solid: false, bevel: 0 }), (g) => {
    const f = fit(g, [-9.7, 0.35, -19.3], Math.PI / 2); f.box(0, -0.04, 0, 0.66, 0.13, 0.05, YELLOW); f.box(0, 0, 0.05, 0.5, 0.05, 0.035, 0xffffff, "lampCool"); for (const u of [-0.29, 0.29]) f.box(u, -0.045, 0.02, 0.06, 0.14, 0.08, BLACK); f.bar([0, 0.09, 0.02], [0, 0.3, -0.03], 0.012, STEEL, 5); for (const u of [-0.12, 0.12]) f.bar([u, -0.05, 0.095], [u, 0.1, 0.095], 0.006, DARK, 3);
    limb(g, "paint", [[-9.68, 0.3, -18.98], [-9.66, -0.2, -18.9], [-9.5, y0 + 0.02, -18.7], [-9.1, y0 + 0.02, -19.1], [-8.5, y0 + 0.02, -18.9], [-8, y0 + 0.02, -19.3]], () => 0.014, 5, { solid: false, soup: false, crease: -0.5, tint: 0xb8643a });
  });
}
/** Straps from the car's corners to rings in the floor, each with its ratchet. */
export function straps(k: Kit, y: number) {
  instead(k, () => { for (const e of [1, -1]) rod(k, [5.4, y + 0.02, 18.6 + e * 1.4], [8.6, y + 0.02, 18.6 + e * 1.4], 0.02, 0xb8643a); }, (g) => {
    for (const e of [1, -1]) for (const s of [1, -1]) { const a: V3 = [7 + s * 1.5, y + 0.05, 18.6 + e * 1.95], b: V3 = [7 + s * 0.7, y + 0.46, 18.6 + e * 1.3], m = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = -Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), c = m(0.5), q = m(0.3); g.box("cloth", c[0], c[1], c[2], 0.05, 0.008, L, { yaw, pitch, solid: false, bevel: 0, tint: 0xc87a34 }); g.box(P, q[0], q[1] - 0.01, q[2], 0.075, 0.05, 0.16, { yaw, pitch, solid: false, bevel: 0.01, tint: STEEL }); ring(g, [a[0], y + 0.05, a[2]], [Math.sin(yaw), 0, Math.cos(yaw)], [0, 1, 0], 0.045, 0.013, DARK, 8, 4); g.box(P, a[0], y, a[2], 0.16, 0.02, 0.12, { yaw, solid: false, bevel: 0, tint: GREY }); }
  });
}
/** What's kept on the store's shelf: tins of paint, two boxes and a coil of line. `p` is the middle of its front edge. */
export function stock(k: Kit, p: V3, yaw: number) {
  seen(k, (g) => {
    const f = fit(g, p, yaw, "paint"), l = luck(p); for (const [u, v] of [[-0.34, 1.13], [-0.12, 1.13], [0.3, 0.64]] as const) { const T = l.pick([RED, SEA_GREEN, BUFF, 0x2b4468]), a = l(0.08, 0.1); f.pot(u, v, l(-0.24, -0.16), [[a, 0], [a, 0.03], [a, 0.17], [a, 0.2], [a * 0.8, 0.19], [0, 0.19]], (_, j) => rgb(j === 1 || j === 2 ? T : STEEL), 12); }
    f.box(-0.18, 0.13, -0.36, 0.44, 0.26, 0.32, 0xa88a5c); f.flat(-0.18, 0.13, -0.037, 0.05, 0.26, 0xe6e0cc); f.box(0.2, 1.64, -0.34, 0.34, 0.2, 0.28, 0x8a744c);
    lathe(g, "paint", f.at(-0.16, 0.64, -0.2), [[0.17, 0], [0.19, 0.03], [0.17, 0.06], [0.19, 0.09], [0.16, 0.13], [0.11, 0.1], [0.1, 0.01]], { seg: 14, tint: (_, j) => rgb(0xb8a988, j % 2 ? 1 : 0.45) });
  });
}
/** The shield at the corner of the wing: an edge all round, and a letter for which side of the ship this is. */
export function shield(k: Kit, s: 1 | -1, y: number) {
  seen(k, (g) => { const f = fit(g, [s * 14.51, y, 34.06], 0); f.box(0, 1.09, 0, 0.62, 0.03, 0.03, GREY); for (const e of [1, -1]) f.box(e * 0.29, 0.03, 0, 0.04, 1.06, 0.02, GREY); f.box(0, 0.03, 0, 0.54, 0.04, 0.02, GREY); f.flat(0, 0.36, 0.004, 0.42, 0.5, s > 0 ? 0x2f6f4c : 0x96382b); f.word(s > 0 ? "S" : "P", 0, 0.45, 0.32, WHITE, 0.012); });
}
