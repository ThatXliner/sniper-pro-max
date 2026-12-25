/** Packs a model's numbers for the wire without rounding where its points are: bun tools/squeeze.ts <file.glb>. The game unpacks it with the meshopt decoder. */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { quantize, reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
const file = process.argv[2]!, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder }), doc = await io.read(file);
// positions stay whole floats, or the grain drawn across them would change size
await doc.transform(reorder({ encoder: MeshoptEncoder, target: "performance" }), quantize({ pattern: /^(NORMAL|WEIGHTS_0)$/ }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(file, doc);
