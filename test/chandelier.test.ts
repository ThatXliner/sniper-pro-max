import { expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { Belfry } from "../src/engine/bells";
import cues from "../src/engine/cues.json";
import { LooseDrawn } from "../src/engine/loose";
import { Movers } from "../src/engine/movers";
import { Collision } from "../src/engine/world";
import { Bells } from "../src/game/bells";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { Kit, type Batch } from "../src/world/kit";
import { hung } from "../src/world/parts/hung";
import { loose } from "../src/world/parts/loose";

setDefaultTimeout(120_000);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), clear = () => true;
const box = (_: unknown, b: Batch) => { const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", b.pos], ["normal", b.nor]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial()); };
/** A solid hoop five metres up over a floor. Under it hangs a cross of wire, and sixty crystals on that. */
function light() {
  const k = new Kit(); k.slab("concrete", -9, 9, -0.2, 0, -9, 9); k.cyl("enamel", 0, 5, 0, 2, 2, 0.3, 16);
  const on = hung(k, [0, 6, 0], () => k.box("enamel", 0, 4.8, 0, 3.6, 0.04, 0.04, { solid: false }), { toll: "crystal", most: 0.05, weight: 4, mount: { at: [0, 5, 0], outline: [[2, 0], [2, 0.3]] } });
  for (let i = 0; i < 60; i++) loose(k, "crystal", (g) => g.box("limewash", ((i % 12) - 5.5) * 0.3, 4.4, (Math.floor(i / 12) - 2) * 0.3, 0.06, 0.1, 0.06, { bevel: 0 }), { hangs: on }); return k;
}
const parts = (k: Kit) => ({ bells: new Bells(k.hung), falls: new LooseThings(k.looseThings, new Collision(k.soup), null, () => {}) });
/** How many have let go by now. */
const fallen = (l: LooseThings) => [...l.falls.values()].filter((f) => f.age >= f.wait).length;
const run = (secs: number, ...all: { update(dt: number): void }[]) => { for (let t = 0; t < secs; t += 1 / 60) for (const a of all) a.update(1 / 60); };

test("a round into the solid hoop is met there and sets what hangs under it swinging, and that rings", () => {
  const k = light(); let rung = ""; const b = new Bells(k.hung, (h) => (rung = h.toll)), m = b.meet(V(0.5, 5.15, 9), V(0, 0, -1), 20)!; expect(m.point.z).toBeCloseTo(Math.sqrt(4 - 0.25), 3);
  b.strike(m.i, m.point, V(0, 0, -0.4)); expect(rung).toBe("crystal"); b.update(0.1); expect(Math.abs(b.state[0]!.z)).toBeGreaterThan(0.005); expect(b.meet(V(0.5, 5.6, 9), V(0, 0, -1), 20)).toBeNull(); for (const n of [1, 2, 3]) expect(cues).toContain(`bell_crystal${n}`);
});
test("a knock rains crystals for a second or two, only from near where it landed, and never the lot", () => {
  const { falls } = parts(light()), at = V(1.6, 4.5, 0); falls.shake(0, at, V(0, 0, -0.4)); run(0.3, falls); const first = fallen(falls); run(6, falls); const all = fallen(falls);
  expect(first).toBeGreaterThan(2); expect(all).toBeGreaterThan(first); expect(all).toBeGreaterThan(12); expect(all).toBeLessThan(50);
  falls.clear(); expect(fallen(falls)).toBe(0); falls.shake(1, at, V(0, 0, -0.4)); run(3, falls); expect(fallen(falls)).toBe(0);
});
test("two screens told of the same knock drop the same crystals", () => {
  const who = () => { const { falls } = parts(light()); falls.shake(0, V(1, 4.5, 0.2), V(0.1, 0, -0.4)); run(5, falls); return falls.list.map((_, i) => falls.whole(i)); }; expect(who()).toEqual(who());
});
test("crystals still up swing along with the strings, and hang exactly where they did once it's still or a new round starts", () => {
  const k = light(), group = new THREE.Group(), movers = new Movers(k.hung.map((h) => h.drawn.body), group, box as never), belfry = new Belfry(k.hung, movers, group, box as never, () => {}), hang = new THREE.Group(), drawn = new LooseDrawn(k.looseThings, hang, box as never, () => {}, movers), { bells, falls } = parts(k);
  const corners = () => hang.children.flatMap((c) => [...(c as THREE.Mesh).geometry.getAttribute("position").array]), show = () => { belfry.show(bells); drawn.show(falls); }; show(); const rest = corners(); expect(rest.length).toBeGreaterThan(1000);
  bells.strike(0, V(0, 4.6, 0), V(0, 0, -0.4)); bells.update(0.2); show(); const now = corners(); expect(now.filter((v, i) => Math.abs(v - rest[i]!) > 0.003).length).toBeGreaterThan(100); expect(Math.max(...now.map((v, i) => Math.abs(v - rest[i]!)))).toBeLessThan(0.15);
  while (bells.moving) bells.update(1 / 60); show(); expect(corners()).toEqual(rest); bells.strike(0, V(0, 4.6, 0), V(0, 0, -0.4)); bells.update(0.2); show(); bells.clear(); show(); expect(corners()).toEqual(rest);
});
test("landing hard on the hoop sets it going, and landing on the floor under it doesn't", () => {
  const b = new Bells(light().hung); b.thud(V(0.5, 0, 0)); expect(b.moving).toBe(false); b.thud(V(3, 5.3, 0)); expect(b.moving).toBe(false); b.thud(V(0.5, 5.3, 0)); expect(b.moving).toBe(true);
});
test("a long painted flat rocks away from whoever runs along it, at either end, and not for somebody walking or further off", () => {
  const k = new Kit(); hung(k, [0, 0, 0], () => k.box("wood", 0, 0, 0, 6, 1, 0.1, { solid: false }), { yoke: [1, 0], light: true, most: 0.07, beat: 7 }); const lean = (x: number, z: number, v = 8, sees = clear) => { const b = new Bells(k.hung); b.stir({ alive: true, pos: V(x, 0, z), vel: V(v, 0, 0) }, sees); let far = 0; for (let i = 0; i < 60; i++) { b.update(1 / 60); if (Math.abs(b.state[0]!.z) > Math.abs(far)) far = b.state[0]!.z; } return far; };
  for (const x of [-2.8, 0, 2.8]) { expect(lean(x, 0.7)).toBeLessThan(-0.01); expect(lean(x, -0.7)).toBeGreaterThan(0.01); expect(Math.abs(lean(x, 0.7))).toBeLessThan(0.1); }
  expect(lean(0, 0.7, 3)).toBe(0); expect(lean(0, 2.4)).toBe(0); expect(lean(6, 0.7)).toBe(0); expect(lean(0, 0.7, 8, () => false)).toBe(0);
});
test("Curtain Call: shooting the chandelier's hoop shakes crystals off it, and nothing drawn there got in anybody's way", async () => {
  const k = buildKit(await loadMap("curtaincall")), { bells, falls } = parts(k), m = bells.meet(V(1.2, 1.2, 17), V(0, 6.7, -4.4).normalize(), 20)!, crystals = falls.list.filter((t) => t.hangs === m.i).length; expect(m).not.toBeNull(); expect(crystals).toBeGreaterThan(100);
  bells.strike(m.i, m.point, V(0, 0.3, -0.2)); falls.shake(m.i, m.point, V(0, 0.3, -0.2)); run(6, bells, falls); expect(fallen(falls)).toBeGreaterThan(10); expect(fallen(falls)).toBeLessThan(40);
  // and so does the leap onto it from the lighting bridge
  const b = new Bells(k.hung); b.thud(V(0.9, 7.95, 9.6)); expect(b.moving).toBe(true);
});
test("Curtain Call: behind the great curtain hangs a lining that never stirs, as wide and as high, so nobody behind it is ever shown", async () => {
  const k = buildKit(await loadMap("curtaincall")), b = k.batches.get("cloth")!, solid = new Collision(k.soup), still: number[] = []; for (let i = 0; i < b.idx.length; i += 3) { const c = [0, 1, 2].map((j) => b.idx[i + j]!); if (c.every((v) => !b.free?.[v] && b.pos[v * 3 + 2]! < -0.98 && b.pos[v * 3 + 2]! > -1.15)) still.push(...c.flatMap((v) => b.pos.slice(v * 3, v * 3 + 3))); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(still, 3)); const lining = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), stirs = Math.max(...(b.free ?? []).filter((_, v) => Math.abs(b.pos[v * 3 + 2]! + 0.8) < 0.13 && b.pos[v * 3 + 1]! < 6)); expect(stirs).toBeGreaterThan(0.8);
  for (const s of [-1, 1]) for (let x = 5.1; x < 6.75; x += 0.15) for (let y = 0.05; y < 8.3; y += 0.4) { const from = V(s * x, y, 2), d = V(0, 0, -1); expect(solid.cast(from, d, 4)).not.toBeNull(); expect(new THREE.Raycaster(from, d).intersectObject(lining).length).toBeGreaterThan(0); }
});
