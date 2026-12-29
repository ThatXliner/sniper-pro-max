import { against } from "../../parts/drinks";
import { spot, type Face } from "../../parts/forms";
import { blend, luck, near } from "../../parts/hand";
import type { V3 } from "../../parts/mesh";
import { cut, moved, type Cell, type Stand } from "../../parts/painted";
import { shade } from "../../steelwork";
import { ART, INK } from "./sheet";
import { daubs, wares } from "./shops";

/* What makes one stretch of street unlike the next: front doors, painted shutters, tiled bases, old adverts. All of it is only drawn, over the plain walls that feet and bullets know. */
const { picture, crate, turn, lid, bar, orb } = wares, TAU = Math.PI * 2, BRASS = 0xd8aa50, IRON = 0x2c2a30;
const stand = (f: Face, u: number, ground: number): Stand => moved(against(f, u), [0, ground, 0]);
type Ink = keyof typeof INK;

/** Paint on a wall: an old advert, or a word. `w` metres wide, with its foot at `y`. */
export function painting(f: Face, u: number, y: number, w: number, ink: Ink, o: { tint?: number; much?: number; out?: number } = {}) { const c = INK[ink]; daubs.picture(against(f, u), [-w / 2, w / 2, y, y + (w * c[3]) / c[2]], o.out ?? 0.006, c, { tint: o.tint, lit: o.much ?? 0.9 }); }

const digits = (s: Stand, n: string, x: number, y: number, z: number, h: number, tint: number) => [...n].forEach((c, i) => { const a = x + (i - n.length / 2) * h * 0.56; daubs.picture(s, [a, a + h * 0.56, y, y + h], z, INK[`n${c}` as Ink], { tint }); });

/** A front door over the plain one: painted panels, a number, something to knock with and somewhere for the post. */
export function frontDoor(f: Face, u: number, ground: number, w: number, n: string, tint: number, kind: "panels" | "double" | "studs", bells = false) {
  const s = stand(f, u, ground), l = luck(spot(f, u, ground, 0), 7), z = 0.157, y0 = 0.12, y1 = 2.32, X = w / 2 - 0.02, dark = shade(tint, 0.62), pale = blend(tint, 0xffffff, 0.1);
  crate(s, [-X, X, y0, y1, 0.1, z], tint, { show: "flrt", cell: ART.gloss, foot: 0.75 });
  const panel = (a: number, b: number, c: number, d: number) => { crate(s, [a, b, c, d, z, z + 0.014], pale, { show: "flrtu", cell: ART.gloss, foot: 0.9 }); picture(s, [a + 0.045, b - 0.045, c + 0.045, d - 0.045], z + 0.0145, ART.matt, { tint: dark, lit: [1, 1, 0.75, 0.75] }); };
  if (kind === "panels") { for (const e of [-1, 1]) { panel(e < 0 ? -X + 0.09 : 0.05, e < 0 ? -0.05 : X - 0.09, 0.3, 0.86); panel(e < 0 ? -X + 0.09 : 0.05, e < 0 ? -0.05 : X - 0.09, 1.28, 2.2); } }
  else if (kind === "double") { picture(s, [-0.008, 0.008, y0, y1], z + 0.001, ART.plain, { tint: 0x0e0a0a }); for (const e of [-1, 1]) for (const [c, d] of [[0.28, 0.8], [0.92, 1.0], [1.3, 2.2]] as const) panel(e < 0 ? -X + 0.07 : 0.06, e < 0 ? -0.06 : X - 0.07, c, d); }
  else { picture(s, [-X, X, y0, y1], z + 0.001, ART.boards, { tint, lit: [0.75, 0.75, 1, 1] }); for (const y of [0.34, 1.28, 2.1]) { crate(s, [-X, X * 0.7, y, y + 0.07, z, z + 0.012], IRON, { show: "frtu", cell: ART.metal, foot: 1 }); for (let i = 0; i < 6; i++) { const p = moved(s, [-X + 0.07 + i * X * 0.29, y + 0.035, z + 0.012], 0, Math.PI / 2); turn(p, [[0.016, 0], [0.009, 0.01]], { seg: 6, tint: 0x4a464c, cell: ART.metal }); lid(p, 0.009, 0.01, { seg: 6, tint: 0x4a464c, cell: ART.metal }); } } }
  /* a kick plate, scuffed */ crate(s, [-X + 0.02, X - 0.02, y0 + 0.01, y0 + 0.15, z, z + 0.006], BRASS, { show: "ftlr", cell: ART.brass, foot: 0.7 });
  /* post */ const px = kind === "double" ? X * 0.52 : 0; crate(s, [px - 0.12, px + 0.12, 1.05, 1.13, z, z + 0.012], BRASS, { show: "flrtu", cell: ART.brass, foot: 1 }); picture(s, [px - 0.095, px + 0.095, 1.072, 1.108], z + 0.0125, ART.plain, { tint: 0x16100c }); if (l.one(2)) { const p = moved(s, [px + 0.02, 1.09, z + 0.012], 0.1, 0.9, 0.12); picture(p, [-0.07, 0.07, 0, 0.13], 0, ART.news); picture(moved(p, [0, 0, -0.001], Math.PI), [-0.07, 0.07, 0, 0.13], 0, ART.junk); }
  /* knocker, and a knob */ { const p = moved(s, [kind === "double" ? -X * 0.5 : 0, 1.5, z + 0.014]); turn(moved(p, [0, 0.05, 0], 0, Math.PI / 2), [[0.03, 0], [0.024, 0.02], [0, 0.026]], { seg: 9, tint: BRASS, cell: ART.brass }); bar(p, Array.from({ length: 10 }, (_, i): V3 => [Math.sin((i / 10) * TAU) * 0.048, Math.cos((i / 10) * TAU) * 0.055, 0.024 + 0.008 * Math.cos((i / 10) * TAU)]), 0.0085, { seg: 5, tint: BRASS, cell: ART.brass, closed: true }); }
  { const p = moved(s, [kind === "double" ? 0.055 : X - 0.075, 1.14, z], 0, Math.PI / 2); turn(p, [[0.036, 0], [0.034, 0.008], [0.014, 0.012], [0.014, 0.034]], { seg: 9, tint: BRASS, cell: ART.brass }); orb(moved(p, [0, 0.05, 0]), 0.03, { seg: 9, rows: 5, tint: BRASS, cell: ART.brass }); }
  /* the light over it, in bars like the rising sun */ crate(s, [-X, X, 2.32, 2.37, 0.1, z + 0.01], dark, { show: "ftu", foot: 1 }); for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; bar(s, [[0, 2.37, 0.132], [-Math.cos(a) * Math.min(X, 0.27 / Math.max(0.01, Math.sin(a))), 2.37 + Math.min(0.27, Math.tan(Math.min(a, Math.PI - a)) * X), 0.132]], 0.009, { seg: 4, tint: dark }); }
  /* its number, on an enamel plate on the stone */ { const x = -w / 2 - 0.115, t = s; crate(t, [x - 0.085, x + 0.085, 1.62, 1.78, 0.11, 0.122], 0x1c3664, { show: "flrtu", cell: ART.matt, foot: 1 }); digits(t, n, x, 1.64, 0.1225, 0.12, 0xf4ecd8); }
  if (bells) { const x = w / 2 + 0.115; crate(s, [x - 0.07, x + 0.07, 1.3, 1.49, 0.11, 0.126], 0x8a7440, { show: "flrtu", cell: ART.brass, foot: 1 }); picture(s, [x - 0.063, x + 0.063, 1.306, 1.484], 0.1265, ART.buzzers); }
  /* and a mat that's been wiped on */ const m = moved(s, [l(-0.04, 0.04), 0.121, 0.36], l(-0.06, 0.06)); crate(m, [-w * 0.36, w * 0.36, 0, 0.012, -0.15, 0.15], 0x7a5a3a, { show: "flrt", cell: ART.weave });
}

/** A roller shutter over the plain one: its box, its rails, its handles and lock, and a trade painted across it in letters that have been up and down a lot. */
export function rolled(f: Face, u: number, ground: number, w: number, ink: Ink | null, tint: number, o: { stripes?: boolean; low?: Ink } = {}) {
  const s = stand(f, u, ground), l = luck(spot(f, u, ground, 0), 9), z = 0.128, X = w / 2; crate(s, [-X - 0.12, X + 0.12, 2.36, 2.68, 0, 0.27], tint, { show: "flrtu", cell: ART.gloss, foot: 0.85 }); picture(s, [-X - 0.05, X + 0.05, 2.41, 2.63], 0.271, ART.metal, { tint: shade(tint, 1.15) });
  for (const e of [-1, 1]) crate(s, [e * (X + 0.03) - 0.05, e * (X + 0.03) + 0.05, 0, 2.36, 0.09, 0.17], tint, { show: "flr", cell: ART.metal, foot: 0.6 });
  if (o.stripes) for (let i = 0; i < 5; i++) daubs.picture(s, [-X + ((i * 2 + 0.5) / 10) * w, -X + ((i * 2 + 1.5) / 10) * w, 0.08, 2.34], z, INK.blob, { tint: near(l, tint, 0.05), lit: 0.4, at: cut(0.42, 0.58, 0.42, 0.58) });
  if (ink) { const c = INK[ink], a = Math.min(X * 0.93, 1.25), h = (a * 2 * c[3]) / c[2]; /* on a band of the shop's colour, or it's lost among the slats */ daubs.picture(s, [-X, X, 1.2, 1.36 + h], z + 0.0004, INK.blob, { tint: shade(tint, 0.5), lit: 0.85, at: cut(0.45, 0.55, 0.45, 0.55) }); daubs.picture(s, [-a, a, 1.28, 1.28 + h], z + 0.001, c, { lit: 0.95 }); }
  if (o.low) { const c = INK[o.low], a = 0.42; daubs.picture(moved(s, [l(-0.4, 0.4), 0, 0], 0, 0, l(-0.08, 0.08)), [-a, a, 0.55, 0.55 + (a * 2 * c[3]) / c[2]], z + 0.001, c, { tint: 0x2a2436, lit: 0.8 }); }
  daubs.picture(s, [-X, X, 0.04, 0.6], z + 0.0005, INK.streak, { tint: 0x2a1810, lit: 0.45, at: [[0, 1], [1, 1], [1, 0], [0, 0]] }); crate(s, [-X, X, 0.02, 0.11, 0.1, 0.16], 0x5a585e, { show: "ft", cell: ART.metal, foot: 0.7 });
  for (const e of [-1, 1]) bar(s, Array.from({ length: 7 }, (_, i): V3 => [e * X * 0.4 - Math.cos((i / 6) * Math.PI) * 0.08, 0.2, 0.128 + Math.sin((i / 6) * Math.PI) * 0.04]), 0.009, { seg: 5, tint: 0x8a8a90, cell: ART.metal });
  { const p = moved(s, [0, 0.075, 0.165]); crate(p, [-0.035, 0.035, -0.045, 0.015, 0, 0.026], BRASS, { show: "flrtu", cell: ART.brass, foot: 0.8 }); bar(p, Array.from({ length: 7 }, (_, i): V3 => [-Math.cos((i / 6) * Math.PI) * 0.02, 0.012 + Math.sin((i / 6) * Math.PI) * 0.04, 0.013]), 0.006, { seg: 5, tint: 0xb8b8bc, cell: ART.metal }); }
}

/** Glazed tiles along the foot of a wall from `a` to `b`, with a border and a rail. A few have gone. */
export function tiled(f: Face, a: number, b: number, ground: number, high: number, tint: number, band: number, out = 0.022) {
  const lo = Math.min(a, b), w = Math.abs(b - a), s = stand(f, (a + b) / 2, ground), n = Math.max(1, Math.round(w / 0.9)), l = luck(spot(f, lo, ground, 0), 3), W = w / n; for (let i = 0; i < n; i++) picture(s, [-w / 2 + i * W, -w / 2 + (i + 1) * W, 0, high], out, ART.tiles, { tint: near(l, tint, 0.04), lit: [0.72, 0.72, 1, 1], at: cut(0, 1, 0, Math.min(1, high)) });
  crate(s, [-w / 2, w / 2, high, high + 0.13, 0, out + 0.006], band, { show: "flr", cell: ART.gloss, foot: 1 }); crate(s, [-w / 2, w / 2, high + 0.13, high + 0.17, 0, out + 0.03], blend(band, 0xffffff, 0.25), { show: "flrtu", cell: ART.gloss, foot: 1 }); crate(s, [-w / 2, w / 2, 0, 0.09, 0, out + 0.02], shade(band, 0.55), { show: "flrt", cell: ART.gloss });
  const step = W / 8; for (let i = 0; i < Math.round(w * 0.7); i++) { const x = -w / 2 + step * Math.floor(l(0.1, 0.9) * n * 8), y = 0.125 * Math.floor(l(2, high * 8 - 1)); if (x + step > w / 2) continue; picture(s, [x, x + step, y, y + 0.125], out + 0.001, ART.matt, { tint: near(l, 0x8a7060, 0.1) }); }
}

/** An iron grate at the foot of a wall, with a cellar behind it, and the rust that runs from it. */
export function grate(f: Face, u: number, ground: number, w = 0.85, out = 0.072) { const s = stand(f, u, ground), h = w * 0.42; crate(s, [-w / 2 - 0.05, w / 2 + 0.05, 0.05, h + 0.13, 0, out + 0.016], 0xa89888, { show: "flrt", cell: ART.matt, foot: 0.8 }); picture(s, [-w / 2, w / 2, 0.09, h + 0.09], out + 0.0165, ART.grate, { lit: 0.8 }); daubs.picture(s, [-w / 2, w / 2, 0, 0.09], out + 0.017, INK.streak, { tint: 0x5a2410, lit: 0.6 }); }
/** A clay air brick, and the damp under it. */
export function vent(f: Face, u: number, y: number, size = 0.24) { const s = against(f, u); picture(s, [-size / 2, size / 2, y, y + size], 0.008, ART.vent); daubs.picture(s, [-size * 0.6, size * 0.6, y - 0.75, y + 0.01], 0.007, INK.streak, { tint: 0x2a1c18, lit: 0.5 }); }
/** An enamel plate with something on it. */
export function plate(f: Face, u: number, y: number, w: number, cell: Cell) { const s = against(f, u), h = (w * cell[3]) / cell[2]; crate(s, [-w / 2 - 0.015, w / 2 + 0.015, y - 0.015, y + h + 0.015, 0, 0.02], 0x3a3438, { show: "flrtu", cell: ART.gloss, foot: 1 }); picture(s, [-w / 2, w / 2, y, y + h], 0.0205, cell); for (const e of [-1, 1]) for (const v of [0.02, h - 0.02]) { const p = moved(s, [e * (w / 2 - 0.02), y + v, 0.0205], 0, Math.PI / 2); lid(p, 0.007, 0.001, { seg: 6, tint: 0x8a8a90, cell: ART.metal }); } }
