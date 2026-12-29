/** What makes a room somebody's: a fire that burns, a table in use, things on the walls. Only looked at, all of it. */
import { WALLED, type Kit } from "../../kit";
import { on, spot, step, type Face } from "../../parts/forms";
import { billows, blend, lathe, luck, lump, near, pare, seen, uneven, type Luck } from "../../parts/hand";
import { against } from "../../parts/fronts";
import { mix, noise, placed, rgb, skin, stick, type V2, type V3 } from "../../parts/mesh";
import { bottle, crock, fruit, mug, posy, scrap, write } from "../../parts/odds";

/** A flat piece on a wall, from corners given as [along, up]. */
const cut = (f: Face, o: number, tint: number, ...pts: V2[]) => scrap(f.k, pts.map(([u, y]) => spot(f, u, y, o)), tint);
const bit = (g: Kit, s: Parameters<Kit["box"]>[0], x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: object = {}) => g.box(s, x, y, z, w, h, d, { solid: false, bevel: 0, tint, ...o });

/** Logs and embers for a hearth, drawn round its middle with the wall at z 0. */
function fire(g: Kit, l: Luck) {
  lump(g, "paint", [0, 0.045, 0.25], [0.3, 0.075, 0.15], (u, j) => { const t = noise(u * 11, j * 2.3); return t > 0.55 ? [0.16, 0.13, 0.12] : [0.035, 0.03, 0.03]; }, { seg: 11, rows: 3, dent: uneven(l, 0.2) });
  for (let i = 0; i < 9; i++) { const a = l(0, 6.28), q = l(0.04, 0.24); g.box("lampAmber", Math.cos(a) * q, 0.085 + l(0, 0.035) - q * 0.12, 0.25 + Math.sin(a) * q * 0.5, l(0.025, 0.06), l(0.02, 0.035), l(0.025, 0.05), { solid: false, bevel: 0, yaw: a, roll: l(-0.4, 0.4) }); }
  for (const [x0, z0, x1, z1, y0, y1, r] of [[-0.3, 0.2, 0.28, 0.27, 0.12, 0.13, 0.045], [-0.24, 0.33, 0.3, 0.2, 0.15, 0.2, 0.04], [0.05, 0.36, -0.1, 0.15, 0.17, 0.36, 0.036]] as const) { const d = [x1 - x0, y1 - y0, z1 - z0] as const, L = Math.hypot(...d); lathe(g, "wood", [x0, y0, z0], [[0, 0], [r, 0.004], [r * 0.92, L], [0, L + 0.004]], { seg: 7, yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), tint: (u, j) => (j === 0 || j === 3 ? [0.3, 0.16, 0.08] : noise(u * 9 + r * 99, j) > 0.5 ? [0.1, 0.075, 0.06] : [0.3, 0.2, 0.14]) }); }
  // firedogs
  for (const e of [-0.27, 0.27]) { bit(g, "enamel", e, 0.0, 0.42, 0.03, 0.2, 0.03, 0x2b3036); bit(g, "enamel", e, 0.05, 0.27, 0.025, 0.025, 0.3, 0x2b3036); g.cyl("zinc", e, 0.2, 0.42, 0.024, 0.016, 0.04, 7, { solid: false, tint: 0xc8a050 }); }
  // the poker, and wood for the evening
  stick(g, "enamel", [0.72, 0.055, 0.66], [0.79, 0.8, 0.5], 0.018, 0.018, 0x2b3036); for (let i = 0; i < 5; i++) { const x = -0.62 + (i % 3) * 0.12 + (i > 2 ? 0.06 : 0), y = 0.105 + (i > 2 ? 0.1 : 0), r = l(0.045, 0.058), c = rgb(near(l, 0x9a7050, 0.15)); lathe(g, "wood", [x, y, 0.48], [[r, 0], [r, 0.34]], { seg: 7, pitch: Math.PI / 2, tint: () => c }); lathe(g, "woodLight", [x, y, 0.48], [[r, 0.34], [0, 0.342]], { seg: 7, pitch: Math.PI / 2, tint: (_, j) => (j ? [0.8, 0.6, 0.38] : [0.55, 0.4, 0.25]) }); }
}
/** What people were doing at a table when they were called away. `p` is the middle of its top. */
function table(g: Kit, p: V3, yaw: number, l: Luck, kind: number) {
  placed(g, p, yaw, () => {
    const card = (x: number, z: number, a: number, tint: number, w = 0.03, h = 0.043, y = 0.003) => { const c = Math.cos(a), s = Math.sin(a), P = (u: number, v: number): V3 => [x + c * u + s * v, y, z - s * u + c * v]; scrap(g, [P(-w, h), P(w, h), P(w, -h), P(-w, -h)], tint); };
    if (kind === 0) { for (const e of [-1, 1]) for (let i = 0; i < 5; i++) card(e * 0.05 + i * 0.024 - 0.05, e * 0.24, e * (0.5 - i * 0.22), l.pick([0xf4eee0, 0xf4eee0, 0xa83028]), 0.03, 0.043, 0.003 + i * 0.001); for (let i = 0; i < 7; i++) card(l(-0.2, 0.05), l(-0.1, 0.1), l(0, 3), l.pick([0xf4eee0, 0xf0e4d0, 0xa83028]), 0.03, 0.043, 0.002 + i * 0.001); bit(g, "cloth", 0.2, 0, 0.02, 0.06, 0.018, 0.088, 0xa83028); for (let i = 0; i < 5; i++) g.cyl("paint", 0.3 + l(-0.05, 0.05), 0, -0.16 + l(-0.05, 0.05), 0.017, 0.017, 0.006 * (1 + i % 3), 8, { solid: false, tint: l.pick([0xd8b048, 0xc83c28, 0x3f6f8a]) }); mug(g, [-0.38, 0, 0.2], l); mug(g, [0.36, 0, 0.14], l); }
    else if (kind === 1) { for (const [x, z] of [[-0.12, 0.2], [0.1, -0.2]] as const) { lathe(g, "paint", [x, 0, z], [[0.05, 0], [0.115, 0.016], [0.108, 0.018], [0.06, 0.006], [0, 0.006]], { seg: 14, tint: (_, j) => (j === 1 ? [0.16, 0.26, 0.42] : [0.82, 0.8, 0.74]) }); stick(g, "zinc", [x + 0.15, 0.008, z - 0.08], [x + 0.15, 0.008, z + 0.08], 0.012, 0.005, 0xd0d8dc); stick(g, "zinc", [x - 0.15, 0.008, z - 0.08], [x - 0.15, 0.008, z + 0.08], 0.014, 0.005, 0xd0d8dc); } lump(g, "cloth", [-0.36, 0.03, -0.02], [0.13, 0.07, 0.075], (u, j) => { const t = 0.75 + 0.3 * noise(u * 9, j); return [0.62 * t, 0.36 * t, 0.15 * t]; }, { seg: 9, rows: 3 }); bit(g, "woodLight", -0.36, 0, -0.02, 0.36, 0.018, 0.2, 0xd8b080); fruit(g, "apple", [0.38, 0.035, 0.12], l); fruit(g, "apple", [0.33, 0.035, 0.19], l); mug(g, [0.27, 0, -0.17], l); }
    else if (kind === 2) { // a plan of the other side, held down by what was to hand
      card(-0.02, 0, 0.12, 0xe8dcb8, 0.3, 0.2, 0.002); for (const [x, z, w, h] of [[-0.1, -0.09, 0.09, 0.035], [0.13, -0.09, 0.05, 0.035], [-0.02, 0.11, 0.17, 0.03]] as const) card(x, z, 0.12, 0xb8a078, w, h, 0.003); card(0, 0.01, 0.12, 0x5a8aa0, 0.28, 0.018, 0.0032); for (const [x, z, a] of [[-0.14, 0.06, 0.7], [-0.09, 0.03, 0.9], [0.02, -0.05, 0.4]] as const) card(x, z, a, 0xb83028, 0.004, 0.035, 0.004); mug(g, [-0.27, 0, 0.17], l); bottle(g, [0.26, 0, -0.16], l); stick(g, "wood", [0.06, 0.006, 0.12], [0.2, 0.01, 0.06], 0.008, 0.008, 0xd8a030); }
    else { posy(g, [-0.14, 0, 0.04], l, 7); for (const [x, z, a, c] of [[0.02, 0.2, 0.3, 0x8a3a30], [0.03, 0.2, 0.1, 0x3a5a6a]] as const) bit(g, "cloth", x, c === 0x3a5a6a ? 0.032 : 0, z, 0.15, 0.03, 0.21, c, { yaw: a }); mug(g, [-0.36, 0, -0.14], l); lathe(g, "zinc", [0.36, 0, 0.02], [[0.07, 0], [0.07, 0.012], [0.016, 0.018], [0.014, 0.06], [0.022, 0.07]], { seg: 9, tint: 0xc8a050 }); g.cyl("limewash", 0.36, 0.06, 0.02, 0.013, 0.012, 0.09, 7, { solid: false, tint: 0xf8f0d8 }); }
  });
}
/** Goes round the furniture that was just put in and gives it something to do. `from` is how many models there were before. */
export function busy(k: Kit, from: number) {
  seen(k, (g) => { let n = 0;
    for (const p of k.props.slice(from)) {
      if (p.id === "wooden_table_02") table(g, [p.pos[0], p.pos[1] + 0.803, p.pos[2]], p.yaw, luck(p.pos, 31), n++ % 4);
      else if (p.id === "brass_vase_03") { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), q: V3 = [p.pos[0] + c * 0.6 - s * 0.28, p.pos[1] - 1.23, p.pos[2] - s * 0.6 - c * 0.28], l = luck(q, 32); placed(g, q, p.yaw, () => { fire(g, l); crock(g, l.pick(["jar", "jug", "vase"]), [0.55, 1.23, 0.27], 0.07, 0.16, l); lathe(g, "zinc", [0.2, 1.23, 0.27], [[0.05, 0], [0.05, 0.01], [0.014, 0.02], [0.012, 0.12], [0.024, 0.13]], { seg: 8, tint: 0xc8a050 }); g.cyl("limewash", 0.2, 1.35, 0.27, 0.012, 0.011, 0.08, 6, { solid: false, tint: 0xf8f0d8 }); }); }
    }
  });
}
/** Corners given left to right as the numbers run, put the way round that faces the room. */
const facing = (f: Face, pts: V2[]) => (f.side === "z-" || f.side === "x+" ? [...pts].reverse() : pts);
const plane = (f: Face, s: "wood" | "limewash", pts: V2[], o: number, tint: number) => { const q = facing(f, pts), [x, z] = step(f.side); f.k.poly(s, q.map(([u, y]) => spot(f, u, y, o)), [x, 0, z], q, tint, false); };
const SKY = [0xa8c4d0, 0xd8b890, 0xc8d4d0, 0x8aa8b8] as const;
/** A picture in a frame, a little off straight: a boat, some hills, or a relation nobody liked. */
export function picture(f: Face, u: number, y: number, w: number, h: number, kind: number) {
  const l = luck(spot(f, u, y, 0), 33), tilt = l(-0.035, 0.035), P = (a: number, b: number): V2 => [u + a * Math.cos(tilt) - b * Math.sin(tilt), y + a * Math.sin(tilt) + b * Math.cos(tilt)], quad = (a0: number, a1: number, b0: number, b1: number, c: number, o = 0.02) => cut(f, o, c, P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)), W = w / 2, H = h / 2;
  if (kind === 2) { quad(-W, W, -H, H, 0x3a3028); cut(f, 0.022, 0x2a3440, P(-W * 0.75, -H), P(W * 0.75, -H), P(W * 0.42, -H * 0.2), P(-W * 0.42, -H * 0.2)); const ring = (r: number, q: number, b: number, c: number, o: number) => cut(f, o, c, ...Array.from({ length: 9 }, (_, i): V2 => P(Math.cos((i / 9) * 6.283) * r, b + Math.sin((i / 9) * 6.283) * q))); ring(W * 0.3, H * 0.4, H * 0.16, 0xc89878, 0.024); quad(-W * 0.5, W * 0.5, H * 0.3, H * 0.36, 0x3a2c22, 0.027); cut(f, 0.026, 0x4a3828, P(-W * 0.3, H * 0.33), P(W * 0.3, H * 0.33), P(W * 0.24, H * 0.74), P(-W * 0.24, H * 0.74)); for (const e of [-1, 1]) { quad(e * W * 0.13 - W * 0.035, e * W * 0.13 + W * 0.035, H * 0.19, H * 0.235, 0x1a1614, 0.026); cut(f, 0.027, 0x6a5038, P(0, H * 0.03), P(e * W * 0.2, -H * 0.05), P(e * W * 0.06, -H * 0.07)); } cut(f, 0.026, 0xa87858, P(-W * 0.05, H * 0.05), P(W * 0.05, H * 0.05), P(0, H * 0.2)); cut(f, 0.024, 0xd8d0c0, P(-W * 0.1, -H * 0.2), P(W * 0.1, -H * 0.2), P(0, -H * 0.5)); }
  else { const sky = l.pick(SKY); quad(-W, W, -H, H, sky); if (kind === 0) { quad(-W, W, -H, -H * 0.2, blend(sky, 0x2f5a68, 0.7), 0.022); cut(f, 0.024, 0x6a3a28, P(-W * 0.4, -H * 0.15), P(-W * 0.28, -H * 0.38), P(W * 0.3, -H * 0.38), P(W * 0.45, -H * 0.12)); cut(f, 0.025, 0xf0e8d8, P(0, -H * 0.1), P(W * 0.38, -H * 0.08), P(0, H * 0.7)); cut(f, 0.025, 0xe0d0b8, P(-W * 0.05, -H * 0.1), P(-W * 0.05, H * 0.55), P(-W * 0.3, -H * 0.08)); } else { cut(f, 0.022, 0x7a94a0, P(-W, -H * 0.2), P(W, -H * 0.2), P(W * 0.6, H * 0.35), P(W * 0.1, H * 0.05), P(-W * 0.45, H * 0.5)); cut(f, 0.024, 0x6a8048, P(-W, -H), P(W, -H), P(W, -H * 0.05), P(0, -H * 0.3), P(-W, H * 0.02)); cut(f, 0.026, 0xb08858, P(W * 0.05, -H), P(W * 0.35, -H), P(W * 0.12, -H * 0.28), P(W * 0.07, -H * 0.28)); } }
  const t = near(l, l.pick([0xc89a50, 0x6a4430, 0x8a5c40]), 0.1), F = 0.045; for (const [a, b, c, d] of [[-W - F, W + F, H, H + F], [-W - F, W + F, -H - F, -H], [-W - F, -W, -H, H], [W, W + F, -H, H]] as const) { plane(f, "wood", [P(a, c), P(b, c), P(b, d), P(a, d)], 0.034, t); }
}
/** A rail of hooks with what people came in wearing. */
export function coats(f: Face, u: number, y: number, n: number) {
  const l = luck(spot(f, u, y, 0), 34), w = n * 0.34; pare(f.k, () => on(f, "wood", u, y, 0.014, w, 0.11, 0.028, { tint: 0x7a5238 }), against(f));
  for (let i = 0; i < n; i++) { const x = u - w / 2 + 0.17 + i * 0.34; on(f, "zinc", x, y + 0.035, 0.06, 0.018, 0.018, 0.08, { tint: 0xb0a080 }); if (l.one(4)) continue; const c = l.pick([0x4a5a48, 0x6a4a34, 0x34425a, 0x8a3a30, 0xa88a58]), long = l(0.75, 1.05), W = l(0.15, 0.19), U = 6;
    if (l.one(4)) { const [a, b, d] = spot(f, x, y + 0.02, 0.1); lathe(f.k, "cloth", [a, b, d], [[0.17, -0.02], [0.165, 0], [0.095, 0.012], [0.085, 0.11], [0, 0.12]], { seg: 10, tint: c, pitch: 0 }); continue; }
    const P = Array.from({ length: U + 1 }, (_, a) => Array.from({ length: 5 }, (_, b): V3 => { const s = 1 - a / U * 2, v = b / 4, q = [0.12, 0.8, 0.86, 0.95, 1.08][b]!, o = 0.03 + (1 - s * s) * [0.05, 0.1, 0.1, 0.09, 0.08][b]! + Math.sin(a * 2.1 + i) * 0.014 * v; return spot(f, x - s * W * q, y + 0.03 - v * long - (b === 1 ? -0.12 : 0) * Math.abs(s), o); })); skin(f.k, "cloth", P, { solid: false, crease: -0.2, tint: (a, b) => { const e = rgb(c), t = (0.62 + 0.3 * Math.sin((a / U) * Math.PI)) * (1.05 - b * 0.05) * (a === 3 ? 0.6 : 1); return [e[0] * t, e[1] * t, e[2] * t]; } }); }
}
/** A shelf on brackets with pots, tins and whatever else wants keeping off the floor. */
export function shelf(f: Face, u: number, y: number, w: number) {
  const l = luck(spot(f, u, y, 0), 35); pare(f.k, () => on(f, "wood", u, y, 0.11, w, 0.032, 0.22, { tint: 0x9a7450 }), against(f)); for (const e of [-1, 1]) { const a = spot(f, u + e * w * 0.38, y - 0.19, 0.012), b = spot(f, u + e * w * 0.38, y, 0.19); stick(f.k, "wood", a, b, 0.03, 0.03, 0x7a5238); }
  for (let x = u - w / 2 + 0.1; x < u + w / 2 - 0.08; x += l(0.16, 0.26)) { const p = spot(f, x, y + 0.032, 0.11 + l(-0.02, 0.02)), t = l(); if (t < 0.55) crock(f.k, l.pick(["jar", "bowl", "jug", "vase"]), p, l(0.05, 0.075), l(0.1, 0.2), l, { seg: 7 }); else if (t < 0.7) bottle(f.k, p, l); else if (t < 0.85) mug(f.k, p, l); else for (let i = 0; i < 3; i++) on(f, "cloth", x + i * 0.034, y + 0.032, 0.1, 0.03, l(0.17, 0.23), 0.15, { tint: l.pick([0x8a3a30, 0x3a5a6a, 0xc8a050, 0x5a7a4a]) }); }
}
/** A clock that stopped at a different time from every other. */
export function clock(f: Face, u: number, y: number, r = 0.17) {
  const l = luck(spot(f, u, y, 0), 36), [x, z] = step(f.side), disc = (q: number, o: number, s: "limewash" | "wood", c: number) => { const P = Array.from({ length: 16 }, (_, i): V2 => { const a = (i / 16) * Math.PI * 2; return [u + Math.cos(a) * q, y + Math.sin(a) * q]; }); plane(f, s, P, o, c); };
  pare(f.k, () => { const p = spot(f, u, y, 0); f.k.cyl("wood", ...p, r + 0.03, r + 0.022, 0.05, 16, { solid: false, yaw: Math.atan2(x, z), pitch: Math.PI / 2, tint: 0x6a4430 }); }, against(f)); disc(r, 0.053, "limewash", 0xf4ecd8);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, c = Math.cos(a), s = Math.sin(a), w = i % 3 ? 0.004 : 0.008; cut(f, 0.056, 0x2a2420, [u + c * r * 0.8 - s * w, y + s * r * 0.8 + c * w], [u + c * r * 0.93 - s * w, y + s * r * 0.93 + c * w], [u + c * r * 0.93 + s * w, y + s * r * 0.93 - c * w], [u + c * r * 0.8 + s * w, y + s * r * 0.8 - c * w]); }
  for (const [q, w] of [[0.5, 0.009], [0.78, 0.006]] as const) { const a = l(0, 6.28), c = Math.cos(a), s = Math.sin(a); cut(f, 0.059, 0x1a1614, [u - s * w, y + c * w], [u + s * w, y - c * w], [u + c * r * q, y + s * r * q]); }
}
/** A strip of carpet, worn down the middle where everybody walks, with its ends frayed. */
export function runner(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number, ground: number, edge: number) {
  const n = Math.round((z1 - z0) / 0.55), a = rgb(ground), b = rgb(edge), c = rgb(blend(ground, 0xe8d8b0, 0.55)), xs = [0, 0.07, 0.12, 0.5, 0.88, 0.93, 1], l = luck([x0, y, z0], 37);
  const P = xs.map((t) => Array.from({ length: n + 1 }, (_, j): V3 => { const v = j / n, z = mix(z1, z0, v); return [mix(x0, x1, t) + 0.02 * Math.sin(z * 1.7), y + 0.004 + (t > 0 && t < 1 ? 0.006 : 0), z]; }));
  skin(g, "cloth", P, { solid: false, crease: -0.5, sharp: true, tint: (i, j) => { const w = i === 2 || i === 3 ? 0.68 + 0.5 * noise(j * 0.7, i + x0) : 0.85, h = i === 0 || i === 5 ? b : i === 1 || i === 4 ? c : j % 4 === 0 ? c : j % 4 === 2 ? b : a; return [h[0] * w, h[1] * w, h[2] * w]; } });
  for (const [z, s] of [[z0, -1], [z1, 1]] as const) for (let i = 0; i < 16; i++) { const x = mix(x0 + 0.02, x1 - 0.02, i / 15) + 0.02 * Math.sin(z * 1.7); scrap(g, [[x - 0.018, y + 0.004, z], [x + 0.018, y + 0.004, z], [x + l(-0.03, 0.03), y + 0.003, z + s * l(0.05, 0.09)]], 0xd8c8a0); }
}
/** A rail over an open window, with rings, for curtains that hung from nothing. */
export function rod(g: Kit, a: V3, b: V3, out: readonly [number, number]) { stick(g, "wood", a, b, 0.035, 0.035, 0x7a5238); for (const p of [a, b]) g.box("wood", p[0], p[1] - 0.045, p[2], 0.055, 0.055, 0.055, { solid: false, bevel: 0.012, tint: 0x8a6448 }); for (const t of [0.08, 0.92]) { const p: V3 = [mix(a[0], b[0], t), a[1] - 0.02, mix(a[2], b[2], t)]; stick(g, "wood", p, [p[0] + out[0] * 0.12, p[1], p[2] + out[1] * 0.12], 0.025, 0.03, 0x7a5238); } }
/** A curtain pushed to one side of an open window, `wide` from `a` toward `b`, gathered on its rod and hanging in folds. */
export function curtain(g: Kit, a: V3, b: V3, wide: number, drop: number, out: readonly [number, number], tint: number) {
  const l = luck(a, 39), L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, c = rgb(near(l, tint, 0.08)), U = 8, s = l(0, 6), P = Array.from({ length: U + 1 }, (_, i) => [1, 0.55, 0].map((v): V3 => { const d = (i / U) * wide * (v ? 1 + v * 0.18 : 1) + 0.03, f = (i % 2 ? 0.045 : -0.01) + Math.sin(i * 1.7 + s) * 0.008 * v; return [a[0] + ux * d - out[0] * f, a[1] - 0.01 - v * drop - Math.sin(i + s) * 0.008 * v, a[2] + uz * d - out[1] * f]; }));
  billows(g, () => skin(g, "cloth", P, { solid: false, crease: 0.2, tint: (i, j) => { const t = (i % 2 ? 1.06 : 0.62) * (0.88 + j * 0.06); return [c[0] * t, c[1] * t, c[2] * t]; } }), (p) => WALLED * (a[1] - p[1]));
}
/** Something somebody chalked up. */
export function chalk(f: Face, text: string, u: number, y: number, high: number, tint = 0xe8e4d8) { const [x, z] = step(f.side); write(f.k, text, spot(f, u, y, 0.006), [z, 0, -x], [0, 1, 0], high, tint, { l: luck(spot(f, u, y, 0), 38), middle: true }); }
