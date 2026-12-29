import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { posed } from "../src/engine/fittings";
import { Bells, kick } from "../src/game/bells";
import { GUNS } from "../src/game/config";
import { Fixtures } from "../src/game/fixtures";
import { Fx } from "../src/game/fx";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { lightsOf } from "../src/world/lights";
import { jumps } from "./jumps";

/** Every takeoff painted in the orange half. The blue half is the same in a mirror. */
await jumps("killhouse", [
  { name: "over the missing bay of the catwalk", from: [-12.6, 4, 6], toward: "z-", edge: 1.45, lands: 4, past: -1.45 },
  { name: "false front up to the catwalk", from: [-18, 2.8, 12.6], toward: "x+", edge: -15, lands: 4, past: -13.25 },
  { name: "ply roof to the tower", from: [-10, 2.86, 1.7], toward: "x+", edge: -5.4, lands: 3, past: -3 },
  { name: "tower to the ply roof", from: [0.5, 3, 1.7], toward: "x-", edge: -3, lands: 2.86, past: -5.4 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), kit = async () => buildKit(await loadMap("killhouse"));
test("every target falls flat away from the round, from either side, lies there, and pops back up as it was, ready for the next", async () => {
  const k = await kit(), pieces = k.hung.map((h) => h.drawn.body), heard: string[] = [], f = new Fixtures({ lights: lightsOf(k.batches, pieces), works: k.works, batches: k.batches, hung: pieces }, null, (cue) => heard.push(cue)), first = f.board.lights.length; expect(k.works.length).toBe(8);
  k.works.forEach((w, j) => { for (const side of [1, -1]) {
    const p = w.parts[0]!, i = first + j, foot = V(p.pivot[0], p.pivot[1] - 0.8, p.pivot[2]), way = V(0, 0, -side), from = foot.clone().add(V(0.1, 0.4, side * 2)); heard.length = 0; const met = f.meet(from, way, 3)!; expect(met.who).toBe(i); f.strike(i, met.point, met.normal);
    const where = () => { const m = posed(w, p, f.hits[i]!); return m ? foot.clone().applyMatrix4(m) : foot.clone(); }, run = (secs: number) => { for (let t = 0; t < secs; t += 1 / 60) f.update(1 / 60); };
    run(0.8); const flat = where(); expect(flat.y).toBeGreaterThan(p.pivot[1] - 0.1); expect((flat.z - foot.z) * side).toBeLessThan(-0.7); run(2.5); expect(where().distanceTo(foot)).toBeLessThan(1e-6); expect(f.moving).toBe(false); expect(f.hits[i]).toBeNull(); expect(heard).toEqual(["hit_wood", "slate_clap"]);
  } });
}, 60_000);
test("nothing of a target ever stopped a round or an eye, and nothing does now", async () => { const k = await kit(), c = new Collision(k.soup); for (const w of k.works) { const [x, y, z] = w.parts[0]!.pivot, hit = c.cast(V(x, y - 0.4, z + 0.3), V(0, 0, -1), 0.6); expect(hit).toBeNull(); } });
test("the plywood duck squeaks and rocks from end to end however it's hit, never far enough to hide or show anybody", async () => {
  const k = await kit(), i = k.hung.findIndex((h) => h.toll === "duck"), all = [...k.bells, ...k.hung], n = k.bells.length + i, hard = kick(GUNS.find((g) => g.id === "barrett")!);
  for (const [from, to] of [[V(1, 5, 10), V(1.2, 6.1, 0)], [V(-1, 5, -10), V(-1, 4.4, 0)], [V(10, 6, 0.1), V(0, 6, 0)]] as const) { const heard: string[] = [], b = new Bells(all, (q) => heard.push(q.toll)), way = to.clone().sub(from).normalize(), met = b.meet(from, way, 30)!; expect(met.i).toBe(n); let most = 0; for (let h = 0; h < 6; h++) { b.strike(n, met.point, way.clone().multiplyScalar(hard)); for (let t = 0; t < 20; t++) { b.update(1 / 60); const s = b.state[n]!; most = Math.max(most, Math.abs(s.z)); expect(Math.abs(s.z)).toBeLessThan(0.06); expect(Math.abs(s.x)).toBeLessThan(0.06); expect(s.turn).toBe(0); } } expect(heard[0]).toBe("duck"); const s = b.state[n]!; expect(Math.hypot(s.vx, s.vz)).toBeGreaterThan(0); }
}, 60_000);
test("every small duck squeaks: the one on the desk rocks, and the prizes and the one in bed come off", async () => {
  const k = await kit(); for (const p of k.props) if (p.id === "rubber_duck_toy") expect(k.bells.some((b) => b.prop === p && b.toll === "duck")).toBe(true); const l = new LooseThings(k.looseThings, new Collision(k.soup)), ducks = l.list.filter((t) => t.kind.off?.[0] === "bell_duck"); expect(ducks.length).toBeGreaterThan(7);
});
test("wood spits splinters off the side a round meets, whatever the gun, and tile doesn't", () => {
  const off = (kind: "wood" | "tile") => { const out: THREE.Vector3[] = []; Fx.prototype.impact.call({ hole() {}, emit() {}, bit: (_: number, _p: THREE.Vector3, v: THREE.Vector3) => out.push(v.clone()) } as unknown as Fx, V(0, 1, 0), V(0, 0, 1), kind, 1, false); return out; };
  expect(off("tile").length).toBe(0); const all = off("wood"); expect(all.length).toBeGreaterThan(3); for (const v of all) expect(v.z).toBeGreaterThan(-0.6);
});
