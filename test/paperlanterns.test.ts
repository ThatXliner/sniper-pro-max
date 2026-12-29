import { expect, test } from "bun:test";
import * as THREE from "three";
import { Bells, kick } from "../src/game/bells";
import { GUNS } from "../src/game/config";
import { buildKit, loadMap } from "../src/world/build";
import { jumps } from "./jumps";

/** Every takeoff painted in the near half. The far half is the same turned round. */
await jumps("paperlanterns", [
  { name: "long roof to the near roof", from: [-8.25, 8.4, 34], toward: "z-", edge: 28.4, lands: 8.0, past: 25.6 },
  { name: "near roof back to the long roof", from: [-8.25, 8.1, 20.5], toward: "z+", edge: 25.6, lands: 8.4, past: 28.4 },
  { name: "near roof down to the float", from: [-5.6, 8.1, 18], toward: "z-", edge: 15.4, lands: 5, past: 12.4 },
  { name: "float to the pagoda", from: [-5.2, 5, 12], toward: "z-", edge: 8.35, lands: 4.4, past: 6.2 },
  { name: "pagoda back to the float", from: [-5, 4.4, 3], toward: "z+", edge: 6.2, lands: 5, past: 8.35 },
  { name: "near roof over the alley to the row house", from: [-9, 7.8, 20], toward: "x-", edge: -13.8, lands: 5.5, past: -16.4 },
  { name: "row house back over the alley", from: [-20.6, 7, 20], toward: "x+", edge: -16.4, lands: 6.3, past: -13.8 },
  { name: "storehouse to the row house", from: [-21, 6.6, 36], toward: "z-", edge: 30.4, lands: 7.1, past: 27.6 },
  { name: "row house to the storehouse", from: [-21, 7.1, 23], toward: "z+", edge: 27.6, lands: 6.6, past: 30.4 },
  { name: "row house to the market hall", from: [-21, 7.1, 20], toward: "z-", edge: 15.4, lands: 6.1, past: 12.7 },
  { name: "market hall to the row house", from: [-21, 6.1, 8], toward: "z+", edge: 12.7, lands: 7.1, past: 15.4 },
  { name: "market hall to the inn", from: [-21, 6.1, 6], toward: "z-", edge: 1.3, lands: 7.1, past: -1.3 },
  { name: "inn to the market hall", from: [21, 7.1, 6], toward: "z-", edge: 1.3, lands: 6.1, past: -1.3 },
  { name: "inn to the bath house", from: [21, 7.1, 9], toward: "z+", edge: 13.2, lands: 5.6, past: 16 },
  { name: "bath house to the inn", from: [21, 5.6, 21], toward: "z-", edge: 16, lands: 7.1, past: 13.2 },
  { name: "alley stair to the bath house", from: [11, 6.35, 24.8], toward: "x+", edge: 15.3, lands: 5.6, past: 17.4 },
  { name: "bath house to the alley stair", from: [21, 5.6, 25], toward: "x-", edge: 17.4, lands: 6.3, past: 15.3 },
  { name: "tea house eaves to the far house", from: [12.2, 7.4, 22], toward: "z+", edge: 25.7, lands: 7.1, past: 28.4 },
  { name: "far house eaves to the tea house", from: [12.2, 7.12, 31.2], toward: "z-", edge: 28.4, lands: 6.3, past: 25.7 },
  { name: "one flat to the next", from: [8, 3, 33], toward: "z-", edge: 28.2, lands: 3, past: 25.95 },
  { name: "and back", from: [8, 3, 21.5], toward: "z+", edge: 25.95, lands: 3, past: 28.2 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
test("shoot the end lantern of any string and the rest swing after it, each in its turn, whichever way the round flew", async () => {
  const k = buildKit(await loadMap("paperlanterns")), hard = kick(GUNS.find((g) => g.id === "scout")!), strings = Map.groupBy(k.hung.flatMap((h, i) => (h.strung && h.most ? [i] : [])), (i) => k.hung[i]!.strung!.wire); expect(strings.size).toBeGreaterThan(20);
  for (const way of [1, -1]) for (const all of strings.values()) {
    all.sort((a, b) => k.hung[a]!.strung!.from - k.hung[b]!.strung!.from); const b = new Bells(k.hung), [x, y, z] = k.hung[all[0]!]!.pivot, when = all.map(() => Infinity); b.strike(all[0]!, V(x, y - 0.4, z), V(0, 0, way * hard));
    for (let t = 0; t < 4; t += 1 / 60) { b.update(1 / 60); all.forEach((i, n) => { const s = b.state[i]!; if (when[n] === Infinity && Math.hypot(s.x, s.z) > 0.15) when[n] = t; }); }
    all.forEach((i, n) => { expect(when[n]).toBeLessThan(4); all.slice(0, n).forEach((j, m) => { if (k.hung[i]!.strung!.from - k.hung[j]!.strung!.from > 0.5) expect(when[n]!).toBeGreaterThan(when[m]!); }); }); expect(b.state.filter((s) => s.moving).length).toBe(all.length);
  }
});
test("running under the lanterns never starts a wave: only what's within two metres stirs, a couple of degrees, and walking stirs nothing", async () => {
  const def = await loadMap("paperlanterns"), k = buildKit(def); let stirred = 0;
  for (const speed of [8, 3]) for (const lane of def.lanes!) {
    const b = new Bells(k.hung), was = new Set<number>(), p = V(...lane[0]!); for (const next of lane.slice(1)) for (const to = V(...next); p.distanceTo(to) > speed / 60;) {
      const vel = to.clone().sub(p).setLength(speed); p.addScaledVector(vel, 1 / 60); b.stir({ alive: true, pos: p, vel }, () => true); const now = b.state.flatMap((s, i) => (s.moving ? [i] : []));
      for (const i of now) if (!was.has(i)) { stirred++; expect(speed).toBe(8); expect(V(...k.hung[i]!.at).distanceTo(p.clone().setY(p.y + 1.2))).toBeLessThan(2.01); } was.clear(); for (const i of now) was.add(i); b.update(1 / 60); for (const i of now) expect(Math.hypot(b.state[i]!.x, b.state[i]!.z)).toBeLessThan(0.06);
    }
  }
  expect(stirred).toBeGreaterThan(10);
});
