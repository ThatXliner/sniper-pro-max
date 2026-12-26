import type { Kit } from "../../kit";
import { rod, shade } from "../../steelwork";
import { glazing, mass, surround, type Built, type Mass, type Way } from "../../parts/buildings";
import { beam, IRON, on, paint, pole, prism, sign, spot, STONE, unseen, yawOf, type Dir, type Face, type Front, type Gap, type Paint, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, near, turned } from "../../parts/hand";
import { place } from "../../parts/plan";
import type { Style } from "../../parts/styles";
import { weatherHouse, type Weather } from "../../parts/wear";
import { rail, spread } from "../../parts/ways";

/*
 * What a house grows when nobody draws it first. Everything here stands on or hangs off something plain from parts/buildings, and any town could use it.
 * All of it is solid, so all of it can be landed on, grappled and hidden behind.
 */
const flat = { bevel: 0 } as const, SLAB = 0xd8ccc0;
const ALL: Dir[] = ["x-", "x+", "z-", "z+"];

// ---------------------------------------------------------------- outlines

/** One storey or more of a `stack`, done the same way. `out` is how far each side stands past the plot: more than the storey under it hangs over the street, less leaves a ledge. */
export interface Level { style: Style; floors?: number; out?: Partial<Record<Dir, number>>; doors?: Way[]; blank?: Mass["blank"]; gaps?: Mass["gaps"]; bare?: Dir[] }
/** A `mass` whose storeys needn't agree about anything: size, paint or windows. Whatever hangs over gets a slab and brackets under it. Its `fronts` are every storey's, from the ground up. */
export function stack(k: Kit, b: { x0: number; x1: number; z0: number; z1: number; y: number; faces: Dir[] }, levels: Level[]): Built {
  let y = b.y, under = { ...b }, built!: Built; const fronts: Front[] = [];
  levels.forEach((l, i) => {
    const o = l.out ?? {}, r = { x0: b.x0 - (o["x-"] ?? 0), x1: b.x1 + (o["x+"] ?? 0), z0: b.z0 - (o["z-"] ?? 0), z1: b.z1 + (o["z+"] ?? 0) }, last = i === levels.length - 1;
    if (i) for (const side of b.faces) {
      const far = side === "x-" ? under.x0 - r.x0 : side === "x+" ? r.x1 - under.x1 : side === "z-" ? under.z0 - r.z0 : r.z1 - under.z1; if (far < 0.1) continue;
      const X = side[0] === "x", f: Face = { k, side, at: { "x-": under.x0, "x+": under.x1, "z-": under.z0, "z+": under.z1 }[side] }, [u0, u1] = X ? [r.z0, r.z1] : [r.x0, r.x1]; on(f, "concrete", (u0 + u1) / 2, y - 0.16, far / 2 + 0.02, u1 - u0 + 0.06, 0.17, far + 0.06, { solid: true, tint: SLAB });
      for (const u of spread(u0 + 0.35, u1 - 0.35, 2.4)) beam(k, paint("wood", 0xa88868), spot(f, u, y - 0.75, 0.04), spot(f, u, y - 0.16, far - 0.1), 0.13, 0.13);
    }
    built = mass(k, { ...r, y, floors: l.floors ?? 1, style: l.style, faces: b.faces, doors: l.doors, blank: l.blank, gaps: last ? l.gaps : undefined, bare: last ? l.bare : ALL }); y = built.y.at(-1)!; fronts.push(...built.fronts); under = { ...under, ...r };
  }); return { ...built, fronts };
}
export type Keep = Gap & { side: Dir };
/** Something hung on a wall by hand, from `a` to `b` along it: weather keeps off it. */
export const keep = (side: Dir, a: number, b: number, lo: number, hi: number): Keep => ({ side, at: (a + b) / 2, w: b - a, lo, hi });
/**
 * `weatherHouse` for a house on a slope, where the street isn't at the same height on every side. `street` says where people stand against each wall it ages: no other wall is touched, and nothing goes on below that.
 * `steps` are the walls with stairs up them, where a line of dirt along the foot would float. Storeys that start above anybody's reach can be painted right down to their floor.
 */
export function age(b: Pick<Built, "fronts">, street: Partial<Record<Dir, number>>, how: Weather & { keep?: Keep[]; steps?: Dir[] }) {
  const { steps = [], ...o } = how; for (const f of b.fronts) {
    const y = street[f.face.side]; if (y === undefined) continue; const cut = y > f.y0 + 0.01, slope = steps.includes(f.face.side);
    weatherHouse({ fronts: [cut ? { ...f, y0: y, foot: undefined } : f] }, { ...o, above: Math.max(0, y + 2.1 - Math.max(y, f.y0)), ...(slope || f.y0 > y + 1 ? { grime: 0 } : {}), ...(f.y0 > y + 1 ? { coat: 0 } : {}) });
  }
}
/** A room pushed out through a wall over the street: `u` is its middle, `y` its floor. You can stand on it. */
export function bay(f: Face, u: number, y: number, w: number, high: number, deep: number, m: Paint, o: { frame?: number; kind?: Style["window"]["kind"]; props?: number } = {}) {
  const { k } = f; on(f, m.surf, u, y, deep / 2, w, high, deep, { solid: true, tint: m.tint }); on(f, "concrete", u, y - 0.14, deep / 2 + 0.03, w + 0.12, 0.15, deep + 0.06, { solid: true, tint: SLAB }); on(f, "concrete", u, y + high, deep / 2 + 0.05, w + 0.24, 0.1, deep + 0.1, { solid: true, tint: SLAB });
  const front: Face = { ...f, at: f.at + sign(f.side) * deep }, ww = Math.min(1.5, w - 0.8); surround(front, u, y + 0.95, ww, 1.15, { m: paint("concrete", STONE), sill: true, inside: false }); glazing(front, o.kind ?? "casement", u, y + 0.95, ww, 1.15, 0.01, o.frame ?? 0xf4ece0);
  for (const e of [-1, 1]) { const a = u + e * (w / 2 - 0.2); if (o.props === undefined) beam(k, paint("wood", 0xa88868), spot(f, a, y - 0.95, 0.04), spot(f, a, y - 0.14, deep - 0.1), 0.13, 0.13); else pole(k, paint("wood", 0xb89878), spot(f, a, o.props, deep - 0.12), spot(f, a, y - 0.14, deep - 0.12), 0.07, true); }
}
/** A room somebody has added on a roof, at whatever angle was going. The tin on top falls toward its back. */
export function roofRoom(k: Kit, at: V3, yaw: number, w: number, d: number, m: Paint, o: { high?: number; door?: number; tin?: number; frame?: number; back?: boolean } = {}) {
  const h = o.high ?? 2.35; place(k, { x: at[0], y: at[1], z: at[2], yaw }, () => {
    k.box(m.surf, 0, 0, 0, w, h, d, { ...flat, tint: m.tint }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.box("concrete", a * (w / 2 - 0.09), 0, b * (d / 2 - 0.09), 0.22, h, 0.22, { ...flat, solid: false, tint: SLAB });
    const f: Face = { k, side: "z+", at: d / 2 }; on(f, "wood", -w * 0.2, 0, 0.02, 0.86, 2.02, 0.05, { tint: o.door ?? 0x3f7a70 }); on(f, "concrete", -w * 0.2, 2.02, 0.03, 1.1, 0.12, 0.08, { tint: SLAB });
    if (w > 2.4) { surround(f, w * 0.27, 1.05, 0.7, 0.75, { m: paint("concrete", STONE), sill: true, inside: false }); glazing(f, "lattice", w * 0.27, 1.05, 0.7, 0.75, 0.01, o.frame ?? 0xf4ece0); } if (o.back) breeze({ k, side: "z-", at: -d / 2 }, 0, 0.9, w * 0.5, 1);
    tin(k, { x0: -w / 2 - 0.3, x1: w / 2 + 0.3, z0: -d / 2 - 0.25, z1: d / 2 + 0.45, y: h + 0.36, fall: 0.3, down: "z-", tint: o.tin });
    for (const z of [-d / 2, d / 2]) k.box("wood", 0, h - 0.02, z, w, 0.14, 0.1, { ...flat, solid: false, tint: 0xb09070 });
  });
}
/** Columns under a house that has run out of hill, braced one way and the other. */
export function stilts(k: Kit, xs: number[], zs: number[], y0: number, y1: number, o: { w?: number; brace?: boolean } = {}) {
  const w = o.w ?? 0.32; for (const x of xs) for (const z of zs) { k.box("concrete", x, y0 - 0.3, z, w, y1 - y0 + 0.3, w, { ...flat, tint: 0xd0c6ba }); k.box("concrete", x, y0 - 0.05, z, w + 0.24, 0.2, w + 0.24, { solid: false, bevel: 0.03, tint: SLAB }); }
  for (const x of xs) k.slab("concrete", x - w / 2, x + w / 2, y1 - 0.26, y1 + 0.01, zs[0]!, zs.at(-1)!, { ...flat, tint: 0xc8beb2 }); if (o.brace !== false) xs.forEach((x, i) => { const j = i % (zs.length - 1); beam(k, paint("wood", 0xa88868), [x, y0 + 0.15, zs[j]!], [x, y1 - 0.3, zs[j + 1]!], 0.09, 0.14); });
}
/** The rods left sticking out of a column for the storey nobody has paid for yet. */
export function starter(k: Kit, x: number, y: number, z: number, high = 0.7, w = 0.3) {
  k.box("concrete", x, y, z, w, high, w, { ...flat, tint: SLAB }); for (const a of [-1, 1]) for (const b of [-1, 1]) rod(k, [x + a * w * 0.3, y + high - 0.1, z + b * w * 0.3], [x + a * w * 0.3 + k.rand(-0.06, 0.06), y + high + k.rand(0.5, 1), z + b * w * 0.3 + k.rand(-0.06, 0.06)], 0.012, 0x8a5a44, "shipPaint", 4);
}

// ---------------------------------------------------------------- roofs

export interface Tin { x0: number; x1: number; z0: number; z1: number; /** top of the high edge */ y: number; fall?: number; /** the side it falls toward */ down: Dir; tint?: number; /** posts under it: x, z and what they stand on */ posts?: V3[]; /** a cloth edge, for shops */ skirt?: number }
const SHEETS = [0xf4f0e8, 0xdcd8d0, 0xe8d8c8, 0xc8ccc8, 0xf0e4d4] as const;
/** Corrugated sheets nailed over rails, some older than others. One plain slope for feet. Returns the height of the top at x, z. */
export function tin(k: Kit, t: Tin) {
  const { x0, x1, z0, z1, down } = t, X = down[0] === "x", fall = t.fall ?? 0.3, [a, b] = X ? [x0, x1] : [z0, z1], [c0, c1] = X ? [z0, z1] : [x0, x1], h = (u: number) => t.y - fall * (sign(down) > 0 ? (u - a) / (b - a) : (b - u) / (b - a)), T = 0.045, axis = X ? "z" : "x";
  const n = Math.max(1, Math.round((c1 - c0) / 0.95)), p = (c1 - c0) / n; for (let i = 0; i < n; i++) { const old = k.rand() < 0.22, e = k.rand(0, 0.1), l = i % 2 ? 0.014 : 0, [u, v] = sign(down) > 0 ? [a, b + e] : [a - e, b]; prism(k, paint(old ? "rust" : "corrugated", old ? 0xf0dccc : t.tint ? shade(t.tint, k.rand(0.86, 1.06)) : k.pick(SHEETS)), axis, c0 + p * i, c0 + p * (i + 1) + 0.03, [[u, h(u) - T + l], [v, h(v) - T + l], [v, h(v) + l], [u, h(u) + l]], false); }
  unseen(k, () => prism(k, paint("corrugated"), axis, c0, c1, [[a, h(a) - 0.08], [b, h(b) - 0.08], [b, h(b) + 0.01], [a, h(a) + 0.01]])); const P = (u: number, c: number, y: number): V3 => (X ? [u, y, c] : [c, y, u]);
  for (const q of [0.08, 0.5, 0.92]) { const u = a + (b - a) * q; beam(k, paint("wood", 0xb09070), P(u, c0 + 0.05, h(u) - T - 0.005), P(u, c1 - 0.05, h(u) - T - 0.005), 0.08, 0.08); }
  const top = (x: number, z: number) => h(X ? x : z); for (const [x, y, z] of t.posts ?? []) pole(k, paint("wood", 0xb89878), [x, y, z], [x, top(x, z) - 0.1, z], 0.06, true);
  if (t.skirt) { const u = sign(down) > 0 ? b + 0.02 : a - 0.02; for (let i = 0, m = Math.round((c1 - c0) / 0.5), q = (c1 - c0) / m; i < m; i++) { const c = c0 + q * (i + 0.5); k.box("cloth", X ? u : c, h(u) - 0.32, X ? c : u, X ? 0.015 : q, 0.3, X ? q : 0.015, { ...flat, solid: false, tint: i % 2 ? 0xf4ece0 : t.skirt }); } }
  return top;
}

// ---------------------------------------------------------------- fronts

/** Pierced blocks in a frame, with the dark behind them. */
export function breeze(f: Face, u: number, y: number, w: number, h: number, tint = 0xf0e0cc) {
  on(f, "rubber", u, y, 0.005, w, h, 0.01, { tint: 0x9a9088 }); const n = Math.round(w / 0.26), m = Math.round(h / 0.26); for (let i = 0; i <= n; i++) on(f, "limewash", u - w / 2 + (w * i) / n, y, 0.06, 0.055, h, 0.12, { tint }); for (let j = 0; j <= m; j++) on(f, "limewash", u, y + (h * j) / m - 0.027, 0.055, w, 0.055, 0.1, { tint: shade(tint, 0.95) });
}
/** A shop with its shutter down, or most of the way. */
export function shopfront(f: Face, u: number, y: number, w: number, h: number, tint: number, up = 0) {
  if (up) on(f, "rubber", u, y, 0.012, w, up, 0.012, { tint: 0x6a6460 }); on(f, "shutter", u, y + up, 0.03, w, h - up, 0.05, { tint }); on(f, "enamel", u, y + h, 0.12, w + 0.3, 0.32, 0.24, { tint: shade(tint, 0.8) }); for (const e of [-1, 1]) on(f, "enamel", u + e * (w / 2 + 0.05), y, 0.05, 0.1, h, 0.1, { tint: shade(tint, 0.7) }); on(f, "enamel", u, y + up, 0.07, w, 0.08, 0.05, { tint: IRON });
}
/** A long balcony: a slab on brackets and a rail, with a gap where people jump. `ends` leaves the rail off one end or both. */
export function gallery(f: Face, u0: number, u1: number, y: number, deep: number, o: { gap?: V2; tint?: number; ends?: [boolean, boolean]; screen?: V2 } = {}) {
  const { k } = f, t = o.tint ?? IRON, P = (u: number, d: number): V3 => spot(f, u, y, d); on(f, "concrete", (u0 + u1) / 2, y - 0.15, deep / 2, u1 - u0, 0.15, deep, { solid: true, bevel: 0.02, tint: 0xded6cc }); for (const u of spread(u0 + 0.25, u1 - 0.25, 2)) on(f, "concrete", u, y - 0.38, deep * 0.3, 0.14, 0.24, deep * 0.6, { tint: SLAB });
  const [g0, g1] = o.gap ?? [u1, u1]; for (const [a, b] of [[u0 + 0.04, g0], [g1, u1 - 0.04]] as const) if (b - a > 0.2) rail(k, P(a, deep - 0.05), P(b, deep - 0.05), "bars", t, 0.95); const [e0, e1] = o.ends ?? [true, true]; if (e0) rail(k, P(u0 + 0.04, 0.06), P(u0 + 0.04, deep - 0.05), "bars", t, 0.95); if (e1) rail(k, P(u1 - 0.04, 0.06), P(u1 - 0.04, deep - 0.05), "bars", t, 0.95);
}
/** A dish on a wall or a roof, looking at the same bit of sky as all the others. */
export const dish = (k: Kit, x: number, y: number, z: number) => {
  instead(k, () => { rod(k, [x, y, z], [x, y + 0.7, z], 0.03, 0x9aa0a6); k.cyl("paint", x, y + 0.9, z, 0.08, 0.42, 0.16, 14, { pitch: 1, yaw: -1.2, solid: false, tint: 0xd8dce0 }); }, (g) => {
    const at: V3 = [x, y + 0.86, z], turn = { pitch: 1, yaw: -1.2 }, { put } = turned(at, -1.2, 1), l = luck(at), tint = near(l, l.pick([0xd8dce0, 0xc8ccd0, 0xe4dccc]), 0.05), eye = put([0, 0.44, -0.06]);
    rod(g, [x, y, z], [x, y + 0.86, z], 0.028, 0x8a9096); for (const e of [-1, 1]) rod(g, [x + e * 0.2, y, z + 0.1], [x, y + 0.45, z], 0.014, 0x8a9096, "shipPaint", 4); g.box("paint", x, y, z, 0.3, 0.02, 0.3, { solid: false, bevel: 0, tint: 0x6a7076 });
    lathe(g, "paint", at, [[0, 0], [0.24, 0.035], [0.43, 0.15], [0.445, 0.165], [0.42, 0.165], [0.23, 0.055], [0, 0.02]], { seg: 16, ...turn, tint }); g.box("paint", x, y + 0.76, z, 0.1, 0.16, 0.12, { yaw: -1.2, solid: false, bevel: 0, tint: 0x4a5056 });
    for (const e of [-0.3, 0, 0.3]) rod(g, put([e, 0.12, e ? 0.28 : -0.4]), eye, 0.007, 0x6a7076, "shipPaint", 4); rod(g, eye, put([0, 0.34, -0.05]), 0.032, 0xe8e4dc, "paint", 7); rod(g, eye, [x, y + 0.5, z], 0.006, 0x24262a, "rubber", 3); rod(g, [x, y + 0.5, z], [x + 0.03, y, z + 0.03], 0.006, 0x24262a, "rubber", 3);
  });
};
/** A round window with a rim, on any wall. */
export function oculus(f: Face, u: number, y: number, r: number, rim: number, face = false) {
  const { k } = f, n = 16, yaw = yawOf(f.side), R: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], N: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], disc = (s: Parameters<Kit["poly"]>[0], q: number, o: number, tint: number) => { const c = spot(f, u, y, o); k.poly(s, Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [c[0] + R[0] * Math.cos(a) * q, c[1] + Math.sin(a) * q, c[2] + R[2] * Math.cos(a) * q]; }), N, Array.from({ length: n }, (_, i): V2 => [Math.cos((i / n) * 6.283) * q, Math.sin((i / n) * 6.283) * q]), tint, false, false); };
  disc("limewash", r + 0.16, 0.03, rim); disc(face ? "limewash" : "pane", r, 0.045, face ? 0xfcf8f0 : 0xffffff); const tilt = (a: number, l: number, w: number) => beam(k, paint("enamel", face ? 0x2b3036 : 0xf4ece0), spot(f, u, y, 0.07), spot(f, u + (f.side === "x-" || f.side === "z+" ? 1 : -1) * Math.sin(a) * l, y + Math.cos(a) * l, 0.07), w, w);
  if (face) { tilt(1.05, r * 0.55, 0.07); tilt(3.67, r * 0.8, 0.05); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; on(f, "enamel", u + Math.sin(a) * r * 0.84, y + Math.cos(a) * r * 0.84 - 0.04, 0.055, 0.08, 0.08, 0.02, { tint: 0x2b3036 }); } } else for (const a of [0, 1.571, 3.142, 4.712]) tilt(a, r, 0.06);
}
