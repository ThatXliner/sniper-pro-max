import { afterAll, expect, setDefaultTimeout, spyOn, test } from "bun:test";
import * as THREE from "three";
import { gltf } from "../src/engine/world";
import { heldModel, loadSoldier } from "../src/game/models";
import { Rig } from "../src/game/rig";

// somebody else's bipod, as you see it: legs folded along the barrel until they brace, then standing
setDefaultTimeout(60_000);
const files = spyOn(gltf, "loadAsync").mockImplementation(async (url) => gltf.parseAsync(await Bun.file(`public${url.split("?")[0]}`).arrayBuffer(), "")), pictures = spyOn(THREE.TextureLoader.prototype, "load").mockImplementation((_, done) => { const t = new THREE.Texture<HTMLImageElement>(); done?.(t); return t; });
afterAll(() => { files.mockRestore(); pictures.mockRestore(); });
const soldier = await loadSoldier(), P = { pos: new THREE.Vector3(1, 0, 2), yaw: 0.7, pitch: 0, vel: new THREE.Vector3(), crouch: 1, aim: 1, recoil: 0, air: 0, flinch: 0 };

/** Somebody holding an Intervention with a bipod, braced or not for `secs` after being the other way. What shows of the gun, in its own space. */
async function held(braced: boolean, secs: number) {
  const m = await heldModel({ id: "intervention", parts: { under: "bipod" }, paint: 0x888888 }), r = new Rig(soldier); r.take(m);
  r.pose({ ...P, dt: Infinity, braced: !braced }); for (let t = 0; t < secs; t += 1 / 60) r.pose({ ...P, dt: 1 / 60, braced });
  const seen: THREE.Mesh[] = []; m.root.updateMatrixWorld(true); m.root.traverseVisible((o) => { if (o instanceof THREE.Mesh) seen.push(o); });
  return { low: low(seen), seen };
}
/** How far down anything reaches out where the bipod is, ahead of the hand on the forestock. */
function low(meshes: THREE.Mesh[]) {
  const p = new THREE.Vector3(); let y = Infinity;
  for (const m of meshes) { const at = m.geometry.getAttribute("position"); for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); if (p.z < -0.4 && p.y < y) y = p.y; } }
  return y;
}

test("braced, the legs swing down to stand well under the barrel, and fold back up along it when it isn't", async () => {
  const folded = await held(false, 1), standing = await held(true, 1), plain = await heldModel({ id: "intervention", parts: {}, paint: 0x888888 }), bare: THREE.Mesh[] = [];
  plain.root.updateMatrixWorld(true); plain.root.traverseVisible((o) => { if (o instanceof THREE.Mesh) bare.push(o); }); const under = low(bare);
  expect(folded.low).toBeGreaterThan(under - 0.05); expect(standing.low).toBeLessThan(under - 0.12);
});

test("the legs take a moment to swing, not a frame", async () => {
  const soon = await held(true, 0.05), mid = await held(true, 0.15), done = await held(true, 0.6);
  expect(soon.low).toBeGreaterThan(mid.low); expect(mid.low).toBeGreaterThan(done.low);
});

test("at rest, folded or standing, the gun is drawn once for each of its materials, as one without moving legs is", async () => {
  for (const s of [await held(false, 1), await held(true, 1)]) expect(new Set(s.seen.map((m) => m.material)).size).toBe(s.seen.length);
});
