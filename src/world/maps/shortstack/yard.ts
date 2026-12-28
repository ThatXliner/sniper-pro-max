/** What stands about in the yard and what people have done to it: paint on the ground, packs of timber, tarpaulins, the fence, the office and the trailer. */
import type { Kit } from "../../kit";
import { linear } from "../../kit";
import { barrier, beam, paint, type V2, type V3 } from "../../parts/forms";
import { instead } from "../../parts/hand";
import { loft, rgb } from "../../parts/mesh";
import { bottle, cat, football, fruit, glove, mug, write } from "../../parts/odds";
import { aircon, bars } from "../../parts/wear";
import { weeds } from "../../parts/used";
import { at, letter, long, say, type Face } from "./letters";
import { flat, rail as bar } from "./box";
import { chip, facing, hose, luck, lump4, plank, quad, seen, shade, stainAt, wheel, wire } from "./bits";

const HAZARD = 0xe2a92c, WHITE = 0xd8d2c0;
export interface Side { hue(i: number): number; by<T>(own: T, theirs: T): T }

// ---------------------------------------------------------------- on the ground

/** A painted line, worn through where wheels cross it. Flat on the ground, two triangles a stretch. */
export function line(k: Kit, x0: number, x1: number, z0: number, z1: number, tint = WHITE) {
  seen(k, (g) => {
    const f = facing("up", [x0, 0.009, z1]), W = x1 - x0, H = z1 - z0, along = W > H, L = along ? W : H, l = luck([x0, 0, z0], 5), n = Math.max(1, Math.round(L / 1.3)); let u = 0;
    for (let i = 0; i < n; i++) { const e = i === n - 1 ? L : u + (L / n) * l(0.8, 1.2) * (i ? 1 : 0.9), a = shade(tint, l(0.72, 1.04)), b = shade(tint, l(0.72, 1.04)), gap = L > 3 && l.one(8) ? l(0.03, 0.08) : 0, t = [i ? gap : 0, l(0, 0.012), l(0, 0.012)] as const, w = along ? H : W; if (e - u - t[0] > 0.05) { if (along) flat(g, f, u + t[0], Math.min(e, L), t[1], w - t[2], 0, a, "paint"); else flat(g, f, t[1], w - t[2], u + t[0], Math.min(e, L), 0, a, "paint", b); } u = Math.min(L, e); }
  });
}
/** Words painted on the ground, to be read by somebody walking toward -z. */
export function road(k: Kit, text: string, x: number, z: number, size: number, tint = WHITE) {
  seen(k, (g) => { const f = facing("up", [x - long(text, size, 0.15) / 2, 0.012, z]), l = luck([x, 0, z], 6); [...text].reduce((u, c) => { const t = shade(tint, l(0.78, 1.02)); for (const q of letter(c, u, 0, size, 0.15)) g.poly("paint", q.map(([a, b]) => at(f, a, b, 0)), f.n, q, t, false, false); return u + long(`${c}|`, size, 0.15) - long("|", size, 0.15); }, 0); });
}
/** A gully with a cast grating in a frame, and what has washed up against it. */
export function drain(k: Kit, x: number, z: number) {
  seen(k, (g) => {
    const f = facing("up", [x - 0.45, 0, z + 0.3]), c = 0x54585a; for (const [u0, u1, v0, v1] of [[0, 0.9, 0, 0.05], [0, 0.9, 0.55, 0.6], [0, 0.05, 0.05, 0.55], [0.85, 0.9, 0.05, 0.55]] as const) chip(g, f, (u0 + u1) / 2, v0, u1 - u0, v1 - v0, 0, 0.012, c, "enamel", 0.004);
    flat(g, f, 0.05, 0.85, 0.05, 0.55, 0.004, 0x0c0c0c, "rubber"); for (let i = 0; i < 9; i++) if (i % 4 === 0) chip(g, f, 0.45, 0.06 + i * 0.056, 0.8, 0.034, 0.004, 0.012, 0x6a6c6a, "enamel", 0.004); for (let i = 0; i < 11; i++) chip(g, f, 0.09 + i * 0.072, 0.05, 0.03, 0.5, 0.004, 0.011, 0x606260, "enamel", 0.004);
    const l = luck([x, 0, z], 7); weeds(g, l, [x + 0.46, 0, z + 0.2], 5); stainAt(g, "blotch", x, 0.007, z, l(0, 3), 1.9, 1.3, 0x1c1a16, 0.45);
  });
}
/** Hopscotch, in chalk on somebody's roof. */
export function hopscotch(k: Kit, x: number, y: number, z: number) {
  seen(k, (g) => {
    const f = facing("up", [x, y, z]), l = luck([x, y, z], 8), c = 0xf0ece4, S = 0.46, w = 0.022, ln = (a: V2, b: V2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), p = [-(b[1] - a[1]) / L * w * 0.5, ((b[0] - a[0]) / L) * w * 0.5] as const, j = l(-0.012, 0.012); g.poly("paint", [[a[0] - p[0], a[1] - p[1] + j], [b[0] - p[0], b[1] - p[1]], [b[0] + p[0], b[1] + p[1]], [a[0] + p[0], a[1] + p[1] + j]].map(([u, v]) => at(f, u!, v!, 0.009)), f.n, [[0, 0], [1, 0], [1, 1], [0, 1]], shade(c, l(0.8, 1)), false, false); };
    let u = 0, n = 1; for (const two of [0, 0, 1, 0, 1, 0]) { const v0 = two ? -S : -S / 2, v1 = -v0; ln([u, v0], [u + S, v0]); ln([u, v1], [u + S, v1]); ln([u, v0], [u, v1]); ln([u + S, v0], [u + S, v1]); if (two) ln([u, 0], [u + S, 0]); for (const m of two ? [-S / 2, S / 2] : [0]) write(g, `${n++}`, at(f, u + S / 2, m, 0.009), [0, 0, 1], [1, 0, 0], 0.2, c, { l, thick: 0.02, middle: true, s: "paint" }); u += S; }
    // the stone, on seven
    g.cyl("paint", x + S * 4.6, y + 0.008, z + S * 0.35, 0.05, 0.035, 0.022, 6, { tint: 0x6a6e72 });
  });
}

// ---------------------------------------------------------------- loads

/** A banded pack of sawn boards, waist high. */
export function timber(k: Kit, x: number, y: number, z: number, spray: number) {
  instead(k, () => { k.slab("woodLight", x - 0.4, x + 0.4, y + 0.08, y + 1, z - 0.92, z + 0.92, { tint: 0xe0cca8, bevel: 0.01 }); }, (g) => {
    const l = luck([x, y, z], 11), L = 1.84, n = 6, h = 0.92 / n, y0 = y + 0.08, raw = () => shade(l.pick([0xe8d2ac, 0xdcc49a, 0xf0dcb8, 0xd0b48a]), l(0.88, 1.08)); lump4(g, "wood", x - 0.385, x + 0.385, y0 + 0.01, y + 0.985, z - 0.9, z + 0.9, 0x3a2c20, { under: true });
    for (const w of ["x+", "x-"] as const) { const f = facing(w, [w === "x+" ? x + 0.4 : x - 0.4, y0, w === "x+" ? z + 0.92 : z - 0.92]); for (let i = 0; i < n; i++) plank(g, f, l(0, 0.03), L - l(0, 0.03), i * h + 0.004, (i + 1) * h - 0.005, l(-0.008, 0), raw(), l); }
    for (const w of ["z+", "z-"] as const) { const f = facing(w, [w === "z+" ? x - 0.4 : x + 0.4, y0, w === "z+" ? z + 0.92 : z - 0.92]); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const c = shade(0xc8a878, l(0.8, 1.12)); plank(g, f, j * 0.16 + 0.004, j * 0.16 + 0.155, i * h + 0.005, (i + 1) * h - 0.006, l(-0.012, 0.004), (i + j) % 4 === 1 || (i > 2 && j < 2) ? spray : c, l, true, c); } }
    const t = facing("up", [x - 0.4, y + 1, z + 0.92]); for (let j = 0; j < 5; j++) plank(g, t, j * 0.16 + 0.004, j * 0.16 + 0.155, l(0, 0.02), L - l(0, 0.02), l(-0.006, 0), raw(), l, true);
    for (const e of [-0.6, 0.6]) {
      lump4(g, "wood", x - 0.4, x + 0.4, y, y + 0.08, z + e - 0.05, z + e + 0.05, 0x9a7a58, { top: false });
      for (const w of ["x+", "x-"] as const) { const f = facing(w, [w === "x+" ? x + 0.4 : x - 0.4, y, z + e]); quad(g, "plating", f, -0.016, 0.016, 0.06, 1.004, 0.004, linear(0x6a7078)); chip(g, f, 0, 0.93, 0.07, 0.075, 0.003, 0.012, 0xc8682a, "paint", 0.003); } quad(g, "plating", facing("up", [x, y + 1, z + e]), -0.404, 0.404, -0.016, 0.016, 0.005, linear(0x6a7078));
    }
    const f = facing("z+", [x - 0.4, y0, z + 0.92]); chip(g, f, 0.56, 0.42, 0.26, 0.18, 0.004, 0.008, 0xf0ece0, "paint", 0.002); for (let i = 0; i < 3; i++) quad(g, "paint", f, 0.46, 0.46 + l(0.1, 0.19), 0.46 + i * 0.045, 0.474 + i * 0.045, 0.0095, rgb(0x33363a));
  });
}
/** A load somebody left on a roof: knee cover, sheeted with a tarpaulin and strapped down to its boards. */
export function strapped(k: Kit, x: number, y: number, z: number, tint: number) {
  instead(k, () => k.slab("cloth", x - 0.7, x + 0.7, y + 0.14, y + 0.95, z - 0.42, z + 0.42, { tint, bevel: 0.05 }), (g) => {
    const l = luck([x, y, z], 12), s = l(0, 9), N = 28, c = rgb(tint), P = (y1: number, w: number, d: number, soft: number, fold: number): V3[] => Array.from({ length: N }, (_, i): V3 => { const a = -(i / N) * Math.PI * 2, p = soft, C = Math.cos(a), S = Math.sin(a), r = 1 + fold * (Math.sin(i * 1.9 + s) * 0.6 + Math.sin(i * 3.1 + s * 2) * 0.4); return [x + Math.sign(C) * Math.abs(C) ** p * w * r, y + y1 + fold * 0.55 * Math.sin(i * 2.3 + s), z + Math.sign(S) * Math.abs(S) ** p * d * r]; });
    // boards under it
    for (let i = 0; i < 5; i++) { const x0 = x - 0.75 + i * 0.305; lump4(g, "woodLight", x0, x0 + 0.28, y + 0.09, y + 0.125, z - 0.45, z + 0.45, shade(0xb89a78, l(0.8, 1.1))); } for (const e of [-0.36, 0, 0.36]) lump4(g, "wood", x - 0.75, x + 0.75, y, y + 0.09, z + e - 0.045, z + e + 0.045, 0xa08a6c, { top: false });
    const rings = [P(0.12, 0.735, 0.452, 0.34, 0.05), P(0.26, 0.715, 0.435, 0.34, 0.034), P(0.55, 0.705, 0.425, 0.3, 0.018), P(0.84, 0.705, 0.425, 0.3, 0.006), P(0.925, 0.685, 0.405, 0.32, 0.004), P(0.955, 0.63, 0.35, 0.4, 0.004), P(0.962, 0.3, 0.16, 0.6, 0.004), P(0.962, 0.01, 0.006, 1, 0)];
    loft(g, "cloth", rings, { solid: false, soup: false, crease: 0.55, /* back and forth between the seams on the scan */ uv: (i, j) => [0.33 + [0, 0.15, 0.3, 0.15][i % 4]!, j * 0.17], tint: (i, j) => { const m = [0.55, 0.8, 0.94, 1.02, 1.1, 1.05, 1, 1][j]! * (0.92 + 0.14 * Math.sin(i * 1.9 + s)); return [c[0] * m, c[1] * m, c[2] * m]; } });
    const web = rgb(HAZARD), edge = rgb(shade(HAZARD, 0.7)); for (const e of [-0.35, 0.33]) {
      const line: V2[] = [[0.47, 0.06], [0.462, 0.3], [0.44, 0.86], [0.418, 0.95], [0.36, 0.975], [-0.36, 0.975], [-0.418, 0.95], [-0.44, 0.86], [-0.462, 0.3], [-0.47, 0.06]], b = g.batches.get("paint")!, w = 0.028;
      for (let i = 0; i + 1 < line.length; i++) { const [z0, y0] = line[i]!, [z1, y1] = line[i + 1]!, L = Math.hypot(z1 - z0, y1 - y0), n: V3 = [0, -(z1 - z0) / L, (y1 - y0) / L]; g.poly("paint", [[x + e - w, y + y0, z + z0], [x + e + w, y + y0, z + z0], [x + e + w, y + y1, z + z1], [x + e - w, y + y1, z + z1]], n, [[0, 0], [1, 0], [1, 1], [0, 1]], HAZARD, false, false); const q = b.col.length - 12; if (i === 1 || i === 7) for (let j = 0; j < 12; j++) b.col[q + j] = (j % 6 < 3 ? web : edge)[j % 3]!; }
      const f = facing("z+", [x + e, y, z + 0.47]); chip(g, f, 0, 0.44, 0.075, 0.13, -0.02, 0.028, 0x8a8f94, "plating"); chip(g, f, 0, 0.5, 0.05, 0.12, 0.028, 0.045, 0xb0483a, "paint");
    }
  });
}

// ---------------------------------------------------------------- the fence

/** Chain-link on posts, with barbed wire along the top and whatever the wind has blown into it. */
export function mesh(k: Kit, a: V2, b: V2, h = 2.7, startPost = true) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (u: number, y: number): V3 => [a[0] + ((b[0] - a[0]) * u) / L, y, a[1] + ((b[1] - a[1]) * u) / L];
  barrier(k, () => beam(k, paint("plating", 0xc0c8c8), P(0, h), P(L, h), 0.08, h));
  seen(k, (g) => {
    // it's drawn for whoever stands inside: `f` looks in at them
    const d: V3 = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L], mid = P(L / 2, 0), n: V3 = Math.abs(d[0]) > 0.5 ? [0, 0, -Math.sign(mid[2])] : [-Math.sign(mid[0]), 0, 0], u: V3 = [n[2], 0, -n[0]], flip = u[0] * d[0] + u[2] * d[2] < 0, f: Face = { o: flip ? P(L, 0) : P(0, 0), u, v: [0, 1, 0], n }, l = luck(mid, 13), c = linear(0xc0c8c8), old = linear(0x9a8a78);
    for (let i = -h, j = 0; i < L; i += 0.34, j++) for (const e of [0, 1]) { const u0 = Math.max(0, -i), u1 = Math.min(h - 0.05, L - i); if (u1 - u0 < 0.05) continue; wire(g, f, [i + u0, e ? h - u0 : u0 + 0.04], [i + u1, e ? h - u1 : u1 + 0.04], 0.0055, (j * 7 + e * 3) % 11 ? c : old, e * 0.003); }
    const m = Math.round(L / 3.1), arm: V3[] = [];
    for (let i = 0; i <= m; i++) { if (!startPost && i === (flip ? m : 0)) continue; const x = (L * i) / m, big = i === 0 || i === m; bar(g, f, x, 0, h + 0.05, 0, big ? 0.045 : 0.035, 0xc0c8c8, "plating", 8); chip(g, f, x, 0, 0.2, 0.012, -0.1, 0.1, 0x8a8f8c, "plating"); g.cyl("plating", ...at(f, x, h + 0.05, 0), big ? 0.05 : 0.04, 0.02, 0.03, 6, { tint: 0xa8b0b0 }); beam(g, paint("plating", 0xb0b8b8), at(f, x, h, 0), at(f, x, h + 0.36, -0.28), 0.035); arm.push(at(f, x, h, 0)); for (const y of [0.5, 1.35, 2.2]) if (!big) chip(g, f, x, y, 0.09, 0.03, 0.015, 0.042, 0x9aa09c, "plating", 0.003); }
    for (const y of [0.06, h]) wire(g, f, [0, y], [L, y], 0.022, c, y > 1 ? 0.012 : 0);
    // three strands that sag from arm to arm, with their barbs
    for (let q = 1; q < 4; q++) for (let i = 0; i < m; i++) { const x0 = (L * i) / m, x1 = (L * (i + 1)) / m, y = h + q * 0.115, z = -q * 0.09, s = l(0.015, 0.07); wire(g, f, [x0, y], [(x0 + x1) / 2, y - s], 0.005, old, z); wire(g, f, [(x0 + x1) / 2, y - s], [x1, y], 0.005, old, z); for (let t = 0.2; t < 1; t += 0.2) { const x = x0 + (x1 - x0) * t, v = y - s * (1 - Math.abs(t * 2 - 1)); wire(g, f, [x - 0.022, v - 0.03], [x + 0.022, v + 0.03], 0.004, old, z); } }
    for (let i = 0; i < L / 5; i++) weeds(g, l, at(f, l(0.4, L - 0.4), 0, l(-0.1, 0.12)), 4, l.pick([0x7a9040, 0x8a8a48, 0x68803a]));
  });
}
/** A sheet-metal notice wired to the fence. */
export function plate(k: Kit, f: Face, u: number, v: number, w: number, words: string[], tint: number, ink: number, size = 0.13) {
  seen(k, (g) => { const h = words.length * size * 1.45 + 0.16; chip(g, f, u, v, w, h, 0.024, 0.034, tint, "enamel", 0.004); flat(g, { ...f, n: [-f.n[0], -f.n[1], -f.n[2]], u: [-f.u[0], -f.u[1], -f.u[2]] }, -u - w / 2, -u + w / 2, v, v + h, -0.022, 0x8a8f90, "enamel"); words.forEach((t, i) => { const z = Math.min(size, (size * (w - 0.12)) / long(t, size)); say(g, f, t, u, v + h - 0.08 - (i + 1) * size * 1.45 + size * 0.4, z, ink, { mid: true, d: 0.0365, s: "paint" }); }); for (const e of [-1, 1]) for (const y of [0.05, h - 0.05]) chip(g, f, u + e * (w / 2 - 0.045), v + y - 0.012, 0.024, 0.024, 0.034, 0.042, 0x9a9f9c, "plating", 0.003); });
}

// ---------------------------------------------------------------- the office

/** A site office that came here in one piece. Its roof is a step up, its steps are at the front. */
export function cabin(k: Kit, x: number, z: number, o: Side) {
  const w = 6.1, d = 2.6, h = 2.6, tint = o.by(0xf0e4cc, 0xccdcdc), f0 = z - d / 2;
  instead(k, () => { k.slab("corrugated", x - w / 2, x + w / 2, 0.2, h, f0, z + d / 2, { tint, bevel: 0.02 }); k.slab("zinc", x - w / 2 - 0.08, x + w / 2 + 0.08, h, h + 0.1, f0 - 0.08, z + d / 2 + 0.08, { tint: 0xc4c8c4, bevel: 0.01 }); for (const u of [-2.6, 0, 2.6]) for (const v of [-0.9, 0.9]) k.box("concrete", x + u, 0, z + v, 0.4, 0.2, 0.4, { bevel: 0 }); k.box("wood", x + 1.9, 0, f0 - 0.5, 1.3, 0.22, 1, { tint: 0xb89a78 }); }, (g) => {
    const l = luck([x, 0, z], 14), trim = o.hue(0), pale = 0xf0ece0, grubby = shade(tint, 0.62); for (const u of [-2.6, 0, 2.6]) for (const v of [-0.9, 0.9]) lump4(g, "concrete", x + u - 0.2, x + u + 0.2, 0, 0.2, z + v - 0.2, z + v + 0.2, 0xd0c8bc, { top: false });
    const F = facing("z-", [x + w / 2, 0, f0]), B = facing("z+", [x - w / 2, 0, z + d / 2]), E = facing("x+", [x + w / 2, 0, z + d / 2]), W = facing("x-", [x - w / 2, 0, f0]);
    for (const [f, L] of [[F, w], [B, w], [E, d], [W, d]] as const) { flat(g, f, 0, L, 0.2, 0.75, 0, grubby, "corrugated", tint); flat(g, f, 0, L, 0.75, h, 0, tint, "corrugated"); chip(g, f, L / 2, 0.16, L + 0.02, 0.13, 0, 0.03, 0x4a4e50, "enamel"); chip(g, f, L / 2, h - 0.12, L + 0.02, 0.13, 0, 0.03, trim, "enamel"); for (const u of [0.05, L - 0.05]) chip(g, f, u, 0.29, 0.1, h - 0.41, 0, 0.028, shade(trim, 0.92), "enamel"); }
    quad(g, "rubber", facing("down", [x - w / 2, 0.2, f0]), 0, w, 0, d, 0, linear(0x222222));
    // roof: the sheets, turned down over the edge, a gutter along the front with a pipe out of it
    lump4(g, "zinc", x - w / 2 - 0.08, x + w / 2 + 0.08, h, h + 0.1, f0 - 0.08, z + d / 2 + 0.08, 0xc4c8c4, { under: true }); const G = facing("z-", [x + w / 2, h, f0 - 0.08]); chip(g, G, w / 2, -0.02, w + 0.16, 0.09, 0, 0.09, 0x6a7074, "enamel"); bar(g, F, 0.1, 0.3, h - 0.02, 0.09, 0.032, 0x6a7074, "enamel", 6); for (const v of [0.8, 1.9]) chip(g, F, 0.1, v, 0.1, 0.035, 0.03, 0.125, 0x585e62, "enamel"); hose(g, [at(F, 0.1, 0.32, 0.09), at(F, 0.1, 0.2, 0.12), at(F, 0.1, 0.14, 0.24)], 0.032, 0x6a7074, "enamel", 6); stainAt(g, "blotch", ...at(F, 0.1, 0.007, 0.55), 0.3, 1.2, 0.9, 0x201e1a, 0.4);
    // door: frame, leaf with a pane in it, lever, hinges, a closer that never worked and a kick plate that has been kicked
    const D = w / 2 - 1.9, leaf = trim; for (const [u, v, a, b] of [[D - 0.51, 0.24, 0.07, 2.12], [D + 0.51, 0.24, 0.07, 2.12], [D, 2.3, 1.09, 0.07]] as const) chip(g, F, u, v, a, b, 0, 0.055, pale, "enamel"); chip(g, F, D, 0.25, 0.95, 2.05, -0.01, 0.022, leaf, "enamel"); chip(g, F, D, 0.2, 1.1, 0.05, 0, 0.09, 0x8a8f90, "plating");
    chip(g, F, D, 1.28, 0.56, 0.72, 0.02, 0.034, shade(leaf, 0.8), "enamel"); quad(g, "pane", F, D - 0.23, D + 0.23, 1.33, 1.95, 0.0355, [1, 1, 1]); for (let i = 0; i < 4; i++) quad(g, "paint", F, D - 0.23, D + 0.23, 1.4 + i * 0.155, 1.404 + i * 0.155, 0.037, rgb(0x5a6266)); for (let i = 0; i < 3; i++) quad(g, "paint", F, D - 0.13 + i * 0.13, D - 0.126 + i * 0.13, 1.33, 1.95, 0.037, rgb(0x5a6266));
    chip(g, F, D, 0.86, 0.66, 0.3, 0.02, 0.03, shade(leaf, 0.92), "enamel"); chip(g, F, D, 0.29, 0.86, 0.26, 0.02, 0.028, 0xa8adac, "plating", 0.003); stainAtWall(g, F, D, 0.62, 0.8, 0.5, 0x2a2420, 0.35);
    chip(g, F, D - 0.37, 1.08, 0.055, 0.2, 0.022, 0.032, 0xb8bcbc, "plating"); chip(g, F, D - 0.31, 1.17, 0.16, 0.026, 0.05, 0.072, 0xc8cccc, "plating"); chip(g, F, D - 0.375, 1.168, 0.03, 0.03, 0.03, 0.06, 0xc8cccc, "plating"); for (const v of [0.45, 1.2, 1.98]) chip(g, F, D + 0.475, v, 0.05, 0.12, 0.02, 0.062, 0x9a9f9c, "plating");
    paper(g, F, D + 0.03, 0.96, 0.3, 0.13, o.by(["KNOCK", "LOUDLY"], ["NOT", "YOURS"]), 0xf0ece0, 0x2a2c30, 0.032);
    // a lamp in a cage over it, long dead
    chip(g, F, D, 2.41, 0.2, 0.06, 0.02, 0.1, 0x33383c, "enamel");
    // two windows that slide, with a sill, and blinds that hang as people leave them
    for (const u of [w / 2 + 1.9, w / 2 + 0.1]) {
      for (const [a, v, p, q] of [[u - 0.62, 0.95, 0.07, 1], [u + 0.62, 0.95, 0.07, 1], [u, 1.88, 1.17, 0.07], [u, 0.95, 1.17, 0.07]] as const) chip(g, F, a, v, p, q, 0, 0.055, 0xe8e4d8, "enamel"); chip(g, F, u, 0.89, 1.42, 0.06, 0, 0.11, 0xd8d4c8, "enamel"); quad(g, "pane", F, u - 0.585, u + 0.585, 1.02, 1.88, 0.012, [1, 1, 1]);
      const low = u > w / 2 + 1 ? 1.5 : 1.14, tip = l(-0.05, 0.05); for (let v = 1.855; v > low; v -= 0.036) { const s = v < low + 0.12 ? tip : 0; g.poly("paint", [at(F, u - 0.57, v - 0.026 - s, 0.014), at(F, u + 0.57, v - 0.026 + s, 0.014), at(F, u + 0.57, v + s, 0.019), at(F, u - 0.57, v - s, 0.019)], F.n, [[0, 0], [1, 0], [1, 1], [0, 1]], shade(0xc8c0a8, l(0.75, 1)), false, false); }
      chip(g, F, u + 0.01, 1.0, 0.045, 0.9, 0.018, 0.04, 0xe8e4d8, "enamel"); chip(g, F, u - 0.05, 1.4, 0.025, 0.12, 0.03, 0.05, 0x55595c, "enamel"); stainAtWall(g, F, u - 0.5, 0.66, 0.5, 0.42, 0x3a3228, 0.45);
    }
    const sill = (u: number) => at(F, u, 0.951, 0.07); mug(g, sill(w / 2 + 2.3), l); if (o.by(true, false)) bottle(g, sill(w / 2 - 0.35), l); else cat(g, at(F, w / 2 + 0.2, h + 0.1, -1.2), 0.6, l);
    // the board over them, on battens, and what's pinned up beside the door
    const n = o.by("SITE OFFICE", "LOST CARGO"), W2 = long(n, 0.27) + 0.34, S = w / 2 + 1; chip(g, F, S, 2.08, W2, 0.44, 0.012, 0.04, trim, "enamel", 0.008); for (const [a, b, c, e] of [[S, 2.105, W2 - 0.05, 0.012], [S, 2.483, W2 - 0.05, 0.012]] as const) quad(g, "paint", F, a - c / 2, a + c / 2, b, b + e, 0.0415, rgb(pale)); say(g, F, n, S, 2.165, 0.27, 0xf4eee0, { mid: true, d: 0.042, s: "paint" }); for (const e of [-1, 1]) for (const v of [2.13, 2.45]) chip(g, F, S + e * (W2 / 2 - 0.06), v, 0.024, 0.024, 0.04, 0.047, 0x9a9f9c, "plating", 0.003);
    chip(g, F, 2.08, 1.15, 0.5, 0.62, 0, 0.03, 0x8a6a4a, "woodLight"); for (const [u, v, a, b, c] of [[1.97, 1.47, 0.18, 0.25, 0xf4f0e4], [2.19, 1.5, 0.17, 0.21, 0xf0dc6a], [1.98, 1.2, 0.2, 0.2, 0xd8e4e8], [2.2, 1.21, 0.15, 0.22, 0xf4f0e4]] as const) { flat(g, F, u - a / 2, u + a / 2, v, v + b, 0.032, c, "paint"); for (let i = 1; i < 5; i++) quad(g, "paint", F, u - a / 2 + 0.02, u - a / 2 + l(0.5, 0.88) * a, v + (b * i) / 5.5, v + (b * i) / 5.5 + 0.008, 0.0335, rgb(0x4a4c50)); chip(g, F, u, v + b - 0.02, 0.014, 0.014, 0.033, 0.042, l.pick([0xc8302a, 0x2a6ab0]), "paint", 0.003); }
    // boards for a step, the middle of them trodden pale
    for (let i = 0; i < 5; i++) { const y = 0.185 + l(0, 0.004), t = facing("up", [x + 1.25, y + 0.032, f0 - 0.005 - i * 0.2]); plank(g, t, 0, 1.3, 0, 0.188, 0, shade(0xc0a078, l(0.85, 1.12)), l); if (i === 4) chip(g, facing("z-", [x + 2.55, y, f0 - 0.993]), 0.65, 0, 1.3, 0.032, -0.02, 0, 0xa88a64, "woodLight", 0.002); } lump4(g, "wood", x + 1.27, x + 2.53, 0, 0.18, f0 - 0.95, f0 - 0.02, 0x8a6e50, { top: false });
    // round the back: a barred window, the cooler, and the lead from the generator
    const bu = 1.5; for (const [a, v, p, q] of [[bu - 0.47, 1.3, 0.06, 0.7], [bu + 0.47, 1.3, 0.06, 0.7], [bu, 1.94, 0.88, 0.06], [bu, 1.3, 0.88, 0.06]] as const) chip(g, B, a, v, p, q, 0, 0.045, 0xe8e4d8, "enamel"); quad(g, "pane", B, bu - 0.44, bu + 0.44, 1.36, 1.94, 0.01, [1, 1, 1]); const back = { k: g, side: "z+" as const, at: z + d / 2 }; bars(back, { at: x - w / 2 + bu, w: 0.88, lo: 1.36, hi: 1.94 }); aircon(back, x + 0.6, 1.93, { solid: false }); stainAtWall(g, B, w / 2 + 0.75, 1.5, 0.5, 0.8, 0x6a3a20, 0.4);
    chip(g, B, w - 0.7, 1.0, 0.36, 0.5, 0, 0.14, 0x9aa09c, "enamel"); chip(g, B, w - 0.7, 1.05, 0.3, 0.4, 0.14, 0.15, 0x8a908c, "enamel"); chip(g, B, w - 0.58, 1.22, 0.03, 0.07, 0.15, 0.17, 0x33363a, "enamel"); paper(g, B, w - 0.72, 1.32, 0.13, 0.1, ["LIVE"], HAZARD, 0x1a1a1c, 0.03, 0.152); const p = at(B, w - 0.7, 1.0, 0.07); hose(g, [p, [p[0], 0.4, p[2] + 0.02], [p[0] + 0.05, 0.03, p[2] + 0.1], [p[0] + 0.8, 0.016, p[2] + 0.75], [p[0] + 1.5, 0.016, p[2] + 0.55], [p[0] + 2.15, 0.02, p[2] + 1.5], [p[0] + 2.4, 0.2, 30.55]], 0.016, 0x2a2a2c); glove(g, [x + 2.9, 0.02, f0 - 0.75], l);
    // a bottle of gas on the end wall
    const e0 = at(W, 1.9, 0, 0.2); g.cyl("paint", e0[0], 0.02, e0[2], 0.15, 0.15, 0.62, 12, { tint: 0x3a6a9a }); g.cyl("paint", e0[0], 0.64, e0[2], 0.15, 0.07, 0.1, 12, { tint: 0x3a6a9a }); g.cyl("paint", e0[0], 0.72, e0[2], 0.085, 0.085, 0.13, 8, { caps: false, tint: 0x2a4a6c }); hose(g, [[e0[0], 0.8, e0[2]], [e0[0] - 0.12, 0.95, e0[2] + 0.05], [e0[0] + 0.05, 1.15, e0[2] + 0.12], at(W, 2.05, 1.2, 0)], 0.01, 0xd06a2a); quad(g, "paint", W, 1.6, 2.2, 0.46, 0.485, 0.352, rgb(0x4a4e50)); 
  });
}
/** Dirt on an upright face. */
function stainAtWall(k: Kit, f: Face, u: number, v: number, w: number, h: number, tint: number, strength: number) { stainAt(k, "streakB", 0, 0, 0, 0, w, h, tint, strength); const b = k.batches.get("wear")!, q = b.pos.length - 12; [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(([i, j], e) => { const p = at(f, u + i! * w, v + j! * h, 0.034); for (let a = 0; a < 3; a++) { b.pos[q + e * 3 + a] = p[a]!; b.nor[q + e * 3 + a] = f.n[a]!; } }); }
/** A card with a few words on it. */
function paper(g: Kit, f: Face, u: number, v: number, w: number, h: number, words: string[], tint: number, ink: number, size: number, d = 0.032) { chip(g, f, u, v, w, h, d - 0.002, d + 0.002, tint, "paint", 0.001); words.forEach((t, i) => say(g, f, t, u, v + h - (i + 1) * size * 1.5 + size * 0.1, size, ink, { mid: true, d: d + 0.0035, s: "paint" })); }

// ---------------------------------------------------------------- the trailer

/** What a box rides on: two beams, cross members with a lock at each corner, landing legs, two axles, lamps, and a rack of what drivers carry. */
export function trailer(k: Kit, x: number, z: number, o: Side) {
  const t = "enamel" as const; instead(k, () => {
    for (const e of [-0.45, 0.45]) k.box(t, x, 0.85, z + e, 12.2, 0.32, 0.16, { bevel: 0 }); for (const u of [-5.6, -2, 2, 5.6]) k.box(t, x + u, 0.95, z, 0.16, 0.25, 2.4, { bevel: 0 });
    for (const u of [3.1, 4.4]) for (const e of [-0.95, 0.95]) k.cyl("tyre", x + u, 0.5, z + e - 0.28, 0.5, 0.5, 0.56, 16, { pitch: Math.PI / 2 }); for (const e of [-0.7, 0.7]) k.box(t, x - 3.8, 0, z + e, 0.14, 0.95, 0.14);
  }, (g) => {
    const l = luck([x, 0, z], 15), red = 0x8a3a30, L = 6.1, dim = shade(red, 0.75);
    for (const e of [-0.45, 0.45]) { lump4(g, t, x - L, x + L, 1.12, 1.17, z + e - 0.09, z + e + 0.09, red, { under: true }); lump4(g, t, x - L, x + L, 0.85, 0.89, z + e - 0.09, z + e + 0.09, red, { under: true }); for (const [w, s] of [["z+", 0.02], ["z-", -0.02]] as const) quad(g, t, facing(w, [s > 0 ? x - L : x + L, 0.89, z + e + s]), 0, L * 2, 0, 0.23, 0, linear(dim)); }
    for (const u of [-5.6, -2, 2, 5.6]) { lump4(g, t, x + u - 0.08, x + u + 0.08, 0.95, 1.2, z - 1.2, z + 1.2, red, { under: true }); for (const s of [1, -1] as const) { const f = facing(s > 0 ? "z+" : "z-", [x + u, 0.95, z + s * 1.2]); if (Math.abs(u) > 5) { chip(g, f, 0, 0.1, 0.24, 0.16, 0, 0.05, 0x55585a, "plating"); chip(g, f, 0.07, 0.02, 0.03, 0.12, 0.05, 0.075, 0xa8adac, "plating"); } else chip(g, f, 0, 0.09, 0.1, 0.05, 0, 0.012, 0xe07a20, "paint"); } }
    // axles and wheels, each pair under its guard
    for (const u of [3.1, 4.4]) { hose(g, [[x + u, 0.5, z - 0.9], [x + u, 0.5, z + 0.9]], 0.07, 0x3a3a3c, t, 6); for (const e of [-1, 1] as const) { wheel(g, [x + u, 0.5, z + e * 0.95], 0.5, 0.54, "z", e, { rim: 0xc8c4b8, seg: 32 }); beam(g, paint(t, dim), [x + u - 0.5, 0.86, z + e * 0.5], [x + u + 0.5, 0.62, z + e * 0.5], 0.09, 0.05); } }
    for (const e of [-1, 1] as const) { const s = facing(e > 0 ? "z+" : "z-", [x, 0, z + e * 1.2]); chip(g, s, e * 5.12, 0.28, 0.36, 0.5, -0.02, 0, 0x202224, "rubber"); chip(g, s, e * 5.12, 0.44, 0.2, 0.1, 0, 0.004, 0xd8d4c8, "paint", 0.001);
      // the bar that keeps bicycles out from under
      for (const y of [0.52, 0.78]) lump4(g, "plating", x - 2.6, x + 2.2, y, y + 0.08, z + e * 1.12 - 0.015, z + e * 1.12 + 0.015, 0xa8adac, { under: true }); for (const u of [-2.3, -0.2, 1.9]) lump4(g, t, x + u - 0.03, x + u + 0.03, 0.52, 0.95, z + e * 1.09 - 0.02, z + e * 1.09 + 0.02, dim, { top: false });
      // landing legs: a tube in a tube, a foot, a stay, and the handle nobody folds away
      const X = x - 3.8, Z = z + e * 0.7; lump4(g, t, X - 0.07, X + 0.07, 0.4, 0.96, Z - 0.07, Z + 0.07, red, { under: true, top: false }); lump4(g, "plating", X - 0.05, X + 0.05, 0.04, 0.4, Z - 0.05, Z + 0.05, 0x8a8f90, { top: false }); lump4(g, t, X - 0.16, X + 0.16, 0, 0.04, Z - 0.13, Z + 0.13, 0x55585a); beam(g, paint(t, dim), [X + 0.04, 0.5, Z], [X + 0.75, 0.95, z + e * 0.45], 0.05); const q = facing(e > 0 ? "z+" : "z-", [X, 0, Z + e * 0.07]); chip(g, q, 0, 0.55, 0.12, 0.16, 0, 0.05, 0x3a3d40, t); }
    hose(g, [[x - 3.8, 0.63, z - 0.8], [x - 3.8, 0.63, z - 1.06], [x - 3.74, 0.44, z - 1.07], [x - 3.74, 0.44, z - 1.2]], 0.014, 0xb0b4b4, "plating", 5); beam(g, paint(t, dim), [x - 3.8, 0.75, z - 0.66], [x - 3.8, 0.75, z + 0.66], 0.06);
    // rear: bumper, lamps, plate
    const R = facing("x+", [x + L, 0, z + 1.2]); chip(g, R, 1.2, 0.48, 2.3, 0.14, -0.08, 0.02, 0xd8d4c8, t); for (let i = 0; i < 8; i++) if (i % 2 === 0) quad(g, "paint", R, 0.08 + i * 0.29, 0.34 + i * 0.29, 0.495, 0.605, 0.022, rgb(0xc03028)); for (const u of [0.28, 2.12]) { chip(g, R, u, 0.72, 0.42, 0.16, -0.04, 0.02, 0x222426, "rubber"); for (const [i, c] of [[-0.13, 0xe08a20], [0, 0xc02820], [0.13, 0xc02820]] as const) chip(g, R, u + i, 0.745, 0.11, 0.11, 0.02, 0.034, c, "paint"); } chip(g, R, 1.2, 0.72, 0.52, 0.12, -0.02, 0.01, 0xe8c840, "paint", 0.002); say(g, R, o.by("SOU 41", "NOR 14"), 1.2, 0.742, 0.075, 0x1a1a1c, { mid: true, d: 0.0115, s: "paint" }); for (const u of [0.75, 1.65]) lump4(g, t, x + L - 0.1, x + L - 0.02, 0.62, 0.86, z + 1.2 - u - 0.04, z + 1.2 - u + 0.04, dim, { top: false });
    // front: the plate it's towed by and three curls of hose for air and lights
    lump4(g, t, x - 5.9, x - 4.4, 0.8, 0.84, z - 0.5, z + 0.5, 0x4a4844, { under: true }); g.cyl("plating", x - 5.2, 0.68, z, 0.05, 0.04, 0.12, 8, { tint: 0x9a9f9c }); const N = facing("x-", [x - L, 0, z - 1.2]); chip(g, N, 1.2, 0.9, 0.6, 0.2, -0.05, 0.02, 0x33363a, t); for (const [u, c] of [[1.02, 0xc02820], [1.2, 0xe0b020], [1.38, 0x2a2c2e]] as const) { const p = at(N, u, 1.0, 0.03); const drop = l(0.26, 0.38); /* unplugged from the lorry and parked in the socket next door */ hose(g, Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * Math.PI; return [p[0] - 0.03 - Math.sin(a) * 0.05, 1 - Math.sin(a) ** 0.7 * drop, p[2] - 0.055 * Math.cos(a)]; }), 0.012, c, "paint"); for (const e of [-0.055, 0.055]) chip(g, N, u + e, 0.965, 0.05, 0.07, 0.02, 0.07, 0x9a9f9c, "plating"); }
    // hung between the beams: air tanks, a box of chains, a spare
    for (const e of [-0.24, 0.12]) { g.cyl("paint", x + 0.3, 0.66, z + e, 0.14, 0.14, 1.3, 10, { roll: -Math.PI / 2, tint: 0x55595c }); } lump4(g, t, x - 2.9, x - 1.7, 0.42, 0.85, z - 0.62, z + 0.62, 0x3c4246, { under: true }); for (const s of [1, -1] as const) { const f = facing(s > 0 ? "z+" : "z-", [x - 2.3, 0.42, z + s * 0.62]); chip(g, f, 0, 0.04, 1.08, 0.35, 0, 0.018, 0x4a5054, t); for (const u of [-0.3, 0.3]) chip(g, f, u, 0.28, 0.06, 0.09, 0.018, 0.035, 0xa8adac, "plating"); } hose(g, [[x + 2.4, 0.72, z - 0.2], [x + 1.6, 0.7, z - 0.26], [x + 0.9, 0.78, z - 0.3], [x - 1.7, 0.8, z - 0.32]], 0.014, 0x222426);
    stainAt(g, "blotch", x + 3.4, 0.0065, z + 0.4, 0.4, 2.2, 1.3, 0x14120f, 0.55);
  });
}

// ---------------------------------------------------------------- somebody's room

/** One of the boxes has somebody living in it. It's all against the walls or flat on the floor, so the way through stays open. `x`, `z` is its middle and it runs along z. */
export function den(k: Kit, x: number, z: number, o: Side) {
  seen(k, (g) => {
    const l = luck([x, 0, z], 16), E = facing("x-", [x + 1.128, 0.12, z - 3.03]), W = facing("x+", [x - 1.128, 0.12, z + 3.03]), y = 0.12;
    // a rug with a fringe
    const R = facing("up", [x - 0.62, y + 0.006, z + 1.15]), a = rgb(o.by(0xa83a2c, 0x2c6a80)), b = rgb(0xe8d4a8), c = rgb(o.by(0x3a4a5c, 0xa8643a)); const S: [number, number, typeof a][] = [[0, 0.12, a], [0.12, 0.2, b], [0.2, 0.55, c], [0.55, 0.63, b], [0.63, 1.37, a], [1.37, 1.45, b], [1.45, 1.8, c], [1.8, 1.88, b], [1.88, 2, a]]; for (const [v0, v1, m] of S) quad(g, "cloth", R, 0, 1.24, v0, v1, 0.004, m); for (const m of [0.72, 1, 1.28]) g.poly("cloth", [[0.62, m - 0.13], [0.86, m], [0.62, m + 0.13], [0.38, m]].map(([u, v]) => at(R, u!, v!, 0.006)), R.n, [[0, 0], [0.3, 0.1], [0.3, 0.3], [0, 0.2]], 0xe8d4a8, false, false); for (let i = 0; i < 16; i++) for (const v of [-0.05, 2]) quad(g, "cloth", R, 0.02 + i * 0.077, 0.045 + i * 0.077, v, v + 0.05, 0.003, b);
    // a bed on hinges, folded up against the wall, with its blanket strapped in
    chip(g, E, 1.5, 0.62, 1.94, 0.78, 0, 0.05, 0x8a6a4a, "woodLight"); chip(g, E, 1.5, 0.67, 1.84, 0.68, 0.05, 0.13, o.by(0x5a7a8a, 0xa87a4a), "cloth", 0.03); for (const u of [0.95, 2.05]) chip(g, E, u, 0.6, 0.05, 0.82, 0.05, 0.142, 0x4a3a2c, "cloth", 0.004); for (const u of [0.7, 2.3]) chip(g, E, u, 0.56, 0.12, 0.07, 0, 0.03, 0x9a9f9c, "plating"); hose(g, [at(E, 0.62, 2.0, 0.01), at(E, 0.62, 1.4, 0.05)], 0.008, 0xd8d0b8, "cloth", 4); hose(g, [at(E, 2.38, 2.0, 0.01), at(E, 2.38, 1.4, 0.05)], 0.008, 0xd8d0b8, "cloth", 4);
    // a shelf, and what is on it
    chip(g, E, 1.5, 1.695, 1.5, 0.028, 0, 0.16, 0xa88458, "woodLight", 0.002); for (const u of [0.95, 2.05]) chip(g, E, u, 1.6, 0.03, 0.095, 0, 0.12, 0x33363a, "enamel"); const on = (u: number): V3 => at(E, u, 1.724, 0.085); mug(g, on(0.95), l); for (let i = 0; i < 9; i++) { const u = 1.12 + i * 0.045, h = l(0.15, 0.22); chip(g, E, u, 1.724, 0.04, h, 0.02, 0.14, shade(l.pick([0x8a3a30, 0x3a5a7a, 0x4a6a4a, 0xc8a050, 0x5a4a6a]), l(0.85, 1.1)), "cloth", 0.003); } bottle(g, on(1.68), l); fruit(g, "pear", [on(1.83)[0], on(0)[1] + 0.05, on(1.83)[2]], l, { whole: true }); football(g, on(2.08), l);
    // pictures of somewhere else, coats, and a row of ticks for the days
    const pic = (f: Face, u: number, v: number, w: number, h: number, sky: number, sea: number, land: number) => { chip(g, f, u, v, w, h, 0, 0.012, 0xf0ece0, "paint", 0.002); const u0 = u - w / 2 + 0.03, u1 = u + w / 2 - 0.03, v0 = v + 0.03, m = v + h * 0.45; flat(g, f, u0, u1, v0, m, 0.0135, sea, "paint"); flat(g, f, u0, u1, m, v + h - 0.03, 0.0135, shade(sky, 1.25), "paint", sky); g.poly("paint", [[u - w * 0.18, m + h * 0.12], [u0, m], [u1, m], [u1 - w * 0.12, m + h * 0.1], [u + w * 0.1, m + h * 0.28]].map(([p, q]) => at(f, p!, q!, 0.0145)), f.n, [[0, 0], [1, 0], [1, 1], [0.5, 1], [0, 1]], land, false, false); };
    pic(W, 1.25, 1.25, 0.62, 0.46, 0xf0b070, 0x2c6a80, 0x5a4a6a); pic(W, 2.02, 1.36, 0.42, 0.56, 0x8ac0d8, 0xe0c890, 0x4a7a4a); pic(W, 2.5, 1.18, 0.3, 0.24, 0xe8a0a0, 0x3a5a8a, 0x3a3a4a);
    for (let i = 0; i < 27; i++) { const u = 1.0 + Math.floor(i / 5) * 0.2 + (i % 5) * 0.03, v = 0.94; if (i % 5 === 4) wire(g, W, [u - 0.13, v], [u + 0.0, v + 0.11], 0.004, rgb(0xf0ece4), 0.004, "paint"); else wire(g, W, [u, v + l(-0.01, 0.01)], [u + 0.006, v + 0.11], 0.004, rgb(0xf0ece4), 0.004, "paint"); }
    chip(g, W, 3.7, 1.68, 0.8, 0.09, 0, 0.022, 0xa88458, "woodLight"); for (const [i, c0] of [[0, o.by(0xd8a83a, 0xc8583a)], [1, 0x3a4a5c]] as const) { const u = 3.45 + i * 0.36; chip(g, W, u, 1.7, 0.03, 0.03, 0.02, 0.08, 0x9a9f9c, "plating"); const P = [[0.05, 1.7], [0.15, 1.58], [0.17, 1.2], [0.2, 0.86]] as V2[]; for (let j = 0; j < 3; j++) for (const s of [1, -1]) { const [w0, y0] = P[j]!, [w1, y1] = P[j + 1]!, q: V3[] = [at(W, u, y1, 0.12), at(W, u + s * w1, y1, 0.03), at(W, u + s * w0, y0, 0.03), at(W, u, y0, 0.09)]; g.poly("cloth", s > 0 ? q : q.reverse(), [W.n[0] * 0.9, 0, W.u[2] * s * 0.43], [[0.05, 0], [0.2, 0], [0.2, 0.3], [0.05, 0.3]], shade(c0, 1 - j * 0.12), false, false); } }
    // coloured flags and little lamps from one end to the other
    const line = (u: number) => 2.34 - Math.sin((u / 6.06) * Math.PI) * 0.12; for (let i = 0; i < 6; i++) wire(g, W, [i * 1.01, line(i * 1.01)], [(i + 1) * 1.01, line((i + 1) * 1.01)], 0.005, rgb(0x2a2c2e), 0.05, "paint"); for (let i = 0; i < 11; i++) { const u = 0.5 + i * 0.5, p = at(W, u, line(u) - 0.05, 0.05); g.cyl("lampWarm", p[0], p[1], p[2], 0.016, 0.01, 0.045, 5, {}); }
    hose(g, [[x - 0.5, y + 0.03, z - 1.5], [x - 0.49, y + 0.03, z - 1.24]], 0.035, o.by(0x3a5a8a, 0xb8463a), "cloth", 6); hose(g, [[x - 0.36, y + 0.03, z - 1.52], [x - 0.33, y + 0.03, z - 1.26]], 0.035, o.by(0x3a5a8a, 0xb8463a), "cloth", 6);
  });
}
