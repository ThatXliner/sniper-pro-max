import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { streaming } from "./files";
import { unpackSky } from "./skyfile";

type Unpacked = ReturnType<HDRLoader["parse"]>;
/** Unpacks a sky on another thread, or gives null when there's none to be had. */
function elsewhere(packed: ArrayBuffer): Promise<Unpacked | null> {
  return new Promise((done) => {
    let w: Worker; try { w = new Worker(new URL("./sky.worker.ts", import.meta.url), { type: "module" }); } catch { done(null); return; }
    w.onmessage = (e: MessageEvent<Unpacked | null>) => { w.terminate(); done(e.data); }; w.onerror = () => { w.terminate(); done(null); }; w.postMessage(packed);
  });
}
/** Downloads a sky. Unpacking one takes a fifth of a second, so the page doesn't do it. */
export async function loadSky(url: string): Promise<THREE.DataTexture> {
  const packed = (await new THREE.FileLoader().setResponseType("arraybuffer").loadAsync(url, streaming(url))) as ArrayBuffer, sky = await elsewhere(packed), loader = new HDRLoader();
  if (sky) loader.parse = () => sky;
  return loader.createDataTexture(sky ? packed : await unpackSky(packed));
}
