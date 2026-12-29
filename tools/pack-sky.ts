/** Makes a Radiance picture into the smaller file the game loads, without changing a number in it: `bun tools/pack-sky.ts sky.hdr public/tex/sky.bin`. What's in the file is in src/engine/skyfile.ts. */
import { deflateSync } from "node:zlib";
import { flattened, headed, unpackSky } from "../src/engine/skyfile";

/** The numbers in a .hdr, four to a dot. */
export function readHdr(b: Uint8Array) {
  let i = 0, head = ""; while (!/-Y \d+ \+X \d+\n$/.test(head)) { if (i > 4096) throw new Error("not a .hdr"); head += String.fromCharCode(b[i++]!); }
  const [, h, w] = head.match(/-Y (\d+) \+X (\d+)\n$/)!.map(Number) as [number, number, number], out = new Uint8Array(w * h * 4);
  if (b[i] !== 2 || b[i + 1] !== 2 || b[i + 2]! & 128) { out.set(b.subarray(i, i + out.length)); return { w, h, rgbe: out }; }
  for (let y = 0; y < h; y++) { i += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w; ) { let n = b[i++]!; const run = n > 128, v = run ? b[i++]! : 0; if (run) n -= 128; while (n--) out[(y * w + x++) * 4 + c] = run ? v : b[i++]!; } }
  return { w, h, rgbe: out };
}
export async function packSky(hdr: Uint8Array): Promise<Uint8Array> {
  const { w, h, rgbe } = readHdr(hdr), out = headed(new Uint8Array(deflateSync(flattened(rgbe, w, h), { level: 9, memLevel: 9 })), w, h);
  if (Buffer.compare(readHdr(new Uint8Array(await unpackSky(out.buffer as ArrayBuffer))).rgbe, rgbe)) throw new Error("it doesn't unpack to the same picture");
  return out;
}
if (import.meta.main) { const [from, to] = process.argv.slice(2) as [string, string]; await Bun.write(to, await packSky(await Bun.file(from).bytes())); }
