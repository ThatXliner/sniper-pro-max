import type { Kit } from "../../kit";
import { beam, IRON, paint, pole, prism, type V2, type V3 } from "../../parts/forms";
import { ball, noise, placed, skin, smooth, type V3 as P3 } from "../../parts/mesh";
import { trace, type Land } from "../../parts/ground";
import { landing, rail, stairs } from "../../parts/ways";
import { unseen } from "../../shapes";

/** What a ski village is made of and nothing else needs. */

const SLAT = [0xd8a868, 0xcc9a5c, 0xe0b478];
/** A bench for two that rides sideways, like the lifts of the fifties: you sit looking down the valley, so the bench is long enough to land on. `out` is the side its back is on. */
export function chair(k: Kit, x: number, y: number, z: number, out: 1 | -1, cable: number, tint: number, long = 3.2) {
  const w = 1.35, h = long / 2, o = { solid: false, bevel: 0 } as const;
  for (let i = 0; i < 6; i++) k.box("woodLight", x - w / 2 + (i + 0.5) * (w / 6), y - 0.05, z, w / 6 - 0.02, 0.05, long, { ...o, tint: SLAT[i % 3]! });
  unseen(k, () => k.slab("wood", x - w / 2, x + w / 2, y - 0.14, y, z - h, z + h, { bevel: 0 }));
  k.box("paint", x, y - 0.13, z, w - 0.1, 0.08, long - 0.1, { bevel: 0, solid: false, tint });
  const X = x + out * (w / 2 - 0.05); for (const u of [0.16, 0.42, 0.68]) k.box("woodLight", X, y + u, z, 0.05, 0.2, long - 0.12, { ...o, tint: SLAT[u > 0.4 ? 1 : 2]! });
  unseen(k, () => k.box("wood", X, y, z, 0.1, 0.9, long - 0.1, { bevel: 0 }));
  for (const e of [-1, 1]) { k.box("paint", X, y - 0.1, z + e * (h - 0.12), 0.07, 1.1, 0.07, { ...o, tint }); beam(k, paint("paint", tint), [X, y + 1.0, z + e * (h - 0.12)], [x + out * 0.55, cable - 0.9, z], 0.06); }
  beam(k, paint("paint", tint), [x + out * 0.55, cable - 0.95, z], [x + out * 0.3, cable - 0.1, z], 0.09); k.box("plating", x, cable - 0.1, z, 0.5, 0.16, 0.5, { ...o, tint: 0x50565c });
}

/** One of the lift's towers: a tube, a crossarm with the wheels the rope runs on, and a platform to stand on at the height of the benches. */
export function mast(k: Kit, x: number, ground: number, z: number, deck: number, cable: number, tint: number, no: number) {
  k.cyl("concrete", x, ground - 0.6, z, 1.1, 0.95, 1.1, 12, { tint: 0xd8d8d4 }); k.cyl("paint", x, ground + 0.4, z, 0.42, 0.34, cable - ground, 14, { tint });
  for (const e of [-1, 1]) for (const g of [-1, 1]) k.cyl("paint", x + e * 0.36, ground + 0.4, z + g * 0.36, 0.05, 0.05, 0.3, 6, { solid: false, tint: IRON });
  k.box("paint", x, cable - 0.02, z, 6.4, 0.34, 0.5, { tint, bevel: 0.03 }); prism(k, paint("snow"), "x", x - 3.2, x + 3.2, [[z - 0.25, cable + 0.32], [z + 0.25, cable + 0.32], [z, cable + 0.72]]);
  for (const e of [-1, 1]) { for (const g of [-0.75, -0.25, 0.25, 0.75]) k.cyl("tyre", x + e * 2.65 - 0.07, cable - 0.1, z + g, 0.17, 0.17, 0.14, 12, { roll: -Math.PI / 2, solid: false }); k.box("paint", x + e * 2.85, cable - 0.12, z, 0.08, 0.2, 2, { solid: false, tint: IRON }); }
  landing(k, x - 3.4, x + 3.4, deck, z - 2, z + 2, { kind: "steel" }); for (const g of [-1, 1]) rail(k, [x - 1.7, deck, z + g * 1.95], [x + 1.7, deck, z + g * 1.95]); for (const e of [-1, 1]) { rail(k, [x + e * 3.36, deck, z - 1.95], [x + e * 3.36, deck, z + 1.95]); for (const g of [-1, 1]) beam(k, paint("paint", tint), [x, deck - 1.7, z], [x + e * 2.9, deck - 0.2, z + g * 1.6], 0.12); }
  // its number, so people can say where they are
  for (const g of [-1, 1]) { k.box("paint", x, deck - 3.4, z + g * 0.43, 0.9, 1.1, 0.04, { solid: false, tint: 0xf4d048 }); for (let i = 0; i < no; i++) k.box("paint", x - (no - 1) * 0.11 + i * 0.22, deck - 3.15, z + g * 0.46, 0.1, 0.6, 0.03, { solid: false, bevel: 0, tint: 0x20242a }); }
}

/** A piste basher: blade in front, tracks, a glass cab, a tiller behind. Tracks 0.95, back 1.5, cab 2.75. */
export function groomer(k: Kit, p: V3, yaw: number, tint = 0xd8402c) {
  placed(k, p, yaw, () => {
    const o = { solid: false } as const; for (const e of [-1, 1]) { prism(k, paint("tyre", 0x5a5a5a), "x", e * 1.5 - 0.6, e * 1.5 + 0.6, [[-2.6, 0.32], [-2.2, 0], [2.0, 0], [2.6, 0.45], [2.4, 0.95], [-2.3, 0.95]]); for (let i = 0; i < 15; i++) k.box("plating", e * 1.5, 0.95, -2.2 + i * 0.32, 1.24, 0.05, 0.08, { ...o, bevel: 0, tint: 0xb8bcc0 }); for (let i = 0; i < 5; i++) k.cyl("paint", e * 2.02, 0.45, -1.8 + i * 0.9, 0.3, 0.3, 0.12, 12, { ...o, roll: -Math.PI / 2, tint: 0x3a3e42 }); }
    k.box("paint", 0, 0.4, 0, 1.9, 0.75, 4.6, { tint: 0x2a2e32 }); k.box("paint", 0, 1.1, -1.3, 2.6, 0.42, 2.4, { tint, bevel: 0.06 }); k.box("paint", 0, 1.0, 1.15, 2.5, 0.75, 2.2, { tint, bevel: 0.08 });
    k.box("glass", 0, 1.75, 0.95, 2.1, 0.85, 1.75, { bevel: 0.05 }); k.box("paint", 0, 2.6, 0.9, 2.3, 0.16, 2, { tint, bevel: 0.05 }); for (const e of [-1, 1]) { for (const z of [0.08, 1.8]) k.box("paint", e * 1.03, 1.7, z, 0.09, 0.95, 0.09, { ...o, bevel: 0, tint: 0x2a2e32 }); k.box("lampWarm", e * 0.8, 2.62, 1.92, 0.3, 0.12, 0.04, { ...o, bevel: 0 }); k.cyl("lampAmber", e * 0.9, 2.76, 0.2, 0.08, 0.08, 0.16, 8, o); }
    prism(k, paint("paint", 0xe8e4dc), "x", -2.5, 2.5, [[3.2, 0.05], [3.45, 0.05], [3.35, 0.6], [3.15, 0.6]]); prism(k, paint("paint", 0xe8e4dc), "x", -2.5, 2.5, [[3.15, 0.6], [3.35, 0.6], [3.55, 1.25], [3.4, 1.25]]); for (const e of [-1, 1]) beam(k, paint("paint", 0x2a2e32), [e * 0.7, 0.55, 2], [e * 0.7, 0.55, 3.25], 0.2, 0.2); k.box("paint", 0, 0.15, -3.1, 4.6, 0.5, 0.8, { tint: 0x2a2e32 }); k.box("tyre", 0, 0.02, -3.65, 4.6, 0.1, 0.5, o);
  });
}

/** A snow gun on a post, its drum pointing up the slope. You can hide behind the box and stand on nothing. */
export function snowGun(k: Kit, p: V3, yaw: number, tint = 0xf0c83a) {
  placed(k, p, yaw, () => { const o = { solid: false } as const; for (const e of [-1, 1]) { k.box("paint", e * 0.5, 0, 0, 0.1, 0.12, 2, { ...o, tint: IRON }); } k.box("paint", 0, 0.08, -0.35, 1.05, 0.95, 0.8, { tint: 0xe8e6e0, bevel: 0.04 }); k.box("paint", 0, 0.8, 0.05, 0.16, 0.7, 0.16, { ...o, tint: IRON }); k.cyl("paint", 0, 1.35, -0.55, 0.46, 0.4, 1.25, 16, { pitch: Math.PI / 2 - 0.35, tint }); k.cyl("tyre", 0, 1.75, 0.6, 0.41, 0.41, 0.03, 16, { ...o, pitch: Math.PI / 2 - 0.35 }); });
}

/** A ridge of ploughed snow along `line`. Low ones are cover for somebody crouched, and you can run over them. */
export function berm(k: Kit, land: Land, line: V2[], h = 1.1, w = 1.5) {
  const L = trace(line, 1.1), seed = k.rand(0, 90), n = L.length, prof: V2[] = [[-1, -0.12], [-0.72, 0.42], [-0.4, 0.88], [0, 1], [0.4, 0.86], [0.74, 0.4], [1, -0.12]];
  skin(k, "snow", L.map((q, i): P3[] => { const a = L[Math.max(0, i - 1)]!, b = L[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, e = smooth(-0.8, 1.8, Math.min(i, n - 1 - i)); return prof.map(([u, v], j): P3 => { const r = u * w * (0.85 + 0.3 * noise(i / 3 + seed, j)), x = q[0] + nx * r, z = q[1] + nz * r; return [x, land.y(x, z) + (v > 0 ? v * h * e * (0.8 + 0.36 * noise(i / 2.2 + seed, j / 2 + 5)) : v), z]; }); }), { crease: 0.2, flip: true, tint: (_, j) => (j === 3 ? [1, 1, 1] : [0.9, 0.93, 0.98]) });
}

/** A slatted snow fence, taller than you, with a drift gone up its lee side. Bullets go through the slats. */
export function snowFence(k: Kit, land: Land, a: V2, b: V2, drift: 1 | -1) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.6), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), at = (t: number, up: number): V3 => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, land.y(x, z) + up, z]; };
  for (let i = 0; i <= n; i++) { const p = at(i / n, 0); k.box("siding", p[0], p[1] - 0.3, p[2], 0.14, 2.5, 0.14, { yaw, tint: 0xa88a68, bevel: 0 }); if (i < n) for (let j = 0; j < 5; j++) beam(k, paint("siding", [0xb8946c, 0xa8845c, 0xc09c74][(i + j) % 3]!), at(i / n, 0.35 + j * 0.42), at((i + 1) / n, 0.35 + j * 0.42), 0.04, 0.22); }
  unseen(k, () => { for (let i = 0; i < n; i++) { const m = at((i + 0.5) / n, 0); k.box("siding", m[0], m[1] - 0.2, m[2], 0.08, 2.5, L / n, { yaw, bevel: 0 }); } });
  const nx = Math.cos(yaw) * drift, nz = -Math.sin(yaw) * drift; berm(k, land, [[a[0] + nx * 1.3, a[1] + nz * 1.3], [(a[0] + b[0]) / 2 + nx * 1.5, (a[1] + b[1]) / 2 + nz * 1.5], [b[0] + nx * 1.3, b[1] + nz * 1.3]], 0.9, 1.5);
}

/** Icicles along an eave, from `a` to `b`. */
export function icicles(k: Kit, a: V3, b: V3, n = 16) { for (let i = 0; i < n; i++) { const t = (i + k.rand(0.1, 0.9)) / n, h = k.rand(0.15, 0.6); k.cyl("packIce", a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - h, a[2] + (b[2] - a[2]) * t, 0.005, 0.035, h, 5, { solid: false, caps: false }); } }

/** A rack of skis outside a door. */
export function skis(k: Kit, p: V3, yaw: number, n = 9) { placed(k, p, yaw, () => { for (const x of [-1.2, 1.2]) for (const z of [-0.25, 0.25]) beam(k, paint("wood", 0xb08a60), [x, 0, z], [x, 1.05, 0], 0.07); for (const y of [0.4, 0.98]) k.box("wood", 0, y, 0, 2.5, 0.08, 0.1, { solid: false, bevel: 0, tint: 0xb08a60 }); for (let i = 0; i < n; i++) { const x = -1.05 + (i / (n - 1)) * 2.1, tint = k.pick([0xd8402c, 0x2f6fb0, 0xf0c83a, 0x2f8a6a, 0xf0ece4, 0x20242a]), h = k.rand(1.55, 1.85); for (const e of [-0.05, 0.05]) beam(k, paint("paint", tint), [x + e, 0, 0.28], [x + e, h, -0.1], 0.075, 0.02); beam(k, paint("paint", tint), [x, h, -0.1], [x, h + 0.12, -0.02], 0.12, 0.02); } unseen(k, () => k.box("wood", 0, 0, 0.02, 2.4, 1.05, 0.4, { bevel: 0 })); }); }

/** Somebody made of three snowballs. */
export function snowman(k: Kit, p: V3, yaw: number, hat = 0x20242a) { placed(k, p, yaw, () => { for (const [y, r] of [[0.42, 0.5], [1.08, 0.36], [1.58, 0.25]] as const) ball(k, "snow", [0, y, 0], r); k.cyl("paint", 0, 1.76, 0, 0.32, 0.32, 0.03, 12, { solid: false, tint: hat }); k.cyl("paint", 0, 1.78, 0, 0.2, 0.22, 0.3, 12, { solid: false, tint: hat }); k.cyl("paint", 0, 1.56, 0.22, 0.045, 0.004, 0.32, 7, { pitch: Math.PI / 2, solid: false, tint: 0xe8782a }); for (const e of [-1, 1]) { k.box("tyre", e * 0.09, 1.64, 0.22, 0.05, 0.05, 0.05, { solid: false, bevel: 0 }); pole(k, paint("bark", 0x7a6048), [e * 0.3, 1.15, 0], [e * 0.85, 1.45, 0.1], 0.02); } for (const y of [0.95, 1.12]) k.box("tyre", 0, y, 0.34, 0.06, 0.06, 0.05, { solid: false, bevel: 0 }); unseen(k, () => k.box("snow", 0, 0, 0, 0.8, 1.4, 0.7, { bevel: 0 })); }); }

/** A slalom gate: two poles and a flag between them, across the way the racers come. */
export function gate(k: Kit, land: Land, x: number, z: number, tint: number, wide = 2.2) { const [a, b] = [land.at(x, z - wide / 2), land.at(x, z + wide / 2)]; for (const p of [a, b]) pole(k, paint("paint", tint), [p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 1.9, p[2]], 0.035); k.drape([a[0], a[1] + 1.75, a[2]], [b[0], b[1] + 1.75, b[2]], [b[0], b[1] + 1.05, b[2]], [a[0], a[1] + 1.05, a[2]], 0.05, [tint]); }

/** A lookout on legs with a stair up and a snowy roof. The stair climbs along z, `up` way. */
export function lookout(k: Kit, x: number, y: number, z: number, up: 1 | -1, high = 3.6, tint = 0xb88a5c) {
  const run = high * 1.42, w = 1.7; landing(k, x - w, x + w, y + high, z - 1.7, z + 1.7, { kind: "wood", legs: y - 0.4, rails: ["x0", "x1", up > 0 ? "z1" : "z0"] }); stairs(k, x, y, z - up * (1.7 + run), up > 0 ? "z+" : "z-", 1.4, high, { kind: "open", rails: [1, -1], rail: "wood", m: paint("woodLight", 0xd8b890) });
  for (const e of [-1, 1]) { for (const g of [-1, 1]) k.box("wood", x + e * (w - 0.1), y + high, z + g * 1.6, 0.16, 2.5, 0.16, { tint, bevel: 0 }); beam(k, paint("wood", tint), [x - w, y + 0.3, z + e * 1.6], [x + w, y + high - 0.3, z + e * 1.6], 0.1); for (let i = 0; i < 4; i++) k.box("wood", x + e * (w - 0.02), y + high + 0.05 + i * 0.23, z, 0.05, 0.2, 3.3, { solid: false, bevel: 0, tint }); unseen(k, () => k.box("wood", x + e * (w - 0.02), y + high, z, 0.1, 0.95, 3.3, { bevel: 0 })); }
  prism(k, paint("wood", tint), "x", x - w - 0.4, x + w + 0.4, [[z - 2.1, y + high + 2.4], [z + 2.1, y + high + 2.4], [z, y + high + 3]]); prism(k, paint("snow"), "x", x - w - 0.45, x + w + 0.45, [[z - 2.15, y + high + 2.42], [z + 2.15, y + high + 2.42], [z + 2.05, y + high + 2.62], [z, y + high + 3.25], [z - 2.05, y + high + 2.62]]);
}
