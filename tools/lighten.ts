/** Writes lighter copies of props to public/models/party, for a map that stands dozens of different ones: `bun tools/lighten.ts <id> ...`. Smaller pictures, fewer triangles, and none of the parts the game leaves out. */
import { mkdirSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, dequantize, prune, quantize, reorder, simplify, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { propOf, type PropId } from "../src/world/props";

const DIR = "public/models/party", io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
mkdirSync(DIR, { recursive: true }); await MeshoptSimplifier.ready;
for (const id of process.argv.slice(2)) {
  const doc = await io.read(`public/models/${id}.glb`), root = doc.getRoot(), keep = propOf(id as PropId).nodes;
  if (keep) for (const n of root.listNodes()) { let a: ReturnType<typeof n.getParentNode> = n, ok = false; while (a) { if (keep.includes(a.getName())) ok = true; a = a.getParentNode(); } if (!ok) n.setMesh(null); }
  await doc.transform(prune(), dedup(), dequantize(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.6, error: 0.002 }));
  for (const t of root.listTextures()) { const img = sharp(t.getImage()!), { width = 512 } = await img.metadata(), size = width > 512 ? 512 : Math.min(width, 384); t.setImage(new Uint8Array(await img.resize(size, size).webp({ quality: 72, effort: 6 }).toBuffer())).setMimeType("image/webp"); }
  await doc.transform(prune(), reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 11 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(`${DIR}/${id}.glb`, doc);
  console.log(id, Math.round(Bun.file(`public/models/${id}.glb`).size / 1024), "->", Math.round(Bun.file(`${DIR}/${id}.glb`).size / 1024));
}
