import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { unpackSky } from "./skyfile";

/** Null when it can't be read here, so the page tries itself and says what's wrong. */
onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => { try { const sky = new HDRLoader().parse(await unpackSky(data)); postMessage(sky, { transfer: [sky.data!.buffer as ArrayBuffer] }); } catch { postMessage(null); } };
