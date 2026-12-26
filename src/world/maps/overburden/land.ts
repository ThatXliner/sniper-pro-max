/** The pit: three benches cut into a plain, a haul road down each long side, and a sump at the bottom. Turned half way round it is the same hole. */
import { ground, mix, noise, smooth, type Patch, type Way } from "../../parts/ground";
import type { Kit } from "../../kit";
import { skin } from "../../parts/mesh";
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
const roadY = (x: number, z: number) => { let d = Infinity, y = 0; for (let i = 0; i + 1 < haul.length; i++) { const a = haul[i]!, b = haul[i + 1]!, ux = b.x - a.x, uz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz))), q = Math.hypot(x - a.x - ux * t, z - a.z - uz * t); if (q < d) { d = q; y = mix(a.y, b.y, t); } } return { d, y }; };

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
  for (const s of [1, -1]) { const r = roadY(x * s, z * s); if (r.d < ROAD / 2 + 6) y = mix(r.y, y, smooth(ROAD / 2 + 0.6, ROAD / 2 + 5, r.d)); }
  for (const [hx, hz, r, h] of HEAPS) for (const s of [1, -1]) { const q = Math.hypot(x - hx * s, z - hz * s) / r; if (q < 1) y += h * (1 - smooth(-0.35, 1, q)) * 1.18; }
  const o = z < 0 ? -1 : 1, turn = (Math.atan2(x * o, z * o) * 180) / Math.PI, open = Math.min(roadY(x, z).d, roadY(-x, -z).d); for (const [from, to, at, h] of BANKS) { const q = Math.abs(d - at) / 3; if (q < 1 && turn > from - 4 && turn < to + 4) y += h * (1 - q * q) * smooth(from - 4, from + 1, turn) * smooth(to + 4, to - 1, turn) * smooth(6, 10, open); }
  for (const [at, from, to, h] of ACROSS) { const q = (Math.abs(turn - at) * Math.PI * Math.hypot(x, z)) / 540; if (q < 1 && d > from - 2 && d < to + 2) y += h * (1 - q * q) * smooth(from - 2, from + 1, d) * smooth(to + 2, to - 1, d) * smooth(6, 10, open); }
  for (const [sx, sz, a, b] of SUMPS) { const q = Math.hypot((x - sx) / a, (z - sz) / b); y -= 1.7 * (1 - smooth(0.55, 1.1, q)); }
  return y;
}
const slope = (x: number, z: number) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2;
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
  const P = Array.from({ length: N }, (_, i) => LEVELS.map((_, j) => at(i, j))); let from = 0; for (const [to, s, c] of beds) { const lo = from; skin(k, s, P.map((p) => p.slice(lo, to + 0)), { closed: true, crease: 0.85, tint: (i, j) => { const v = 0.75 + 0.5 * noise(i / 2 + lo, j * 1.7); return [c[0] * v, c[1] * v, c[2] * v]; } }); from = to - 1; }
  const top = P.map((p) => p[p.length - 1]!), mid: V3 = [a[0], up, (a[1] + b[1]) / 2]; patch(k, "meadow", mid, top, 0xe0dcb0, true);
}
