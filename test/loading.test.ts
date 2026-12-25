import { afterAll, expect, setDefaultTimeout, spyOn, test } from "bun:test";
import * as THREE from "three";
import { gltf } from "../src/engine/world";
import { weaponOf } from "../src/game/config";
import { GRIP, job, work, type Prop } from "../src/game/handling";
import { heldModel, loadSoldier } from "../src/game/models";
import { POD, POUR, ROCKET, SPUD } from "../src/game/reload";
import { Rig } from "../src/game/rig";

// a silly gun reloaded by somebody else, as their body is posed, with what they really hold
setDefaultTimeout(60_000);
const files = spyOn(gltf, "loadAsync").mockImplementation(async (url) => gltf.parseAsync(await Bun.file(`public${url.split("?")[0]}`).arrayBuffer(), "")), pictures = spyOn(THREE.TextureLoader.prototype, "load").mockImplementation((_, done) => { const t = new THREE.Texture<HTMLImageElement>(); done?.(t); return t; });
afterAll(() => { files.mockRestore(); pictures.mockRestore(); });
const soldier = await loadSoldier(), mid = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
type Seen = { prop: Prop | null; /** the middle of the left fist */ fist: THREE.Vector3; /** the middle of what it holds */ held: THREE.Vector3 | null; flow: boolean; /** where the fist is sent */ want: THREE.Vector3; rig: Rig; feed: THREE.Vector3; in: (n: string) => THREE.Object3D | undefined };
/** Somebody reloading `id`, played through at its own pace up to `to` of the way, everything in the gun's own space. */
async function reload(id: string, to: number): Promise<Seen> {
  const m = await heldModel({ id, parts: {}, paint: 0x888888 }), r = new Rig(soldier), gun = weaponOf(id)!, P = { pos: new THREE.Vector3(1, 0, 2), yaw: 0.7, pitch: 0, vel: new THREE.Vector3(), crouch: 0, aim: 0, recoil: 0, air: 0, flinch: 0, act: "reload" as const }; r.take(m);
  r.pose({ ...P, dt: Infinity, at: 0 }); for (let t = 0; t < to; t += 1 / 240) r.pose({ ...P, dt: gun.reload / 240, at: Math.min(t, to) }); r.pose({ ...P, dt: 0, at: to }); r.gun.updateMatrixWorld(true);
  const local = (v: THREE.Vector3) => r.gun.worldToLocal(v.clone()), prop = (["potato", "spray", "pod", "rocket", "lighter", "tube"] as const).find((n) => m.root.getObjectByName(n)?.visible) ?? null, o = prop && m.root.getObjectByName(prop)!;
  return { prop, fist: local(r.palm.position), held: o ? local(mid(o.getObjectByName("flow") ? o.children[0]! : o)) : null, flow: !!o?.getObjectByName("flow")?.visible || ["balls", "bbs"].some((n) => m.root.getObjectByName(n)?.visible), want: work(job(), "reload", to, 0, m.grip === "long", m.muzzle, m.butt, gun, m.feed).left.gun.clone(), rig: r, feed: m.feed!, in: (n) => m.root.getObjectByName(n) };
}
const between = (a: number, b: number) => (a + b) / 2;

test("a potato is fetched from the hip, and is in the left fist right over the muzzle as it's shoved down", async () => {
  const hip = await reload("potato", 0.11); expect(hip.prop).toBe("potato"); expect(hip.fist.distanceTo(hip.feed)).toBeGreaterThan(0.4); expect(hip.in("load")!.visible).toBe(false);
  for (const t of [SPUD.push[0], between(...SPUD.push), SPUD.push[1] - 0.005]) { const s = await reload("potato", t); expect(s.prop).toBe("potato"); expect(s.held!.distanceTo(s.fist)).toBeLessThan(0.08); expect(Math.hypot(s.held!.x - s.feed.x, s.held!.y - s.feed.y)).toBeLessThan(0.015); expect(s.held!.z).toBeLessThan(s.feed.z + 0.01); expect(s.held!.z).toBeGreaterThan(s.feed.z - 0.13); }
  const home = await reload("potato", SPUD.push[1] - 0.003); expect(home.held!.distanceTo(home.feed)).toBeLessThan(0.02);
  const shoved = await reload("potato", SPUD.push[1] + 0.01); expect(shoved.prop).toBe(null); expect(shoved.in("load")!.visible).toBe(true);
});
test("then the hairspray's in the left fist at the back end, spraying", async () => {
  const s = await reload("potato", between(SPUD.spray[1], SPUD.spray[2])); expect(s.prop).toBe("spray"); expect(s.flow).toBe(true); expect(s.held!.distanceTo(s.fist)).toBeLessThan(0.03); expect(s.fist.z).toBeGreaterThan(0.1); expect(s.fist.distanceTo(new THREE.Vector3(0, 0.06, 0.2))).toBeLessThan(0.16);
  const done = await reload("potato", 0.97); expect(done.prop).toBe(null); expect(done.in("load")!.visible).toBe(true);
});
test("a firework goes into the bottle held by its head, and is lit by a lighter at the bottle's mouth", async () => {
  const s = await reload("firework", between(...ROCKET.push)); expect(s.prop).toBe("rocket"); expect(s.in("load")!.visible).toBe(false); expect(s.fist.distanceTo(s.feed.clone().add(GRIP.rocket))).toBeLessThan(0.12);
  const home = await reload("firework", ROCKET.push[1] - 0.003), seated = home.in("rocket")!; expect(mid(seated).distanceTo(mid(home.in("load")!))).toBeLessThan(0.03);
  const lit = await reload("firework", between(ROCKET.light[1], ROCKET.light[2])); expect(lit.prop).toBe("lighter"); expect(lit.flow).toBe(true); expect(lit.in("load")!.visible).toBe(true);
  const flame = lit.rig.gun.worldToLocal(mid(lit.in("lighter")!.getObjectByName("flow")!)); expect(flame.distanceTo(lit.feed)).toBeLessThan(0.08);
});
test("a pod of paintballs is tipped up over the open hopper and runs into it, and the lid shuts after", async () => {
  const s = await reload("paintball", between(POD.pour[1], POD.pour[2])); expect(s.prop).toBe("pod"); expect(s.flow).toBe(true); expect(s.in("lid")!.rotation.x).toBeLessThan(-1.5);
  expect(Math.hypot(s.held!.x - s.feed.x, s.held!.z - s.feed.z)).toBeLessThan(0.02); expect(s.held!.y).toBeGreaterThan(s.feed.y + 0.04);
  const tipped = await reload("paintball", POD.pour[0]); expect(Math.abs(tipped.in("pod")!.rotation.z)).toBeGreaterThan(0.8);
  const shut = await reload("paintball", 0.8); expect(shut.prop).toBe(null); expect(shut.flow).toBe(false); expect(shut.in("lid")!.rotation.x).toBeCloseTo(0, 2);
});
test("a BB gun is topped up out of a cardboard tube held over its little door, for as long as BBs run", async () => {
  for (const t of [POUR[0] + 0.02, 0.5, POUR[1] - 0.02]) { const s = await reload("bb", t); expect(s.prop).toBe("tube"); expect(s.flow).toBe(true); expect(s.fist.distanceTo(s.feed)).toBeLessThan(0.16); expect(s.fist.y).toBeGreaterThan(s.feed.y + 0.05); }
  const done = await reload("bb", 0.98); expect(done.prop).toBe(null); expect(done.flow).toBe(false);
});
test("whatever the fist has, it holds it by the fist's middle", async () => {
  for (const [id, t] of [["potato", 0.35], ["potato", 0.7], ["firework", 0.35], ["firework", 0.7], ["paintball", 0.35], ["bb", 0.5]] as const) {
    const s = await reload(id, t), o = s.in(s.prop!)!; expect(s.rig.gun.worldToLocal(o.getWorldPosition(new THREE.Vector3())).distanceTo(s.fist), `${id} ${t}`).toBeLessThan(0.001);
  }
});
test("the left arm reaches wherever it's sent with something in its fist", async () => {
  for (const [id, ts] of [["potato", [0.3, 0.4, 0.7]], ["firework", [0.3, 0.4, 0.7]], ["paintball", [0.35]], ["bb", [0.5]]] as const) for (const t of ts) { const s = await reload(id, t); expect(s.fist.distanceTo(s.want), `${id} ${t}`).toBeLessThan(0.02); }
});
