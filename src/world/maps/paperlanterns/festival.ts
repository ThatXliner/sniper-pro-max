/** What the festival put up: paper lanterns and everything they hang from, banners, drying decks and the float. */
import type { Kit } from "../../kit";
import { barrier, beam, mix, on, paint, pole, solid, spot, step, unseen, type Dir, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { landing, takeoff } from "../../parts/ways";
import type { SurfaceId } from "../../surfaces";

export const LACQUER = 0xb8402e, DARKWOOD = 0x5c4438;
export type Glow = "warm" | "cool";
const PAPER: Record<Glow, readonly SurfaceId[]> = { warm: ["winDim", "winWarm", "winDim"], cool: ["winBlue", "winBlue", "winWarm"] }, LIGHT = { warm: 0xffa058, cool: 0xa8c4ff };

/** A round paper lantern hanging from `p`, `r` across the middle to its side. `light` puts a real lamp in it. */
export function lantern(k: Kit, p: V3, r = 0.24, glow: Glow = "warm", light = 0) {
  const s = k.pick(PAPER[glow]), h = r * 2.1, y = p[1] - h - 0.06, bare = { solid: false, caps: false }; const dyed = k.rand() < 0.45; for (const [a, b, c, d] of [[0, 0.26, 0.62, 1], [0.26, 0.74, 1, 1], [0.74, 1, 1, 0.62]] as const) k.cyl(dyed && c !== d ? "cloth" : s, p[0], y + h * a, p[2], r * c, r * d, h * (b - a), 9, dyed ? { ...bare, tint: glow === "warm" ? 0xe8301c : 0x2f58b8 } : bare);
  for (const t of [-0.05, 0.96]) k.cyl("enamel", p[0], y + h * t, p[2], r * 0.6, r * 0.6, h * 0.09, 8, { solid: false, tint: 0x2a2426 }); if (light) k.lamp([p[0], y - 0.35, p[2]], LIGHT[glow], light, 9);
}
/** A long one, as they hang outside shops. */
export function tall(k: Kit, p: V3, glow: Glow = "warm", r = 0.2, h = 0.72) { const y = p[1] - h - 0.05; k.cyl(PAPER[glow][glow === "warm" ? 1 : 0]!, p[0], y, p[2], r, r, h, 9, { solid: false, caps: false }); for (const t of [0, 0.31, 0.62, 0.93]) k.cyl("enamel", p[0], y + h * t, p[2], r * 1.03, r * 1.03, 0.045, 9, { solid: false, tint: 0x2a2426 }); }
/** Lanterns on a wire from `a` to `b`, one every `gap` metres. `light` is what the middle one throws. */
export function string(k: Kit, a: V3, b: V3, glow: Glow = "warm", o: { gap?: number; sag?: number; r?: number; light?: number } = {}) {
  const at = k.cable(a, b, o.sag ?? 0.5, 0.01), n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (o.gap ?? 1.5))); for (let i = 1; i < n; i++) lantern(k, at(i / n), (o.r ?? 0.21) * k.rand(0.9, 1.15), glow, i === Math.round(n / 2) ? o.light ?? 0 : 0);
}
/** A stone lantern as old as the street. */
export function stoneLantern(k: Kit, x: number, y: number, z: number, high = 1.7) {
  const s = high / 1.7, t = { tint: 0xd0d0c8 }; k.cyl("castle", x, y, z, 0.34 * s, 0.28 * s, 0.22 * s, 6, t); k.cyl("castle", x, y + 0.2 * s, z, 0.13 * s, 0.12 * s, 0.7 * s, 8, t); k.cyl("castle", x, y + 0.88 * s, z, 0.16 * s, 0.32 * s, 0.16 * s, 6, { ...t, solid: false }); k.cyl("winWarm", x, y + 1.03 * s, z, 0.15 * s, 0.15 * s, 0.24 * s, 6, { solid: false }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box("castle", x + Math.cos(a) * 0.2 * s, y + 1.03 * s, z + Math.sin(a) * 0.2 * s, 0.07 * s, 0.25 * s, 0.07 * s, { ...t, solid: false, bevel: 0, yaw: -a }); } k.cyl("castle", x, y + 1.26 * s, z, 0.42 * s, 0.08 * s, 0.26 * s, 6, t); k.cyl("castle", x, y + 1.5 * s, z, 0.07 * s, 0.02, 0.2 * s, 6, { ...t, solid: false });
}
/** A festival banner, taller than it's wide, on a bamboo pole. */
export function banner(k: Kit, x: number, y: number, z: number, high: number, tints: number[], yaw = 0) { const c = Math.cos(yaw), s = -Math.sin(yaw), P = (u: number, h: number): V3 => [x + c * u, y + h, z + s * u]; pole(k, paint("woodLight", 0xc8b070), P(0, 0), P(0, high), 0.035); pole(k, paint("woodLight", 0xc8b070), P(0, high - 0.15), P(0.72, high - 0.15), 0.02); k.drape(P(0.05, high - 0.2), P(0.05, high * 0.24), P(0.68, high * 0.24), P(0.68, high - 0.2), 0.06, tints, tints.length); }
/** Cloth over a shop door, split so you can duck through. `out` is which way it faces along x. */
export function noren(k: Kit, x: number, y: number, z: number, w: number, tints: number[], axis: "x" | "z" = "z") { const n = 3, e = w / n; for (let i = 0; i < n; i++) { const a = -w / 2 + e * i + 0.02, b = a + e - 0.04, P = (u: number, h: number): V3 => (axis === "z" ? [x, y - h, z + u] : [x + u, y - h, z]); k.drape(P(a, 0), P(b, 0), P(b, 0.62), P(a, 0.62), 0.03, [tints[i % tints.length]!]); } }

/** A deck for drying clothes, built over the tiles on posts. `under` gives the roof's height below a post. Leave rails off the ends people jump from. */
export function dryingDeck(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, under: (x: number, z: number) => number, rails: ("x0" | "x1" | "z0" | "z1")[] = []) {
  landing(k, x0, x1, y, z0, z1, { kind: "wood", rails }); for (const x of [x0 + 0.12, (x0 + x1) / 2, x1 - 0.12]) for (const z of [z0 + 0.7, z1 - 0.7]) { const g = under(x, z); if (y - g > 0.25) k.box("wood", x, g - 0.05, z, 0.13, y - g - 0.1, 0.13, { bevel: 0, tint: 0x9a7a60 }); }
}
/** Washing on a line between two posts. */
export function washing(k: Kit, a: V3, b: V3, tints: number[]) { const p = k.cable(a, b, 0.14), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.floor(L / 1.25)); for (let i = 0; i < n; i++) { const s = p((i + 0.14) / n), t = p((i + 0.86) / n), h = k.rand(0.8, 1.35), w = k.rand(0.02, 0.16); k.drape([s[0], s[1], s[2]], [t[0], t[1], t[2]], [t[0] + w, t[1] - h, t[2] + w], [s[0] + w, s[1] - h, s[2] + w], 0.07, [k.pick(tints)]); } }

/** A square skirt of tiles round a storey, turned up at the corners. Runs from `inner` at `yIn` out to `outer` at `yOut`. */
export function skirt(k: Kit, x: number, z: number, inner: number, outer: number, yIn: number, yOut: number, m: Paint, o: { lift?: number; trim?: Paint } = {}) {
  const lift = o.lift ?? 0.5, trim = o.trim ?? paint("wood", LACQUER), N = 8, up = (u: number) => lift * Math.abs(u) ** 4, T = 0.16;
  for (let q = 0; q < 4; q++) {
    const c = Math.round(Math.cos((q * Math.PI) / 2)), s = Math.round(Math.sin((q * Math.PI) / 2)), P = (u: number, v: number, y: number): V3 => [x + c * u + s * v, y, z - s * u + c * v];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 - 1, b = ((i + 1) / N) * 2 - 1, A = P(a * inner, inner, yIn), B = P(b * inner, inner, yIn), C = P(b * outer, outer, yOut + up(b)), D = P(a * outer, outer, yOut + up(a)), low = (p: V3): V3 => [p[0], p[1] - T, p[2]];
      // two triangles, since the corners lift the tiles out of flat. Each is a closed wedge, so nothing shows through from below
      for (const t of [[A, D, C], [A, C, B]] as V3[][]) { if (inner < 0.05 && t[0] === t[2]) continue; const l = t.map(low); solid(k, m, [t, l, ...t.map((p, j) => [p, t[(j + 1) % 3]!, l[(j + 1) % 3]!, l[j]!])]); }
      beam(k, trim, [D[0], D[1] - 0.08, D[2]], [C[0], C[1] - 0.08, C[2]], 0.09, 0.2);
      if (inner > 0.05) beam(k, trim, [mix(A[0], B[0], 0.5), yIn - T - 0.02, mix(A[2], B[2], 0.5)], [mix(D[0], C[0], 0.5), (D[1] + C[1]) / 2 - T - 0.02, mix(D[2], C[2], 0.5)], 0.09, 0.12);
      const rows = Math.round((outer - inner) / 0.46); for (let r = 1; r < rows; r++) { const t = r / rows, L = (p: V3, w: V3): V3 => [mix(p[0], w[0], t), mix(p[1], w[1], t) + 0.012, mix(p[2], w[2], t)]; beam(k, paint(m.surf, 0x59626c), L(A, D), L(B, C), 0.05, 0.03); }
    }
    beam(k, paint(m.surf, 0x6a747e), P(inner, inner, yIn + 0.07), P(outer, outer, yOut + lift + 0.07), 0.26, 0.15); const tip = P(outer, outer, yOut + lift); k.cyl("enamel", tip[0], tip[1] - 0.52, tip[2], 0.11, 0.06, 0.2, 8, { solid: false, tint: 0xb89a50 });
  }
}

/** A red bridge with a hump in it. It climbs from `a` to `b` along z, `w` wide. */
export function redBridge(k: Kit, x: number, ya: number, za: number, yb: number, zb: number, w = 1.8, hump = 0.55) {
  const N = 10, y = (t: number) => mix(ya, yb, t) + hump * 4 * t * (1 - t), z = (t: number) => mix(za, zb, t), red = paint("wood", 0xd8503c), h = w / 2;
  for (let i = 0; i < N; i++) { const [p, q] = [i / N, (i + 1) / N], r = (b: number, t: number, x0: number, x1: number): V3[][] => { const c = (u: number, e: number, X: number): V3 => [X, y(u) + e, z(u)], A = [c(p, b, x0), c(q, b, x0), c(q, t, x0), c(p, t, x0)], B = [c(p, b, x1), c(q, b, x1), c(q, t, x1), c(p, t, x1)]; return [A, B, ...A.map((v, j) => [v, A[(j + 1) % 4]!, B[(j + 1) % 4]!, B[j]!])]; };
    solid(k, paint("woodLight", 0xe0c8a8), r(-0.14, 0, x - h, x + h)); for (const e of [-1, 1]) { const X = x + e * (h + 0.02); solid(k, red, r(-0.3, 0.04, X - 0.07, X + 0.07), false); solid(k, red, r(0.92, 1.02, X - 0.05, X + 0.05), false); solid(k, red, r(0.5, 0.56, X - 0.025, X + 0.025), false); barrier(k, () => solid(k, red, r(0, 1, X - 0.05, X + 0.05))); } }
  for (let i = 0; i <= 5; i++) { const t = i / 5; for (const e of [-1, 1]) { const X = x + e * (h + 0.02); k.box("wood", X, y(t) - 0.2, z(t), 0.13, 1.34, 0.13, { solid: false, bevel: 0.02, tint: 0xd8503c }); k.cyl("enamel", X, y(t) + 1.14, z(t), 0.075, 0.03, 0.14, 8, { solid: false, tint: 0x2a2e30 }); } }
}

/** The float they drag round on the big night: a wheeled house with a flat top, roof at `top`. */
export function float(k: Kit, x: number, z: number, top: number, glow: Glow, tints: number[]) {
  const w = 3.4, d = 3.9, wood = { tint: 0x8a4a38 }, body = top - 0.5; for (const e of [-1, 1]) for (const f of [-1, 1]) { k.cyl("wood", x + e * 1.75 - 0.1, 0.62, z + f * 1.3, 0.62, 0.62, 0.2, 16, { roll: -Math.PI / 2, tint: 0x6a5040 }); k.cyl("enamel", x + e * 1.75 - 0.13, 0.62, z + f * 1.3, 0.16, 0.16, 0.26, 10, { roll: -Math.PI / 2, solid: false, tint: 0xb89a50 }); }
  k.slab("wood", x - w / 2, x + w / 2, 0.5, 1.2, z - d / 2, z + d / 2, wood); k.slab("wood", x - w / 2 - 0.12, x + w / 2 + 0.12, 1.2, 1.34, z - d / 2 - 0.12, z + d / 2 + 0.12, { tint: 0xb89a50 });
  for (const e of [-1, 1]) for (const f of [-1, 1]) k.box("wood", x + e * (w / 2 - 0.14), 1.34, z + f * (d / 2 - 0.14), 0.2, body - 1.34, 0.2, { tint: LACQUER }); unseen(k, () => k.slab("wood", x - 0.9, x + 0.9, 1.34, body, z - 0.7, z + 0.7, { bevel: 0 }));
  k.drape([x - w / 2, body - 0.1, z - d / 2 - 0.02], [x + w / 2, body - 0.1, z - d / 2 - 0.02], [x + w / 2, body - 0.95, z - d / 2 - 0.02], [x - w / 2, body - 0.95, z - d / 2 - 0.02], 0.1, tints, 8); k.drape([x - w / 2, body - 0.1, z + d / 2 + 0.02], [x + w / 2, body - 0.1, z + d / 2 + 0.02], [x + w / 2, body - 0.95, z + d / 2 + 0.02], [x - w / 2, body - 0.95, z + d / 2 + 0.02], 0.1, tints, 8);
  // the drum it carries
  k.cyl("wood", x, 1.5, z, 0.62, 0.62, 1.4, 16, { solid: false, tint: 0xa84a34 }); for (const y of [1.46, 2.86]) k.cyl("cloth", x, y, z, 0.66, 0.66, 0.08, 16, { solid: false, tint: 0xf0e0c0 });
  k.slab("wood", x - w / 2 - 0.5, x + w / 2 + 0.5, body, body + 0.2, z - d / 2 - 0.25, z + d / 2 + 0.25, { tint: 0x7a3428 }); k.slab("woodLight", x - w / 2 - 0.3, x + w / 2 + 0.3, body + 0.2, top, z - d / 2 - 0.1, z + d / 2 + 0.1, { tint: 0xc8a888 }); for (const f of [-1, 1]) takeoff(k, [x - 1.6, z + f * (d / 2)], [x + 1.6, z + f * (d / 2)], top);
  for (const e of [-1, 1]) for (const f of [-1, 0, 1]) lantern(k, [x + e * (w / 2 + 0.36), body, z + f * 1.6], 0.2, glow, f ? 0 : 7);
}
/** Slats over a market street that you can run along the top of. Its top is at `y`. */
export function arcade(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, glow: Glow) {
  unseen(k, () => k.slab("wood", x0, x1, y - 0.14, y, z0, z1, { bevel: 0 })); const n = Math.round((z1 - z0) / 0.34), wood = 0xa88a70; for (let i = 0; i < n; i++) { const z = mix(z0, z1, (i + 0.5) / n); k.box("woodLight", (x0 + x1) / 2, y - 0.05, z, x1 - x0, 0.05, 0.2, { solid: false, bevel: 0, tint: k.pick([0xd8c0a0, 0xc8b090, 0xe0ccb0]) }); }
  for (const x of [x0 + 0.1, (x0 + x1) / 2, x1 - 0.1]) k.slab("wood", x - 0.07, x + 0.07, y - 0.25, y - 0.05, z0, z1, { solid: false, bevel: 0, tint: wood }); const cols: V2 = [x0 + 0.16, x1 - 0.16];
  for (let z = z0 + 0.3; z <= z1; z += (z1 - z0 - 0.6) / 2) { for (const x of cols) { k.box("wood", x, 0, z, 0.2, y - 0.2, 0.2, { tint: wood }); k.box("blocks", x, 0, z, 0.32, 0.24, 0.32, { tint: 0xc8c0b8 }); } k.slab("wood", x0, x1, y - 0.42, y - 0.24, z - 0.09, z + 0.09, { solid: false, bevel: 0, tint: wood }); }
  for (let z = z0 + 1.2; z < z1; z += 2) for (const e of [-1, 0, 1]) lantern(k, [(x0 + x1) / 2 + e * 1.9, y - 0.42 + (e ? 0 : 0.1), z], e ? 0.2 : 0.28, glow, e ? 0 : 11);
}

/** The house's mark on a board in the gable. `y` is its middle. */
export function crest(f: Face, u: number, y: number, tint: number, r = 0.74) {
  const [x, , z] = spot(f, u, y, 0.02), t = f.side === "z+" ? { pitch: Math.PI / 2 } : f.side === "z-" ? { pitch: -Math.PI / 2 } : { roll: f.side === "x+" ? -Math.PI / 2 : Math.PI / 2 }, o = { ...t, solid: false }; f.k.cyl("wood", x, y, z, r, r, 0.1, 20, { ...o, tint: DARKWOOD }); f.k.cyl("limewash", x, y, z, r * 0.86, r * 0.86, 0.112, 20, { ...o, tint: 0xf4e8d4 });
  const [ox, oz] = step(f.side), side: V2 = [oz, ox]; for (const [a, b, q] of [[0, 0.3, 0.27], [-0.27, -0.16, 0.27], [0.27, -0.16, 0.27]] as const) f.k.cyl("cloth", x + side[0] * a * r * 1.2, y + b * r * 1.2, z + side[1] * a * r * 1.2, q * r, q * r, 0.122, 14, { ...o, tint });
}
/** Posts at the corners and rails along a plaster storey, straight and level. `doors` are the gaps a low rail leaves. */
export function battens(k: Kit, r: { x0: number; x1: number; z0: number; z1: number }, y: number, high: number, tint: number, doors: [Dir, number][] = [], sides: Dir[] = ["x-", "x+", "z-", "z+"]) {
  for (const side of sides) { const X = side[0] === "x", f: Face = { k, side, at: { "x-": r.x0, "x+": r.x1, "z-": r.z0, "z+": r.z1 }[side] }, [a, b] = X ? [r.z0, r.z1] : [r.x0, r.x1]; for (const q of [0, high - 0.24]) on(f, "wood", (a + b) / 2, y + q, 0.03, b - a + 0.1, 0.22, 0.1, { tint }); for (const u of [a + 0.08, b - 0.08]) on(f, "wood", u, y, 0.03, 0.2, high, 0.1, { tint });
    let from = a; for (const at of [...doors.filter((d) => d[0] === side).map((d) => d[1]).sort((p, q) => p - q), b + 1]) { const end = Math.min(b, at - 1); if (end - from > 0.3) on(f, "wood", (from + end) / 2, y + 0.62, 0.025, end - from, 0.1, 0.06, { tint }); from = at + 1; } }
}
/** Upright slats over a stretch of wall, the way shops shut up for the night. */
export function slats(f: Face, u: number, w: number, y: number, h: number, tint: number) { const n = Math.round(w / 0.13); for (let i = 0; i < n; i++) on(f, "wood", u - w / 2 + (w * (i + 0.5)) / n, y, 0.06, 0.05, h, 0.06, { tint }); for (const q of [0, h - 0.1]) on(f, "wood", u, y + q, 0.07, w + 0.1, 0.1, 0.1, { tint }); }
