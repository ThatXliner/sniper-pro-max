import type { Kit } from "../../kit";
import { flat, unseen } from "../../shapes";
import { ball, hoop, loft } from "../../parts/mesh";
import { tubeLight } from "../../parts/inside";
import { paint, pole, solid, type V3 } from "../../parts/forms";
import { luck, seen } from "../../parts/hand";
import { brim, chute, hat, lintel, mats, tower, type Tower } from "./skelter";
import { car, kiosk, lantern, starry } from "./dodgems";
import { globes } from "./toys";
import { rail, takeoff } from "../../parts/ways";
import { instead, placed } from "./quick";

/** Rides. Each is drawn whole, round its own middle, and has something to stand on. */
const TAU = Math.PI * 2, GOLD = 0xe0b04a, show = { solid: false, bevel: 0 } as const;
export const RED = 0xc23a30, CREAM = 0xf6ecd4, TEAL = 0x2f8088, MUSTARD = 0xe0a238, NAVY = 0x3d6ea0;
export const lampRow = (k: Kit, a: V3, b: V3, gap = 0.5, n: V3 = [0, 1, 0]) => instead(k, () => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / gap)); for (let i = 0; i <= n; i++) { const t = i / n; k.box("lampWarm", a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.04, a[2] + (b[2] - a[2]) * t, 0.08, 0.08, 0.08, show); } }, (g) => globes(g, a, b, gap, 0.045, n));

// ---------------------------------------------------------------- the helter-skelter

export const HELTER = { r: 2.45, lip: 3.85, deck: 8.4, turns: 1.5 } as const;
/**
 * A striped tower with a slide wound round it one and a half times, foot to the east and head to the west.
 * Two ways up: the stair inside, whose door looks west, or straight up the slide. The deck hangs out over the north side, and the slide leaves it at the west.
 */
export function helter(k: Kit, cx: number, cz: number) {
  const { r, lip, deck, turns } = HELTER, N = 20, at = (a: number, q: number, y: number): V3 => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q], cream = paint("siding", 0xf4ecd8);
  const block = (a0: number, a1: number, q0: number, q1: number, lo: [number, number], hi: [number, number], m = cream, hard = true) => { const b = [at(a0, q0, lo[0]), at(a1, q0, lo[1]), at(a1, q1, lo[1]), at(a0, q1, lo[0])], t = [at(a0, q0, hi[0]), at(a1, q0, hi[1]), at(a1, q1, hi[1]), at(a0, q1, hi[0])]; solid(k, m, [b, t, ...b.map((_, i) => { const j = (i + 1) % 4; return [b[i]!, b[j]!, t[j]!, t[i]!]; })], hard); };
  const T = 0.4, sector = TAU / N, door = (i: number) => i === N / 2 || i === N / 2 - 1, over = Math.PI * 2.12, from = (a: number) => (((a - Math.PI) % TAU) + TAU) % TAU;
  const rises = (a: number) => { const rim = from(a); return deck + (rim > Math.PI * 1.12 || rim < 0.3 ? 1 : -0.02); }, shape: Tower = { r, T, lip, deck, turns, top: (a) => rises((Math.floor(a / sector) + 0.5) * sector), door: (a) => door(Math.floor(a / sector)), from: Math.PI + 0.5, wind: 2, hub: 0.6 }, dress = (was: () => void, now: (g: Kit) => void) => instead(k, was, (g) => placed(g, [cx, 0, cz], 0, () => now(g)));
  // the wall, and barber's stripes up it
  dress(() => { for (let i = 0; i < N; i++) {
    const a = i * sector, open = door(i), rim = from(a + sector / 2), foot = open ? 2.5 : 0, top = deck + (rim > Math.PI * 1.12 || rim < 0.3 ? 1 : -0.02);
    unseen(k, () => block(a, a + sector, r - T, r, [foot, foot], [top, top]));
    const band = deck / 6, wide = band / N; for (let j = -2; j < 8; j++) { const y = (n: number, up: number) => Math.min(top, Math.max(foot, (j + up) * band + n * 2 * wide)), [p0, p1, q0, q1] = [y(i, 0), y(i, 1), y(i + 1, 0), y(i + 1, 1)]; const f = [...(p1 - p0 > 0.002 ? [at(a, r, p0), at(a, r, p1)] : [at(a, r, p0)]), ...(q1 - q0 > 0.002 ? [at(a + sector, r, q1), at(a + sector, r, q0)] : [at(a + sector, r, q0)])]; if (f.length > 2) flat(k, "siding", f, j % 2 ? RED : CREAM, false); }
    flat(k, "siding", [at(a, r - T, foot), at(a + sector, r - T, foot), at(a + sector, r - T, top), at(a, r - T, top)], 0xd8c8a8, false); if (top > deck) flat(k, "paint", [at(a, r, top), at(a, r - T, top), at(a + sector, r - T, top), at(a + sector, r, top)], GOLD, false);
  } }, () => {});
  dress(() => { for (const e of [-1, 1]) { const a = Math.PI + e * sector * 0.98; k.box("paint", ...at(a, r - 0.02, 0), 0.34, 2.62, 0.16, { ...show, yaw: -a + Math.PI / 2, tint: GOLD }); } k.box("paint", cx - r - 0.02, 2.48, cz, 0.3, 0.3, 1.9, { ...show, tint: GOLD }); }, (g) => lintel(g, shape));
  // the stair inside
  const hub = 0.6, wind = 2, a0 = Math.PI + 0.5, steps = Math.round(deck / 0.2); dress(() => k.cyl("siding", cx, 0, cz, hub, hub, deck + 0.95, 12, { tint: 0xe8d8b8 }), (g) => tower(g, shape));
  for (let i = 0; i < steps; i++) { const p = a0 + (i / steps) * wind * TAU, q = a0 + ((i + 1.05) / steps) * wind * TAU, h = (deck * (i + 1)) / steps, step = (to: number, hard: boolean) => block(p, to, hub - 0.02, r - T + 0.03, [h - 0.26, h - 0.26], [h, h], paint("woodLight", i % 2 ? 0xd8c0a0 : 0xc8ac88), hard); if (i < steps - 1) step(q, true); else instead(k, () => step(q, true), () => { const was = k.drawnOnly; k.drawnOnly = true; step(a0 + wind * TAU, false); k.drawnOnly = was; }); }
  for (const [a, y] of [[Math.PI - 0.6, 2.9], [0.4, 5.2], [2.2, 7.4]] as const) { const p = at(a, r - T - 0.12, y); k.cyl("lampWarm", ...p, 0.07, 0.07, 0.12, 8, { solid: false }); k.lamp(at(a, 1.25, y), 0xffc080, 9, 6); }
  // the deck: round the hub from where the stair comes up, and out over the side the slide doesn't use
  const D = 14, floor = paint("woodLight", 0xe0c8a4); for (let i = 0; i < D; i++) { const p = a0 + ((over - a0 - 0.02) * i) / D, q = a0 + ((over - a0 - 0.02) * (i + 1)) / D; block(p, q, hub, r - T, [deck - 0.22, deck - 0.22], [deck, deck], floor); } for (let i = 0; i < D; i++) { const p = Math.PI + ((over - Math.PI) * i) / D, q = Math.PI + ((over - Math.PI) * (i + 1)) / D; block(p, q, r - T, lip, [deck - 0.22, deck - 0.22], [deck, deck], floor); instead(k, () => { block(p, q, lip, lip + 0.06, [deck - 0.34, deck - 0.34], [deck + 0.04, deck + 0.04], paint("paint", i % 2 ? RED : CREAM), false); if (i % 2 === 0) k.box("lampWarm", ...at(p, lip + 0.1, deck - 0.2), 0.09, 0.09, 0.09, show); }, (g) => { if (!i) placed(g, [cx, 0, cz], 0, () => brim(g, shape, Math.PI, over)); }); }
  const hand = (p: number, q: number, w: number, n: number) => { for (let i = 0; i < n; i++) rail(k, at(p + ((q - p) * i) / n, w, deck), at(p + ((q - p) * (i + 1)) / n, w, deck), "iron", NAVY); }; hand(Math.PI + 0.42, over, lip - 0.06, 9); rail(k, at(over, r, deck), at(over, lip - 0.06, deck), "iron", NAVY);
  // the slide
  const S = 60, climb = turns * TAU, y = (t: number) => 0.1 + (deck - 0.1) * t, wood = (i: number) => paint("woodLight", i % 2 ? 0xe8cc98 : 0xdcbc88); dress(() => { for (let i = 0; i < S; i++) {
    const [t0, t1] = [i / S, (i + 1) / S], [p, q] = [t0 * climb, t1 * climb], [h0, h1] = [y(t0), y(t1)]; block(p, q, r + 0.01, lip, [h0 - 0.14, h1 - 0.14], [h0, h1], wood(i));
    block(p, q, lip, lip + 0.09, [h0 - 0.24, h1 - 0.24], [h0 + 0.42, h1 + 0.42], paint("paint", Math.floor(i / 2) % 2 ? RED : CREAM)); if (i % 2) k.box("lampWarm", ...at(p, lip + 0.05, h0 + 0.46), 0.08, 0.08, 0.08, show);
  } }, (g) => chute(g, shape, y));
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * TAU) / 8, t = (a + TAU) / climb, top = a > 0 && a < Math.PI ? y(t) : deck; pole(k, paint("paint", NAVY), at(a, lip + 0.17, 0), at(a, lip + 0.17, top - 0.2), 0.07, true, 8); const under = y(a / climb); for (const h of [under - 0.18, top - 0.25]) if (h > 0.4) pole(k, paint("paint", NAVY), at(a, r, h), at(a, lip + 0.17, h), 0.05, false, 6); }
  dress(() => { k.box("carpet", cx + 3.15, 0, cz - 1.2, 1.5, 0.05, 2, { bevel: 0, tint: 0x9a3a30 }); for (const [x, z] of [[2.7, -2.6], [2.75, -2.55]] as const) k.box("carpet", cx + x + 1.5, 0, cz + z, 0.5, 0.35, 0.8, { solid: false, tint: 0xb08850, yaw: x }); }, (g) => mats(g, 3.15, -1.2));
  // a hat on posts over it all, shallow enough to stand on
  const eave = deck + 2.75; for (let i = 0; i < 6; i++) { const a = Math.PI + 0.62 + (i / 6) * TAU; pole(k, paint("paint", GOLD), at(a, r - 0.1, deck), at(a, r - 0.1, eave + 0.1), 0.05, false, 8); } const M = 16; dress(() => { for (let i = 0; i < M; i++) { const p = (i / M) * TAU, q = ((i + 1) / M) * TAU, c = i % 2 ? RED : CREAM; for (const [r0, h0, r1, h1] of [[3.5, eave, 1.4, eave + 1.2], [1.4, eave + 1.2, 0, eave + 2.3]] as const) { const f = r1 ? [at(p, r0, h0), at(p, r1, h1), at(q, r1, h1), at(q, r0, h0)] : [at(p, r0, h0), at(p, 0, h1), at(q, r0, h0)]; flat(k, "paint", f, c); flat(k, "paint", [...f].reverse(), 0xe8d8b8, false); } flat(k, "paint", [at(p, 3.52, eave - 0.3), at(p, 3.52, eave + 0.04), at(q, 3.52, eave + 0.04), at(q, 3.52, eave - 0.3)], i % 2 ? CREAM : RED, false); k.box("lampWarm", ...at(p, 3.56, eave - 0.32), 0.1, 0.1, 0.1, show); } }, (g) => hat(g, eave));
  ball(k, "lampAmber", [cx, eave + 2.45, cz], 0.22); pole(k, paint("paint", GOLD), [cx, eave + 2.6, cz], [cx, eave + 4.4, cz], 0.035); k.drape([cx, eave + 4.3, cz], [cx, eave + 3.5, cz], [cx + 1.5, eave + 3.55, cz + 0.2], [cx + 1.5, eave + 4.2, cz + 0.2], 0.1, [RED, CREAM], 3);
  for (const a of [0.8, 2.4, 4, 5.6]) k.lamp(at(a, 2.9, eave - 0.6), 0xffc070, 10, 8); for (const a of [0.9, 2.3, 3.9, 5.4]) k.lamp(at(a, lip + 1.5, 3.4), 0xffc070, 12, 9);
}

// ---------------------------------------------------------------- the dodgems

/** A dodgem: a rubber tyre all round, a bucket seat, and a pole up to the live ceiling at `roof`. Bonnet at 0.6, seat back at 1. */
export function dodgem(k: Kit, x: number, y: number, z: number, yaw: number, tint: number, roof = 4, n = 0) {
  placed(k, [x, y, z], yaw, () => { instead(k, () => {
    const d = { solid: false } as const; loft(k, "tyre", [hoop(-1, 0.35, 0.1, 0.32, 0.1), hoop(-0.9, 0.56, 0.08, 0.34, 0.12), hoop(0.7, 0.6, 0.08, 0.34, 0.12), hoop(1.02, 0.34, 0.1, 0.32, 0.1)], { ...d, crease: 0.4, tint: 0x5a5a5a });
    loft(k, "paint", [hoop(-0.94, 0.38, 0.3, 0.72, 0.16), hoop(-0.66, 0.53, 0.28, 0.98, 0.2), hoop(-0.52, 0.53, 0.28, 0.98, 0.2)], { ...d, crease: 0.5, tint }); loft(k, "paint", [hoop(0.02, 0.54, 0.28, 0.72, 0.16), hoop(0.5, 0.52, 0.28, 0.66, 0.2), hoop(0.9, 0.3, 0.3, 0.48, 0.09)], { ...d, crease: 0.5, tint });
    for (const e of [-1, 1]) k.box("paint", e * 0.48, 0.3, -0.25, 0.1, 0.3, 0.6, { ...show, tint }); k.box("carpet", 0, 0.28, -0.3, 0.86, 0.14, 0.5, { ...show, tint: 0x4a2a26 }); k.box("carpet", 0, 0.42, -0.52, 0.8, 0.46, 0.08, { ...show, tint: 0x4a2a26 });
    k.box("paint", 0, 0.58, 0.55, 0.14, 0.1, 0.8, { ...show, tint: CREAM }); k.cyl("enamel", 0, 0.74, -0.02, 0.17, 0.17, 0.03, 12, { ...show, pitch: 0.9, tint: 0x222222 });
    k.cyl("paint", 0, 0.7, -0.84, 0.022, 0.022, roof - 0.72, 6, { solid: false, tint: 0xb8bcc0 }); k.box("lampCool", 0, roof - 0.06, -0.84, 0.05, 0.05, 0.16, show); }, (g) => car(g, n, tint, roof, luck([0, 0, 0], 90)));
    unseen(k, () => { k.slab("panel", -0.56, 0.56, 0, 0.66, -0.95, 0.95, { bevel: 0 }); k.slab("panel", -0.5, 0.5, 0.66, 0.96, -0.92, -0.5, { bevel: 0 }); });
  });
}
/** The hall they run in: open at three sides, a low wall round the floor, and a flat roof with a painted front to hide behind. */
export function dodgems(k: Kit, x0: number, x1: number, zz: number, roof: number) {
  const mid = -14.2, post = { tint: RED, bevel: 0.02 } as const;
  k.slab("concrete", x0, x1, -0.3, 0.05, -zz, zz, { bevel: 0, tint: 0xa8b8c0, draw: { min: [0.003, 0, 0] } }); for (const e of [-1, 1]) { k.slab("paint", x0, x1, 0, 0.06, e * zz - 0.12, e * zz + 0.12, { bevel: 0.01, tint: MUSTARD }); }
  k.slab("panel", x0, x1, roof - 0.24, roof, -zz, zz, { bevel: 0, tint: 0x9aa4a8 }); k.slab("tarRoof", x0, x1, roof, roof + 0.02, -zz, zz, { bevel: 0, solid: false }); for (let x = x0 + 1; x < x1; x += 1.6) k.slab("zinc", x - 0.03, x + 0.03, roof - 0.3, roof - 0.24, -zz, zz, { ...show, tint: 0x6a7276 });
  for (const e of [-1, 1]) for (const z of [zz - 0.15, zz / 2, 0]) for (const x of [x1 - 0.15, ...(z === zz - 0.15 ? [mid - 2.1, mid + 2.1] : [])]) if (z || e > 0) { k.box("paint", x, 0, e * z, 0.24, roof - 0.24, 0.24, post); k.box("paint", x, 0, e * z, 0.36, 0.5, 0.36, { ...post, tint: GOLD }); k.box("paint", x, roof - 0.75, e * z, 0.36, 0.16, 0.36, { ...show, tint: GOLD }); }
  // the low wall, in panels
  const low = (axis: "x" | "z", at: number, a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 1.35)), p = (b - a) / n; k.wall("paint", axis, at, a, b, 0, 0.88, 0.22, [], { tint: CREAM }); k.wall("rubber", axis, at, a - 0.03, b + 0.03, 0.88, 0.98, 0.32, [], { bevel: 0.03, tint: 0x5a5a60 }); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const c = a + p * (i + 0.5), w = p - 0.2, o = at + e * 0.115; if (axis === "x") k.box("paint", c, 0.16, o, w, 0.56, 0.02, { ...show, tint: i % 2 ? RED : TEAL }); else k.box("paint", o, 0.16, c, 0.02, 0.56, w, { ...show, tint: i % 2 ? RED : TEAL }); } };
  low("z", x1 - 0.15, -5.3, 5.3); for (const e of [-1, 1]) { low("x", e * (zz - 0.15), x0 + 0.3, mid - 2.2); low("x", e * (zz - 0.15), mid + 2.2, x1 - 0.3); }
  // the back wall and its painted stars
  k.slab("siding", x0, x0 + 0.2, 0, roof - 0.24, -zz, zz, { bevel: 0, tint: NAVY }); instead(k, () => { for (let i = 0; i < 26; i++) { const z = -zz + 0.6 + ((i * 6.13) % (zz * 2 - 1.2)), y = 0.7 + ((i * 1.37) % 2.7), s = 0.12 + ((i * 7) % 5) * 0.045; for (const q of [0, Math.PI / 4]) k.box("paint", x0 + 0.215, y, z, 0.02, s * 1.5, s * 1.5, { ...show, pitch: q, tint: i % 3 ? MUSTARD : CREAM }); } }, (g) => starry(g, x0 + 0.2, zz, roof));
  for (const x of [x0 + 3, x0 + 6.8, x1 - 2.6]) for (const z of [-5, 0, 5]) tubeLight(k, x, roof - 0.3, z, 2.4, "z", 0xf4ecff, 13);
  // where the man with the change sits
  k.slab("siding", x0 + 0.2, x0 + 2, 0, 1.05, -1.3, 1.3, { bevel: 0.02, tint: RED }); k.slab("woodLight", x0 + 0.2, x0 + 2.1, 1.05, 1.12, -1.4, 1.4, { bevel: 0.02 }); for (const z of [-1.2, 1.2]) k.box("paint", x0 + 1.9, 1.1, z, 0.08, 1.5, 0.08, { ...show, tint: GOLD }); k.slab("paint", x0 + 0.2, x0 + 2.2, 2.55, 2.68, -1.5, 1.5, { bevel: 0.02, tint: CREAM }); k.prop("boombox", x0 + 1.2, 1.12, 0.7, 1.2); seen(k, (g) => kiosk(g, x0 + 0.2 - 0.2));
  const cars: [number, number, number, number][] = [[-10.2, 3.1, 0.7, RED], [-12.8, -1.2, 2.4, TEAL], [-16.6, 3.6, -0.6, MUSTARD], [-17.2, -3.4, 1.9, RED], [-10.4, -4, -1.1, NAVY], [-13.6, 5.2, 1.5, CREAM], [-14.6, -5.6, 0.1, MUSTARD], [-19.3, 5.6, 0.2, TEAL], [-19.4, -5.7, 0.15, CREAM], [-15.4, 0.7, -2, NAVY]]; cars.forEach(([x, z, a, c], i) => dodgem(k, x, 0.05, z, a, c, roof - 0.3, i));
  // the painted front stands up past the roof: something to hide behind up there, with gaps where people jump
  const F = 1, face = (axis: "x" | "z", at: number, out: number, a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 1.2)), p = (b - a) / n; k.wall("paint", axis, at, a, b, roof - 0.3, roof + F, 0.14, [], { tint: CREAM }); for (let i = 0; i < n; i++) { const c = a + p * (i + 0.5), o = at + out * 0.08; if (axis === "z") k.box("paint", o, roof - 0.2, c, 0.03, F + 0.05, p - 0.14, { ...show, tint: i % 2 ? RED : TEAL }); else k.box("paint", c, roof - 0.2, o, p - 0.14, F + 0.05, 0.03, { ...show, tint: i % 2 ? RED : TEAL }); } k.wall("paint", axis, at, a - 0.04, b + 0.04, roof + F, roof + F + 0.08, 0.24, [], { tint: GOLD, bevel: 0.02 }); const q = at + out * 0.14; lampRow(k, axis === "z" ? [q, roof + F + 0.02, a] : [a, roof + F + 0.02, q], axis === "z" ? [q, roof + F + 0.02, b] : [b, roof + F + 0.02, q], 0.6); };
  for (const e of [-1, 1]) { const [a, b] = e > 0 ? [1.7, zz] : [-zz, -1.7]; face("z", x1, 1, a, b); face("x", e * zz, e, x0, mid - 1.7); face("x", e * zz, e, mid + 1.7, x1); }
  k.slab("paint", x1 - 0.07, x1 + 0.07, roof - 0.3, roof, -1.7, 1.7, { bevel: 0, tint: RED, solid: false }); takeoff(k, [x1 - 0.1, -1.5], [x1 - 0.1, 1.5], roof + 0.02); for (const e of [-1, 1]) { takeoff(k, [mid - 1.5, e * (zz - 0.12)], [mid + 1.5, e * (zz - 0.12)], roof + 0.02); k.slab("paint", mid - 1.7, mid + 1.7, roof - 0.3, roof, e * zz - 0.07, e * zz + 0.07, { bevel: 0, tint: RED, solid: false }); }
  // up there: the lantern that lets the light in, and the box the current comes in by
  k.slab("siding", -18, -15.6, roof, roof + 1.05, -2.4, 2.4, { bevel: 0.02, tint: CREAM }); k.slab("zinc", -18.15, -15.45, roof + 1.05, roof + 1.15, -2.55, 2.55, { bevel: 0.02 }); instead(k, () => { for (const z of [-1.6, 0, 1.6]) for (const x of [-18.01, -15.59]) k.box("winWarm", x, roof + 0.25, z, 0.03, 0.6, 1.1, show); }, lantern); k.prop("utility_box_02", -19.9, roof, 3.4, Math.PI / 2); k.prop("wooden_crate_02", -10, roof, 5.6, 0.4); k.prop("wooden_crate_02", -10.2, roof, -5.4, -0.3); k.prop("exterior_aircon_unit", -19.6, roof, -4.6, Math.PI / 2);
  for (const e of [-1, 1]) k.lamp([x1 + 1.5, roof - 0.4, e * 4.6], 0xffc070, 16, 10);
}

// ---------------------------------------------------------------- the horses

/** The marquee of `tent` is only cloth. This lays something under it that holds you: from the eaves at 2.6 up to the ridge at 4.6. */
export function tentTop(k: Kit, x: number, z: number) { unseen(k, () => { for (const e of [-1, 1]) solid(k, paint("cloth"), [[[x, 4.6, z - 6], [x + e * 4, 2.6, z - 6], [x + e * 4, 2.52, z - 6], [x, 4.5, z - 6]], [[x, 4.6, z + 6], [x + e * 4, 2.6, z + 6], [x + e * 4, 2.52, z + 6], [x, 4.5, z + 6]], [[x, 4.6, z - 6], [x, 4.6, z + 6], [x + e * 4, 2.6, z + 6], [x + e * 4, 2.6, z - 6]], [[x, 4.5, z - 6], [x, 4.5, z + 6], [x + e * 4, 2.52, z + 6], [x + e * 4, 2.52, z - 6]], [[x + e * 4, 2.6, z - 6], [x + e * 4, 2.6, z + 6], [x + e * 4, 2.52, z + 6], [x + e * 4, 2.52, z - 6]], [[x, 4.6, z - 6], [x, 4.6, z + 6], [x, 4.5, z + 6], [x, 4.5, z - 6]]]); }); }
