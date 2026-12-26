import type { SurfaceId } from "../../surfaces";

/** For each surface, how many triangles were drawn, then runs of them, shown and hidden in turn. */
export type Packed = Partial<Record<SurfaceId, readonly [drawn: number, runs: string]>>;
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Each run is a number in base 32, smallest digit first, with 32 added to a digit when there's another to come. */
export function pack(gone: Uint8Array): readonly [number, string] {
  let runs = "", at = 0, now = 0; const put = (n: number) => { for (; n > 31; n >>>= 5) runs += DIGITS[32 + (n & 31)]!; runs += DIGITS[n]!; };
  for (let i = 0; i < gone.length; i++) if (gone[i] !== now) { put(i - at); at = i; now = gone[i]!; } if (now) put(gone.length - at); return [gone.length, runs];
}
/** Sets `bit` for the hidden ones. */
export function unpack(packed: readonly [number, string] | undefined, mark: Uint8Array, bit: number) {
  if (!packed) return; const runs = packed[1]; let at = 0, on = false;
  for (let i = 0; i < runs.length; i++) { let n = 0, up = 0, d = DIGITS.indexOf(runs[i]!); for (; d > 31; up += 5) { n |= (d & 31) << up; d = DIGITS.indexOf(runs[++i]!); } n |= d << up; if (on) for (let t = at; t < at + n; t++) mark[t]! |= bit; at += n; on = !on; }
}
