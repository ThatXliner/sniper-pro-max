import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Bells, kick } from "../src/game/bells";
import { GUNS } from "../src/game/config";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { jumps } from "./jumps";

/** The painters' cradles from gallery to gallery, the top board and the lamp man's walk, and the slot along the ridge. The other half is the same in a mirror. Over the slot you clear the ridge and come down on the glass past it. */
await jumps("deepend", [
  { name: "gallery out to the near cradle", from: [-4, 4.2, 12.2], toward: "z-", edge: 9.6, lands: 4, past: 7.4 },
  { name: "near cradle to the middle one", from: [-4, 4, 6.5], toward: "z-", edge: 3.85, lands: 4, past: 1.75 },
  { name: "middle cradle to the far one", from: [-4, 4, 1.2], toward: "z-", edge: -1.75, lands: 4, past: -3.85 },
  { name: "far cradle to the far gallery", from: [-4, 4, -4.4], toward: "z-", edge: -7.4, lands: 4.2, past: -9.6 },
  { name: "top board to the walk", from: [15.8, 7.8, 0], toward: "x-", edge: 12.4, lands: 8.4, past: 9.6 },
  { name: "walk to the top board", from: [6, 8.4, 0], toward: "x+", edge: 9.6, lands: 7.8, past: 12.4 },
  { name: "over the slot, west", from: [-13.5, 10.6, 5.5], toward: "z-", edge: 1.5, lands: 11.1, past: -1.5 },
  { name: "over the slot, east", from: [16.5, 10.6, 5.5], toward: "z-", edge: 1.5, lands: 11.1, past: -1.5 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), kit = async () => buildKit(await loadMap("deepend"));
test("a round into a loose patch of the pool wall brings several tiles down, they end up lying in the pool, and a new round puts them back", async () => {
  const k = await kit(), heard = new Set<string>(), l = new LooseThings(k.looseThings, new Collision(k.soup), null, ([cue]) => heard.add(cue)), t = l.meet(V(7.2, -1, 3), V(0, 0, 1), 3.6)!; expect(t).not.toBeNull();
  l.strike(t.i, t.point, V(0, 0, 0.35)); for (let n = 0; n < 60 * 8; n++) l.update(1 / 60); const down = [...l.falls.keys()], p = V(0, 0, 0), q = new THREE.Quaternion(); expect(down.length).toBeGreaterThan(4); expect(down.length).toBeLessThan(40); expect(l.moving).toBe(false); expect([...heard].sort()).toEqual(["hit_tile", "pot_smash"]);
  let lying = 0; for (const i of down) { if (!l.pose(i, p, q).size) continue; lying++; expect(p.y).toBeLessThan(l.list[i]!.at[1] - 1); expect(p.y).toBeGreaterThan(-4.3); expect(Math.abs(p.z)).toBeLessThan(6.5); expect(Math.abs(p.x)).toBeLessThan(17); } expect(lying).toBeGreaterThan(down.length * 0.8); l.clear(); expect(down.every((i) => l.whole(i))).toBe(true);
}, 60_000);
test("every loose tile hangs clear of the wall it's on and can be hit from the pool", async () => {
  const k = await kit(), c = new Collision(k.soup), l = new LooseThings(k.looseThings, c), tiles = l.list.flatMap((t, i) => (t.kind.off?.[0] === "hit_tile" ? [{ t, i }] : [])); expect(tiles.length).toBeGreaterThan(400);
  const lost = tiles.filter(({ t }) => { const at = V(...t.at), out = Math.abs(at.x) > 16.9 ? V(-Math.sign(at.x), 0, 0) : V(0, 0, -Math.sign(at.z)), from = at.clone().addScaledVector(out, 0.5), wall = c.cast(from, out.clone().negate(), 0.6); return !wall || wall.distance < 0.5 || wall.distance > 0.51; }); expect(lost.map(({ t }) => t.at)).toEqual([]);
}, 60_000);
test("the duck in the pit squeaks when its body or head is shot from any side, and it hardly leans", async () => {
  const k = await kit(), i = k.bells.findIndex((b) => b.solid && b.toll === "duck"), heard: string[] = [], b = new Bells(k.bells, (q) => heard.push(q.toll)), world = new Collision(k.soup), hard = kick(GUNS.find((g) => g.id === "barrett")!);
  for (let a = 0; a < 16; a++) for (const y of [-3.9, -3.4, -2.3]) { const way = V(Math.cos(a * 0.3927), 0, Math.sin(a * 0.3927)), from = V(12.5, y, -0.4).addScaledVector(way, 2.6), wall = world.cast(from, way.clone().negate(), 2.6); if (wall && b.meet(from, way.clone().negate(), 9)) expect(b.meet(from, way.clone().negate(), wall.distance + 0.02)?.i).toBe(i); }
  for (let n = 0; n < 8; n++) { b.strike(i, V(12.6, -2.4, 0.4), V(0, 0, -hard)); for (let t = 0; t < 20; t++) { b.update(1 / 60); expect(Math.hypot(b.state[i]!.x, b.state[i]!.z)).toBeLessThan(0.12); } } expect(heard.length).toBeGreaterThan(0);
}, 60_000);
test("a cubicle door gives a little when somebody runs by, creaks for nobody but them, and is soon still. Walking past does nothing", async () => {
  const k = await kit(), i = k.hung.findIndex((h) => h.sway.hinge), door = k.hung[i]!, [x, , z] = door.at, side = Math.sign(door.yoke![1]), pos = V(x + 0.6, 0, z + side * 0.6), clear = () => true; expect(k.hung.filter((h) => h.sway.hinge).length).toBeGreaterThan(10);
  const by = (fast: number, own: boolean) => { const heard: string[] = [], b = new Bells(k.hung, () => {}, ([cue]) => heard.push(cue)); b.stir({ alive: true, pos, vel: V(fast, 0, 0) }, clear, own); let most = 0, secs = 0; for (; b.moving && secs < 20; secs += 1 / 60) { b.update(1 / 60); most = Math.max(most, Math.abs(b.state[i]!.turn)); expect(Math.hypot(b.state[i]!.x, b.state[i]!.z)).toBe(0); } return { heard, most, secs }; };
  const me = by(7, true), them = by(7, false), slow = by(3, true); expect(me.heard).toContain("flap_creak"); expect(them.heard).toEqual([]); expect(me.most).toBeGreaterThan(0.05); expect(me.most).toBeLessThan(0.2); expect(me.secs).toBeLessThan(4); expect(slow).toEqual({ heard: [], most: 0, secs: 0 });
  const b = new Bells(k.hung); for (let n = 0; n < 200; n++) { b.strike(i, V(x, 1.2, z + side), V(n % 9 < 5 ? 0.6 : -0.6, 0, 0)); b.update(1 / 60); expect(Math.abs(b.state[i]!.turn)).toBeLessThan(0.45); }
}, 60_000);
