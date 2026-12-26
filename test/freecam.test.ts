import { expect, test } from "bun:test";
import * as THREE from "three";
import { Freecam, flies, type Stick } from "../src/game/freecam";
import { LIVE, mend } from "../src/net/rules";
import { loadMap } from "../src/world/build";
import { CATALOGUE } from "../src/world/catalogue";

const STILL: Stick = { ahead: 0, side: 0, fast: false, yaw: 0, pitch: 0 }, box = new THREE.Box3(new THREE.Vector3(-40, 0, -40), new THREE.Vector3(40, 20, 40));
const real = (x = 0, y = 1.6, z = 0) => { const c = new THREE.PerspectiveCamera(46, 16 / 9); c.position.set(x, y, z); c.rotation.set(-0.2, 0.7, 0.9, "YXZ"); return c; };
const off = (cam = real()) => { const f = new Freecam(); f.begin(cam, box, 80); return f; };
const fly = (f: Freecam, seconds: number, s: Partial<Stick>, dt = 1 / 60) => { for (let i = 0; i < Math.round(seconds / dt); i++) f.step(dt, { ...STILL, ...s }); };

test("against bots you fly whenever you like, with people only while you're dead, and never in a ranked match", () => {
  for (const m of ["skirmish", "endless", "sandbox"] as const) { expect(flies(m, true)).toBe(true); expect(flies(m, false)).toBe(true); }
  for (const m of ["live", "private"] as const) { expect(flies(m, true)).toBe(false); expect(flies(m, false)).toBe(true); }
  expect(flies("private", false, false)).toBe(false); expect(flies("ranked", false)).toBe(false); expect(flies("ranked", true)).toBe(false);
});
test("the host of a private room can turn it off", () => { const fit = { known: () => true, held: [0, 0] as [number, number] }; expect(LIVE.freecam).toBe(true); expect(mend(LIVE, { freecam: false }, fit).freecam).toBe(false); expect(mend(LIVE, { freecam: "no" }, fit).freecam).toBe(true); });
test("setting off starts from exactly the view you had, tilt and all, then levels out", () => {
  const f = off(), cam = real(); f.over(cam); const was = real(); expect(cam.position.distanceTo(was.position)).toBeLessThan(1e-6); expect(cam.quaternion.angleTo(was.quaternion)).toBeLessThan(1e-3); expect(cam.fov).toBeCloseTo(46, 5);
  fly(f, 1, {}); f.over(cam); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, "YXZ"); expect(e.z).toBeCloseTo(0, 4); expect(e.y).toBeCloseTo(0.7, 4); expect(cam.fov).toBeCloseTo(80, 4);
});
test("no frame of leaving or coming home jumps, and it ends on the real view", () => {
  const f = off(), cam = real(); fly(f, 1.5, { ahead: 1, fast: true, yaw: 0.01 }); f.over(cam); f.end(real().position); expect(f.on).toBe(false); expect(f.busy).toBe(true); const far = cam.position.distanceTo(real().position); let was = cam.position.clone(), top = 0, n = 0;
  while (f.busy && n++ < 200) { f.step(1 / 60, { ...STILL, ahead: 1 }); const c = real(); f.over(c); top = Math.max(top, c.position.distanceTo(was)); was = c.position; } expect(n / 60).toBeLessThan(1); expect(top).toBeLessThan(far / 8); expect(was.distanceTo(real().position)).toBeLessThan(0.05);
});
test("it gathers speed and comes to rest, and sprinting is faster", () => {
  const f = off(); f.step(1 / 60, { ...STILL, ahead: 1 }); const first = f.vel.length(); fly(f, 1, { ahead: 1 }); const cruise = f.vel.length(); expect(first).toBeLessThan(cruise / 5); fly(f, 1, { ahead: 1, fast: true }); expect(f.vel.length()).toBeGreaterThan(cruise * 2); fly(f, 0.05, {}); expect(f.vel.length()).toBeGreaterThan(1); fly(f, 2, {}); expect(f.vel.length()).toBeLessThan(0.01);
});
test("it flies the same at any frame rate", () => { const a = off(), b = off(); fly(a, 1.2, { ahead: 1, side: 0.5 }, 1 / 30); fly(b, 1.2, { ahead: 1, side: 0.5 }, 1 / 240); expect(a.pos.distanceTo(b.pos)).toBeLessThan(1e-6); });
test("it goes where you look, and stays inside the map with some room above", () => {
  const up = off(); up.pitch = 1.5; fly(up, 20, { ahead: 1, fast: true }); expect(up.pos.y).toBeGreaterThan(box.max.y + 5); expect(up.pos.y).toBeLessThan(box.max.y + 20);
  for (const yaw of [0, 1, 2, 3, 4, 5]) for (const pitch of [-1.5, 0]) { const f = off(); f.yaw = yaw; f.pitch = pitch; fly(f, 20, { ahead: 1, fast: true }); expect(Math.abs(f.pos.x)).toBeLessThanOrEqual(40); expect(Math.abs(f.pos.z)).toBeLessThanOrEqual(40); expect(f.pos.y).toBeGreaterThanOrEqual(0); }
});
test("dropping it ends it on the spot", () => { const f = off(); fly(f, 1, { ahead: 1 }); f.drop(); const cam = real(); f.over(cam); expect(f.busy).toBe(false); expect(cam.position.distanceTo(real().position)).toBe(0); });
test("on every map the menu's camera and both sides' spawns are inside the room it has", async () => {
  for (const { id } of CATALOGUE) { const d = await loadMap(id), f = new Freecam(), all = new THREE.Box3(new THREE.Vector3(...d.bounds.min), new THREE.Vector3(...d.bounds.max)); for (const p of [d.menu.pos, ...d.spawns.flat().map(([x, y, z]) => [x, y + 1.6, z] as const)]) { const at = new THREE.Vector3(...p), cam = real(at.x, at.y, at.z); f.begin(cam, all, 80); f.step(1 / 60, STILL); expect(f.pos.distanceTo(at)).toBeLessThan(1e-6); expect([id, all.clone().expandByScalar(0.01).containsPoint(at)]).toEqual([id, true]); } }
});
