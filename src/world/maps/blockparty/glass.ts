import { against } from "../../parts/drinks";
import type { Face } from "../../parts/forms";
import { hash, unit, type V2, type V3 } from "../../parts/mesh";
import { BAND, cut, LOFT, piece, SASH, WHOLE } from "./pieces";
import type { Cell } from "./sheet";

/** Upstairs windows, bars and curtains and all, in two triangles each. No two next to each other are the same, and each hangs a hair out of true, so the sky doesn't run on from one to the next. */
const KINDS = {
  sash: [SASH.dark, SASH.net, SASH.half, SASH.dark, SASH.drape, SASH.blind, SASH.dark, SASH.plant, SASH.net, SASH.lamp, SASH.dark, SASH.half, SASH.cat],
  loft: [LOFT.bare, LOFT.bare, LOFT.shade, LOFT.bare, LOFT.boxes], band: [BAND.bare, BAND.blind, BAND.bare, BAND.desk, BAND.blind, BAND.bare],
} as const satisfies Record<string, readonly Cell[]>;
const lean = (i: number, j: number): V3 => unit([(hash(i, j) - 0.5) * 0.07, (hash(j, i + 3) - 0.5) * 0.05, 1]);
const seen = (u: number, y: number) => Math.floor(hash(Math.round(u * 10), Math.round(y * 10)) * 997);
/** `u` is the middle of it and `y` the bottom, `o` how far out from the wall. */
export function glazed(f: Face, kind: keyof typeof KINDS, u: number, y: number, o: number, w: number, h: number, tint = 0xffffff) {
  const n = seen(u + f.at, y), list = KINDS[kind], cell: Cell = list[n % list.length]!, late = cell === SASH.lamp, s = against(f, u), X = w / 2;
  piece(s, [[-X, y, o], [X, y, o], [X, y + h, o], [-X, y + h, o]], lean(n, 7), cell, n % 2 && cell !== SASH.cat ? [[1, 0], [0, 0], [0, 1], [1, 1]] : WHOLE, tint, late ? 1.7 : 0.94 + (n % 5) * 0.03);
}
/** Only the glass of one, for an odd shape or a narrow side. `ring` goes round it, in metres along the wall and up. */
export function plainGlass(f: Face, ring: V2[], o: number) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), u = (a + b) / 2, at = cut(0.09, 0.44, 0.56, 0.93), s = against(f, u), r = s.put([1, 0, 0]), z = s.put([0, 0, 0]), way = r[0] + r[2] - z[0] - z[2];
  piece(s, ring.map(([x, y]): V3 => [(x - u) * way, y, o]), lean(seen(u + f.at, c), 5), SASH.dark, ring.map(([x, y]): V2 => [at[0]![0] + ((x - a) / (b - a)) * (at[1]![0] - at[0]![0]), at[0]![1] + ((y - c) / (d - c)) * (at[2]![1] - at[0]![1])]));
}
