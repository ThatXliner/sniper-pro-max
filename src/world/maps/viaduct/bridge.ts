/** The viaduct: sixteen arches, a railway along the top and a gallery of boards through the middle of the piers. Half of it, from z = 0 up. */
import type { Kit } from "../../kit";
import { beam, paint, prism, type Paint, type V2, type V3 } from "../../parts/forms";
import type { Land } from "../../parts/ground";
import { instead } from "../../parts/hand";
import { place } from "../../parts/plan";
import { catwalk, landing, rail, stairs, takeoff } from "../../parts/ways";
import { shade } from "../../steelwork";
import { drystone, leg, plainWall, vault } from "./detail";

type Ground = Pick<Land, "y">;
/** A dry-stone wall over uneven ground, cheap enough to have half a kilometre of. */
export function dyke(k: Kit, land: Ground, line: V2[], high = 1.05) {
  // round a corner each face runs on until it meets the next wall's, by the tangent of half the turn
  const N = line.length - 1, first = line[0]!, last = line[N]!, ring = Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.1, way = (i: number) => Math.atan2(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i]![1]), bend = (i: number) => { if (!ring && (i === 0 || i === N)) return 0; const d = way(i % N) - way((i + N - 1) % N); return Math.tan(Math.atan2(Math.sin(d), Math.cos(d)) / 2); };
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)), l = L / n;
    for (let j = 0; j < n; j++) {
      const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n] as V2, q = [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n] as V2, y0 = land.y(...p), y1 = land.y(...q), up = y1 - y0;
      place(k, { x: p[0], y: y0, z: p[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => {
        const tint = shade(0xf0e8dc, k.rand(0.92, 1.05)), cope = k.rand(0.15, 0.24), yaw = k.rand(-0.07, 0.07); plainWall(k, l, up, high, tint, cope, yaw, shade(0xf0ece4, k.rand(0.85, 1.05)));
        drystone(k, l, up, high, tint, (i * 3.7 + j * l) % 40, [!ring && !i && !j, !ring && i + 2 === line.length && j === n - 1], [j ? 0 : bend(i), j < n - 1 ? 0 : bend(i + 1)]);
      });
    }
  }
}

export const DECK = 20, GALLERY = 12, BAY = 14.5, HALF = 4.4, WALL = 121;
const STONE = paint("blocks", 0xd8dce4), PALE = paint("limewash", 0xe8dcc8), T = 1.3, SPRING = 13, CROWN = 18.9;
/** Where the stair comes up: the end of it nearer the river. */
export const STAIR = { x0: 5.4, x1: 10.2, z0: 20.4, z1: 30.2 } as const;
/** Openings in the parapet, by side. */
const GATES: [side: 1 | -1, from: number, to: number][] = [[1, STAIR.z1 - 2.1, STAIR.z1 - 0.1], [-1, 56, 58.4]];

export function viaduct(k: Kit, land: Land) {
  const m = (z: number): Paint => paint(STONE.surf, shade(STONE.tint, 0.94 + 0.1 * Math.abs(Math.sin(z * 1.7))));
  for (let i = 0; i < 7; i++) {
    const z = BAY * (i + 0.5), foot = Math.min(land.y(4, z), land.y(-4, z), land.y(0, z)) - 1.2, r = (BAY - T * 2) / 2, mid = BAY * i;
    // a pier is two legs, with a way through between them
    for (const e of [-1, 1]) { instead(k, () => prism(k, m(z), "z", z - T, z + T, [[e * 1.55, foot], [e * (HALF + 0.9), foot], [e * HALF, SPRING], [e * 1.55, SPRING]]), (g) => leg(g, m(z), [e * 1.55, e * (HALF + 0.9), e * 1.55, e * HALF], z - T, z + T, foot, SPRING - 0.3, foot + 1.2)); k.box("blocks", e * 3.1, foot, z, 4.7, Math.max(1.9, 2.4), T * 2 + 0.8, { bevel: 0.04, tint: 0xc4c8d2 }); k.box(PALE.surf, e * (HALF - 1.42), SPRING - 0.32, z, 3.3, 0.34, T * 2 + 0.6, { tint: PALE.tint }); }
    k.slab(STONE.surf, -1.6, 1.6, GALLERY + 2.7, SPRING + 2.4, z - T, z + T, { bevel: 0, tint: STONE.tint }); for (let j = 0; j < 2; j++) k.slab(STONE.surf, j ? -HALF : 1.55, j ? -1.55 : HALF, SPRING, SPRING + 2.4, z - T, z + T, { bevel: 0, tint: STONE.tint });
    // the arch on this side of the pier's bay
    const c = i ? mid : 0, N = 12; instead(k, () => { const from = i ? 0 : N / 2, at = (n: number): V2 => { const a = Math.PI * (1 - n / N); return [c + Math.cos(a) * r, SPRING + Math.sin(a) * (CROWN - SPRING)]; }; for (let n = from; n < N; n++) { const [p, q] = [at(n), at(n + 1)]; const tone = m(c + (n > 5 ? 3 : 0)), top: V2[] = [[q[0], DECK - 0.45], [p[0], DECK - 0.45]], clear = GALLERY + 2.7; if (Math.min(p[1], q[1]) > clear) prism(k, tone, "x", -HALF, HALF, [p, q, ...top]); else { for (const e of [-1, 1]) prism(k, tone, "x", e * 1.55, e * HALF, [p, q, ...top]); prism(k, tone, "x", -1.55, 1.55, [[p[0], Math.max(p[1], clear)], [q[0], Math.max(q[1], clear)], ...top]); } } arch(k, c, r, i ? 0 : 0.5); }, (g) => vault(g, { c, r, spring: SPRING, crown: CROWN, top: DECK - 0.45, half: HALF, gate: 1.55, clear: GALLERY + 2.7, whole: i > 0, stone: m(c), pale: PALE }));
    for (const e of [-1, 1]) { k.box(PALE.surf, e * (HALF + 0.12), SPRING + 0.02, z, 0.3, DECK - SPRING + 0.5, 1.5, { solid: false, tint: shade(PALE.tint, 0.96) }); }
    k.slab(STONE.surf, -HALF, HALF, SPRING + 2.38, DECK - 0.45, z - T, z + T, { bevel: 0, tint: STONE.tint });
  }
  // the last of it is a wall, going into the hill
  k.slab(STONE.surf, -HALF, HALF, 8, DECK - 0.45, BAY * 6.5 + T, WALL, { bevel: 0, tint: STONE.tint }); k.slab("rubble", -HALF, HALF, DECK - 0.46, DECK, 0, WALL, { bevel: 0, tint: 0xe4dccc });
  for (const e of [-1, 1]) {
    k.slab(PALE.surf, e * HALF - 0.1, e * HALF + e * 0.34, DECK - 0.5, DECK - 0.16, 0, WALL, { solid: false, tint: PALE.tint }); let from = 0;
    for (const [, a, b] of [...GATES.filter((g) => g[0] === e), [e, WALL, WALL + 1] as const]) { k.slab(STONE.surf, e * (HALF - 0.1), e * (HALF + 0.3), DECK - 0.2, DECK + 0.94, from, a, { bevel: 0, tint: 0xe0e4ec }); for (let z = from; z < a - 0.1; z += 2.9) k.slab(PALE.surf, e * (HALF - 0.17), e * (HALF + 0.37), DECK + 0.94, DECK + 1.06, z + 0.01, Math.min(a, z + 2.89), { tint: shade(PALE.tint, z % 5.8 < 2.9 ? 1 : 0.94) }); for (const z of [from, a]) if (z && z < WALL) k.box(PALE.surf, e * (HALF + 0.1), DECK - 0.2, z, 0.62, 1.55, 0.5, { tint: PALE.tint }); from = b; }
  }
  // the gallery. The boards over the river have gone
  const open = 1.35, pts: V3[] = [[0, land.y(0, 91) + 0.05, 91], [0, GALLERY, 87.4], ...Array.from({ length: 11 }, (_, i): V3 => [0, GALLERY, 80 - i * 7.25]), [0, GALLERY, open]]; catwalk(k, pts, 2.5, { kind: "wood" }); for (let z = 5; z < 86; z += 4.8) if (Math.abs((z % BAY) - BAY / 2) > T + 0.4) { beam(k, paint("wood", 0x9a7a5c), [-1.9, GALLERY - 0.14, z], [1.9, GALLERY - 0.14, z], 0.2, 0.24); for (const e of [-1, 1]) beam(k, paint("plating", 0x5a5450), [e * 1.7, GALLERY - 0.2, z], [e * 1.7, SPRING + 5.2 * Math.sqrt(Math.max(0, 1 - (((z + BAY / 2) % BAY) / (BAY / 2) - 1) ** 2)), z], 0.05); }
  takeoff(k, [-1.1, open + 0.08], [1.1, open + 0.08], GALLERY);
  stair(k, land);
}
/** The dressed stones round an arch, on both faces. */
function arch(k: Kit, c: number, r: number, from: number) { const N = 10, H = CROWN - SPRING; for (let i = Math.round(from * N); i <= N; i++) { const a = Math.PI * (1 - i / N), z = c + Math.cos(a) * (r + 0.28), y = SPRING + Math.sin(a) * (H + 0.24); if (z < 0) continue; for (const e of [-1, 1]) k.box(PALE.surf, e * (HALF + 0.03), y - 0.34, z, 0.14, 0.68, 1.68, { pitch: Math.PI / 2 - a, solid: false, bevel: 0, tint: shade(PALE.tint, i % 2 ? 1 : 0.9) }); } }

/** Timber stairs up the side: ground, gallery, railway. */
function stair(k: Kit, land: Land) {
  const { x0, x1, z0, z1 } = STAIR, y0 = land.y((x0 + x1) / 2, (z0 + z1) / 2), mid = (x0 + x1) / 2, end = 2.1, levels = 5, rise = (DECK - y0) / levels, run = z1 - z0 - end * 2, wood = paint("wood", 0xa8886a), Y = (i: number) => y0 + rise * i;
  for (const x of [x0, x1]) for (const z of [z0, z0 + end, z1 - end, z1]) k.box("wood", x, y0 - 0.3, z, 0.24, DECK - y0 + 1.3, 0.24, { tint: wood.tint });
  for (let i = 0; i < levels; i++) {
    const up = i % 2 ? -1 : 1, x = up > 0 ? (mid + x1) / 2 : (x0 + mid) / 2, foot = up > 0 ? z0 + end : z1 - end; stairs(k, x, Y(i), foot, up > 0 ? "z+" : "z-", (x1 - x0) / 2 - 0.15, rise, { kind: "open", hideStringerEnd: true, run, rails: [1, -1], rail: "wood", m: paint("woodLight", 0xd0b090) });
    const [a, b] = up > 0 ? [z1 - end, z1] : [z0, z0 + end], y = Y(i + 1), out = i === 2 || i === 4; landing(k, x0, x1, y, a, b, { kind: "wood", rails: ["x1", up > 0 ? "z1" : "z0", ...(out ? [] : ["x0" as const])], rail: "wood" });
    for (const e of [x0 + 0.17, x1]) { beam(k, wood, [e, Y(i) + 0.2, z0 + end], [e, y - 0.2, z1 - end], 0.1, 0.14); beam(k, wood, [e, Y(i) + 0.2, z1 - end], [e, y - 0.2, z0 + end], 0.1, 0.14); }
  }
  // the top landing stops short of the last flight, which needs the air
  rail(k, [mid, DECK, z1 - end], [x0, DECK, z1 - end], "wood");
  landing(k, HALF - 0.3, x0, DECK, z1 - end, z1, { kind: "wood", rails: ["z0", "z1"], rail: "wood" }); landing(k, 1.2, x0, Y(3), z1 - end, z1, { kind: "wood", rails: ["z0", "z1"], rail: "wood" });
}
