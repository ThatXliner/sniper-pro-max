import { expect, test } from "bun:test";
import * as THREE from "three";
import { Bells, RIPPLE, kick } from "../src/game/bells";
import { RIFLES } from "../src/game/config";
import { buildKit, loadMap } from "../src/world/build";
import type { Bell, Hung } from "../src/world/kit";
import { jumps } from "./jumps";

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("highwater", [
  { name: "near jetty onto the barge", from: [6, 0, 44.4], toward: "x-", edge: 1.6, lands: 0.1, past: -0.8 },
  { name: "barge to the far jetty", from: [-1.2, 0.2, 44.4], toward: "x-", edge: -4.2, lands: 0, past: -6.6 },
  { name: "far jetty onto the barge", from: [-11, 0, 44.4], toward: "x+", edge: -6.6, lands: 0.1, past: -4.2 },
  { name: "palace landing onto the market roof", from: [15.5, 4.1, 15], toward: "z-", edge: 9, lands: 5.1, past: 6.6 },
  { name: "market roof back to the palace landing", from: [16.8, 5.2, 1.8], toward: "z+", edge: 6.6, lands: 4, past: 9 },
  { name: "other palace's roof down to the market", from: [-17.4, 8, 14], toward: "z-", edge: 9, lands: 5.2, past: 6.6 },
  { name: "palace roof steps onto the arcade", from: [15.6, 6.6, 28.6], toward: "x+", edge: 18.6, lands: 5.2, past: 20.7 },
  { name: "other palace's back door onto the boat shed", from: [-13.8, 4, 19.4], toward: "z+", edge: 23.1, lands: 4.4, past: 25.4 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), built = loadMap("highwater").then((def) => buildKit(def)), big = kick(RIFLES.find((r) => r.id === "barrett")!);
const all = async () => { const k = await built; return [...k.bells, ...k.hung]; }, boat = (b: Bell | Hung): b is Hung => "sway" in b && !!b.sway.afloat;
const shoot = (b: Bells) => b.strike(0, V(0.4, 16.5, 0.2), V(-big, 0, 0)), run = (b: Bells, secs: number, each = () => {}) => { for (let t = 0; t < secs; t += 1 / 60) { b.update(1 / 60); each(); } };

test("a shot at the great bell sends one set of rings out from the tower, past the far corner of the flooded square, and then the water is flat", async () => {
  const b = new Bells(await all()); expect(b.moving).toBe(false); shoot(b); run(b, 0.5); expect(b.rings()).toHaveLength(1); expect(b.rings()[0]).toMatchObject({ x: 0, z: 0 });
  let far = 0, there = 0; run(b, 12, () => { for (const { out, strong } of b.rings()) { far = Math.max(far, out); if (out > 49 && out < 51) there = Math.max(there, strong); } }); expect(far).toBeGreaterThan(Math.hypot(24.6, 42.6)); expect(there).toBeGreaterThan(0.3); expect(b.rings()).toEqual([]);
  // two shots on top of each other don't cancel out, a later one makes its own, and no amount of shooting is more than the water can show
  const c = new Bells(await all()); shoot(c); run(c, 0.2); shoot(c); expect(c.rings()).toHaveLength(1); run(c, 1.5); shoot(c); expect(c.rings()).toHaveLength(2); run(c, 15, () => { shoot(c); expect(c.rings().length).toBeLessThanOrEqual(RIPPLE.most); });
});
test("the rings rock each boat as they get to it, a couple of centimetres at the edge of a deck, and everything is still again after", async () => {
  const list = await all(), b = new Bells(list), boats = list.flatMap((h, i) => (boat(h) ? [i] : [])); expect(boats).toHaveLength(12); shoot(b); const first = new Map<number, number>(), most = new Map<number, number>(); let t = 0;
  run(b, 40, () => { t += 1 / 60; for (const i of boats) { const s = b.state[i]!, lean = Math.hypot(s.x, s.z); if (lean > 0 && !first.has(i)) first.set(i, t); most.set(i, Math.max(most.get(i) ?? 0, lean)); } });
  for (const i of boats) { const h = list[i] as Hung; expect(first.get(i)!).toBeCloseTo(Math.hypot(h.at[0], h.at[2]) / RIPPLE.fast, 0); expect(most.get(i)!).toBeGreaterThan(0.004); if (h.seat) expect(most.get(i)! * Math.min(...h.seat.half)).toBeLessThan(0.025); } expect(b.moving).toBe(false);
});
test("a boat rocks as somebody jumps on or off it, and not as they walk aboard", async () => {
  const list = await all(), i = list.findIndex((h) => boat(h) && h.seat), { at } = (list[i] as Hung).seat!, me = (x: number, vx: number) => ({ alive: true, pos: V(x, at[1], at[2]), vel: V(vx, 0, 0) }), away = me(at[0] + 9, 0);
  const lean = (vx: number) => { const b = new Bells(list); let most = 0; for (let n = 0; n < 60; n++) { b.tread(n < 5 ? away : me(at[0], n < 8 ? vx : 0), []); b.update(1 / 60); most = Math.max(most, Math.hypot(b.state[i]!.x, b.state[i]!.z)); } return most; };
  /* a centimetre at the side of the deck, or nobody would see it */ expect(lean(8) * (list[i] as Hung).seat!.half[0]).toBeGreaterThan(0.01); expect(lean(2)).toBe(0);
});
test("a clip that starts while rings are out has them where they were, and a new round has none", async () => {
  const list = await all(), a = new Bells(list), b = new Bells(list); shoot(a); run(a, 2); b.load(JSON.parse(JSON.stringify(a.save()))); expect(b.rings()).toEqual(a.rings()); run(a, 1); run(b, 1); expect(b.rings()[0]!.out).toBeCloseTo(a.rings()[0]!.out, 5); b.clear(); expect(b.rings()).toEqual([]); expect(b.moving).toBe(false);
});
