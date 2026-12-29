import { expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { noTags, type Actor } from "../src/game/actor";
import { Bells, kick } from "../src/game/bells";
import { Bullets } from "../src/game/bullets";
import { GUNS } from "../src/game/config";
import { Fixtures } from "../src/game/fixtures";
import type { Fx } from "../src/game/fx";
import { LooseThings } from "../src/game/loose";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
import { lightsOf } from "../src/world/lights";
import { draw } from "../src/world/maps/blockparty";
import { drawing, find } from "../src/world/maps/blockparty/buried";
import { DRAWING, HIDES } from "../src/world/maps/blockparty/hidden";
import { UNLIT } from "../src/world/maps/blockparty/unlit";
import { jumps } from "./jumps";

/** Finding them takes half a minute, so they're kept in a file. Anything that moves a triangle on this map, shared parts too, puts it out of date. */
test("the list of faces nobody can see is up to date. If not, run `HIDDEN=write bun test test/blockparty.test.ts`", async () => {
  if (process.env.HIDDEN === "write") { await Bun.write("src/world/maps/blockparty/hidden.ts", `import type { Packed } from "./packed";\n\n/** Written by test/blockparty.test.ts from what buried.ts finds, and the drawing it was found in. */\nexport const DRAWING = ${drawing(draw)};\nexport const HIDES: Packed = {\n${Object.entries(find(draw)).map(([s, [n, runs]]) => `  ${s}: [${n}, "${runs}"],\n`).join("")}};\n`); return; }
  expect(drawing(draw)).toBe(DRAWING); const k = new Kit(); draw(k); for (const [s, [drawn]] of Object.entries(HIDES)) expect(k.batches.get(s as "wood")!.idx.length / 3).toBe(drawn);
}, 300_000);
test("the light was baked from what it's told to leave out", () => { const k = new Kit(); draw(k); expect(k.soup.solid.length).toBe(UNLIT[0]); });

/** Every takeoff painted in the south half. The north half is the same turned round. */
await jumps("blockparty", [
  { name: "hotel roof to the offices", from: [-22, 13.32, 66], toward: "z+", edge: 74, lands: 13.42, past: 76.8 },
  { name: "offices back to the hotel", from: [-22, 13.42, 85], toward: "z-", edge: 76.8, lands: 13.32, past: 74 },
  { name: "platform to the arcade's roof", from: [-13, 8.1, 4.8], toward: "z+", edge: 8.5, lands: 7.92, past: 11.3 },
  { name: "arcade's roof to the platform", from: [-13, 7.92, 14.2], toward: "z-", edge: 11.3, lands: 8.1, past: 8.5 },
  { name: "tower terrace down to the walk-up", from: [56.2, 12.92, 74], toward: "z+", edge: 82, lands: 10.02, past: 86 },
]);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), of = (p: readonly number[]) => V(p[0]!, p[1]!, p[2]!);
test("the big duck rocks when it's shot, but never so far that it hides or shows anybody", async () => {
  const k = buildKit(await loadMap("blockparty")), i = k.bells.findIndex((b) => b.solid && b.toll === "duck"), bells = new Bells(k.bells), hard = kick(GUNS.find((g) => g.id === "barrett")!), eye = V(-30, 20, 30), way = V(0, 23, 0).sub(eye).normalize(), met = bells.meet(eye, way, 60)!; expect(met.i).toBe(i);
  for (let n = 0; n < 8; n++) { bells.strike(i, met.point, way.clone().multiplyScalar(hard)); for (let t = 0; t < 20; t++) { bells.update(1 / 60); const s = bells.state[i]!; expect(Math.hypot(s.x, s.z)).toBeLessThan(0.06); } } expect(bells.moving).toBe(true);
}, 60_000);
test("a round into any arcade machine's screen or door sets it off, it throws its coins forwards and is itself again, and every hydrant sprays and stops", async () => {
  const k = buildKit(await loadMap("blockparty")), pieces = k.hung.map((h) => h.drawn.body), board = { lights: lightsOf(k.batches, pieces), works: k.works, batches: k.batches, hung: pieces }; let coins: THREE.Vector3[] = [], drops = 0; const heard: string[] = [];
  const f = new Fixtures(board, { emit: () => { drops++; }, bit: (_: number, _p: THREE.Vector3, v: THREE.Vector3) => { coins.push(v.clone()); } } as never, (cue) => heard.push(cue)), first = board.lights.length, gun = GUNS.find((g) => g.id === "barrett")!, me = { id: 1, human: true, team: 0, alive: true, pos: V(0, 0, 0) } as unknown as Actor;
  const bullets = new Bullets(new Collision(k.soup), { impact() {}, whiz() {}, tracer() {}, puff() {}, trail() {}, streak() {} } as unknown as Fx, () => [], () => V(0, 999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, fixtures: f }); let reached = 0;
  k.works.forEach((w, i) => {
    const { what, at, way } = w.spills!, to = V(way[0], 0, way[2]).normalize(), glass = w.parts[0]!.pivot, there = first + i;
    for (const p of what === "coins" ? [at, glass] : [at]) {
      const o = of(p).addScaledVector(to, 0.8); f.clear(); coins = []; drops = 0; heard.length = 0; bullets.fire({ origin: o, muzzle: o, dir: to.clone().negate(), speed: gun.velocity, drop: 0, power: gun.power, from: me, gun, slack: 0, tags: noTags(), color: 0 }); bullets.update(1 / 60); if (!f.hits[there]) continue; reached++; f.clear(); heard.length = 0; f.strike(there, of(p), to); // on its own, since that one goes through to the machine behind
      for (let t = 0; t < 9; t += 1 / 60) f.update(1 / 60); expect(heard).toEqual([w.cue!]); expect(f.hits[there]).toBeNull(); expect(f.moving).toBe(false);
      if (what === "coins") { expect(coins.length).toBeGreaterThan(10); for (const v of coins) expect(v.dot(to)).toBeGreaterThan(0); } else expect(drops).toBeGreaterThan(200);
    }
  }); expect(k.works.length).toBeGreaterThan(35); expect(reached).toBeGreaterThanOrEqual(8 + (k.works.length - 8 - 2) * 2); // two stand face to face with something
}, 60_000);
test("every rubber duck on the map can be made to squeak", async () => { const k = buildKit(await loadMap("blockparty")); for (const p of k.props) if (p.id.endsWith("rubber_duck_toy")) expect(k.bells.some((b) => b.prop === p && b.toll === "duck")).toBe(true); });
test("a balloon pops when it's shot, and the rest of the bunch stays up", async () => {
  const k = buildKit(await loadMap("blockparty")), heard: string[] = [], l = new LooseThings(k.looseThings, new Collision(k.soup), null, ([cue]) => heard.push(cue)), at = of(l.list.find((o) => o.kind.off?.[0] === "balloon_pop")!.at), t = l.meet(at.clone().add(V(0, 0, 2)), V(0, 0, -1), 2.5)!; l.strike(t.i, t.point, V(0, 0, -0.3)); for (let n = 0; n < 60; n++) l.update(1 / 60);
  expect(heard).toEqual(["balloon_pop"]); expect(l.list.filter((_, i) => !l.whole(i)).length).toBe(1); l.clear(); expect(l.whole(t.i)).toBe(true);
}, 60_000);
