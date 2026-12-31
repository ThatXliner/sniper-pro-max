import * as THREE from "three";

/*
 * Getting shaders built without holding up the page.
 * Three builds a shader when it first draws with it, and the first question it then asks about it waits until the graphics card's compiler is done: up to 0.7 seconds each, one after another, for 70 of them. So everything is drawn once with nothing sent to the card, only to see which shaders it takes. Those are all asked for together, and nothing is asked about any of them until it's ready.
 */

/** One thing to be drawn, with the material and the lights it'd be drawn with. */
export interface Part { object: THREE.Mesh; material: THREE.Material; camera: THREE.Camera; scene: THREE.Object3D }
type Built = { program: WebGLProgram; name: string; type: string; getUniforms(): unknown; getAttributes(): unknown };

/** Milliseconds of work between two chances for the page to do something else. */
const TURN = 8;
/** With no shader finished in this many milliseconds, go on without the rest. They're then built when they're first drawn, which stutters but works. */
const PATIENCE = 20_000;

const channel = new MessageChannel(), waiting: (() => void)[] = []; channel.port1.onmessage = () => waiting.shift()?.();
/** Lets the page get on. Unlike a timer it comes straight back, also in a tab nobody is looking at. */
const breathe = () => new Promise<void>((r) => { waiting.push(r); channel.port2.postMessage(0); });
const nap = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Call it between pieces of work: it lets the page get on whenever a turn is over. `rest` is what it waits for then. */
export function turns(ms = TURN, rest = breathe) { let from = performance.now(); return async () => { if (performance.now() - from < ms) return; await rest(); from = performance.now(); }; }

/** Tells apart what takes a shader, or a set-up on the card, of its own. */
const kind = (camera: THREE.Camera, scene: THREE.Object3D | null, geometry: THREE.BufferGeometry, material: THREE.Material, o: THREE.InstancedMesh & THREE.SkinnedMesh) => [material.uuid, material.side, scene?.uuid, camera.layers.mask, o.isInstancedMesh && !!o.instanceColor, o.isInstancedMesh, o.isSkinnedMesh, Object.entries(geometry.attributes).map(([n, a]) => n + a.itemSize), geometry.morphAttributes.position?.length].join();
type Draw = THREE.WebGLRenderer["renderBufferDirect"];
/** Runs `draw` with `instead` in place of what three sends to the card. Everything in `all` takes part, also what's out of view, since it'll turn up sooner or later, and what's hidden unless `hidden` is false. */
function staged(r: THREE.WebGLRenderer, draw: () => void, instead: (real: Draw) => Draw, all: THREE.Object3D[] = [], hidden = true) {
  const real = r.renderBufferDirect, was: [o: THREE.Object3D, visible: boolean, culled: boolean][] = [];
  for (const a of all) a.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); if (hidden) o.visible = true; o.frustumCulled = false; });
  r.renderBufferDirect = instead(real); try { draw(); } finally { r.renderBufferDirect = real; for (const [o, visible, culled] of was) { o.visible = visible; o.frustumCulled = culled; } }
}
/** Notes what `draw` would draw, without drawing it. */
export function rehearse(r: THREE.WebGLRenderer, draw: () => void, all?: THREE.Object3D[], hidden?: boolean): Part[] {
  const parts = new Map<string, Part>();
  staged(r, draw, () => (camera, scene, geometry, material, object) => {
    const on = scene as unknown as THREE.Object3D, key = kind(camera, on, geometry, material, object as THREE.InstancedMesh & THREE.SkinnedMesh);
    if (!parts.has(key)) parts.set(key, { object: object as THREE.Mesh, material, camera, scene: on });
  }, all, hidden);
  return [...parts.values()];
}

/** Whether something is done yet, asked over and over without ever waiting for the answer. False once it has taken too long, or the card is gone. */
async function until(gl: WebGL2RenderingContext, is: () => boolean) { for (const from = performance.now(); !is(); await nap(4)) if (performance.now() - from > PATIENCE || gl.isContextLost()) return false; return true; }
/** Resolves once the card has got through everything it was told so far. */
export async function settled(r: THREE.WebGLRenderer) { const gl = r.getContext() as WebGL2RenderingContext, f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!f) return false; const ok = await until(gl, () => gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED); gl.deleteSync(f); return ok; }

const built = new WeakSet<Built>();
/** Builds every shader these need, and resolves when they can all be drawn at once. `tell` hears how far it is, from 0 to 1. It gives up once `still` says no. */
export async function ready(r: THREE.WebGLRenderer, parts: Part[], tell: (share: number) => void = () => {}, still = () => true) {
  const gl = r.getContext() as WebGL2RenderingContext, parallel = gl.getExtension("KHR_parallel_shader_compile"), turn = turns(), left = new Set<Built>();
  const done = (p: Built) => { left.delete(p); built.add(p); if (gl.getProgramParameter(p.program, gl.LINK_STATUS)) { p.getUniforms(); p.getAttributes(); } else console.error(`shader failed: ${p.name || p.type}`, gl.getProgramInfoLog(p.program)); };
  for (const [i, { object, material, camera, scene }] of parts.entries()) {
    if (!still()) return;
    // three compiles an object together with everything under it and in its own material, so it gets one that has neither
    r.compile(Object.create(object, { material: { value: material }, children: { value: [] } }) as THREE.Mesh, camera, scene as THREE.Scene);
    const fresh = (r.info.programs as unknown as Built[]).filter((p) => !built.has(p) && !left.has(p)); for (const p of fresh) left.add(p);
    // Firefox builds one after another and can't say which are ready. It holds up the page once too much is waiting to be built, so it gets one at a time, and a fence behind each says when that's done
    if (!parallel && fresh.length) { if (!(await settled(r))) { console.warn("a shader is taking too long"); return; } fresh.forEach(done); }
    if (!parallel) tell((i + 1) / parts.length); await turn();
  }
  const all = left.size;
  while (left.size) {
    if (!still()) return;
    if (!(await until(gl, () => [...left].some((p) => gl.getProgramParameter(p.program, parallel!.COMPLETION_STATUS_KHR))))) { console.warn(`gave up waiting for ${left.size} shaders`); return; }
    for (const p of [...left]) if (gl.getProgramParameter(p.program, parallel!.COMPLETION_STATUS_KHR)) { done(p); tell(1 - left.size / all); await turn(); }
  }
}

const packed = (t: THREE.Texture): t is THREE.Texture<HTMLImageElement> => t.image instanceof HTMLImageElement;
/** Pictures being unpacked at the same time. */
const AHEAD = 4;
/** Sends the card every picture these are painted with, one at a time. A picture still packed is unpacked while the page waits, up to a quarter of a second for a big one, so the browser unpacks a copy beside the page first and that's what is sent. Tables and pictures already unpacked go now too: sent between the first draws, even a small one waits for the card to set itself up for those. */
export async function hang(r: THREE.WebGLRenderer, parts: Part[], tell: (share: number) => void = () => {}, still = () => true) {
  const props = r.properties as unknown as { get(o: object): { uniforms?: Record<string, { value: unknown }>; __version?: number } }, found = new Set<THREE.Texture>();
  for (const { material: m } of parts) for (const v of [...Object.values(m), ...Object.values(props.get(m).uniforms ?? {}).map((u) => u.value)]) if (v instanceof THREE.Texture && v.image && !Array.isArray(v.image) && (!packed(v) || v.image.complete) && v.version && props.get(v).__version !== v.version) found.add(v);
  const all = [...found], unpack = async (t: THREE.Texture) => { if (!packed(t)) return null; const { image, flipY } = t; try { return await createImageBitmap(await (await fetch(image.src)).blob(), { imageOrientation: flipY ? "flipY" : "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }); } catch { /* it's unpacked when it's first drawn */ return null; } }, coming = all.slice(0, AHEAD).map(unpack);
  for (const [i, t] of all.entries()) {
    const copy = await coming[i]!; if (!still()) { copy?.close(); return; } if (all[i + AHEAD]) coming.push(unpack(all[i + AHEAD]!));
    // the picture itself stays, since changing maps takes it off the card and it may be needed again
    if (copy) { const { image } = t; t.image = copy; try { r.initTexture(t); } finally { t.image = image; copy.close(); } } else if (!packed(t)) r.initTexture(t);
    tell((i + 1) / all.length); if (i % AHEAD === AHEAD - 1) await settled(r); else await breathe();
  }
}

/** Things drawn for the first time in one go. The card also draws the page, which stands still while it's busy setting itself up for them. */
const FEW = 16;
/** Draws a few things at a time until each has been drawn once. The first time takes much longer than any after, since that's when the card gets a thing's textures and sets itself up for it. */
export async function warm(r: THREE.WebGLRenderer, draw: () => void, scene: THREE.Scene, more: THREE.Object3D[], tell: (share: number) => void = () => {}, still = () => true, hidden = true) {
  const seen = new Set<string>();
  for (let owed = 1; owed && still(); ) {
    owed = 0; let spent = 0, sent = 0;
    staged(r, draw, (real) => (camera, on, geometry, material, object, group) => {
      // what isn't in the scene is a pass over the whole picture, and three's own way of turning the sky into a cube, which it only does once
      const key = kind(camera, on as unknown as THREE.Object3D, geometry, material, object as THREE.InstancedMesh & THREE.SkinnedMesh), once = (on as unknown) === scene;
      if (once && seen.has(key)) return; if (once && (spent > TURN || sent >= FEW)) { owed++; return; }
      const from = performance.now(); real.call(r, camera, on, geometry, material, object, group); spent += performance.now() - from; sent++; seen.add(key);
    }, [scene, ...more], hidden);
    if (!(await settled(r))) return; tell(seen.size / (seen.size + owed)); await breathe();
  }
}
