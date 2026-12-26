import { spyOn } from "bun:test";
import { Kit, type Batch } from "../src/world/kit";
import * as steelwork from "../src/world/steelwork";

/** A map built while watching where its letters go, so a test can read them back once every half has been turned round. */
export class Lettered extends Kit {
  strokes: { text: string; batch: Batch; from: number; to: number }[] = [];
  private words = new WeakMap<object, string>();
  constructor(draw: (k: Kit) => void) {
    super(); const real = steelwork.letters, spy = spyOn(steelwork, "letters").mockImplementation((text, ...rest) => { const out = real(text, ...rest); for (const p of out.flat()) this.words.set(p, text); return out; });
    try { draw(this); } finally { spy.mockRestore(); }
  }
  override poly(...a: Parameters<Kit["poly"]>) {
    const text = this.words?.get(a[3][0]!), from = this.batches.get(a[0])?.idx.length ?? 0; super.poly(...a);
    if (text) { const batch = this.batches.get(a[0])!; this.strokes.push({ text, batch, from, to: batch.idx.length }); }
  }
  /** Words that come out backwards or upside down for somebody in front of them. A letter's uv runs the way it reads. */
  unreadable() { return [...new Set(this.strokes.filter((s) => !reads(s.batch, s.from, s.to)).map((s) => s.text))]; }
}
/** Whether the picture on these triangles is the right way round and the right way up, seen from the side they face. */
export function reads({ pos, uv, nor, idx }: Batch, from = 0, to = idx.length) {
  for (let i = from; i < to; i += 3) {
    const [a, b, c] = [idx[i]!, idx[i + 1]!, idx[i + 2]!], P = (p: number, q: number) => [0, 1, 2].map((j) => pos[q * 3 + j]! - pos[p * 3 + j]!), T = (p: number, q: number) => [uv[q * 2]! - uv[p * 2]!, uv[q * 2 + 1]! - uv[p * 2 + 1]!], [e, f, g, h] = [P(a, b), P(a, c), T(a, b), T(a, c)], area = g[0]! * h[1]! - g[1]! * h[0]!;
    const n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], front = n[0]! * nor[a * 3]! + n[1]! * nor[a * 3 + 1]! + n[2]! * nor[a * 3 + 2]!; if (Math.abs(front) < 1e-9) continue;
    const up = (f[1]! * g[0]! - e[1]! * h[0]!) / area, level = Math.abs(nor[a * 3 + 1]!) > 0.9; if (area * front < 0 || (!level && up < 0)) return false;
  }
  return true;
}
