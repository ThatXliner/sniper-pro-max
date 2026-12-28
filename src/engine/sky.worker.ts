import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/** Null when it can't be read here, so the page tries itself and says what's wrong. */
onmessage = ({ data }: MessageEvent<ArrayBuffer>) => { try { const sky = new HDRLoader().parse(data); postMessage(sky, { transfer: [sky.data!.buffer as ArrayBuffer] }); } catch { postMessage(null); } };
