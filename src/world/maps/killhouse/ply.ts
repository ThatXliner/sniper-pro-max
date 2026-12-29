/** Birch ply on studs, which is what this whole house is made of, and what people have pinned, painted and shot into it. */
import type { Kit, Opening } from "../../kit";
import { WALLED, freed, linear, vertex } from "../../kit";
import { opposite, type Dir, type V2, type V3 } from "../../parts/forms";
import { hen } from "../../parts/odds";
import { luck, near, seen, type Luck } from "../../parts/hand";
import { batch } from "../../parts/mesh";
import { block, box, disc, hole, PALE, pale, line, rect, ring, say, shape, slabOn, wall, type Flat } from "./draw";

export const STUD = 0xf0d2a0, INK = 0x3a322a, PAPER = 0xf4eedc;
/** How far the face you see stands from the middle of the board. What stops bullets reaches 1 mm less far, so their marks show. */
const FACE = 0.036, THICK = 0.035, SHEET = 1.22;
const STRIPS = 3, BANDS = [0.642, 0.212, 0.108] as const;

/** One board of birch, cut from a log like a roll of paper, so its grain comes out in mirrored pairs. Grubby at the foot. */
function veneer(g: Kit, f: Flat, x0: number, x1: number, y0: number, y1: number, from: number, l: Luck, floor: boolean, tone: number) {
  const b = batch(g, "woodLight"), W = SHEET / STRIPS, v0 = l.pick(BANDS), start = l.one(2) ? 0.035 : 0.515, warm = l(-0.03, 0.03), rows = floor && y1 - y0 > 0.6 ? [y0, y0 + l(0.22, 0.4), y1] : [y0, y1];
  for (let i = Math.floor((x0 - from) / W + 1e-4); from + i * W < x1 - 1e-4; i++) {
    const a = Math.max(x0, from + i * W), c = Math.min(x1, from + (i + 1) * W), U = (x: number) => { const t = (x - from) / W - i; return v0 + 0.004 + (i & 1 ? 1 - t : t) * 0.08; }, base = b.pos.length / 3;
    for (const y of rows) for (const x of [a, c]) { const p = f.P(x, y, 0), low = rows.length > 2 && y === y0, d = (low ? 0.62 : 1) * tone; vertex(b, p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], start + (y / 2.75) * 0.44, U(x), [d * (PALE[0] + warm) * 0.94, d * PALE[1] * 0.84, d * (PALE[2] - warm * 2) * 0.66]); }
    for (let r = 0; r + 1 < rows.length; r++) { const q = base + r * 2; b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
}
/** What's left between `a` and `b` once the holes that cover height `y` are out. */
const clear = (a: number, b: number, y: number, holes: Opening[]) => { const out: V2[] = []; let from = a; for (const h of [...holes].sort((p, q) => p.at - q.at)) { if ((h.sill ?? 0) > y || (h.sill ?? 0) + h.h < y) continue; if (h.at - h.w / 2 - from > 0.03) out.push([from, h.at - h.w / 2]); from = Math.max(from, h.at + h.w / 2); } if (b - from > 0.03) out.push([from, b]); return out; };
/** The two faces of a wall of ply, with a joint every sheet. It shoots like the wood it is. */
export function sheet(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, holes: Opening[], o: { floor?: boolean; ends?: boolean; /** half as thick as what stops you is, when that isn't the board itself */ half?: number } = {}) {
  let cur = a; const cut = [...holes].sort((p, q) => p.at - q.at), T = o.half ?? THICK, put = (p: number, q: number, y: number, z: number) => { if (q - p > 0.01 && z - y > 0.01) block(k, "woodLight", axis === "x" ? [p, q, y, z, at - T, at + T] : [at - T, at + T, y, z, p, q], 0xffeed0); };
  for (const h of cut) { const l = h.at - h.w / 2, r = h.at + h.w / 2, s = y0 + (h.sill ?? 0), t = Math.min(y1, s + h.h); put(cur, l, y0, y1); put(l, r, y0, s); put(l, r, t, y1); cur = r; } put(cur, b, y0, y1);
  seen(k, (g) => {
    for (const e of ["+", "-"] as const) {
      const side = ((axis === "x" ? "z" : "x") + e) as Dir, f = wall(side, at + (e === "+" ? FACE : -FACE), 0), flip = Math.sign(f.right[0] + f.right[2]);
      // along the wall as whoever looks at it reads it, so left is always the smaller number
      const A = flip > 0 ? a : -b, B = flip > 0 ? b : -a, H = cut.map((h) => ({ at: h.at * flip, l: h.at * flip - h.w / 2, r: h.at * flip + h.w / 2, lo: y0 + (h.sill ?? 0), hi: Math.min(y1, y0 + (h.sill ?? 0) + h.h) }));
      for (let i = 0, u = A; u < B - 0.02; i++, u += SHEET) {
        const end = B - u - SHEET < 0.2 ? B : u + SHEET, l = luck(f.P(u, y0), 5), tone = l(0.9, 1.06), marks = [u, end, ...H.flatMap((h) => [h.l, h.r]).filter((x) => x > u + 0.005 && x < end - 0.005)].sort((p, q) => p - q);
        for (let j = 0; j + 1 < marks.length; j++) { const p = marks[j]!, q = marks[j + 1]!, m = (p + q) / 2, h = H.find((h) => m > h.l && m < h.r), L = luck(f.P(u, y0), 6); if (!h) veneer(g, f, p, q, y0, y1, u, L, !!o.floor, tone); else { if (h.lo - y0 > 0.02) veneer(g, f, p, q, y0, h.lo, u, L, !!o.floor, tone); if (y1 - h.hi > 0.02) veneer(g, f, p, q, h.hi, y1, u, luck(f.P(u, y0), 6), false, tone); } }
        if (u > A + 0.1 && !H.some((h) => u > h.l - 0.06 && u < h.r + 0.06)) rect(g, f, "paint", u - 0.004, y0, u + 0.004, y1, 0.0015, 0x5a4024);
        if (end === B) break;
      }
    }
    if (o.ends) for (const [e, n] of [[a, "x"], [b, "X"]] as const) box(g, "woodLight", axis === "x" ? [e, e, y0, y1, at - FACE, at + FACE] : [at - FACE, at + FACE, y0, y1, e, e], 0xc8a070, axis === "x" ? n : n === "x" ? "z" : "Z");
  });
}
/** A sheet wall on studs, with a painted plate along the top. The studs show on the side `back` points to. */
export function ply(k: Kit, axis: "x" | "z", at: number, a: number, b: number, team: number, holes: Opening[] = [], back: 1 | -1 = 1, high = 2.7, y = 0) {
  sheet(k, axis, at, a, b, y, y + high, holes, { floor: true }); const top = y + high; block(k, "paint", axis === "x" ? [a, b, top, top + 0.05, at - 0.09, at + 0.09] : [at - 0.09, at + 0.09, top, top + 0.05, a, b], team);
  seen(k, (g) => {
    const cross = (u0: number, u1: number, y0: number, y1: number, o0: number, o1: number) => { const p = at + back * o0, q = at + back * o1; return (axis === "x" ? [u0, u1, y0, y1, Math.min(p, q), Math.max(p, q)] : [Math.min(p, q), Math.max(p, q), y0, y1, u0, u1]) as [number, number, number, number, number, number]; };
    const out = axis === "x" ? (back > 0 ? "Z" : "z") : back > 0 ? "X" : "x", sides = axis === "x" ? "xX" : "zZ", far = 0.126, l = luck(axis === "x" ? [a, y, at] : [at, y, a], 8);
    // the plate on top reaches over the studs, so from up on the deck you never look down into them
    box(g, "paint", cross(a, b, top, top + 0.05, -0.09, far + 0.012), team, "Yy" + (axis === "x" ? "zZxX" : "xXzZ"));
    for (let u = a + 0.05; u <= b; u += Math.max(0.1, Math.min(0.9, b - a - 0.1))) if (!holes.some((h) => Math.abs(h.at - u) < h.w / 2 + 0.12)) box(g, "woodLight", cross(u - 0.024, u + 0.024, y, top, FACE, far), near(l, STUD, 0.09), sides + out);
    for (const u of [0, ...[1.42].filter((v) => v < high - 0.3)]) for (const [p, q] of clear(a, b, u + 0.03, holes)) box(g, "woodLight", cross(p, q, y + u, y + u + 0.05, FACE, u ? far - 0.012 : far + 0.006), near(l, 0xe4c490, 0.08), (u ? "y" : "") + "Y" + out);
    for (const h of holes) {
      // a lining right round the hole, sawn a bit proud of both faces
      const lo = y + (h.sill ?? 0), hi = Math.min(top, lo + h.h), O = 0.07, w = 0.09, tint = near(l, 0xf4dcb0, 0.05), p = h.at - h.w / 2, q = h.at + h.w / 2, base = h.sill ? lo - w : lo; const both = (x0: number, x1: number, y0: number, y1: number, show: string) => box(g, "woodLight", cross(x0, x1, y0, y1, -O, O), tint, show); const faces = axis === "x" ? "zZ" : "xX";
      if (p >= a) both(p - w, p, base, hi + w, faces + sides);
      if (q <= b) both(q, q + w, base, hi + w, faces + sides);
      both(Math.max(a, p), Math.min(b, q), hi - 0.004, hi + w, faces + "yY"); if (h.sill) both(p, q, lo - w, lo + 0.004, faces + "yY");
    }
  });
}
/** Something to stand behind: a ply sheet on a frame with castors, and a slot cut in it if you want one. */
export function screen(k: Kit, x: number, z: number, team: number, w = 1.8, high = 1.9, slot = false) {
  sheet(k, "x", z, x - w / 2, x + w / 2, 0.08, high, slot ? [{ at: x, w: 0.8, h: 0.4, sill: 1.15 }] : [], { ends: true }); block(k, "paint", [x - w / 2, x + w / 2, high, high + 0.05, z - 0.06, z + 0.06], team);
  seen(k, (g) => {
    const l = luck([x, 0, z], 3); box(g, "paint", [x - w / 2 - 0.01, x + w / 2 + 0.01, high, high + 0.05, z - 0.06, z + 0.06], team, "XxYyZz");
    if (slot) { const y = 1.23; for (const [a, b, c, d, s] of [[x - 0.43, x - 0.39, y - 0.04, y + 0.44, "xXzZ"], [x + 0.39, x + 0.43, y - 0.04, y + 0.44, "xXzZ"], [x - 0.39, x + 0.39, y + 0.39, y + 0.44, "yYzZ"], [x - 0.39, x + 0.39, y - 0.04, y + 0.005, "yYzZ"]] as const) box(g, "paint", [a, b, c, d, z - 0.05, z + 0.05], team, s); }
    for (const e of [-1, 1]) {
      const X = x + e * (w / 2 - 0.1); box(g, "woodLight", [X - 0.03, X + 0.03, 0.09, 0.16, z - 0.5, z + 0.5], near(l, STUD, 0.06), "XxYyZz");
      for (const s of [1, -1]) {
        // a raking strut, and a castor in its fork
        const b = batch(g, "woodLight"), c = pale(linear(near(l, STUD, 0.08))), P = (o: number, y: number, q: number): V3 => [X + o, y, z + s * q], quad = (p: V3[], n: V3) => { const i = b.pos.length / 3, up = s > 0; p.forEach((v, j) => vertex(b, v[0], v[1], v[2], n[0], n[1], n[2] * s, 0.04 + (j === 1 || j === 2 ? 0.4 : 0), j > 1 ? 0.7 : 0.66, c)); if (up) b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); else b.idx.push(i, i + 2, i + 1, i, i + 3, i + 2); };
        quad([P(0.025, 0.14, 0.48), P(0.025, 1.2, 0.09), P(-0.025, 1.2, 0.09), P(-0.025, 0.14, 0.48)], [0, 0.35, 0.94]); quad([P(0.025, 0.14, 0.4), P(0.025, 1.15, 0.035), P(0.025, 1.2, 0.09), P(0.025, 0.14, 0.48)], [1, 0, 0]); quad([P(-0.025, 0.14, 0.48), P(-0.025, 1.2, 0.09), P(-0.025, 1.15, 0.035), P(-0.025, 0.14, 0.4)], [-1, 0, 0]);
        const q = z + s * 0.44; box(g, "paint", [X - 0.03, X + 0.03, 0.07, 0.092, q - 0.035, q + 0.035], 0x9aa2a6, "XxZz");
        wheel(g, X, q, 0.042, 0.02);
      }
    }
  });
}
/** A little rubber wheel on an axle along x. 40 triangles. */
export function wheel(g: Kit, x: number, z: number, r: number, half: number, y = r) {
  const N = 8, b = batch(g, "paint"), c = linear(0x2a2a2c), base = b.pos.length / 3; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; for (const e of [-1, 1]) vertex(b, x + e * half, y + Math.sin(a) * r, z + Math.cos(a) * r, 0, Math.sin(a), Math.cos(a), 0, 0, c); } for (let i = 0; i < N; i++) { const q = base + i * 2; b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  for (const n of [1, -1] as const) disc(g, wall(n > 0 ? "x+" : "x-", x + n * half, z, y), 0, 0, r, 0, 0x8a9296, N);
}

// ---------------------------------------------------------------- on the walls

/** Holes in a bunch, as somebody left them. With `through` they come out on the other side as well. */
export function shots(k: Kit, side: Dir, at: number, u: number, y: number, n: number, spread = 0.22, through = true) {
  seen(k, (g) => { const l = luck([u, y, at], 11), F = wall(side, at + (side[1] === "+" ? FACE : -FACE), u, y), B = wall(opposite(side), at - (side[1] === "+" ? FACE : -FACE), u, y); for (let i = 0; i < n; i++) { const r = Math.sqrt(l()) * spread, t = l(0, 6.28), a = Math.cos(t) * r, b = Math.sin(t) * r * 1.2; hole(g, F, a, b, 0.0025, l); if (through) hole(g, B, -a, b, 0.0025, l, 0.014); } });
}
/** The face of a ply wall, to draw on. */
export const face = (side: Dir, at: number, u: number, y = 0) => wall(side, at + (side[1] === "+" ? FACE : -FACE) , u, y);
/** Four mitred strips round something `w` by `h`, standing off the wall. 24 triangles. */
export function frame(g: Kit, f: Flat, w: number, h: number, t: number, d: number, tint: number, s: "paint" | "woodLight" = "paint") {
  const a = w / 2, b = h / 2; shape(g, f, s, [[-a - t, -b - t], [a + t, -b - t], [a, -b], [-a, -b]], d, tint); shape(g, f, s, [[a, b], [a + t, b + t], [-a - t, b + t], [-a, b]], d, tint); shape(g, f, s, [[-a - t, b + t], [-a - t, -b - t], [-a, -b], [-a, b]], d, tint); shape(g, f, s, [[a, -b], [a + t, -b - t], [a + t, b + t], [a, b]], d, tint);
  slabEdges(g, f, a + t, b + t, d, tint); 
}
const slabEdges = (g: Kit, f: Flat, a: number, b: number, d: number, tint: number) => { const v = batch(g, "paint"), c = linear(tint), up: V3 = [0, 1, 0], R = f.right; for (const [p, q, n] of [[[a, -b], [a, b], R], [[a, b], [-a, b], up], [[-a, b], [-a, -b], [-R[0], 0, -R[2]]], [[-a, -b], [a, -b], [0, -1, 0]]] as [V2, V2, V3][]) { const i = v.pos.length / 3; for (const [e, o] of [[p, 0], [q, 0], [q, d], [p, d]] as [V2, number][]) { const w = f.P(e[0], e[1], o); vertex(v, w[0], w[1], w[2], n[0], n[1], n[2], 0, 0, c); } v.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); } };
/** A window somebody painted where they'd have liked one, with a frame that's real. */
export function view(g: Kit, f: Flat, w: number, h: number, l: Luck, kind: "day" | "night" | "sea", tint = PAPER) {
  const a = w / 2, b = h / 2, sky = { day: 0x8cc8e8, night: 0x26345c, sea: 0xa8dcec }[kind], land = { day: 0x86b45a, night: 0x2c4a48, sea: 0x3a8cb0 }[kind]; rect(g, f, "paint", -a, -b, a, b, 0.004, sky);
  if (kind === "sea") { rect(g, f, "paint", -a, -b, a, -b * 0.1, 0.006, land); shape(g, f, "paint", [[0, -b * 0.36], [a * 0.3, -b * 0.36], [a * 0.42, -b * 0.16], [-a * 0.1, -b * 0.16]], 0.008, 0xb8402c); shape(g, f, "paint", [[a * 0.12, -b * 0.1], [a * 0.12, b * 0.5], [-a * 0.16, -b * 0.1]], 0.008, 0xf8f4ea); shape(g, f, "paint", [[a * 0.17, -b * 0.1], [a * 0.42, -b * 0.1], [a * 0.17, b * 0.4]], 0.008, 0xf0dcb0); }
  else { shape(g, f, "paint", [[-a, -b], [a, -b], [a, -b * 0.55], [a * 0.35, -b * 0.12], [-a * 0.3, -b * 0.2], [-a, -b * 0.6]], 0.006, land); if (kind === "day") { rect(g, f, "paint", a * 0.2, -b * 0.4, a * 0.5, b * 0.02, 0.008, 0xf4e4c8); shape(g, f, "paint", [[a * 0.14, b * 0.02], [a * 0.56, b * 0.02], [a * 0.35, b * 0.28]], 0.008, 0xc0503a); } else for (let i = 0; i < 9; i++) disc(g, f, l(-a, a) * 0.9, l(0, b) * 0.9, l(0.006, 0.013), 0.006, 0xfaf0c0, 4); }
  disc(g, f, -a * 0.5, b * 0.5, Math.min(a, b) * 0.24, 0.007, kind === "night" ? 0xf4f0dc : 0xf8d040, 10); if (kind === "night") disc(g, f, -a * 0.5 + 0.035, b * 0.5 + 0.02, Math.min(a, b) * 0.21, 0.009, sky, 10);
  frame(g, f, w, h, 0.06, 0.03, tint); slabOn(g, f, "paint", -0.018, -b, 0.018, b, 0, 0.024, tint, "lr"); slabOn(g, f, "paint", -a, -0.018, a, 0.018, 0, 0.024, tint, "tb"); slabOn(g, f, "paint", -a - 0.1, -b - 0.1, a + 0.1, -b - 0.06, 0, 0.09, tint, "lrtb");
}
/** Curtains on a rod, held open. 2 of them, and they're thicker than card. */
export function curtains(g: Kit, f: Flat, w: number, h: number, tint: number) {
  const b = batch(g, "cloth"), c = linear(tint); slabOn(g, f, "paint", -w / 2 - 0.2, h / 2 + 0.1, w / 2 + 0.2, h / 2 + 0.125, 0.05, 0.025, 0x8a5c38, "lrtb");
  for (const s of [-1, 1]) { const N = 6, rows = [[h / 2 + 0.13, 0.36, 0], [-h * 0.08, 0.17, 0.07], [-h / 2 - 0.12, 0.3, 0.03]] as const, base = b.pos.length / 3; for (const [y, wide, off] of rows) for (let i = 0; i <= N; i++) { const t = i / N, deep = i % 2 ? 0.085 : 0.045, p = f.P(s * (w / 2 + 0.17 - off * 0.4 - t * wide), y, deep), n = (i % 2 ? 0.5 : -0.5), q = i % 2 ? 1.05 : 0.68; freed(b).push(WALLED * (h / 2 + 0.13 - y)); vertex(b, p[0], p[1], p[2], f.n[0] + f.right[0] * n * 0.4, 0, f.n[2] + f.right[2] * n * 0.4, t, y, [c[0] * q, c[1] * q, c[2] * q]); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) { const q = base + r * (N + 1) + i, d = q + N + 1; if (s > 0) b.idx.push(q, q + 1, d + 1, q, d + 1, d); else b.idx.push(q, d + 1, q + 1, q, d, d + 1); } }
}
/** A photo of somebody dear, who turns out to be a target. */
export function portrait(g: Kit, f: Flat, w: number, h: number, l: Luck, kind: "mum" | "duck" | "dog", tint: number) {
  rect(g, f, "paint", -w / 2, -h / 2, w / 2, h / 2, 0.004, l.pick([0xc8dcd8, 0xe8d4b0, 0xd8c8dc])); const r = Math.min(w, h) * 0.24;
  if (kind === "duck") { disc(g, f, -r * 0.2, -r * 0.7, r * 1.15, 0.006, 0xf0bc28, 14, r * 0.8); disc(g, f, r * 0.5, r * 0.55, r * 0.68, 0.008, 0xf4c838, 12); shape(g, f, "paint", [[r * 1.05, r * 0.7], [r * 1.05, r * 0.3], [r * 1.65, r * 0.42]], 0.0095, 0xe0702c); disc(g, f, r * 0.65, r * 0.72, r * 0.11, 0.01, 0x181818, 6); }
  else { shape(g, f, "paint", [[-r * 1.4, -h / 2], [r * 1.4, -h / 2], [r * 1.1, -r * 0.9], [-r * 1.1, -r * 0.9]], 0.0055, kind === "mum" ? 0x4a7a8a : 0x8a5a3a); ring(g, f, 0, 0, r * 0.62, r, 0.007, 0xc83028, 14); ring(g, f, 0, 0, r * 0.28, r * 0.62, 0.007, PAPER, 14); disc(g, f, 0, 0, r * 0.28, 0.007, 0xc83028, 10); if (kind === "mum") { disc(g, f, 0, r * 0.95, r * 0.95, 0.0085, 0xb8b0a8, 10, r * 0.45); disc(g, f, 0, r * 1.45, r * 0.34, 0.0085, 0xa8a098, 8); for (const s of [-1, 1]) ring(g, f, s * r * 0.4, r * 0.2, r * 0.22, r * 0.3, 0.009, 0x2a2a30, 8); } else for (const s of [-1, 1]) shape(g, f, "paint", s > 0 ? [[r * 0.6, r * 0.6], [r * 1.35, r * 0.1], [r * 1.2, r * 1.0]] : [[-r * 1.2, r * 1.0], [-r * 1.35, r * 0.1], [-r * 0.6, r * 0.6]], 0.009, 0x6a4028); }
  frame(g, f, w, h, 0.035, 0.022, tint);
}
/** A sheet of paper with something on it, pinned by its top corners. */
export function note(g: Kit, f: Flat, a: number, b: number, w: number, h: number, l: Luck, words: string[] = [], tint = PAPER, ink = INK) {
  const t = l(-0.04, 0.04); shape(g, f, "paint", [[a - w / 2 + t * h, b - h / 2], [a + w / 2 + t * h, b - h / 2 + t * w], [a + w / 2, b + h / 2 + t * w], [a - w / 2, b + h / 2]], 0.004, tint); disc(g, f, a, b + h / 2 - 0.02, 0.009, 0.006, l.pick([0xc83028, 0x2858a0, 0xe8b020]), 5);
  words.forEach((s, i) => say(g, f, s, a, b + h * 0.3 - (i * h * 0.75) / words.length, Math.min((h * 0.5) / words.length, (w * 0.86) / (s.length * 0.71)), ink, 0.006, l));
}
export { box, block, disc, hole, line, rect, ring, say, shape, slabOn, wall, hen };
export type { Flat };
