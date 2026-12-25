import { afterAll, beforeAll, expect, spyOn, test } from "bun:test";
import * as THREE from "three";
import { gltf } from "../src/engine/world";
import { type Rifle, RIFLES, SIDEARMS } from "../src/game/config";
import { READY } from "../src/game/reload";
import type { Player } from "../src/game/player";
import { type GunAct, ViewModel } from "../src/game/viewmodel";

// the real guns and hands, without the pictures on them
const files = spyOn(gltf, "loadAsync").mockImplementation(async (url) => gltf.parseAsync(await Bun.file(`public${url.split("?")[0]}`).arrayBuffer(), "")), pictures = spyOn(THREE.TextureLoader.prototype, "load").mockImplementation((_, done) => { const t = new THREE.Texture<HTMLImageElement>(); done?.(t); return t; });
afterAll(() => { files.mockRestore(); pictures.mockRestore(); });

const D = 1 / 60, GUNS = [...RIFLES, ...SIDEARMS], cam = new THREE.PerspectiveCamera(80, 16 / 9, 0.05, 500), vm = new ViewModel();
type Insides = { holder: THREE.Object3D; hands: Record<"R" | "L", { root: THREE.Object3D }>; gun: { bolt: THREE.Object3D | null; at: Record<"knob" | "sight", THREE.Vector3> } }; const see = () => vm as unknown as Insides;
const body = (o: object = {}) => ({ vel: new THREE.Vector3(), move: { at: "ground" }, gait: 0, bobAmp: 0, speed: 0, dip: 0, airborne: false, ...o }) as unknown as Player;
const step = (r: Rifle, act: GunAct, { ads = 0, run = false, p = body(), dt = D } = {}) => { vm.update(dt, cam, p, r, ads, act, { x: 0, y: 0 }, run, false); vm.root.updateMatrixWorld(true); };
const rest = (r: Rifle, o = {}) => { for (let i = 0; i < 90; i++) step(r, { kind: "idle" }, o); }, at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
beforeAll(async () => { await vm.init(); });

test("the hand stays on the knob for as long as the bolt is moving", async () => {
  for (const r of RIFLES.filter((g) => g.action === "bolt")) {
    await vm.equip(r, 0x555555, {}); rest(r); const { gun, hands } = see(), bolt = gun.bolt!, knob = bolt.worldToLocal(see().holder.localToWorld(gun.at.knob.clone())), gaps: number[] = [];
    for (let t = 0; t < 1; t += D / (r.cycle - 0.1)) { step(r, { kind: "bolt", t }); if (bolt.position.z > 0.004) gaps.push(at(hands.R.root).distanceTo(bolt.localToWorld(knob.clone()))); }
    expect(gaps.length).toBeGreaterThan(6); expect(Math.max(...gaps)).toBeLessThan(0.07); expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.004);
  }
});

test("the BFG 50 loads by its bolt: the hand draws it right back, brings a round, and has let go of it by the time you can fire", async () => {
  const r = RIFLES.find((g) => g.id === "bfg50")!, insides = () => vm as unknown as { gun: { bolt: THREE.Object3D; mag: THREE.Object3D } }; await vm.equip(r, 0x555555, {}); rest(r); const { hands, holder } = see(), { bolt, mag } = insides().gun, knob = bolt.worldToLocal(holder.localToWorld(see().gun.at.knob.clone())), home = mag.position.clone(); expect(mag.visible).toBe(false);
  const seen: { t: number; back: number; up: number; far: number; round: boolean; off: number }[] = []; for (let t = 0; t <= READY; t += D / r.reload) { step(r, { kind: "reload", t, warm: false }); seen.push({ t, back: bolt.position.z, up: bolt.rotation.z, far: at(hands.R.root).distanceTo(bolt.localToWorld(knob.clone())), round: mag.visible, off: mag.position.distanceTo(home) }); }
  // it moves only with a hand on it, and only once it's turned up
  const moving = seen.filter((s, i) => i && Math.abs(s.back - seen[i - 1]!.back) > 0.001); expect(moving.length).toBeGreaterThan(8); for (const s of moving) { expect(s.far).toBeLessThan(0.08); expect(s.up).toBeGreaterThan(0.5); }
  expect(Math.max(...seen.map((s) => s.back))).toBeGreaterThan(0.12); const carried = seen.filter((s) => s.round); for (const s of carried.filter((s) => s.off > 0.002)) expect(s.back).toBeGreaterThan(0.1); expect(carried[0]!.off).toBeGreaterThan(0.3); expect(carried.at(-1)!.off).toBeLessThan(0.002);
  const last = seen.at(-1)!; expect(last.round).toBe(false); expect(last.back).toBeLessThan(0.003); expect(last.up).toBeLessThan(0.05);
});

test("a reload cut short glides out of wherever it was", async () => {
  for (const r of GUNS) {
    await vm.equip(r, 0x555555, {}); const parts = () => { const { holder, hands } = see(); return [holder, hands.R.root, hands.L.root].map(at); }, far = (a: THREE.Vector3[], b: THREE.Vector3[]) => Math.max(...a.map((v, i) => v.distanceTo(b[i]!)));
    rest(r); const home = parts();
    for (const stop of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85]) {
      rest(r); for (let t = 0; t < stop; t += D / r.reload) step(r, { kind: "reload", t, warm: true });
      const way = far(parts(), home); let was = parts(), most = 0; for (let i = 0; i < 40; i++) { step(r, { kind: "idle" }); const now = parts(); most = Math.max(most, far(now, was)); was = now; }
      expect(most).toBeLessThan(Math.max(0.02, way * 0.35)); expect(far(was, home)).toBeLessThan(0.01);
    }
  }
}, 30000);

test("the sight is dead centre when you aim, and comes back to it after the bolt", async () => {
  const off = () => { const s = cam.worldToLocal(see().holder.localToWorld(see().gun.at.sight.clone())); return THREE.MathUtils.radToDeg(Math.hypot(s.x, s.y) / -s.z); };
  for (const r of GUNS) {
    if (r.id === "musket") continue; await vm.equip(r, 0x555555, {}); rest(r, { ads: 1 }); expect(off()).toBeLessThan(0.01);
    for (let t = 0; t < 1; t += D / Math.max(0.1, r.cycle - 0.1)) step(r, { kind: "bolt", t }, { ads: 1 }); rest(r, { ads: 1 }); expect(off()).toBeLessThan(0.01);
  }
});

test("a heavy gun swings wider as you walk and settles later after a shot, and is lined up again within a second, or before the next shot when that's later", async () => {
  const r = RIFLES.find((g) => g.heft && g.blow)!, light = { ...r, heft: 0 }; await vm.equip(r, 0x555555, {});
  const swing = (g: Rifle) => { rest(g); const xs: number[] = []; for (let i = 0; i < 240; i++) { step(g, { kind: "idle" }, { p: body({ gait: i * 0.15, bobAmp: 1, speed: 4 }) }); if (i > 90) xs.push(at(see().holder).x); } return Math.max(...xs) - Math.min(...xs); }; expect(swing(r)).toBeGreaterThan(swing(light) * 1.3);
  const off = (g: Rifle, secs: number, ads: number) => { rest(g, { ads }); const home = at(see().holder); vm.kick(g.kick, ads); for (let t = 0; t < secs; t += D) step(g, { kind: "idle" }, { ads }); return at(see().holder).distanceTo(home); };
  expect(off(r, 0.25, 0)).toBeGreaterThan(off(light, 0.25, 0) * 1.5); expect(off(r, Math.max(r.cycle, 1), 1)).toBeLessThan(0.002);
});

test("a run is one smooth loop, with no corner where a foot lands", async () => {
  const r = RIFLES[0]!, dt = 1 / 240, N = 150, path: THREE.Vector3[] = []; await vm.equip(r, 0x555555, {});
  for (let i = 0; i < N * 6; i++) { step(r, { kind: "idle" }, { run: true, dt, p: body({ gait: (i / N) * Math.PI * 4, bobAmp: 1, speed: 7 }) }); if (i >= N * 4) path.push(at(see().holder)); }
  expect(path[0]!.distanceTo(path[N]!)).toBeLessThan(0.0005);
  const pull = path.slice(2).map((v, i) => v.clone().add(path[i]!).addScaledVector(path[i + 1]!, -2).length()), usual = Math.sqrt(pull.reduce((a, b) => a + b * b, 0) / pull.length);
  expect(Math.max(...pull) / usual).toBeLessThan(2.2);
  const xs = path.map((v) => v.x), ys = path.map((v) => v.y); expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.02); expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.01);
});
