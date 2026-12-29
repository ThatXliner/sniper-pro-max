/**
 * How a sky is kept: the numbers of a Radiance picture (.hdr), each as how far off it is from what its neighbours suggest, and then deflated. That's about a third of the size, and not one number changes.
 * It starts with the width and the height, four bytes each. Red and blue are kept as how far they are from green, and the four planes follow each other: red, green, blue, exponent.
 */
const HEAD = 8;
/** What a number is likely to be, going by the ones to the left, above, and above to the left. */
const guess = (a: number, b: number, c: number) => (c >= (a > b ? a : b) ? (a < b ? a : b) : c <= (a < b ? a : b) ? (a > b ? a : b) : a + b - c);
/** Puts each number of a plane in place of how far off the guess was, or with `back` the other way round. */
function plane(from: Uint8Array, to: Uint8Array, w: number, h: number, back: boolean) {
  const known = back ? to : from, k = back ? 1 : -1;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const b = y ? known[i - w]! : x ? known[i - 1]! : 0, a = x ? known[i - 1]! : b, c = x && y ? known[i - w - 1]! : b;
    to[i] = from[i]! + k * guess(a, b, c);
  }
}
/** The four planes of a picture, ready to be deflated. `rgbe` has the four numbers of each dot together. */
export function flattened(rgbe: Uint8Array, w: number, h: number): Uint8Array {
  const n = w * h, out = new Uint8Array(n * 4), one = new Uint8Array(n);
  for (let p = 0; p < 4; p++) { for (let i = 0; i < n; i++) one[i] = rgbe[i * 4 + p]! - (p === 0 || p === 2 ? rgbe[i * 4 + 1]! : 0); plane(one, out.subarray(p * n, (p + 1) * n), w, h, false); }
  return out;
}
/** The size, in front of planes that have been deflated. */
export function headed(deflated: Uint8Array, w: number, h: number): Uint8Array { const out = new Uint8Array(HEAD + deflated.length), v = new DataView(out.buffer); v.setUint32(0, w); v.setUint32(4, h); out.set(deflated, HEAD); return out; }

/** A kept sky as a plain .hdr, which three.js can read. */
export async function unpackSky(file: ArrayBuffer): Promise<ArrayBuffer> {
  const v = new DataView(file), w = v.getUint32(0), h = v.getUint32(4), n = w * h, planes = new Uint8Array(await new Response(new Blob([new Uint8Array(file, HEAD)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  if (planes.length !== n * 4) throw new Error("The sky didn't arrive whole");
  const head = new TextEncoder().encode(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`), out = new Uint8Array(head.length + n * 4), [r, g, b, e] = [0, 1, 2, 3].map((p) => { const to = new Uint8Array(n); plane(planes.subarray(p * n, (p + 1) * n), to, w, h, true); return to; }) as [Uint8Array, Uint8Array, Uint8Array, Uint8Array];
  out.set(head); for (let i = 0, o = head.length; i < n; i++, o += 4) { out[o] = r[i]! + g[i]!; out[o + 1] = g[i]!; out[o + 2] = b[i]! + g[i]!; out[o + 3] = e[i]!; }
  return out.buffer;
}
