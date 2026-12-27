import { expect, test } from "bun:test";
import sharp from "sharp";
import { EVEN } from "../tools/even";

test("no scan that big walls and floors are made of has patches broad enough to be seen to repeat", async () => {
  for (const name of EVEN) {
    const px = await sharp(`public/tex/${name}_diff.webp`).resize(8, 8, { fit: "fill" }).greyscale().raw().toBuffer(), l = Array.from(new Uint8Array(px), (v) => (v / 255) ** 2.2), mean = l.reduce((a, b) => a + b) / l.length;
    expect(Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length) / mean, name).toBeLessThan(0.075);
  }
});
