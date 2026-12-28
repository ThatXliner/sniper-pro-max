import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { IRON, paint, pole, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, luck, near, seen, sizes, turned, type Luck } from "../../parts/hand";
import { add, cross, hash, lerp, limb, mix, noise, rgb, skin, smooth, stick, sub, unit } from "../../parts/mesh";

/*
 * What lies about on the rock, as you see it. Feet, bullets and the light have plainer shapes for all of it in `lamproom.ts`: none of this is solid.
 */
const TAU = Math.PI * 2, OAK = 0x8a7860, ROPE = 0xb8a47c, dress = { solid: false, soup: false } as const;
/** Flat, from its corners, counter-clockwise as you look at it. Unlike `flat` it takes its own uv, so grain can run where a saw would leave it. */
function face(g: Kit, s: SurfaceId, p: V3[], uv: V2[], tint: number) { const n = unit(cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!))); g.poly(s, p, n, uv, tint, false, false); }
/** A board from `a` to `b`, `w` thick and `h` high, with the grain along it. No underside. */
function board(g: Kit, a: V3, b: V3, w: number, h: number, tint: number, s: SurfaceId = "wood") {
  const d = unit(sub(b, a)), L = Math.hypot(...sub(b, a)), e: V3 = [d[2] * (w / 2), 0, -d[0] * (w / 2)], up: V3 = [0, h, 0], o = hash(a[0] * 3.1 + a[1], a[2] * 5.3) * 5, A = add(a, e), B = add(b, e), C = add(b, e, -1), D = add(a, e, -1), t = (p: V3) => add(p, up);
  face(g, s, [B, A, t(A), t(B)], [[o, L], [o, 0], [o + h, 0], [o + h, L]], tint); face(g, s, [D, C, t(C), t(D)], [[o, 0], [o, L], [o + h, L], [o + h, 0]], tint); face(g, s, [t(D), t(C), t(B), t(A)], [[o, 0], [o, L], [o + w, L], [o + w, 0]], tint);
  face(g, s, [A, D, t(D), t(A)], [[o, 0], [o + w, 0], [o + w, 0.1], [o, 0.1]], blend(tint, 0xffffff, 0.12)); face(g, s, [C, B, t(B), t(C)], [[o, 0], [o + w, 0], [o + w, 0.1], [o, 0.1]], blend(tint, 0xffffff, 0.12));
}
const rope = (g: Kit, pts: V3[], r = 0.012, tint = ROPE, seg = 4) => limb(g, "cloth", pts, () => r, seg, { ...dress, crease: -1, tint });
/** Points of a line that hangs. */
const hang = (a: V3, b: V3, sag: number, n = 10): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = lerp(a, b, t); return [p[0], p[1] - 4 * t * (1 - t) * sag, p[2]]; });

/** Takes back triangles that nobody can get to see: `gone` is asked for the corners of each one `make` drew. Feet and the bake keep them. */
export function bury(k: Kit, make: () => void, gone: (a: V3, b: V3, c: V3) => boolean, only?: SurfaceId) {
  const was = sizes(k); make();
  for (const [s, { idx, pos }] of k.batches) { if (only && s !== only) continue; const from = was.get(s)?.[1] ?? 0, at = (i: number): V3 => { const q = idx[i]! * 3; return [pos[q]!, pos[q + 1]!, pos[q + 2]!]; }; let w = from; for (let i = from; i < idx.length; i += 3) { if (gone(at(i), at(i + 1), at(i + 2))) continue; if (w !== i) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3; } idx.length = w; }
}

/** Runs `make`, which lays the land, and leaves out the ground that has other ground solidly over it. Where a covering is whole for a step all round it's marked as whole, so no grain wears a hole in it. */
export function bared(k: Kit, make: () => void, over: SurfaceId[]) {
  const was = sizes(k); make();
  const covered = new Map<number, number>(), spot = (pos: number[], idx: number[], i: number) => { let x = 0, z = 0; for (let j = 0; j < 3; j++) { x += pos[idx[i + j]! * 3]!; z += pos[idx[i + j]! * 3 + 2]!; } return Math.round((x + 400) * 4) * 8192 + Math.round((z + 400) * 4); };
  for (const s of over) {
    const b = k.batches.get(s)!, { idx, pos, fade } = b; if (!fade) continue; const from = was.get(s)?.[1] ?? 0, thin = new Uint8Array(pos.length / 3), n = fade.length;
    for (let i = from; i < idx.length; i += 3) if (fade[idx[i]!]! < 0.995 || fade[idx[i + 1]!]! < 0.995 || fade[idx[i + 2]!]! < 0.995) for (let j = 0; j < 3; j++) thin[idx[i + j]!] = 1;
    for (let i = from; i < idx.length; i++) { const v = idx[i]!; if (v < n && !thin[v]) fade[v] = 2; }
    for (let i = from; i < idx.length; i += 3) if (fade[idx[i]!] === 2 && fade[idx[i + 1]!] === 2 && fade[idx[i + 2]!] === 2) covered.set(spot(pos, idx, i), over.indexOf(s) * 1e7 + i);
  }
  for (const [s, { idx, pos }] of k.batches) { const from = was.get(s)?.[1] ?? 0, mine = over.indexOf(s) * 1e7; let w = from; for (let i = from; i < idx.length; i += 3) { const c = covered.get(spot(pos, idx, i)); if (c !== undefined && (mine < 0 || (c >= mine && c < mine + 1e7 && c > mine + i))) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; } idx.length = w; }
}

type Box = readonly [x0: number, x1: number, z0: number, z1: number];
/** Leaves out what no eye on this rock can meet: undersides at the ankle, the hidden side of walls that are lined or solid (`walls`: a building and how thick it's built), and rock under the sea or turned away from everywhere in `play`. The bake keeps it all. */
export function unmet(k: Kit, walls: readonly [Box, number][], sea: number, play: readonly [V3, V3]) {
  const eyes = [0, 1, 2, 3, 4, 5, 6, 7].map((i): V3 => [play[i & 1]![0], play[(i >> 1) & 1]![1], play[(i >> 2) & 1]![2]]), soft = new Set<SurfaceId>(["cloth", "leaves", "grass", "wear", "sea", "river"]);
  for (const [s, { idx, pos }] of k.batches) {
    if (soft.has(s)) continue; let w = 0; const rock = s === "greyRock" || s === "castle";
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3, ax = pos[a]!, ay = pos[a + 1]!, az = pos[a + 2]!, X = Math.abs(ax - pos[b]!) < 0.002 && Math.abs(ax - pos[c]!) < 0.002, Z = Math.abs(az - pos[b + 2]!) < 0.002 && Math.abs(az - pos[c + 2]!) < 0.002; let gone = false;
      if (X || Z) { const z = Math.abs(az); for (const [[x0, x1, z0, z1], t] of walls) if (ax > x0 && ax < x1 && z > z0 && z < z1 && ((X && (Math.abs(ax - x0 - t) < 0.003 || Math.abs(ax - x1 + t) < 0.003)) || (Z && (Math.abs(z - z0 - t) < 0.003 || Math.abs(z - z1 + t) < 0.003)))) { gone = true; break; } }
      const far = rock && (Math.abs(ax) > 20 || Math.abs(az) > 30);
      if (!gone && (ay < 0.3 || far)) {
        const by = pos[b + 1]!, cy = pos[c + 1]!, ux = pos[b]! - ax, uy = by - ay, uz = pos[b + 2]! - az, vx = pos[c]! - ax, vy = cy - ay, vz = pos[c + 2]! - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        gone = (ay < sea && by < sea && cy < sea) || (ax < 11 && ny < 0 && ay < 0.3 && by < 0.3 && cy < 0.3 && ny * ny > 0.9 * (nx * nx + ny * ny + nz * nz)) || (far && eyes.every((e) => (e[0] - ax) * nx + (e[1] - ay) * ny + (e[2] - az) * nz <= 0));
      }
      if (gone) continue; if (w !== i) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3;
    }
    idx.length = w;
  }
}

/** The kit's corner stones are two plates that miss each other at the corner. These are stones: each goes round it, long on one side and short on the other, turn about. */
export function quoins(k: Kit, make: () => void, b: Box, from: number, top: number, tint: number) {
  const [x0, x1, z0, z1] = b, corners = [[x0, z0, 1, 1], [x1, z0, -1, 1], [x1, z1, -1, -1], [x0, z1, 1, -1]] as const, on = (p: V3) => p[1] > from - 0.005 && corners.some(([x, z]) => { const u = Math.abs(p[0] - x), v = Math.abs(p[2] - z); return (u < 0.53 && v < 0.06) || (v < 0.53 && u < 0.06); });
  bury(k, make, (p, q, r) => on(p) && on(q) && on(r), "concrete");
  seen(k, (g) => { for (const [x, z, sx, sz] of corners) for (let y = from, i = 0; y < top - 0.5; y += 0.42, i++) {
    const l = luck([x, y, z], 72), [A, B] = i % 2 ? [0.5, 0.29] : [0.29, 0.5], O = 0.05 + l(-0.006, 0.006), e = 0.012, line: V2[] = [[0, 0], [O - e, 0], [O, e], [O, 0.39 - e], [O - e, 0.39], [0, 0.39]], c = near(l, tint, 0.09), P = (u: number, v: number, h: number): V3 => [x + sx * u, y + h, z + sz * v];
    const path = [(o: number, h: number) => P(A, -o, h), (o: number, h: number) => P(-o + e, -o, h), (o: number, h: number) => P(-o, -o + e, h), (o: number, h: number) => P(-o, B, h)].map((f) => line.map(([o, h]) => f(o, h))); if (sx * sz < 0) path.reverse();
    skin(g, "concrete", path, { solid: false, soup: false, crease: 0.9, tint: c });
    for (const [f, n] of [[(o: number, h: number) => P(A, -o, h), [sx, 0, 0]], [(o: number, h: number) => P(-o, B, h), [0, 0, sz]]] as const) { const q = [f(0, 0), f(O - e / 2, 0), f(O - e / 2, 0.39), f(0, 0.39)], t = cross(sub(q[1]!, q[0]!), sub(q[2]!, q[0]!)); if (t[0] * n[0] + t[2] * n[2] < 0) q.reverse(); g.poly("concrete", q, n as unknown as V3, q.map((v): V2 => [v[0] + v[2], v[1]]), c, false, false); }
  } });
}

// ---------------------------------------------------------------- the fog signal

/** A horn that blows toward -x from `p`: brass at the reed, red outside and black down its throat. It sits in a saddle on a post `down` below. */
export function horn(g: Kit, p: V3, down: number) {
  const red = rgb(0xc63a2e), dark: V3 = [0.012, 0.01, 0.01], line: V2[] = [[0, -0.02], [0.09, 0], [0.1, 0.12], [0.115, 0.7], [0.17, 1.2], [0.27, 1.62], [0.42, 1.95], [0.62, 2.16], [0.64, 2.2], [0.6, 2.21], [0.38, 1.98], [0.22, 1.6], [0, 1.2]], s = p[2] * 3;
  lathe(g, "enamel", p, line, { seg: 18, roll: Math.PI / 2, tint: (u, j) => (j < 3 ? rgb(0xb08838, 0.9) : j > 10 ? dark : j > 8 ? ([red[0] * 0.25, red[1] * 0.25, red[2] * 0.25] as V3) : (red.map((c, i) => mix(c, [0.2, 0.09, 0.05][i]!, 0.55 * smooth(0.55, 0.85, noise(u * 7 + s, j * 0.9)))) as V3)) });
  for (const x of [0.32, 0.92]) lathe(g, "enamel", [p[0] - x, p[1], p[2]], [[0.1 + x * 0.03, -0.025], [0.14 + x * 0.03, -0.022], [0.14 + x * 0.03, 0.022], [0.1 + x * 0.03, 0.025]], { seg: 14, roll: Math.PI / 2, tint: IRON });
  g.box("enamel", p[0] - 0.32, p[1] - down, p[2], 0.14, down - 0.1, 0.3, { solid: false, bevel: 0, tint: IRON });
}
/** The tank they're blown from, lying along z from `a`, with straps, a gauge and a pipe to each horn. */
export function tank(g: Kit, a: V3, long: number, r: number, to: V3[]) {
  const c = rgb(0x5a7a80), strap = (y: number): V2[] => [[r, y], [r + 0.018, y], [r + 0.018, y + 0.09], [r, y + 0.09]], line: V2[] = [[0, -0.15], [r * 0.6, -0.11], [r * 0.93, -0.03], [r, 0.06], ...strap(0.5), ...strap(long / 2), ...strap(long - 0.6), [r, long - 0.06], [r * 0.93, long + 0.03], [r * 0.6, long + 0.11], [0, long + 0.15]], s = a[2];
  lathe(g, "enamel", a, line, { seg: 20, pitch: Math.PI / 2, tint: (u, j) => { const strapped = (j > 4 && j < 7) || (j > 8 && j < 11) || (j > 12 && j < 15), w = strapped ? 0.6 : 0.5 * smooth(0.5, 0.8, noise(u * 6 + s, j * 0.7)); return c.map((v, i) => mix(v, [0.16, 0.08, 0.045][i]!, w)) as V3; } });
  for (const z of [0.35, long - 0.35]) for (const e of [-1, 1]) g.box("concrete", a[0] + e * (r - 0.02), a[1] - 0.17, a[2] + z, 0.16, 0.24, 0.34, { solid: false, bevel: 0, tint: 0xc8ccc8 });
  const m = paint("enamel", 0x8a5a34); for (const p of to) { const top = a[1] + r - 0.02, z = p[2], q: V3 = [p[0] + 0.12, p[1], z]; limb(g, "enamel", [[a[0], top, z], [a[0], p[1] - 0.09, z], [a[0] - 0.03, p[1] - 0.02, z], [a[0] - 0.1, p[1], z], q, p], () => 0.032, 7, { ...dress, crease: -1, tint: m.tint }); lathe(g, "enamel", [a[0], a[1] + r - 0.012, z], [[0.075, 0], [0.075, 0.025], [0.03, 0.03]], { seg: 10, tint: IRON }); lathe(g, "enamel", [a[0], a[1] + r + 0.16, z], [[0.05, 0], [0.05, 0.08], [0.03, 0.085]], { seg: 6, tint: IRON }); lathe(g, "enamel", [a[0] + 0.12, a[1] + r + 0.2, z], [[0.085, -0.012], [0.095, 0], [0.085, 0.012]], { seg: 12, roll: -Math.PI / 2, tint: 0xb83a2c }); pole(g, paint("enamel", IRON), [a[0], a[1] + r + 0.2, z], [a[0] + 0.13, a[1] + r + 0.2, z], 0.012, false, 5); }
  const mid: V3 = [a[0] + 0.1, a[1] + r + 0.14, a[2] + long / 2 - 0.3]; pole(g, paint("enamel", IRON), [mid[0], a[1] + r - 0.04, mid[2]], mid, 0.014, false, 5); lathe(g, "enamel", mid, [[0.075, -0.02], [0.08, 0.02], [0.068, 0.026]], { seg: 14, roll: -Math.PI / 2, tint: 0xb08838 }); lathe(g, "paint", add(mid, [0.02, 0, 0]), [[0.068, 0], [0, 0.001]], { seg: 12, roll: -Math.PI / 2, tint: 0xf0ece0 }); stick(g, "enamel", add(mid, [0.026, 0, 0]), add(mid, [0.026, 0.045, 0.03]), 0.006, 0.006, 0x8a2018);
}

// ---------------------------------------------------------------- the quay

/** A lobster pot you can see into: three bent hazel hoops on a slatted floor, laths along them, and a stone to sink it. */
export function pot(g: Kit, x: number, y: number, z: number, yaw: number) {
  const { put } = turned([x, y, z], yaw), l = luck([x, y, z], 61), P = (u: number, v: number, w: number) => put([u, v, w]), wood = () => near(l, 0xa89470, 0.16), X = 0.4, W = 0.27, arc = (t: number): V2 => { const a = Math.PI * t; return [Math.cos(a) * W, 0.05 + Math.sin(a) ** 0.7 * 0.4]; };
  for (const w of [-0.2, 0, 0.2]) board(g, P(-X, 0.03, w), P(X, 0.03, w), 0.09, 0.022, wood(), "woodLight"); for (const u of [-X, 0, X]) { board(g, P(u, 0, -W), P(u, 0, W), 0.055, 0.032, wood(), "woodLight"); limb(g, "woodLight", Array.from({ length: 7 }, (_, i) => { const [w, v] = arc(i / 6); return P(u, v, w); }), () => 0.016, 4, { ...dress, crease: -1, tint: wood() }); }
  for (let i = 0; i < 8; i++) { const [w, v] = arc((i + 0.5) / 8), s = l(-0.012, 0.012); if (l.one(11)) continue; stick(g, "woodLight", P(-X - 0.02, v + 0.012 + s, w), P(X + 0.02, v + 0.012 - s, w), 0.03, 0.014, wood()); }
  // tarred net over the ends, and the way in
  for (const e of [-1, 1]) for (let i = 1; i < 4; i++) { const [w, v] = arc(i / 8), [w2, v2] = arc(1 - i / 8); rope(g, [P(e * X, v, w), P(e * (X - 0.02), 0.05, w * 0.6)], 0.005, 0x2f3a3a, 3); rope(g, [P(e * X, v2, w2), P(e * (X - 0.02), 0.05, w2 * 0.6)], 0.005, 0x2f3a3a, 3); rope(g, [P(e * X, v, w), P(e * X, v2, w2)], 0.005, 0x2f3a3a, 3); }
  lathe(g, "greyRock", P(l(-0.2, 0.2), 0.055, l(-0.1, 0.1)), [[0.07, 0], [0.09, 0.03], [0, 0.06]], { seg: 6 });
}
/** An iron bollard, worn bright where ropes turn round it. */
export function bollard(g: Kit, x: number, z: number, y: number) {
  const c = rgb(0x363b42), l = luck([x, y, z], 62); lathe(g, "enamel", [x, y, z], [[0.27, 0], [0.265, 0.035], [0.2, 0.05], [0.16, 0.14], [0.145, 0.38], [0.17, 0.46], [0.255, 0.49], [0.262, 0.55], [0.22, 0.595], [0, 0.615]], { seg: 16, tint: (u, j) => { const v = j === 4 ? 1.9 : j > 6 ? 1.35 : 1, w = 0.6 * smooth(0.5, 0.8, noise(u * 6 + x, j + z)); return c.map((q, i) => mix(q * v, [0.13, 0.055, 0.03][i]!, w)) as V3; } });
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; lathe(g, "enamel", [x + Math.cos(a) * 0.23, y + 0.036, z + Math.sin(a) * 0.23], [[0.022, 0], [0.02, 0.018], [0, 0.02]], { seg: 6, tint: 0x5a3a2a }); } if (!l.one(3)) rope(g, Array.from({ length: 34 }, (_, i): V3 => { const t = i / 33, a = t * TAU * 2.6, out = smooth(0.86, 1, t); return [x + Math.cos(a) * (0.172 + out * 0.3), y + mix(0.33 - t * 0.12, 0.016, out), z + Math.sin(a) * (0.172 + out * 0.3)]; }), 0.018, near(l, ROPE, 0.12), 5);
}
/** The davit: `x`, `z` its foot. It reaches `far` toward -x and has a block and hook on a rope that comes down to a cleat. */
export function davit(g: Kit, x: number, z: number, far: number) {
  const tint = 0x3a5a6a, m = paint("enamel", tint), y = 3.62, tip: V3 = [x - far, 4.2, z], head: V3 = [x, 3.5, z]; g.cyl("enamel", x, 0.02, z, 0.1, 0.085, y, 14, { solid: false, caps: false, tint }); lathe(g, "enamel", [x, 0.02, z], [[0.24, 0], [0.24, 0.03], [0.13, 0.04], [0.12, 0.13], [0.1, 0.14]], { seg: 14, tint: 0x2f4650 }); lathe(g, "enamel", [x, y, z], [[0.115, -0.03], [0.115, 0.05], [0.06, 0.1], [0, 0.11]], { seg: 14, tint: 0x2f4650 });
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; lathe(g, "enamel", [x + Math.cos(a) * 0.19, 0.05, z + Math.sin(a) * 0.19], [[0.024, 0], [0.022, 0.025], [0, 0.03]], { seg: 6, tint: 0x5a3a2a }); }
  stick(g, "enamel", add(head, [0.18, -0.05, 0]), tip, 0.11, 0.12, tint); pole(g, m, [x - 0.06, 2.55, z], lerp(head, tip, 0.62), 0.038, false, 8); for (const [p, q] of [[[x - 0.09, 2.52, z], 0.1], [lerp(head, tip, 0.62), 0.08]] as const) lathe(g, "enamel", p as V3, [[0, -q], [q * 0.8, -q * 0.6], [q * 0.8, q * 0.6], [0, q]], { seg: 6, tint: 0x2f4650 });
  const S: V3 = [x - far + 0.12, 4.02, z], wheel = (p: V3, r: number) => lathe(g, "enamel", p, [[r * 0.3, -0.03], [r, -0.03], [r * 0.78, 0], [r, 0.03], [r * 0.3, 0.03]], { seg: 14, pitch: Math.PI / 2, tint: 0x8a6a48 }); wheel(S, 0.1); for (const e of [-1, 1]) g.box("enamel", S[0], S[1] - 0.05, z + e * 0.045, 0.06, 0.24, 0.012, { solid: false, bevel: 0, tint: IRON });
  // the fall: over the wheel, down to the block, and back along the arm to a cleat on the post
  const B: V3 = [S[0] - 0.1, 1.72, z]; rope(g, [[B[0], S[1], z], B], 0.011); rope(g, [[S[0] - 0.07, S[1] + 0.08, z], [S[0], S[1] + 0.1, z], [S[0] + 0.1, S[1] + 0.02, z], [x - 0.34, 3.42, z], [x - 0.13, 2.6, z + 0.02], [x - 0.115, 1.22, z + 0.03]], 0.011);
  wheel([B[0], B[1] - 0.1, z], 0.085); for (const e of [-1, 1]) lathe(g, "wood", [B[0], B[1] - 0.1, z + e * 0.046], [[0.1, -0.012], [0.1, 0.012], [0, 0.014]], { seg: 10, pitch: (e * Math.PI) / 2, tint: 0xa88860 }); limb(g, "enamel", Array.from({ length: 9 }, (_, i): V3 => { const a = -0.4 + i * 0.52; return i ? [B[0] + Math.sin(a) * 0.075, B[1] - 0.34 + Math.cos(a) * 0.075, z] : [B[0], B[1] - 0.18, z]; }), (t) => 0.017 - t * 0.009, 6, { ...dress, crease: -1, cap: true, tint: 0x8a4a34 });
  stick(g, "enamel", [x - 0.13, 1.06, z], [x - 0.13, 1.38, z], 0.03, 0.03, IRON); for (let i = 0; i < 4; i++) rope(g, [[x - 0.15, 1.12 + i * 0.012, z - 0.03], [x - 0.158, 1.22, z + (i % 2 ? 0.035 : -0.035)], [x - 0.15, 1.33 - i * 0.012, z + 0.03]], 0.011); rope(g, Array.from({ length: 22 }, (_, i): V3 => { const a = i * 0.88, r = 0.1 + 0.012 * hash(i, 4); return [x - 0.15 - 0.02 * hash(i, 9), 1.0 + Math.cos(a) * r * 1.5, z + Math.sin(a) * r]; }), 0.011);
}

// ---------------------------------------------------------------- boats, bones and timber

const RIBS = [[-1.7, 0.5, 0.42, 0.12], [-1, 0.68, 0.4, 0.2], [0.4, 0.68, 0.42, 0.2], [1.3, 0.4, 0.5, 0.15], [1.8, 0.03, 0.62, -0.2]] as const;
/** A clinker boat lying keel up, its middle at `p`. Seven boards a side, each lapped over the one below it, and a transom. */
export function upturned(g: Kit, p: V3, yaw: number, tint: number) {
  const { put } = turned(p, yaw), l = luck(p, 63), zs = [-1.7, -1.35, -1, -0.5, 0, 0.4, 0.85, 1.3, 1.6, 1.8], rib = (z: number) => { let i = 0; while (i < RIBS.length - 2 && z > RIBS[i + 1]![0]) i++; const a = RIBS[i]!, b = RIBS[i + 1]!, t = (z - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t), q = (n: 1 | 2 | 3) => mix(a[n], b[n], n === 1 ? mix(t, s, 0.5) : t); return { b: q(1), h: q(2), d: q(3) }; };
  // round the hull from one gunwale to the other: `w` runs from 0 to 1, and `out` is how far a lap stands off
  const at = (w: number, z: number, out: number): V3 => { const { b, h, d } = rib(z), a = w * Math.PI, c = Math.cos(a), s = Math.sin(a), x = -Math.sign(c) * Math.abs(c) ** 0.55 * Math.max(0.005, b), y = h - (h + d) * s ** 0.75, k = out / Math.max(0.3, Math.hypot(c, s * 0.8)); return put([x - c * k, -y + s * k, z]); };
  const N = 14, base = rgb(tint), white = rgb(0xd8ccb0), bare = rgb(0x8a7a62), foul = rgb(0x5a6a4a), P: V3[][] = [], C: ((j: number) => V3)[] = [], up = (i: number) => Math.min(i, N - i);
  for (let i = 0; i < N; i++) for (const e of [0, 1]) { const w = (i + e) / N, low = i < N / 2 ? e === 0 : e === 1, own = l(0.86, 1.1), n = up(i + (i < N / 2 ? 0 : 1)); P.push(zs.map((z) => at(w, z, low ? 0.016 : 0))); C.push((j) => { const c = n < 1 ? white : n > 5 ? foul : base, t = smooth(0.52, 0.78, noise(j * 0.9 + i * 3.7 + p[2], i * 1.3)) * 0.75; return [0, 1, 2].map((q) => mix(c[q]! * own, bare[q]!, t) * (low ? 1 : 0.74)) as V3; }); }
  P.reverse(); C.reverse(); skin(g, "paint", P, { ...dress, crease: 0.75, tint: (i, j) => C[i]!(j) }); skin(g, "wood", Array.from({ length: 9 }, (_, i) => [-1.68, 0, 1, 1.75].map((z) => at(i / 8, z, -0.03))), { ...dress, crease: 0.2, tint: 0x6a5a48 });
  const T = Array.from({ length: 9 }, (_, i) => at(i / 8, -1.7, 0.01)), mid = put([0, -0.16, -1.7]), q = add(put([0, 0, -1.72]), put([0, 0, 0]), -1), n = unit(q); for (let i = 0; i < 8; i++) { const f = [mid, T[i + 1]!, T[i]!], c = cross(sub(f[1]!, f[0]!), sub(f[2]!, f[0]!)); if (c[0] * n[0] + c[2] * n[2] < 0) f.reverse(); g.poly("wood", f, n, f.map((v): V2 => [v[1], (v[0] - p[0]) * Math.cos(yaw) - (v[2] - p[2]) * Math.sin(yaw)]), 0xb09468, false, false); }
  limb(g, "wood", zs.map((z) => { const { d } = rib(z); return put([0, d + 0.02, z]); }), () => 0.034, 4, { ...dress, cap: true, crease: 0.3, tint: 0x8a7050 }); for (const w of [0, 1]) limb(g, "wood", zs.map((z) => at(w, z, 0.02)), () => 0.03, 5, { ...dress, cap: true, crease: -1, tint: 0xc0a880 });
}
/** One side of a whale's jaw, in the plane z = `z`, from the ground at `x` to a pin at `top`. */
export function jaw(g: Kit, x: number, top: V3, bulge: number) {
  const n = 15, seg = 10, way = Math.sign(x - top[0]), path = (t: number): V2 => { const a = t * 1.5708; return [top[0] + (x - top[0]) * Math.max(0, Math.cos(a)) ** 0.8 * (1 + bulge * Math.sin(t * Math.PI)) - way * 0.05 * smooth(0.9, 1, t), -0.25 + (top[1] + 0.25) * Math.sin(a)]; }, c = rgb(0xe4dcc4), old: V3 = [0.2, 0.17, 0.1];
  const rings = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [px, py] = path(t), [ax, ay] = path(Math.max(0, t - 0.02)), [bx, by] = path(Math.min(1, t + 0.02)), L = Math.hypot(bx - ax, by - ay), nx = (by - ay) / L, ny = -(bx - ax) / L, r = mix(0.2, 0.1, t ** 0.8) * (1 + 0.16 * smooth(0.08, 0, t)); return Array.from({ length: seg }, (_, j): V3 => { const a = (j / seg) * TAU, u = Math.cos(a) * r * 1.18, v = Math.sin(a) * r * 0.86; return [px + nx * u, py + ny * u, top[2] + v]; }); });
  skin(g, "paint", Array.from({ length: seg }, (_, j) => rings.map((r) => r[seg - 1 - j]!)), { ...dress, closed: true, crease: -0.2, tint: (j, i) => { const w = 0.5 * smooth(0.45, 0.75, noise(j * 1.1 + x, i * 0.45)) + 0.45 * smooth(3, 0, i); return c.map((v, q) => mix(v, old[q]!, Math.min(1, w))) as V3; } });
}
/** The iron that holds two jaws together at the top. */
export function pin(g: Kit, p: V3) { for (const e of [-1, 1]) { g.box("enamel", p[0], p[1] - 0.13, p[2] + e * 0.1, 0.56, 0.12, 0.02, { solid: false, bevel: 0, tint: 0x5a4438 }); for (const u of [-0.2, 0.2]) lathe(g, "enamel", [p[0] + u, p[1] - 0.07, p[2] + e * 0.11], [[0.03, 0], [0.026, 0.02], [0, 0.026]], { seg: 6, pitch: (e * Math.PI) / 2, tint: IRON }); } }
/** A sawn log along z from `p`, bark outside and rings at both ends. */
export function log(g: Kit, p: V3, r: number, long: number) {
  const l = luck(p, 64), a = l(-0.09, 0.06), b = long + l(-0.06, 0.12), R = r * l(0.93, 1.02), bark = rgb(near(l, 0xd8c0a0, 0.1)), cut = rgb(near(l, 0xc8a878, 0.1)); skin(g, "bark", Array.from({ length: 11 }, (_, i) => { const q = (i / 10) * TAU, d = R * (1 + 0.05 * Math.sin(q * 2 + p[0] * 9)); return [b, a].map((y): V3 => [p[0] + Math.cos(q) * d, p[1] - Math.sin(q) * d, p[2] + y]); }), { ...dress, crease: -1, tint: () => bark, uv: (i, j) => [(i / 10) * 1.1 + p[0], (j ? a : b) + p[1] * 7] });
  for (const [y, e] of [[a, -1], [b, 1]] as const) { const line: V2[] = [[R * 0.98, y], [R * 0.8, y + e * 0.002], [0, y + e * 0.004]]; lathe(g, "paint", p, e < 0 ? line.reverse() : line, { seg: 10, pitch: Math.PI / 2, tint: (_, j) => { const q = e < 0 ? 2 - j : j, v = [0.42, 1, 0.66][q]!; return [cut[0] * v, cut[1] * v, cut[2] * v]; }, dent: (u) => 1 + 0.05 * Math.sin(u * TAU * 2 + p[0] * 9) }); }
}
/** A stone that fell off the wall: one squared block with its corners gone, not a small piece of masonry. */
export function stone(g: Kit, x: number, y: number, z: number, s: number, yaw: number) {
  const { put } = turned([x, y, z], yaw, 0.1), l = luck([x, y, z], 65), W = (s * 1.3) / 2, D = s / 2, q = 0.16 * s, off = (v: number) => v * l(0.93, 1.03), ring = (h: number, k: number): V3[] => ([[W - q, D], [W, D - q], [W, -D + q], [W - q, -D], [-W + q, -D], [-W, -D + q], [-W, D - q], [-W + q, D]] as V2[]).map(([u, v]) => put([off(u * k), h, off(v * k)])), rows = [ring(-0.15, 1), ring(s * 0.45, 1.02), ring(s * 0.88, 0.97), ring(s, 0.82), ring(s * 1.02, 0.02)], c = rgb(0xd8c4a0);
  skin(g, "greyRock", Array.from({ length: 8 }, (_, i) => rows.map((r) => r[i]!)), { ...dress, closed: true, crease: 0.72, tint: (i, j) => { const v = 0.82 + 0.3 * hash(i + x, j + z) - (j < 1 ? 0.25 : 0); return [c[0] * v, c[1] * v, c[2] * v]; } });
}

// ---------------------------------------------------------------- the washing

type Wash = "sheet" | "shirt" | "johns" | "towel" | "socks";
/** A line of washing between two posts. `things` hang from it in order: what, how far along, and its colour. */
export function washing(g: Kit, a: V3, b: V3, things: readonly (readonly [Wash, number, number])[]) {
  const line = hang(a, b, 0.14, 14), L = b[0] - a[0], at = (u: number): V3 => { const t = u / L; return [a[0] + u, a[1] - 4 * t * (1 - t) * 0.14, a[2]]; }; rope(g, line, 0.007, 0xd8d0bc);
  for (const p of [a, b]) { board(g, [p[0] - 0.4, p[1] - 0.02, p[2]], [p[0] + 0.4, p[1] - 0.02, p[2]], 0.06, 0.07, OAK); rope(g, Array.from({ length: 7 }, (_, i): V3 => [p[0] + Math.sin(i * 1.6) * 0.062, p[1] - 0.05 + i * 0.012, p[2] + Math.cos(i * 1.6) * 0.062]), 0.007, 0xd8d0bc); }
  const peg = (u: number) => { const p = at(u); stick(g, "woodLight", add(p, [0, 0.035, 0.012]), add(p, [0, -0.06, 0.006]), 0.014, 0.012, 0xe0c898); }, cloth = (u: number, w: number, h: number, tint: (i: number, j: number) => number, o: { n?: number; m?: number; x?: (s: number, t: number) => number; top?: number } = {}) => {
    const n = o.n ?? 8, m = o.m ?? 5, blow = (s: number, t: number) => 0.24 * t * t + 0.045 * Math.sin(s * 11 + u) * t + 0.03 * Math.sin(t * 6 + s * 4 + u); skin(g, "cloth", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V3 => { const s = i / n, t = 1 - j / m, x = u + (o.x ? o.x(s, t) : s) * w, p = at(Math.max(0, Math.min(L, x))); return [p[0], p[1] - (o.top ?? 0) - t * h + 0.012 * Math.sin(s * 9) * t, p[2] + blow(s, t + (o.top ?? 0) * 0.6)]; })), { ...dress, crease: -1, sharp: true, tint: (i, j) => rgb(tint(i, j), 0.92 + 0.08 * Math.sin(i * 1.9)) });
  };
  for (const [what, u, hex] of things) {
    if (what === "sheet") { cloth(u, 1.5, 1.3, (_, j) => (j === 0 ? blend(hex, 0x8a90a8, 0.25) : hex), { n: 11, m: 6 }); for (const q of [0.03, 0.75, 1.47]) peg(u + q); }
    else if (what === "towel") { cloth(u, 0.62, 0.95, (_, j) => (j === 1 || j === 5 ? 0xf4f0e4 : hex), { n: 5, m: 7 }); for (const q of [0.03, 0.59]) peg(u + q); }
    else if (what === "shirt") { cloth(u + 0.2, 0.62, 0.78, (i) => (i % 2 ? hex : blend(hex, 0xf4f0e4, 0.8)), { n: 8, m: 4 }); for (const e of [0, 1]) cloth(u + (e ? 0.8 : 0.02), 0.2, 0.62, () => (e ? hex : blend(hex, 0xf4f0e4, 0.8)), { n: 2, m: 4, x: (s, t) => (e ? s * 0.7 + t * 0.55 : 0.3 + s * 0.7 - t * 0.55) }); for (const q of [0.22, 0.8]) peg(u + q); }
    else if (what === "johns") { cloth(u, 0.5, 0.36, () => hex, { n: 4, m: 2 }); for (const e of [0, 1]) cloth(u + e * 0.26, 0.23, 0.8, (_, j) => (j === 0 ? 0xf4f0e4 : hex), { n: 2, m: 5, top: 0.36, x: (s, t) => s * (1 - t * 0.35) + (e ? t * 0.35 : 0) }); for (const q of [0.03, 0.47]) peg(u + q); }
    else for (const e of [0, 1, 2]) { if (e === 2) continue; const q = u + e * 0.22; cloth(q, 0.1, 0.34, (_, j) => (j === 3 ? 0xf4f0e4 : e ? 0x3a4a6a : hex), { n: 2, m: 4, x: (s, t) => s + 0.9 * smooth(0.7, 1, t) * s }); peg(q + 0.05); }
  }
}
/** The foot of the flagpole, what's at the top of it, and the line the flag goes up on. */
export function flagpole(g: Kit, x: number, z: number, high: number) {
  const c = rgb(0xf4f0e6), wood = rgb(0x9a8a70); g.cyl("concrete", x, -0.05, z, 0.52, 0.49, 0.25, 16, { solid: false, tint: 0xd8dad6 }); g.cyl("concrete", x, 0.2, z, 0.4, 0.37, 0.23, 16, { solid: false, tint: 0xe0e2de }); lathe(g, "paint", [x, 0.4, z], [[0.09, 0], [0.085, 1.4], [0.075, 3.2], [0.062, 5], [0.05, high - 0.4]], { seg: 10, tint: (u, j) => { const w = 0.7 * smooth(0.4, 0.75, noise(u * 4 + x, j * 2.3 + z)); return c.map((v, i) => mix(v, wood[i]!, w)) as V3; } });
  for (const y of [0.42, 0.9]) lathe(g, "enamel", [x, y, z], [[0.09, 0], [0.105, 0.003], [0.105, 0.06], [0.09, 0.063]], { seg: 10, tint: IRON }); lathe(g, "enamel", [x, high, z], [[0.05, -0.02], [0.09, 0], [0.09, 0.03], [0.045, 0.05], [0.085, 0.11], [0.085, 0.16], [0, 0.23]], { seg: 10, tint: 0xc8963c });
  stick(g, "enamel", [x + 0.1, 1.3, z], [x + 0.1, 1.55, z], 0.025, 0.03, IRON); for (const e of [-1, 1]) rope(g, [[x + 0.1, 1.42 + e * 0.05, z], [x + 0.13, 3, z + e * 0.03], [x + 0.08, high - 0.02, z + e * 0.02]], 0.005, 0xd8d0bc, 3); for (let i = 0; i < 3; i++) rope(g, [[x + 0.12, 1.33 + i * 0.01, z - 0.02], [x + 0.13, 1.43, z + (i % 2 ? 0.03 : -0.03)], [x + 0.12, 1.53, z + 0.02]], 0.006, 0xd8d0bc, 3);
}
/** A raised bed: two boards a side with the grain along them, a post in each corner, and earth. `x0` to `x1` by `z0` to `z1`. */
export function bed(g: Kit, x0: number, x1: number, z0: number, z1: number, soil: (g: Kit, l: Luck) => void) {
  const l = luck([x0, 0, z0], 66), tint = () => near(l, 0xa08c70, 0.14), t = 0.045; for (const [y, h] of [[-0.06, 0.18], [0.125, 0.155]] as const) { for (const z of [z0 + t / 2, z1 - t / 2]) board(g, [x0, y, z], [x1, y, z], t, h, tint()); for (const x of [x0 + t / 2, x1 - t / 2]) board(g, [x, y, z0 + t], [x, y, z1 - t], t, h, tint()); }
  for (const x of [x0 + 0.075, x1 - 0.075]) for (const z of [z0 + 0.075, z1 - 0.075]) g.box("wood", x, 0.1, z, 0.07, 0.21 + l(0, 0.03), 0.07, { solid: false, bevel: 0, tint: tint() });
  const n = 8, m = 3; skin(g, "soil", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V3 => [mix(x0 + 0.04, x1 - 0.04, i / n), 0.235 + (i % n && j % m ? 0.05 * hash(i + x0, j + z0) + 0.02 : 0), mix(z1 - 0.04, z0 + 0.04, j / m)])), { ...dress, crease: -1, uv: (i, j) => [(i / n) * (x1 - x0), (j / m) * (z1 - z0)] }); soil(g, l);
}
/** A kitchen chair of plain wood, its seat's middle at `p`, facing `yaw`. */
export function chair(g: Kit, p: V3, yaw: number, tint: number) {
  const { put } = turned(p, yaw), l = luck(p, 67), c = near(l, tint, 0.08), P = (x: number, y: number, z: number) => put([x, y, z]), W = 0.19; for (const x of [-W, W]) { stick(g, "woodLight", P(x, 0, 0.19), P(x, 0.44, 0.17), 0.036, 0.036, c); stick(g, "woodLight", P(x, 0, -0.21), P(x, 0.45, -0.18), 0.036, 0.036, c); stick(g, "woodLight", P(x, 0.45, -0.18), P(x * 0.94, 0.92, -0.25), 0.032, 0.032, c); stick(g, "woodLight", P(x, 0.17, 0.18), P(x, 0.17, -0.2), 0.022, 0.022, c); }
  board(g, P(0, 0.44, 0.21), P(0, 0.44, -0.2), 0.43, 0.028, c, "woodLight"); stick(g, "woodLight", P(-W, 0.22, 0.01), P(W, 0.22, 0.01), 0.022, 0.022, c); for (const [y, z, h] of [[0.87, -0.245, 0.09], [0.7, -0.22, 0.05], [0.58, -0.202, 0.05]] as const) stick(g, "woodLight", P(-W, y, z), P(W, y, z), 0.018, h, c);
}
/** The keeper's log, open at today with a pen across it, where a laptop used to be. */
export function logbook(g: Kit, p: V3, yaw: number) {
  const { put, way } = turned(p, yaw), P = (x: number, y: number, z: number) => put([x, y, z]), up = way([0, 1, 0]); for (const e of [-1, 1]) { const row = Array.from({ length: 5 }, (_, i) => { const t = i / 4; return [P(e * t * 0.17, 0.016 + 0.022 * Math.sin(Math.min(1, t * 1.6) * 1.9) * (1 - t * 0.6), 0.12), P(e * t * 0.17, 0.016 + 0.022 * Math.sin(Math.min(1, t * 1.6) * 1.9) * (1 - t * 0.6), -0.12)]; }); skin(g, "paint", e > 0 ? row : row.reverse(), { ...dress, crease: -1, tint: 0xf0e8d0 }); for (let i = 0; i < 6; i++) { const y = 0.041 - 0.0015 * i * 0, z = -0.08 + i * 0.026, w = 0.05 + 0.07 * hash(i, e + 3), q = [P(e * 0.09 - w / 2, y, z + 0.003), P(e * 0.09 + w / 2, y, z + 0.003), P(e * 0.09 + w / 2, y, z - 0.003), P(e * 0.09 - w / 2, y, z - 0.003)]; if (e < 0 || i < 4) g.poly("paint", q, up, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x3a4868, false, false); } }
  g.box("wood", ...P(0, 0, 0), 0.37, 0.012, 0.26, { solid: false, bevel: 0, yaw, tint: 0x5a2f28 }); stick(g, "enamel", P(0.05, 0.05, 0.07), P(0.16, 0.036, -0.04), 0.008, 0.008, 0x20242c); lathe(g, "paint", P(-0.26, 0, 0.06), [[0.035, 0], [0.038, 0.04], [0.02, 0.05], [0.022, 0.06], [0, 0.058]], { seg: 8, tint: (_, j) => (j === 4 ? [0.01, 0.01, 0.03] : [0.16, 0.22, 0.24]) });
}
/** Earth, weed and shells in the joints of a broken wall end: courses that stick out where the rest tore away. It looks along z toward `way`. */
export function torn(g: Kit, x0: number, x1: number, y0: number, y1: number, z: number, way: number) {
  const n = 7; for (let r = 0; r < n; r++) { const y = mix(y0, y1, r / n), h = (y1 - y0) / n, cols = r % 2 ? 3 : 2; for (let c = 0; c < cols; c++) { const l = luck([c * 0.7 + r, y, z], 68), out = (0.34 * (1 - r / n) + 0.06) * l(0.35, 1.15), a = mix(x0, x1, c / cols) + 0.02, b = mix(x0, x1, (c + 1) / cols) - 0.02; if (l.one(4)) continue; g.box("greyRock", (a + b) / 2, y + 0.02, z + (way * out) / 2, b - a, h - 0.035, out + 0.04, { solid: false, bevel: 0, yaw: l(-0.05, 0.05), roll: l(-0.03, 0.03), tint: near(l, 0xd0bc98, 0.14) }); } }
}
