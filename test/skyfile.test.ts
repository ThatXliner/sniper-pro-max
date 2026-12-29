import { expect, test } from "bun:test";
import { unpackSky } from "../src/engine/skyfile";
import { packSky, readHdr } from "../tools/pack-sky";

/** A .hdr with its rows as they are, which is allowed for any picture that doesn't start like a packed row. */
const hdr = (w: number, h: number, dot: (i: number) => number) => Uint8Array.from([...Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`), ...Array.from({ length: w * h * 4 }, (_, i) => dot(i) & 255)]);

test("a sky comes back exactly as it was, whatever is in it", async () => {
  let s = 7; const noise = () => (s = (s * 48271) % 2147483647) >> 8;
  for (const [w, h, dot] of [[16, 9, noise], [33, 5, (i: number) => i * 3], [8, 8, () => 255], [1, 6, noise], [6, 1, noise]] as const) { const was = hdr(w, h, dot), now = readHdr(new Uint8Array(await unpackSky((await packSky(was)).buffer as ArrayBuffer))); expect(now).toEqual(readHdr(was)); expect([now.w, now.h]).toEqual([w, h]); }
});
test("half a file is an error and not a broken sky", async () => { const whole = await packSky(hdr(32, 32, (i) => i * i)); await expect(unpackSky(whole.slice(0, whole.length >> 1).buffer as ArrayBuffer)).rejects.toThrow(); });
