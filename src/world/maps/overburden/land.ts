/** The pit: three benches cut into a plain, a haul road down each long side, and a sump at the bottom. Turned half way round it is the same hole. */
import { ground, mix, noise, smooth, type Patch, type Way } from "../../parts/ground";
import type { Kit } from "../../kit";
import { skin } from "../../parts/mesh";
import { instead } from "../../parts/hand";
import { patch } from "../../shapes";
import type { SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";

export const HALF: V2 = [90, 135], RIM: V2 = [78, 92], BENCH = 6.5, FLOOR = -BENCH * 3;
/** How far in from the rim each face starts, and how far it runs before the next bench. */
const DEEP = 84, FACES = [0, 17, 34], FALL = 3.6;

const cube = (x: number, z: number) => Math.cbrt(Math.abs(x / RIM[0]) ** 3 + Math.abs(z / RIM[1]) ** 3);
/** Noise that reads the same from both ends. */
const even = (x: number, z: number, size: number) => { const s = z < 0 ? -1 : 1; return (noise((x * s) / size + 40, (z * s) / size) - 0.5) * smooth(2, 16, Math.abs(z)); };
/** Metres in from the rim. */
export const inward = (x: number, z: number) => (1 - cube(x, z)) * DEEP;
/** The spot `d` metres in from the rim, `turn` degrees round from the +z end toward +x. */
export function ring(turn: number, d: number): V2 { const a = (turn * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), r = (1 - d / DEEP) / cube(s, c); return [s * r, c * r]; }

const ROAD = 11, FROM = 18, TO = 150;
/** Down from the rim at one end, round one side, to the floor at the other. */
const haul = Array.from({ length: 34 }, (_, i) => { const t = i / 33, [x, z] = ring(mix(FROM, TO, t), mix(-6, 45, t)); return { x, z, y: FLOOR * smooth(0, 1, mix(0.12, 0.88, t)) * 1.0 }; });
/** The haul road cut into straight bits, each with what the way to it needs: where it starts, which way it runs, and one over its length squared. */
const bits = haul.slice(1).map((b, i) => { const a = haul[i]!, ux = b.x - a.x, uz = b.z - a.z; return { a, b, ux, uz, square: ux * ux + uz * uz }; });
/** The bits that pass within reach of each square of 8 metres, found when somebody first asks. Farther than that nothing minds where the road is. */
const nearby = new Map<number, typeof bits>(), REACH = 12;
const square = (u: number, w: number) => { const x = u * 8 + 4, z = w * 8 + 4; return bits.filter((q) => { const t = Math.min(1, Math.max(0, ((x - q.a.x) * q.ux + (z - q.a.z) * q.uz) / q.square)); return Math.hypot(x - q.a.x - q.ux * t, z - q.a.z - q.uz * t) < REACH + 5.7; }); };
/** How far off the middle of the road is, and how high it runs there. */
const roadY = (x: number, z: number) => {
  const u = Math.floor(x / 8), w = Math.floor(z / 8), key = u * 4096 + w; let some = nearby.get(key); if (!some) nearby.set(key, (some = square(u, w))); if (!some.length) return AFAR;
  let least = Infinity, on = some[0]!, t = 0; for (const q of some) { const px = x - q.a.x, pz = z - q.a.z, v = Math.min(1, Math.max(0, (px * q.ux + pz * q.uz) / q.square)), dx = px - q.ux * v, dz = pz - q.uz * v, d = dx * dx + dz * dz; if (d < least) { least = d; on = q; t = v; } }
  return { d: Math.hypot(x - on.a.x - on.ux * t, z - on.a.z - on.uz * t), y: mix(on.a.y, on.b.y, t) };
};
const AFAR = { d: 99, y: 0 };

/** Heaps somebody tipped: x, z, how wide, how high. Listed for the +z half. */
const HEAPS = [[-41, 122, 11, 6.4], [-37, 0, 7.5, 4], [74, 128, 9, 4], [-66, 128, 8, 3.6], [42, 128, 7, 3.4], [66, 106, 6, 2.8], [14, 21, 7, 3.6], [-20, -28, 6.5, 3.2], [70, 60, 6, 2.8], [-84, 96, 7, 3]] as const;
const SUMPS = [[25, -10, 13, 9], [-25, 10, 13, 9]] as const;
/** Banks of spoil bulldozed along an edge, so there's something between you and the far side: degrees from and to, metres in, how high. The +z half and whatever is opposite. */
const BANKS = [[-82, -66, -3.6, 1.5], [-52, -40, -3.6, 1.5], [32, 44, -4, 1.5], [54, 66, -3.6, 1.5], [78, 88, -3.6, 1.5], [-86, -70, 14.2, 2.3], [-60, -44, 14.4, 2.4], [-36, -22, 14.4, 2.3], [22, 44, 15.2, 2.3], [8, 30, 31.4, 2.2], [40, 52, 31.4, 2.2], [-26, -11, 31, 2.2], [-74, -58, 31, 2.2]] as const;
/** The same, but across a bench, with room to get by at one end: degrees round, from and to in metres in, how high. */
const ACROSS = [[-78, 5.6, 11.5, 3.2], [-42, 9, 17, 3.2], [22, 9.5, 17, 3.2], [40, 4, 10, 3], [-52, 21, 28.5, 3], [-12, 26, 33, 3], [14, 20.5, 27.5, 3], [38, 25, 33, 3]] as const;
export const WATER = FLOOR - 0.75;

function height(x: number, z: number) {
  const d = inward(x, z) + even(x, z, 13) * 3.4 + even(x, z, 5) * 1.2; let y = 0;
  for (const f of FACES) y -= BENCH * smooth(0, 1, (d - f) / FALL);
  y += even(x, z, 9) * 0.5;
  const near = roadY(x, z), far = roadY(-x, -z);
  for (const r of [near, far]) if (r.d < ROAD / 2 + 6) y = mix(r.y, y, smooth(ROAD / 2 + 0.6, ROAD / 2 + 5, r.d));
  for (const [hx, hz, r, h] of HEAPS) for (const s of [1, -1]) { if (Math.abs(x - hx * s) >= r || Math.abs(z - hz * s) >= r) continue; const q = Math.hypot(x - hx * s, z - hz * s) / r; if (q < 1) y += h * (1 - smooth(-0.35, 1, q)) * 1.18; }
  const wide = Math.hypot(x, z), o = z < 0 ? -1 : 1, turn = (Math.atan2(x * o, z * o) * 180) / Math.PI, open = Math.min(near.d, far.d); for (const [from, to, at, h] of BANKS) { const q = Math.abs(d - at) / 3; if (q < 1 && turn > from - 4 && turn < to + 4) y += h * (1 - q * q) * smooth(from - 4, from + 1, turn) * smooth(to + 4, to - 1, turn) * smooth(6, 10, open); }
  for (const [at, from, to, h] of ACROSS) { const q = (Math.abs(turn - at) * Math.PI * wide) / 540; if (q < 1 && d > from - 2 && d < to + 2) y += h * (1 - q * q) * smooth(from - 2, from + 1, d) * smooth(to + 2, to - 1, d) * smooth(6, 10, open); }
  for (const [sx, sz, a, b] of SUMPS) { const q = Math.hypot((x - sx) / a, (z - sz) / b); y -= 1.7 * (1 - smooth(0.55, 1.1, q)); }
  return y;
}
/** Heights and slopes already asked for, by place to the nearest 64th of a metre: the beds and the soils all ask about the same spots, and neighbours share their corners. */
const memo = (f: (x: number, z: number) => number) => { const known = new Map<number, number>(); return (x: number, z: number) => { const key = Math.round(x * 64) * 65536 + Math.round(z * 64); let v = known.get(key); if (v === undefined) known.set(key, (v = f(x, z))); return v; }; };
const tall = memo(height), slope = memo((x, z) => Math.hypot(tall(x + 1, z) - tall(x - 1, z), tall(x, z + 1) - tall(x, z - 1)) / 2);
/** Each face is a different bed of the ground: clay on top, pale marl under it, coal at the bottom. */
const face = (lo: number, hi: number) => (x: number, z: number) => { const d = inward(x, z); return d > lo && d < hi ? smooth(0.45, 0.8, slope(x, z)) : 0; };
const patches: Patch[] = [
  { s: "soil", tint: 0xd8925c, where: face(-6, 11) }, { s: "greyRock", tint: 0xf4e2bc, where: face(11, 28) }, { s: "rubble", tint: 0x4a4644, where: face(28, 60) },
  { s: "rubble", tint: 0x6a6460, where: (x, z) => smooth(37, 43, inward(x, z) + even(x, z, 7) * 12) * smooth(-12, -15, height(x, z)) * 0.85 },
  { s: "meadow", tint: 0xd8d0a0, where: (x, z) => smooth(-9, -14, inward(x, z)) * smooth(0.5, 0.75, noise(x / 11 + 3, z / 11) * 0.7 + noise(x / 3, z / 3) * 0.3) },
];
const road = (s: number): Way => ({ pts: [...(s > 0 ? [[14, 119], [27, 112]] : [[-14, -119], [-27, -112]]) as V2[], ...haul.filter((_, i) => i % 3 === 0).map((p): V2 => [p.x * s, p.z * s])], w: ROAD - 1.5, s: "gravel", tint: 0xd8c4a4, shoulder: 0.5 });
export const land = ground({ x: [-HALF[0], HALF[0]], z: [-HALF[1], HALF[1]], step: 2, height, s: "grit", tint: 0xe8d0b0, ways: [road(1), road(-1)], patches, pads: [1, -1].flatMap((s) => [{ x: -13 * s, z: 109.5 * s, w: 54, d: 24, y: -0.1, fade: 3 }, { x: 58 * s, z: 117 * s, w: 22, d: 16, y: -0.1, fade: 3 }]), steep: null, rim: { h: 8, w: 16 }, beyond: 220 });

/** Ground nobody dug: a block of it left standing in the pit a little above the plain, grass and tree and all, with the beds showing down its sides. From one end to the other, and how wide. */
export const LEFT = { a: [36, 12] as V2, b: [36, 36] as V2, r: 7, top: 2.6 };
export function mesa(k: Kit) {
  const N = 44, { a, b, r, top: up } = LEFT, seed = 5, rim = Array.from({ length: N }, (_, i): V3 => { const q = (-i / N) * 6.28318, end = Math.sin(q) > 0 ? b : a; return [end[0] + Math.cos(q), Math.sin(q), end[1]]; });
  const LEVELS = [-FLOOR + 1, 14.5, 13.2, 11.6, 8.4, 6.9, 6.4, 3.4, 0.6, 0.2 - up, -up], beds: [number, SurfaceId, V3][] = [[3, "rubble", [0.11, 0.1, 0.1]], [6, "greyRock", [0.95, 0.8, 0.52]], [8, "soil", [0.75, 0.32, 0.12]], [11, "soil", [0.42, 0.24, 0.12]]];
  const at = (i: number, j: number): V3 => { const [px, s, z] = rim[i]!, c = px - a[0], y = -LEVELS[j]!, out = r + ((LEVELS[j]! + up) / -FLOOR) * 3.2 + (noise(i / 2.2 + seed, j * 2.7) - 0.5) * 1.5 + (noise(i / 5, 3) - 0.5) * 2 + (j % 3 === 2 ? 0.35 : 0); return [a[0] + c * out, y, z + s * out]; };
  const P = Array.from({ length: N }, (_, i) => LEVELS.map((_, j) => at(i, j)));
  instead(k, () => { let from = 0; for (const [to, s, c] of beds) { const lo = from; skin(k, s, P.map((p) => p.slice(lo, to + 0)), { closed: true, crease: 0.85, tint: (i, j) => { const v = 0.75 + 0.5 * noise(i / 2 + lo, j * 1.7); return [c[0] * v, c[1] * v, c[2] * v]; } }); from = to - 1; } }, (g) => worn(g, P));
  const top = P.map((p) => p[p.length - 1]!), mid: V3 = [a[0], up, (a[1] + b[1]) / 2]; patch(k, "meadow", mid, top, 0xe0dcb0, true);
}
/** The block as it's drawn: the same faces with the long ones cut up, ledges and gullies pushed out of them, and each bed in its own bands. It never stands more than 40 cm out from what stops you. */
function worn(g: Kit, P: V3[][]) {
  const N = P.length, round: [number, number][] = []; for (let i = 0; i < N; i++) { const a = P[i]![0]!, b = P[(i + 1) % N]![0]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2.4)); for (let q = 0; q < n; q++) round.push([i, q / n]); }
  let run = 0; const long = round.map(([i, t], n) => { const at = (q: [number, number]): V3 => { const a = P[q[0]]![0]!, b = P[(q[0] + 1) % N]![0]!; return [mix(a[0], b[0], q[1]), 0, mix(a[2], b[2], q[1])]; }, p = at([i, t]), q = at(round[(n + round.length - 1) % round.length]!); if (n) run += Math.hypot(p[0] - q[0], p[2] - q[2]); return run; });
  const beds: [number, number, SurfaceId, V3, number][] = [[0, 2, "rubble", [0.2, 0.185, 0.18], 0.3], [2, 5, "greyRock", [0.95, 0.8, 0.52], 0.4], [5, 7, "greyRock", [1.05, 0.44, 0.17], 0.34], [7, 10, "soil", [0.62, 0.34, 0.17], 0.16]];
  for (const [lo, hi, s, c, rough] of beds) {
    const rows: [number, number][] = []; for (let j = lo; j < hi; j++) { const tall = Math.abs(P[0]![j + 1]![1] - P[0]![j]![1]), m = Math.max(1, Math.round(tall / 1.7)); for (let q = 0; q < m; q++) rows.push([j, q / m]); } rows.push([hi, 0]);
    skin(g, s, round.map(([i, t], n) => rows.map(([j, v], r): V3 => {
      const A = P[i]!, B = P[(i + 1) % N]!, e = Math.min(j + 1, A.length - 1), p = [0, 1, 2].map((a) => mix(mix(A[j]![a]!, B[j]![a]!, t), mix(A[e]![a]!, B[e]![a]!, t), v)) as V3, C = LEFT.a, z = Math.max(C[1], Math.min(LEFT.b[1], p[2])), nx = p[0] - C[0], nz = p[2] - z, L = Math.hypot(nx, nz) || 1, edge = r === 0 || r === rows.length - 1;
      const out = edge ? 0.06 + 0.1 * noise(n / 2, j) : rough * (noise(long[n]! / 2.1, p[1] / 1.3 + 9) * 0.65 + 0.35 * noise(long[n]! / 0.8, 4)), drop = edge ? 0 : (noise(n / 1.7, r * 3.1) - 0.5) * 0.7; return [p[0] + (nx / L) * out, p[1] + drop, p[2] + (nz / L) * out];
    })), { closed: true, solid: false, soup: false, crease: 0.72, tint: (n, r) => { const turf = hi === 10 && r === rows.length - 1; if (turf) return [0.34, 0.42, 0.13]; const band = r % 2 ? 0.7 : 1.2, wet = noise(long[n % round.length]! / 3.3, 2) > 0.62 ? 0.72 : 1, v = band * wet * (0.82 + 0.36 * noise(n / 1.6 + lo, r * 1.9)); return [c[0] * v, c[1] * v, c[2] * v]; } });
  }
}

/** What nobody can get to see: faces with their backs to the whole of the pit, and whatever has ended up under the ground. Runs once, when everything is built, and leaves the solid shapes and the bake alone. */
export function buried(k: Kit) {
  // the ground's own squares, which start on a multiple of eight, and the same two triangles to each that it's drawn with
  const [X, Z] = HALF, S = 2, GX = Math.ceil(X / 8) * 8, GZ = Math.ceil(Z / 8) * 8, W = GX + 1, D = GZ + 1, floor = new Float32Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) floor[j * W + i] = land.y(i * S - GX, j * S - GZ);
  const y = (x: number, z: number) => { const u = (x + GX) / S, v = (z + GZ) / S, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, n = j * W + i, a = floor[n]!, c = floor[n + W + 1]!; return q >= p ? a + (floor[n + W]! - a) * q + (c - floor[n + W]!) * p : a + (floor[n + 1]! - a) * p + (c - floor[n + 1]!) * q; };
  const under = (x: number, h: number, z: number, m: number) => x > -X && x < X && z > -Z && z < Z && h < y(x, z) - m, LOW = FLOOR - 6, HIGH = 28;
  for (const [s, b] of k.batches) {
    if (s === "cloth" || s === "leaves") continue; // both sides of those show
    const { pos: p, idx, nor } = b, land = s === "grit" || s === "meadow" || s === "gravel"; let end = idx.length;
    for (let i = 0; i < end; i += 3) {
      const ia = idx[i]!, ib = idx[i + 1]!, ic = idx[i + 2]!, a = ia * 3, ax = p[a]!, ay = p[a + 1]!, az = p[a + 2]!, off = ax < -X || ax > X || az < -Z || az > Z; let gone = false;
      if (off || !land) {
        const c = ib * 3, d = ic * 3, deep = !off && under(ax, ay, az, -0.03);
        if (off) {
          const ux = p[c]! - ax, uy = p[c + 1]! - ay, uz = p[c + 2]! - az, vx = p[d]! - ax, vy = p[d + 1]! - ay, vz = p[d + 2]! - az, x = uy * vz - uz * vy, h = uz * vx - ux * vz, z = ux * vy - uy * vx;
          gone = x * ((x > 0 ? X : -X) - ax) + h * ((h > 0 ? HIGH : LOW) - ay) + z * ((z > 0 ? Z : -Z) - az) <= 0;
        } else if (deep && under(p[c]!, p[c + 1]!, p[c + 2]!, -0.03) && under(p[d]!, p[d + 1]!, p[d + 2]!, -0.03)) {
          const mx = (ax + p[c]! + p[d]!) / 3, my = (ay + p[c + 1]! + p[d + 1]!) / 3, mz = (az + p[c + 2]! + p[d + 2]!) / 3;
          gone = nor[a + 1]! < -0.9 ? under(mx, my, mz, -0.03) : under(ax, ay, az, 0.03) && under(p[c]!, p[c + 1]!, p[c + 2]!, 0.03) && under(p[d]!, p[d + 1]!, p[d + 2]!, 0.03) && under(mx, my, mz, 0.03);
        }
      }
      // the last one takes its place, so nothing else moves: the tests know a painted number by where it is in the list
      if (gone) { end -= 3; idx[i] = idx[end]!; idx[i + 1] = idx[end + 1]!; idx[i + 2] = idx[end + 2]!; i -= 3; }
    }
    if (end < idx.length) idx.length = end;
  }
}
