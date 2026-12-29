import { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { flat } from "../../shapes";
import { beam, on, paint, spot, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { blend, aglow, instead, lathe, type Luck, near, pare, seen } from "../../parts/hand";
import { batch, mix, rgb, skin } from "../../parts/mesh";
import { surround } from "../../parts/buildings";
import { hung } from "../../parts/hung";
import { pendant, SHADE } from "../../parts/inside";
import { shade } from "../../steelwork";
import { wallLamp } from "../../parts/ways";

/*
 * What the opera house's own joiners, drapers and gilders use. All of it draws from the scans the map has already, and most of it costs no more than the plain box it stands in for.
 */

const TAU = Math.PI * 2, GOLD = 0xe0b458;
/** Lays a scan on `by` times finer, or a quarter turn round, over whatever `make` draws in `s`. No triangles. */
export function laid(k: Kit, s: SurfaceId, make: () => void, by = 1, turn = false) { const from = k.batches.get(s)?.uv.length ?? 0; make(); const uv = k.batches.get(s)?.uv ?? []; for (let i = from; i < uv.length; i += 2) { const u = uv[i]!, v = uv[i + 1]!; uv[i] = (turn ? v : u) * by; uv[i + 1] = (turn ? -u : v) * by; } }
/** Velvet: the carpet's scan so fine that only its nap is left. At its own size the knots are as big as walnuts. */
export function plush(k: Kit, make: () => void) { const from = k.batches.get("carpet")?.uv.length ?? 0; make(); const uv = k.batches.get("carpet")?.uv ?? []; for (let i = from; i < uv.length; i += 2) { const u = uv[i]! * 9, v = uv[i + 1]! * 9; uv[i] = u * 0.8 - v * 0.6; uv[i + 1] = u * 0.6 + v * 0.8; } }
/** Boards that lie along a rail or a shelf. Left alone they'd stand on end in it. */
export const lying = (k: Kit, make: () => void) => laid(k, "wood", make, 1, true);
/** Basketwork, out of a parquet floor. */
export const wicker = (k: Kit, make: () => void) => laid(k, "parquet", make, 3.4);

export interface Copy { p: V3; yaw?: number; /** multiplies the colour of one surface, or of all of them */ tint?: V3; only?: SurfaceId }
/** A thing made once, to be set down as often as you like. Far quicker than building each. */
export function mould(make: (g: Kit) => void) { const g = new Kit(); g.drawnOnly = true; make(g); return g; }
export function cast(k: Kit, m: Kit, all: readonly Copy[]) {
  for (const [s, a] of m.batches) { const b = batch(k, s), n = a.pos.length; for (const { p, yaw = 0, tint, only } of all) {
    const base = b.pos.length / 3, c = Math.cos(yaw), q = Math.sin(yaw), t = tint && (!only || only === s) ? tint : null;
    const { pos, nor, col } = a, r = t ? t[0] : 1, g = t ? t[1] : 1, h = t ? t[2] : 1;
    for (let i = 0; i < n; i += 3) { const x = pos[i]!, z = pos[i + 2]!, u = nor[i]!, w = nor[i + 2]!; b.pos.push(p[0] + c * x + q * z, p[1] + pos[i + 1]!, p[2] - q * x + c * z); b.nor.push(c * u + q * w, nor[i + 1]!, -q * u + c * w); b.col.push(col[i]! * r, col[i + 1]! * g, col[i + 2]! * h); }
    for (const v of a.uv) b.uv.push(v); for (const v of a.idx) b.idx.push(base + v);
  } }
}
/** How one velvet differs from the next: faded, or a shade off. */
export const faded = (l: Luck, by = 0.16): V3 => { const f = l(1 - by, 1 + by * 0.6), w = l(-0.05, 0.05); return [f + w, f, f - w]; };

/** Thin rod without ends, `n` sides. Two triangles a side. */
export function rod(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, tint = 0xffffff, n = 4, r1 = r) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d); if (L < 0.01) return; g.cyl(s, ...a, r, r1, L, n, { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), tint, solid: false, caps: false }); }
/** Cord or rope through some points. */
export function cord(g: Kit, s: SurfaceId, pts: V3[], r: number, tint: number, n = 4) { for (let i = 0; i + 1 < pts.length; i++) rod(g, s, pts[i]!, pts[i + 1]!, r, tint, n); }
/** Points along a rope that hangs between two others. */
export const slack = (a: V3, b: V3, sag: number, n = 6): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * t * (1 - t) * sag, mix(a[2], b[2], t)]; });
/** A hoop standing in the plane of `e` and `f`, square in section. Eight triangles to a side. */
export function hoop(g: Kit, s: SurfaceId, c: V3, e: V3, f: V3, r: number, wide: number, deep: number, tint: number, n = 16) {
  const o: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], P = (i: number, q: number, h: number): V3 => { const a = (i / n) * TAU, x = Math.cos(a) * q, y = Math.sin(a) * q; return [0, 1, 2].map((j) => c[j]! + e[j]! * x + f[j]! * y + o[j]! * h) as V3; };
  skin(g, s, Array.from({ length: n }, (_, i) => [P(i, r + wide / 2, -deep / 2), P(i, r + wide / 2, deep / 2), P(i, r - wide / 2, deep / 2), P(i, r - wide / 2, -deep / 2), P(i, r + wide / 2, -deep / 2)]), { closed: true, tint, soup: false, solid: false });
}
/** A ball of `n` sides and four bands. */
export const ball = (g: Kit, s: SurfaceId, p: V3, r: number, tint: number, n = 8) => lathe(g, s, p, [[0, -r], [r * 0.72, -r * 0.7], [r, 0], [r * 0.72, r * 0.7], [0, r]], { seg: n, tint });

// ---------------------------------------------------------------- on a wall

/** A shape painted or pinned on a wall, its corners counter-clockwise as you'd draw them on a plan of the wall (along it, and up), `o` out from the plaster. */
export function cut(f: Face, s: SurfaceId, pts: readonly V2[], o: number, tint: number) {
  const same = f.side === "z+" || f.side === "x-", turn = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), put = (P: readonly V2[]) => flat(f.k, s, (same ? P : [...P].reverse()).map(([u, y]) => spot(f, u, y, o)), tint, false);
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i]!, b = pts[(i + 1) % pts.length]!; area += a[0] * b[1] - b[0] * a[1]; }
  const P = area < 0 ? [...pts].reverse() : [...pts], at = (i: number) => P[(i + P.length) % P.length]!; if (P.every((_, i) => turn(at(i - 1), at(i), at(i + 1)) > -1e-9)) return put(P);
  // a shape with a bay in it: take off one ear after another, which costs no more triangles than a fan does
  while (P.length > 3) { let i = P.findIndex((_, i) => { const a = at(i - 1), b = at(i), c = at(i + 1); return turn(a, b, c) > 1e-9 && !P.some((q) => q !== a && q !== b && q !== c && turn(a, b, q) > 0 && turn(b, c, q) > 0 && turn(c, a, q) > 0); }); if (i < 0) i = 0; put([at(i - 1), at(i), at(i + 1)]); P.splice(i, 1); }
  put(P);
}
export const oval = (u: number, y: number, a: number, b: number, n = 10, from = 0, to = TAU): V2[] => Array.from({ length: to - from < TAU ? n + 1 : n }, (_, i) => { const t = from + ((to - from) * i) / n; return [u + Math.cos(t) * a, y + Math.sin(t) * b]; });
/** Raised panel with a gilt edge. */
export function panel(f: Face, a: number, b: number, y: number, h: number, tint: number, edge = 0.045) { trim(f, "enamel", (a + b) / 2, y, 0.012, b - a, h, 0.03, GOLD, "-x +x +y -y"); instead(f.k, () => on(f, "rosePlaster", (a + b) / 2, y + edge, 0.02, b - a - edge * 2, h - edge * 2, 0.036, { tint }), (g) => cut({ ...f, k: g }, "rosePlaster", [[a + edge, y + edge], [b - edge, y + edge], [b - edge, y + h - edge], [a + edge, y + h - edge]], 0.032, tint)); }
/** Drawn without the side that's against the wall, and with `flush` without the ends that meet the trim over and under it. */
export function slim(f: Face, make: () => void, flush = false) { const s = f.side[1] === "+" ? 1 : -1, x = f.side[0] === "x"; pare(f.k, make, (nx, ny, nz) => (x ? nx : nz) * s < -0.96 || (flush && Math.abs(ny) > 0.96)); }
/**
 * A door through a wall, framed on both sides. The shared frame draws two more inside the wall, whose faces flicker against the reveal; here a lining goes over it.
 * The wall runs along x or z, from `lo` to `hi` through.
 */
export function doorway(k: Kit, along: "x" | "z", lo: number, hi: number, u: number, y: number, w: number, h: number, m: Paint, lining = shade(m.tint, 0.8)) {
  const faces = (g: Kit): Face[] => [{ k: g, side: along === "x" ? "z-" : "x-", at: lo }, { k: g, side: along === "x" ? "z+" : "x+", at: hi }];
  instead(k, () => { for (const f of faces(k)) surround(f, u, y, w, h, { m }); }, (g) => {
    for (const f of faces(g)) surround(f, u, y, w, h, { m, inside: false });
    const e = 0.006, P = (a: number, b: number, c: number): V3 => (along === "x" ? [a, b, c] : [c, b, a]), a = u - w / 2 + e, b = u + w / 2 - e, t = y + h - e, quad = (q: [V3, V3, V3, V3], n: V3) => { const [o, i, , j] = q, s = [0, 1, 2].reduce((t, c) => { const d = (c + 1) % 3, e = (c + 2) % 3; return t + ((i[d]! - o[d]!) * (j[e]! - o[e]!) - (i[e]! - o[e]!) * (j[d]! - o[d]!)) * n[c]!; }, 0), uv: V2[] = [[0, 0], [hi - lo, 0], [hi - lo, h], [0, h]]; g.poly(m.surf, s < 0 ? [...q].reverse() : q, n, s < 0 ? uv.reverse() : uv, lining, false); };
    quad([P(a, y, lo), P(a, y, hi), P(a, t, hi), P(a, t, lo)], P(1, 0, 0)); quad([P(b, y, lo), P(b, y, hi), P(b, t, hi), P(b, t, lo)], P(-1, 0, 0)); quad([P(a, t, lo), P(b, t, lo), P(b, t, hi), P(a, t, hi)], [0, -1, 0]);
  });
}
/** Boxes in `make` come out with sharp edges: nobody has ever looked at the bevel of a stair nosing. A nosing loses the two sides that are inside the steps, and a rail's thin bars get three sides. */
export function sharp(k: Kit, make: () => void) {
  const own = Object.getOwnPropertyDescriptor(k, "box"), box = k.box;
  k.box = (s, x, y, z, w, h, d, o) => {
    if (w === 0.018 && d === 0.018) k.cyl(s, x, y, z, 0.0125, 0.0125, h, 3, { yaw: (o?.yaw ?? 0) + 0.4, solid: false, caps: false, tint: o?.tint ?? 0xffffff });
    else if (h === 0.05 && d === 0.06) brick(k, s, x, y, z, w, h, d, o?.tint, "+y -z -x +x"); else box.call(k, s, x, y, z, w, h, d, { ...o, bevel: 0 });
  };
  try { make(); } finally { if (own) Object.defineProperty(k, "box", own); else delete (k as Partial<Kit>).box; }
}
/** Only the named sides of a box that stands square, `y` its underside. `turn` lays the grain along it. */
export function brick(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint = 0xffffff, sides: string, turn = false) {
  const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, put = (P: V3[], n: V3, u: 0 | 2, v: 1 | 2) => k.poly(s, P, n, P.map((q): V2 => (turn ? [q[v], -q[u]] : [q[u], q[v]])), tint, false, false);
  for (const q of sides.split(" ")) {
    if (q === "+y") put([[a, t, e], [b, t, e], [b, t, c], [a, t, c]], [0, 1, 0], 0, 2); else if (q === "-y") put([[a, y, c], [b, y, c], [b, y, e], [a, y, e]], [0, -1, 0], 0, 2);
    else if (q === "+z") put([[a, y, e], [b, y, e], [b, t, e], [a, t, e]], [0, 0, 1], 0, 1); else if (q === "-z") put([[b, y, c], [a, y, c], [a, t, c], [b, t, c]], [0, 0, -1], 0, 1);
    else if (q === "+x") put([[b, y, e], [b, y, c], [b, t, c], [b, t, e]], [1, 0, 0], 2, 1); else put([[a, y, c], [a, y, e], [a, t, e], [a, t, c]], [-1, 0, 0], 2, 1);
  }
}
/** Trim on a wall: its front, and whichever of its other sides stick out. `o` is where its middle is. */
export function trim(f: Face, s: SurfaceId, u: number, y: number, o: number, wide: number, high: number, deep: number, tint: number, more = "", turn = false) {
  const x = f.side[0] === "x", p = f.at + (f.side[1] === "+" ? o : -o); brick(f.k, s, x ? p : u, y, x ? u : p, x ? deep : wide, high, x ? wide : deep, tint, f.side[1] + f.side[0] + (more && " " + (x ? more.replaceAll("x", "z") : more)), turn);
}
/** A row of them between `a` and `b`, each about `wide`. */
export function panels(f: Face, a: number, b: number, y: number, h: number, tint: number, wide = 2.2, gap = 0.22) { const n = Math.max(1, Math.round((b - a) / (wide + gap))), w = (b - a) / n; for (let i = 0; i < n; i++) panel(f, a + w * i + gap / 2, a + w * (i + 1) - gap / 2, y, h, tint); }
/** One of the stars of seasons past, in a gilt frame. Nobody remembers their names, or why there was a fish. About 70 triangles. */
export function portrait(f: Face, u: number, y: number, l: Luck, s = 1) {
  const o = 0.05, w = 0.36 * s, h = 0.47 * s, at = (pts: readonly V2[]): V2[] => pts.map(([a, b]) => [u + a * s, y + b * s]), put = (pts: readonly V2[], tint: number, up: number, m: SurfaceId = "limewash") => cut(f, m, at(pts), o + 0.011 + up * 0.003, tint);
  on(f, "enamel", u, y - h - 0.05 * s, 0.03, (w + 0.05 * s) * 2, (h + 0.05 * s) * 2, 0.05, { tint: GOLD }); cut(f, "enamel", [[u - w - 0.02 * s, y - h - 0.02 * s], [u + w + 0.02 * s, y - h - 0.02 * s], [u + w + 0.02 * s, y + h + 0.02 * s], [u - w - 0.02 * s, y + h + 0.02 * s]], o + 0.007, 0x8a6428);
  const W = 0.36, H = 0.47, ground = l.pick([0x2f4038, 0x40302c, 0x2c3a4c, 0x4a4030]), skinTone = l.pick([0xe8b890, 0xc88c60, 0x8a5a3c, 0xf0c8a8, 0x6a442e]), hair = l.pick([0x2a201c, 0x6a4024, 0xb8b0a4, 0xc88838, 0x1c1c22]), coat = l.pick([0x8c2c34, 0x2f4a78, 0x3f5a3a, 0x24242a, 0x6a3f70, 0xc89a3c]);
  put([[-W, -H], [W, -H], [W, H], [-W, H]], ground, 0); const kind = l.pick(["fish", "hat", "horns", "crown", "wig", "hat", "wig"] as const);
  put([[-0.3, -H], [0.3, -H], [0.26, -0.3], [0.1, -0.17], [-0.1, -0.17], [-0.26, -0.3]], coat, 1); if (kind === "fish") { put([[-0.2, 0.02], [-0.08, -0.12], [0.1, -0.12], [0.2, 0], [0.1, 0.13], [-0.08, 0.13]], 0x7a9aa0, 2); put([[0.17, 0], [0.3, -0.12], [0.3, 0.12]], 0x5a8088, 2); put(oval(-0.1, 0.03, 0.035, 0.035, 6), 0xf4ecd8, 3); put(oval(-0.105, 0.03, 0.015, 0.015, 5), 0x181818, 4); put([[-0.09, -0.32], [0, -0.26], [0, -0.2], [-0.09, -0.15]], 0xf4ecd8, 3); put([[0, -0.26], [0.09, -0.32], [0.09, -0.15], [0, -0.2]], 0xf4ecd8, 3); return; }
  if (kind === "wig") put(oval(0, 0.06, 0.2, 0.23, 9), blend(hair, 0xffffff, 0.35), 2); else put(oval(0, 0.05, 0.145, 0.17, 8), hair, 2);
  put(oval(0, 0, 0.12, 0.165, 10), skinTone, 3); put([[-0.09, -0.27], [0.09, -0.27], [0.05, -0.15], [-0.05, -0.15]], 0xf0e8d8, 2);
  for (const e of [-1, 1]) { put(oval(e * 0.045, 0.035, 0.014, 0.016, 4), 0x1c1818, 4); put([[e * 0.045 - 0.028, 0.068], [e * 0.045 + 0.028, 0.068], [e * 0.045 + 0.02, 0.082], [e * 0.045 - 0.02, 0.082]], hair, 4); }
  if (l.one(2)) for (const e of [-1, 1]) { const t = [[0, -0.05], [e * 0.1, -0.02], [e * 0.13, 0.03], [e * 0.06, -0.015], [0, -0.022]] as V2[]; put(e > 0 ? t : [t[1]!, t[0]!, t[4]!, t[3]!, t[2]!], hair, 5); } else put([[-0.035, -0.075], [0.035, -0.075], [0.02, -0.055], [-0.02, -0.055]], 0xa84840, 4);
  if (kind === "hat") { put([[-0.2, 0.13], [0.2, 0.13], [0.2, 0.155], [-0.2, 0.155]], 0x1c1c20, 6); put([[-0.115, 0.15], [0.115, 0.15], [0.13, 0.38], [-0.13, 0.38]], 0x1c1c20, 5); put([[-0.115, 0.155], [0.115, 0.155], [0.118, 0.195], [-0.118, 0.195]], 0xa83238, 6); }
  if (kind === "horns") { put(oval(0, 0.1, 0.14, 0.13, 6, 0, Math.PI), 0xa8b0b4, 5); for (const e of [-1, 1]) { const t = [[e * 0.12, 0.12], [e * 0.2, 0.17], [e * 0.22, 0.32], [e * 0.14, 0.2]] as V2[]; put(e > 0 ? t : t.reverse(), 0xf0e4c8, 4); } }
  if (kind === "crown") for (let i = -1; i < 2; i++) put([[i * 0.08 - 0.045, 0.12], [i * 0.08 + 0.045, 0.12], [i * 0.08 + 0.04, 0.19], [i * 0.08, 0.27], [i * 0.08 - 0.04, 0.19]], GOLD, 5, "enamel");
}

// ---------------------------------------------------------------- lights

/** A candle flame, or a bulb pretending to be one. */
export const flame = (g: Kit, p: V3, s = 1) => aglow(g, () => lathe(g, "lampWarm", p, [[0, 0], [0.03 * s, 0.05 * s], [0, 0.17 * s]], { seg: 6 }));
/** A candle in its cup. 34 triangles. */
export function candle(g: Kit, p: V3, s = 1) { lathe(g, "enamel", [p[0], p[1] - 0.05 * s, p[2]], [[0.012 * s, 0], [0.05 * s, 0.05 * s]], { seg: 6, tint: GOLD }); g.cyl("limewash", ...p, 0.02 * s, 0.018 * s, 0.13 * s, 5, { solid: false, caps: false, tint: 0xfff4e0 }); flame(g, [p[0], p[1] + 0.13 * s, p[2]], s); }
/** Two candles on curled gilt arms, off a plate on something that faces `out`. `p` is on its face. 120 triangles. */
export function sconce(g: Kit, p: V3, out: V2, s = 1) {
  const side: V2 = [out[1], -out[0]], P = (a: number, y: number, o: number): V3 => [p[0] + (side[0] * a + out[0] * o) * s, p[1] + y * s, p[2] + (side[1] * a + out[1] * o) * s], yaw = Math.atan2(out[0], out[1]);
  lathe(g, "enamel", P(0, 0, 0), [[0.075 * s, 0], [0.05 * s, 0.03 * s], [0, 0.045 * s]], { seg: 8, yaw, pitch: Math.PI / 2, tint: GOLD, dent: (u) => 1 + 0.55 * Math.abs(Math.sin(u * TAU)) });
  for (const e of [-1, 1]) { cord(g, "enamel", [P(0, -0.02, 0.03), P(e * 0.08, -0.09, 0.12), P(e * 0.15, -0.04, 0.17), P(e * 0.15, 0.03, 0.17)], 0.012 * s, GOLD); candle(g, P(e * 0.15, 0.08, 0.17), s); }
}
/** The lamp on a flex that the rest of the world has, as an opera house would have it: a warm glass bowl in a gilt collar. */
export function globe(k: Kit, x: number, top: number, z: number, drop = 0.4, power = 16) { instead(k, () => pendant(k, x, top, z, drop, power), (g) => hung(g, [x, top, z], () => bowl(g, [x, top - drop - 0.05, z], top), SHADE)); }
/** The lamp backstage: a pendant on a stiff cord, painted like everything else that's cheap here, which saves a surface. */
export function worklight(k: Kit, x: number, top: number, z: number, drop: number, power: number, tint: number) { instead(k, () => pendant(k, x, top, z, drop, power, tint), (g) => hung(g, [x, top, z], () => { rod(g, "enamel", [x, top - drop, z], [x, top, z], 0.01, 0x202020, 3); g.cyl("enamel", x, top - drop - 0.2, z, 0.26, 0.07, 0.22, 16, { solid: false, tint }); g.cyl("lampWarm", x, top - drop - 0.2, z, 0.08, 0.06, 0.1, 10, { solid: false }); }, SHADE)); }
export function bowl(g: Kit, p: V3, top: number, s = 1) {
  rod(g, "enamel", [p[0], p[1], p[2]], [p[0], top, p[2]], 0.012, GOLD, 3); lathe(g, "enamel", [p[0], top - 0.05, p[2]], [[0.03, 0], [0.09, 0.05]], { seg: 6, tint: GOLD });
  lathe(g, "enamel", p, [[0.175 * s, -0.07 * s], [0.165 * s, -0.035 * s], [0.02 * s, 0.09 * s]], { seg: 8, tint: GOLD }); lathe(g, "lampWarm", p, [[0, -0.21 * s], [0.1 * s, -0.175 * s], [0.155 * s, -0.07 * s]], { seg: 8, tint: 0xd8c0a0 }); lathe(g, "enamel", [p[0], p[1] - 0.25 * s, p[2]], [[0, 0], [0.028 * s, 0.05 * s]], { seg: 4, tint: GOLD });
}
/** The street's lamp on a bracket, as a pair of candles. */
export function bracket(f: Face, u: number, y: number, power: number, tint: number) { instead(f.k, () => wallLamp(f, u, y, power, tint), (g) => { const p = spot(f, u, y + 0.1, 0.045), o = f.side[1] === "+" ? 1 : -1; sconce(g, p, f.side[0] === "x" ? [o, 0] : [0, o], 1.6); }); }

// ---------------------------------------------------------------- odds

/** Paper with nothing much on it. */
export const sheet = (g: Kit, x: number, y: number, z: number, yaw: number, w: number, d: number, tint: number, s: SurfaceId = "limewash") => { const c = Math.cos(yaw), q = Math.sin(yaw), P = (a: number, b: number): V3 => [x + c * a + q * b, y, z - q * a + c * b]; flat(g, s, [P(-w / 2, d / 2), P(w / 2, d / 2), P(w / 2, -d / 2), P(-w / 2, -d / 2)], tint, false); };
/** A programme, open where it was dropped. */
export function programme(g: Kit, x: number, y: number, z: number, yaw: number, tint: number, tip = 0) { const c = Math.cos(yaw), q = Math.sin(yaw), P = (a: number, h: number, b: number): V3 => [x + c * a + q * b, y + h + tip * b, z - q * a + c * b]; for (const e of [-1, 1]) flat(g, "limewash", e < 0 ? [P(-0.13, 0.004, 0.1), P(0, 0.022, 0.1), P(0, 0.022, -0.1), P(-0.13, 0.004, -0.1)] : [P(0, 0.022, 0.1), P(0.13, 0.004, 0.1), P(0.13, 0.004, -0.1), P(0, 0.022, -0.1)], e < 0 ? tint : blend(tint, 0xb83a42, 0.12), false); }
/** Top hat, brim down. */
export const topper = (g: Kit, p: V3, tint = 0x202024) => { lathe(g, "paint", p, [[0.15, 0.012], [0.094, 0.02], [0.0938, 0.0205], [0.091, 0.055], [0.0912, 0.0555], [0.1, 0.18], [0, 0.182]], { seg: 8, tint: (_, j) => rgb(j === 2 || j === 3 ? 0xa83238 : tint) }); };
/** Champagne glass, with some left in it or none. */
export const flute = (g: Kit, p: V3, full: boolean) => lathe(g, "marble", p, [[0.03, 0.003], [0.005, 0.012], [0.006, 0.09], [0.027, 0.13], [0.024, 0.21], [0, full ? 0.19 : 0.1]], { seg: 6, tint: (_, j) => rgb(j > 3 ? (full ? 0xf0c860 : 0x9aa0a4) : 0xe0e8ec) });
/** An ice from the interval, or what's left of one. */
export function ice(g: Kit, p: V3, l: Luck) { const c = l.pick([0xf0b8c0, 0xf4e8c8, 0x7a4c34, 0xb8dca8]); lathe(g, "paint", p, [[0.03, 0], [0.045, 0.06], [0.036, 0.055], [0, 0.05 + l(0, 0.03)]], { seg: 7, tint: (_, j) => (j > 1 ? rgb(c) : rgb(0xf4ead4)) }); if (l.one(2)) rod(g, "woodLight", [p[0] + 0.01, p[1] + 0.05, p[2]], [p[0] + 0.05, p[1] + 0.12, p[2] + 0.02], 0.005, 0xf0dcb0, 3); }
/** A cut-glass drop of eight faces, hung by its top. */
export const drop = (g: Kit, p: V3, r: number, h: number, tint: number, yaw = 0) => lathe(g, "marble", [p[0], p[1] - h, p[2]], [[0, 0], [r, h * 0.4], [0, h]], { seg: 4, yaw, tint });
/** A tassel. */
export const tassel = (g: Kit, p: V3, s: number, tint = GOLD) => plush(g, () => lathe(g, "carpet", [p[0], p[1] - 0.34 * s, p[2]], [[0.085 * s, 0], [0.05 * s, 0.2 * s], [0.065 * s, 0.26 * s], [0.02 * s, 0.34 * s]], { seg: 6, tint }));
export { beam, near, paint, seen };
